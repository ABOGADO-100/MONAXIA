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
    const rawLimit = Number(new URL(req.url).searchParams.get("limit") || 100);
    const limit = Math.max(1, Math.min(100, Math.floor(rawLimit)));
    const requestedName = cleanName(new URL(req.url).searchParams.get("name") || "");
    const { data, error } = await supabase
      .from("monaxia_leaderboard")
      .select("id,name,wave,created_at")
      .eq("mode", "endless")
      .order("wave", { ascending: false })
      .order("created_at", { ascending: true });
    if (error) return json({error:"DATABASE_ERROR"},500);

    const bestByName = new Map<string, {id:number,name:string,wave:number,created_at:string}>();
    for (const row of data ?? []) {
      const key = String(row.name || "").trim().toLocaleLowerCase();
      const previous = bestByName.get(key);
      if (!previous || Number(row.wave) > Number(previous.wave) ||
          (Number(row.wave) === Number(previous.wave) && String(row.created_at) < String(previous.created_at))) {
        bestByName.set(key,row);
      }
    }
    const unique = [...bestByName.values()]
      .sort((a,b)=>Number(b.wave)-Number(a.wave)||String(a.created_at).localeCompare(String(b.created_at)));
    const scores = unique.slice(0,limit).map(({name,wave})=>({name,wave}));
    const rankIndex = unique.findIndex(row=>String(row.name||"").trim().toLocaleLowerCase()===requestedName.toLocaleLowerCase());
    return json({scores,rank:rankIndex>=0?rankIndex+1:null});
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
