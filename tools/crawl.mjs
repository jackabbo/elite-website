// Saves a copy of the live website (pages + files) into raw/. Only reads the site. Safe to run again: skips what it has.
import { mkdir, writeFile, readFile, access } from "node:fs/promises";
import { dirname, join } from "node:path";
const HOST = "eliteparkingsolutions.com", ORIGIN = `https://${HOST}`;
const have = (p) => access(p).then(() => true, () => false);
const seen = new Set(), queue = [], failed = [], redirects = {}; let bytes = 0, files = 0, pages = 0;
const SKIP = /\/(wp-json|wp-admin|feed|xmlrpc\.php|wp-login\.php|cdn-cgi|comments)(\/|$)|\/wp-content\/.*\.php/;
function add(raw, from) {
  let u; try { u = new URL(raw.replace(/&amp;|&#038;/g, "&").replace(/\\\//g, "/").trim(), from); } catch { return; }
  if (u.host.replace(/^www\./, "") !== HOST || !/^https?:$/.test(u.protocol)) return;
  if (SKIP.test(u.pathname) || /[<>"'{}|\\^`\s]|%7B/i.test(u.pathname)) return;
  const isFile = /\.[a-z0-9]{2,5}$/i.test(u.pathname);
  if (!isFile && u.search) return;                    // ?p=123, ?replytocom…
  const key = u.pathname + (isFile || u.pathname.endsWith("/") ? "" : "/");
  if (!seen.has(key)) { seen.add(key); queue.push(key); }
}
const pathFor = (key) => join("raw", decodeURIComponent(key), key.endsWith("/") ? "index.html" : "");
async function one(key) {
  const out = pathFor(key); let body, type;
  if (await have(out)) { body = await readFile(out); type = key.endsWith("/") ? "text/html" : key; }
  else {
    let r; for (let i = 0; i < 3; i++) { try { r = await fetch(ORIGIN + key, { signal: AbortSignal.timeout(30000) }); if (r.status !== 429 && r.status < 500) break; } catch (e) { r = { ok: false, status: String(e.message) }; } await new Promise((s) => setTimeout(s, 1500 * (i + 1))); }
    if (!r.ok) return failed.push([r.status, key]);
    const end = new URL(r.url);
    if (r.redirected && end.pathname !== key) { redirects[key] = r.url; add(r.url, ORIGIN); return; }
    type = r.headers.get("content-type") ?? ""; body = Buffer.from(await r.arrayBuffer());
    await mkdir(dirname(out), { recursive: true }); await writeFile(out, body);
  }
  bytes += body.length; files++; if (key.endsWith("/")) pages++;
  if (!/html|css|javascript|xml|\.(css|js|xml|xsl)$/.test(type)) return;
  const t = body.toString("utf8"), base = ORIGIN + key;
  if (/xml/.test(type)) { for (const m of t.matchAll(/<(?:image:)?loc>(.*?)<\/(?:image:)?loc>/g)) add(m[1], base); return; }
  for (const m of t.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/g)) if (!m[1].startsWith("data:")) add(m[1], base);
  if (/html/.test(type)) {
    for (const m of t.matchAll(/\s(?:href|src|data-src|data-lazy-src|poster|content)=["']([^"']+)["']/g)) if (/^(https?:|\/|\.)/.test(m[1])) add(m[1], base);
    for (const m of t.matchAll(/\s(?:srcset|data-srcset|imagesrcset)=["']([^"']+)["']/g)) for (const s of m[1].split(",")) add(s.trim().split(/\s+/)[0], base);
    for (const m of t.matchAll(/https?:\\?\/\\?\/(?:www\.)?eliteparkingsolutions\.com[^"'\s<>)&,]*\.(?:jpe?g|png|webp|gif|svg|mp4|webm|woff2?|css|js|pdf)/gi)) add(m[0], base);
  }
}
add("/", ORIGIN); add("/sitemap_index.xml", ORIGIN);
let active = 0; const t0 = Date.now(), LIMIT = Number(process.argv[2] ?? 540) * 1000;
await new Promise((done) => { const next = () => { if (!active && (!queue.length || Date.now() - t0 > LIMIT)) return done(); while (active < 6 && queue.length && Date.now() - t0 < LIMIT) { active++; one(queue.shift()).catch((e) => failed.push([e.message])).finally(() => { active--; next(); }); } }; next(); });
await writeFile("tools/redirects.json", JSON.stringify(redirects, null, 1));
console.log({ pages, files, MB: +(bytes / 1e6).toFixed(1), leftInQueue: queue.length, redirects: Object.keys(redirects).length, failed: failed.length, secs: Math.round((Date.now() - t0) / 1000) }); console.log(failed.slice(0, 25));
