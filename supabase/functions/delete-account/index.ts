/* Löscht das Konto, zu dem das mitgeschickte Token gehört, samt aller Cloud-Daten.
 * Die Nutzer-ID kommt nur aus dem geprüften Token, nie aus der Anfrage. */
import { createClient } from "jsr:@supabase/supabase-js@2";

const supabase = createClient(Deno.env.get("SUPABASE_URL") ?? "", Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "", {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
});

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function jsonResponse(body: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: corsHeaders });
  if (req.method !== "POST") return jsonResponse({ error: "method_not_allowed" }, 405);

  const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "").trim();
  if (!token) return jsonResponse({ error: "missing_token" }, 401);
  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data?.user) return jsonResponse({ error: "unauthorized" }, 401);
  const id = data.user.id;

  // Erst die Daten: Scheitert ein Schritt, besteht das Konto noch und der Nutzer kann es wiederholen.
  for (const table of ["sheets", "dm_state"]) {
    const { error: rowsError } = await supabase.from(table).delete().eq("user_id", id);
    if (rowsError) {
      console.error(table, rowsError.message);
      return jsonResponse({ error: "data_failed" }, 500);
    }
  }
  const { error: userError } = await supabase.auth.admin.deleteUser(id);
  if (userError) {
    console.error("deleteUser", userError.message);
    return jsonResponse({ error: "user_failed" }, 500);
  }
  return jsonResponse({ deleted: true });
});
