import { createClient } from "jsr:@supabase/supabase-js@2";

const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";

const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
});

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};

function jsonResponse(body: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
}

const toDayKey = (iso: string) => new Date(iso).toISOString().slice(0, 10);

function lastNDays(n: number): string[] {
  const now = new Date();
  const days: string[] = [];
  for (let i = n - 1; i >= 0; i--) {
    days.push(new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - i)).toISOString().slice(0, 10));
  }
  return days;
}

type Row = { user_id: string; updated_at: string };
type Sheet = Row & { klasse: string | null; stufe: string | null; charaktername: string | null };

/* Die API liefert höchstens 1000 Zeilen je Abfrage. */
async function fetchAll<T>(table: string, columns: string): Promise<T[]> {
  const rows: T[] = [];
  const size = 1000;
  for (let from = 0; ; from += size) {
    const { data, error } = await supabase.from(table).select(columns)
      .order("updated_at", { ascending: false }).order("user_id").range(from, from + size - 1);
    if (error) throw new Error(`${table}: ${error.message}`);
    rows.push(...(data as unknown as T[]));
    if (data.length < size) return rows;
  }
}

function countBy(values: string[]): Array<[string, number]> {
  const counts = new Map<string, number>();
  values.forEach((v) => counts.set(v, (counts.get(v) ?? 0) + 1));
  return [...counts];
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: corsHeaders });
  const authHeader = req.headers.get("Authorization") ?? "";
  const token = authHeader.replace(/^Bearer\s+/i, "").trim();
  if (!token) return jsonResponse({ error: "missing_token" }, 401);

  const { data: userData, error: userError } = await supabase.auth.getUser(token);
  if (userError || !userData || !userData.user) return jsonResponse({ error: "unauthorized" }, 401);

  // Eine unbestätigte Adresse beweist nicht, dass sie dem Konto gehört.
  if (!userData.user.email_confirmed_at) return jsonResponse({ error: "forbidden" }, 403);
  const email = String(userData.user.email ?? "").toLowerCase();
  const { data: adminRow, error: adminError } = await supabase
    .from("admins")
    .select("email")
    .eq("email", email)
    .maybeSingle();
  if (adminError) return jsonResponse({ error: "admin_check_failed", message: adminError.message }, 500);
  if (!adminRow) return jsonResponse({ error: "forbidden" }, 403);

  const cutoff = Date.now() - 30 * 24 * 60 * 60 * 1000;

  const users: Array<Record<string, unknown>> = [];
  let page = 1;
  let batchSize = 200;
  while (batchSize === 200) {
    const { data, error } = await supabase.auth.admin.listUsers({ page, perPage: 200 });
    if (error) return jsonResponse({ error: "users_failed", message: error.message }, 500);
    const batch = ((data as unknown as { users?: Array<Record<string, unknown>> })?.users ?? []) as Array<Record<string, unknown>>;
    users.push(...batch);
    batchSize = batch.length;
    page += 1;
  }

  const emailById = new Map<string, string>();
  users.forEach((u) => {
    const id = String(u.id ?? "");
    const mail = String(u.email ?? "");
    if (id && mail) emailById.set(id, mail);
  });

  let sheets: Sheet[];
  let dmStates: Row[];
  try {
    [sheets, dmStates] = await Promise.all([
      fetchAll<Sheet>("sheets", "user_id, updated_at, klasse:data->>klasse, stufe:data->>stufe, charaktername:data->>charaktername"),
      fetchAll<Row>("dm_state", "user_id, updated_at"),
    ]);
  } catch (e) {
    return jsonResponse({ error: "query_failed", message: (e as Error).message }, 500);
  }

  // Aktiv ist, wer sich angemeldet oder etwas geändert hat. Eine offene Sitzung meldet sich nicht neu an.
  const activeIds = new Set([...sheets, ...dmStates].filter((r) => new Date(r.updated_at).getTime() > cutoff).map((r) => r.user_id));
  const activeUsers30d = users.filter((u) =>
    activeIds.has(String(u.id)) || (u.last_sign_in_at && new Date(String(u.last_sign_in_at)).getTime() > cutoff)
  ).length;

  const days = lastNDays(30);
  const perDay = (dates: string[]) => {
    const counts = new Map(countBy(dates.map(toDayKey)));
    return days.map((date) => ({ date, count: counts.get(date) ?? 0 }));
  };

  const classDistribution = countBy(sheets.map((s) => s.klasse || "Unbekannt"))
    .map(([klasse, count]) => ({ klasse, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 10);
  const levelDistribution = countBy(sheets.map((s) => s.stufe ?? ""))
    .map(([stufe, count]) => ({ stufe, count }))
    .sort((a, b) => Number(a.stufe) - Number(b.stufe));

  const topCharacters = sheets.slice(0, 10).map(({ user_id, ...s }) => ({ ...s, email: emailById.get(user_id) ?? "" }));
  const owners = new Set(sheets.map((s) => s.user_id)).size;

  return jsonResponse({
    generated_at: new Date().toISOString(),
    overview: {
      totalUsers: users.length,
      activeUsers30d,
      totalCharacters: sheets.length,
      charactersPerUser: owners ? sheets.length / owners : 0,
      totalDmStates: dmStates.length,
    },
    signupsByDay: perDay(users.map((u) => String(u.created_at))),
    updatesByDay: perDay(sheets.map((s) => s.updated_at)),
    dmUpdatesByDay: perDay(dmStates.map((d) => d.updated_at)),
    classDistribution,
    levelDistribution,
    topCharacters,
  });
});
