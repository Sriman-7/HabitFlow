import { createClient } from "npm:@supabase/supabase-js@2";
import * as push from "npm:web-push@4.0.0";
import { due, trusted } from "./due.mjs";
const env = (key: string) => Deno.env.get(key)!;
Deno.serve(async (req) => {
  const token = req.headers.get("x-flow-tick");
  if (!token || req.method !== "POST")
    return new Response("Unauthorized", { status: 401 });
  const db = createClient(
    env("SUPABASE_URL"),
    env("SUPABASE_SERVICE_ROLE_KEY"),
  );
  const auth = await db
    .from("flow_ticks")
    .delete()
    .eq("id", token)
    .gt("created", new Date(Date.now() - 120000).toISOString())
    .select("id")
    .single();
  if (!auth.data) return new Response("Unauthorized", { status: 401 });
  let { data: key, error: err } = await db
    .from("flow_signing")
    .select("*")
    .maybeSingle();
  if (err) throw err;
  if (!key) {
    const pair = push.generateVAPIDKeys();
    key = { id: 1, public_key: pair.publicKey, private_key: pair.privateKey };
    await db.from("flow_signing").insert(key).throwOnError();
  }
  const vapidDetails = {
    subject: (Deno.env.get("HABITFLOW_ORIGIN") || "https://example.invalid"),
    publicKey: key.public_key,
    privateKey: key.private_key,
  };
  let sent = 0,
    failed = 0,
    after = "";
  for (;;) {
    const { data, error } = await db
      .from("flow_devices")
      .select("endpoint,keys,flow_state(data)")
      .gt("endpoint", after)
      .order("endpoint")
      .limit(20);
    if (error) return new Response("Database error", { status: 500 });
    if (!data.length) break;
    after = data.at(-1)!.endpoint;
    await Promise.all(
      data.map(async (device: any) => {
        const { endpoint, keys } = device;
        try {
          if (!trusted(endpoint)) return;
          for (const slot of due(device.flow_state.data)) {
            const { error } = await db
              .from("flow_sent")
              .insert({ endpoint, slot });
            if (error?.code === "23505") continue;
            if (error) throw error;
            try {
              const details = push.generateRequestDetails(
                { endpoint, keys },
                JSON.stringify({ slot }),
                { TTL: 600, vapidDetails },
              );
              const res = await fetch(endpoint, {
                method: "POST",
                headers: details.headers,
                body: details.body,
                redirect: "error",
                signal: AbortSignal.timeout(6000),
              });
              if ([404, 410].includes(res.status)) {
                await db.from("flow_devices").delete().eq("endpoint", endpoint);
                return;
              }
              if (!res.ok) throw Error();
              sent++;
            } catch {
              await db
                .from("flow_sent")
                .delete()
                .eq("endpoint", endpoint)
                .eq("slot", slot);
              failed++;
            }
          }
        } catch {
          failed++;
        }
      }),
    );
  }
  return Response.json({ sent, failed }, { status: failed ? 502 : 200 });
});
