const fs = require("fs");
const path = require("path");

const env = fs.readFileSync(path.join(process.cwd(), ".env"), "utf8");
function get(key) {
  const line = env.split(/\r?\n/).find((l) => l.startsWith(key + "="));
  if (!line) return null;
  let v = line.slice(key.length + 1).trim();
  if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
    v = v.slice(1, -1);
  }
  return v;
}

const token = get("BLOB_READ_WRITE_TOKEN");
console.log("token len:", token ? token.length : 0);
console.log("token prefix:", token ? token.slice(0, 22) : "(none)");

process.env.BLOB_READ_WRITE_TOKEN = token;

const { put, del, list } = require("@vercel/blob");

const png = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64"
);

(async () => {
  console.log("--- put ---");
  const blob = await put("media-probe/probe-" + Date.now() + ".png", png, {
    access: "public",
    addRandomSuffix: true,
    contentType: "image/png",
  });
  console.log("url:", blob.url);
  console.log("pathname:", blob.pathname);

  console.log("--- fetch public url ---");
  const res = await fetch(blob.url);
  const bytes = (await res.arrayBuffer()).byteLength;
  console.log("status:", res.status, "type:", res.headers.get("content-type"), "bytes:", bytes);

  console.log("--- list ---");
  const listed = await list({ prefix: "media-probe/", limit: 5 });
  console.log("blobs:", listed.blobs.length);

  console.log("--- del by url ---");
  await del(blob.url);
  const after = await fetch(blob.url);
  console.log("after delete status:", after.status);
})().catch((e) => {
  console.error("FAILED:", e && e.name, "|", e && e.message);
  process.exit(1);
});
