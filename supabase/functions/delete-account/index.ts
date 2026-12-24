// Deletes the account of the person who calls it, with everything they saved.
import { createClient } from "npm:@supabase/supabase-js@2.121.0";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
};
const reply = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

Deno.serve(async (request: Request) => {
  if (request.method === "OPTIONS") return new Response(null, { headers: cors });
  if (request.method !== "POST") return reply(405, { error: "method" });

  const secret = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS")!).default;
  const admin = createClient(Deno.env.get("SUPABASE_URL")!, secret, { auth: { persistSession: false } });

  // Whose account it is comes from the signed token, never from the request's body.
  const token = request.headers.get("Authorization")?.replace(/^Bearer /, "") ?? "";
  const { data, error } = await admin.auth.getUser(token);
  if (error || !data.user) return reply(401, { error: "signed-out" });
  const { id } = data.user;

  const { data: files } = await admin.storage.from("avatars").list(id);
  if (files?.length) await admin.storage.from("avatars").remove(files.map((f) => `${id}/${f.name}`));

  const { error: failed } = await admin.auth.admin.deleteUser(id);
  return failed ? reply(500, { error: "failed" }) : reply(200, { ok: true });
});
