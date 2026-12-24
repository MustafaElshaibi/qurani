// Brings a freely licensed reciter photo from Wikimedia Commons into the site's own storage,
// together with its author, licence and source. Editors only.
import { createClient } from "npm:@supabase/supabase-js@2.121.0";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
};
const reply = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

const AGENT = { "User-Agent": "QuraniCatalog/1.0" };
const WIDTH = 500;
// Licences that allow reuse on any site. NC and ND ones are left out on purpose.
const FREE = /^(cc0|public domain|pd\b|cc by(-sa)? \d(\.\d)?( [a-z]{2,4})?$|copyrighted free use|attribution|godl-india)/i;
const TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

const plain = (html = "") =>
  html.replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/&#0?39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();

// Accepts a file name or the address of its page on Commons.
const fileName = (input: string) => {
  const last = decodeURIComponent(input.trim()).split("/").pop()!.split("?")[0];
  return `File:${last.replace(/^File:/i, "").replace(/_/g, " ")}`;
};

Deno.serve(async (request: Request) => {
  if (request.method === "OPTIONS") return new Response(null, { headers: cors });
  if (request.method !== "POST") return reply(405, { error: "method" });

  const url = Deno.env.get("SUPABASE_URL")!;
  const publishable = JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS")!).default;
  const Authorization = request.headers.get("Authorization") ?? "";
  // Works as the person who calls it, so the same policies that guard the tables guard this.
  const me = createClient(url, publishable, { global: { headers: { Authorization } }, auth: { persistSession: false } });
  const { data: who } = await me.auth.getUser(Authorization.replace(/^Bearer /, ""));
  if (!who?.user) return reply(401, { error: "signed-out" });
  const { data: roles } = await me.from("user_roles").select("role").eq("user_id", who.user.id);
  if (!roles?.length) return reply(403, { error: "not-allowed" });

  const { reciter, file, focus } = await request.json().catch(() => ({}));
  if (!Number.isInteger(reciter) || typeof file !== "string" || !file.trim()) return reply(400, { error: "input" });

  const query = new URLSearchParams({
    action: "query", format: "json", formatversion: "2", prop: "imageinfo", titles: fileName(file),
    iiprop: "url|mime|extmetadata", iiurlwidth: String(WIDTH), iiextmetadatafilter: "LicenseShortName|LicenseUrl|Artist",
  });
  const answer = await fetch(`https://commons.wikimedia.org/w/api.php?${query}`, { headers: AGENT });
  if (!answer.ok) return reply(502, { error: "commons" });
  const info = (await answer.json()).query?.pages?.[0]?.imageinfo?.[0];
  if (!info) return reply(404, { error: "no-file" });

  const license = plain(info.extmetadata?.LicenseShortName?.value);
  if (!FREE.test(license)) return reply(422, { error: "license", license });

  const image = await fetch(info.thumburl ?? info.url, { headers: AGENT });
  const type = image.headers.get("content-type")?.split(";")[0] ?? "";
  if (!image.ok || !TYPES[type]) return reply(502, { error: "image" });

  // A new name for each version, so a browser never keeps showing the old photo.
  const path = `${reciter}/${Date.now()}.${TYPES[type]}`;
  const { data: before } = await me.from("reciter_profiles").select("photo_path").eq("reciter_id", reciter).maybeSingle();
  const { error: upload } = await me.storage.from("reciters").upload(path, await image.arrayBuffer(), { contentType: type, cacheControl: "31536000" });
  if (upload) return reply(500, { error: "upload" });

  const licenseUrl = info.extmetadata?.LicenseUrl?.value?.replace(/^http:/, "https:");
  const row = {
    reciter_id: reciter,
    photo_path: path,
    photo_author: plain(info.extmetadata?.Artist?.value).replace(/^(Unknown author\s*)+$/i, "Unknown author").slice(0, 200) || null,
    photo_license: license.slice(0, 60),
    photo_license_url: licenseUrl?.startsWith("https://") ? licenseUrl : null,
    photo_source: info.descriptionurl,
    updated_by: who.user.id,
    updated_at: new Date().toISOString(),
    ...(typeof focus === "string" ? { photo_focus: focus } : {}),
  };
  const { data: saved, error } = await me.from("reciter_profiles").upsert(row).select().single();
  if (error) {
    await me.storage.from("reciters").remove([path]);
    return reply(500, { error: "save" });
  }
  if (before?.photo_path) await me.storage.from("reciters").remove([before.photo_path]);
  return reply(200, saved);
});
