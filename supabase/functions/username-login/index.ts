import { createClient } from "npm:@supabase/supabase-js@2";
const headers = {
  "Access-Control-Allow-Origin": (Deno.env.get("HABITFLOW_ORIGIN") || "http://127.0.0.1:4173"),
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Cache-Control": "no-store",
};
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers });
  const fail = () =>
    Response.json({ error: "Invalid credentials" }, { status: 400, headers });
  if (req.method !== "POST") return fail();
  try {
    const { username, password } = await req.json();
    if (
      typeof username !== "string" ||
      username.length > 254 ||
      typeof password !== "string" ||
      !password ||
      password.length > 4096
    )
      return fail();
    const url = Deno.env.get("SUPABASE_URL")!,
      opts = { auth: { persistSession: false, autoRefreshToken: false } };
    const db = createClient(
      url,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
      opts,
    );
    const { data: id, error } = await db.rpc("flow_find_user", {
      candidate: username,
    });
    if (error) return fail();
    const email = id
      ? (await db.auth.admin.getUserById(id)).data.user?.email
      : undefined;
    const auth = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, opts);
    const {
      data: { session },
    } = await auth.auth.signInWithPassword({
      email: email || "unused-" + crypto.randomUUID() + "@example.invalid",
      password,
    });
    if (!id || !session || session.user.id !== id) return fail();
    return Response.json(
      {
        access_token: session.access_token,
        refresh_token: session.refresh_token,
      },
      { headers },
    );
  } catch {
    return fail();
  }
});
