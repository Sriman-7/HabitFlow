import { createClient } from "@supabase/supabase-js";
import { merge } from "./merge";
import { fresh } from "./model";
export const recovering =
  new URLSearchParams(location.hash.slice(1)).get("type") === "recovery";
const handles = true;
export let cloudUsername = "";
const env = import.meta.env;
export const cloud =
  env.VITE_SUPABASE_URL && env.VITE_SUPABASE_PUBLISHABLE_KEY
    ? createClient(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_PUBLISHABLE_KEY)
    : null;
let owner = "";
export async function login(
  id: string,
  password: string,
  register: boolean,
  username = "",
) {
  if (!register && !id.includes("@")) {
    const { data, error } = await cloud!.functions.invoke("username-login", {
      body: { username: id, password },
    });
    if (error && error.context?.status !== 400) throw Error("Unavailable");
    if (error || !data?.access_token) throw Error("Invalid credentials");
    const session = await cloud!.auth.setSession(data);
    if (session.error) throw session.error;
    location.reload();
    return;
  }
  const args = { email: id, password };
  const result = register
    ? await cloud!.auth.signUp({
        ...args,
        options: { emailRedirectTo: location.origin, data: { username } },
      })
    : await cloud!.auth.signInWithPassword(args);
  if (result.error) throw result.error;
  if (!result.data.session) {
    alert("Check your email to confirm your account, then sign in.");
    return;
  }
  location.reload();
}
export async function readCloud(after = -1) {
  const { data, error } = await cloud!
    .from("flow_state")
    .select("rev,data")
    .eq("owner", owner)
    .gt("rev", after)
    .maybeSingle();
  if (error) throw error;
  return data;
}
export async function bootCloud() {
  const {
    data: { session },
    error,
  } = await cloud!.auth.getSession();
  if (error) throw error;
  if (!session) return null;
  const { id, email } = session.user;
  owner = id;
  const names = handles
    ? await cloud!
        .from("flow_usernames")
        .select("username")
        .eq("owner", id)
        .maybeSingle()
    : { data: null };
  cloudUsername = names.data?.username || "";
  cloud!.auth.onAuthStateChange((event, s) => {
    if (event === "SIGNED_OUT" || (s && s.user.id !== owner)) location.reload();
  });
  let row = await readCloud();
  if (!row) {
    const { error } = await cloud!
      .from("flow_state")
      .insert({ owner, data: fresh(cloudUsername || email!.split("@")[0]) });
    if (error && error.code !== "23505") throw error;
    row = await readCloud();
  }
  return { id: email, rev: row!.rev, data: JSON.stringify(row!.data) };
}
export async function commit(base: any, mine: any, current: any, rev: number) {
  for (let i = 0; i < 4; i++) {
    const next = merge(base, mine, current);
    const { data, error } = await cloud!
      .from("flow_state")
      .update({ data: next, rev: rev + 1 })
      .eq("owner", owner)
      .eq("rev", rev)
      .select("rev")
      .maybeSingle();
    if (error) throw error;
    if (data) return { data: next, rev: data.rev };
    const row = await readCloud();
    if (!row) throw Error();
    current = row.data;
    rev = row.rev;
  }
  throw Error();
}
async function subscription() {
  const reg = await navigator.serviceWorker?.getRegistration();
  return reg?.pushManager?.getSubscription();
}
export async function enabled() {
  const sub = await subscription();
  if (!sub) return false;
  const { data, error } = await cloud!
    .from("flow_devices")
    .select("endpoint")
    .eq("owner", owner)
    .eq("endpoint", sub.endpoint)
    .maybeSingle();
  if (error) throw error;
  return !!data;
}
export async function pushToggle(enable: boolean) {
  if (!enable) {
    const sub = await subscription();
    if (!sub) return;
    const { error } = await cloud!
      .from("flow_devices")
      .delete()
      .eq("owner", owner)
      .eq("endpoint", sub.endpoint);
    if (error) throw error;
    await sub.unsubscribe();
    return;
  }
  if (!window.Notification || !window.PushManager || !navigator.serviceWorker)
    throw Error("Push is unavailable on this device or server.");
  if ((await Notification.requestPermission()) !== "granted")
    throw Error("Notification permission was denied.");
  await navigator.serviceWorker.register("/sw.js");
  const reg = await navigator.serviceWorker.ready;
  const sub = await reg.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: (
      await cloud!
        .from("flow_signing")
        .select("public_key")
        .single()
        .throwOnError()
    ).data!.public_key,
  });
  const { error } = await cloud!
    .from("flow_devices")
    .upsert({ owner, endpoint: sub.endpoint, keys: sub.toJSON().keys });
  if (error) {
    await sub.unsubscribe();
    throw error;
  }
}
export async function logout() {
  await pushToggle(false);
  const { error } = await cloud!.auth.signOut({ scope: "local" });
  if (error) throw error;
}
