import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "content-type",
  "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
  "Content-Type": "application/json"
};

const supabase = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
);

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: cors });
}

function cleanName(value: unknown) {
  return String(value ?? "")
    .trim()
    .replace(/[<>]/g, "")
    .slice(0, 16) || "ANONYMOUS";
}

Deno.serve(async req => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });

  if (req.method === "GET") {
    const rawLimit = Number(new URL(req.url).searchParams.get("limit") || 20);
    const limit = Math.max(1, Math.min(100, Math.floor(rawLimit)));
    const { data, error } = await supabase
      .from("monaxia_leaderboard")
      .select("name,wave")
      .eq("mode", "endless")
      .order("wave", { ascending: false })
      .order("created_at", { ascending: true })
      .limit(limit);
    if (error) return json({error:"DATABASE_ERROR"},500);
    return json({scores:data ?? []});
  }

  if (req.method !== "POST") return json({error:"METHOD_NOT_ALLOWED"},405);

  let body: Record<string, unknown>;
  try { body = await req.json(); }
  catch { return json({error:"INVALID_JSON"},400); }

  const wave = Number(body.wave);
  if (!Number.isInteger(wave) || wave < 0 || wave > 1000000) {
    return json({error:"INVALID_WAVE"},400);
  }

  const mode = String(body.mode || "");
  if (mode !== "endless") return json({error:"ENDLESS_ONLY"},400);

  const row = {
    name: cleanName(body.name),
    wave,
    mode,
    build: String(body.build || "standard").slice(0, 32),
    version: String(body.version || "1").slice(0, 16)
  };

  const { error } = await supabase.from("monaxia_leaderboard").insert(row);
  if (error) return json({error:"DATABASE_ERROR"},500);

  return json({ok:true});
});
