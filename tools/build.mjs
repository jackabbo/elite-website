// source/ → dist/ (what GitHub serves).
//   BASE  folder the site lives in: "/elite-website" at the test address, "" on the real address.
//   LIVE=1  the real site. Without it: a test copy, hidden from Google and not counted in Google Analytics/Ads.
import { readdir, readFile, writeFile, mkdir, rm, copyFile } from "node:fs/promises";
import { dirname, join } from "node:path";
const BASE = process.env.BASE ?? "", LIVE = process.env.LIVE === "1";
const FORM_KEY = process.env.FORM_KEY ?? ""; // Web3Forms access key for the quote/contact forms; empty = not connected yet
if (LIVE && !FORM_KEY) throw new Error("The quote and contact forms aren't connected (FORM_KEY): not building the real site.");
const walk = async (d) => (await Promise.all((await readdir(d, { withFileTypes: true })).map((e) => (e.isDirectory() ? walk(join(d, e.name)) : join(d, e.name))))).flat();
const forms = (await readFile("tools/forms.js", "utf8")).replace("%FORM_KEY%", FORM_KEY).replace("%BASE%", BASE);
await rm("dist", { recursive: true, force: true }); let n = 0;
for (const f of await walk("source")) {
  const out = join("dist", f.slice(7)); await mkdir(dirname(out), { recursive: true });
  if (!/\.(html|css)$/.test(f)) { await copyFile(f, out); continue; }
  let t = (await readFile(f, "utf8")).replaceAll("%BASE%", BASE);
  if (f.endsWith(".html")) {
    n++;
    if (/class="[^"]*wpforms-form/.test(t)) t = t.replace("</head>", `<script>${forms}</script></head>`);
    if (!LIVE) t = t.replace(/<meta[^>]+name=["']robots["'][^>]*>/g, "").replace(/<head([^>]*)>/, '<head$1><meta name="robots" content="noindex, nofollow">')
      .replace(/<script[^>]*src=["'][^"']*(?:googletagmanager|google-analytics|doubleclick)[^>]*><\/script>/g, "")
      .replace(/<script(?![^>]*ld\+json)[^>]*>(?:(?!<\/script>)[\s\S])*?(?:gtag\(|GTM-)[\s\S]*?<\/script>/g, "")
      // Google's spam check only accepts the real web address; on the test address it shows an error badge.
      .replace(/<script[^>]*src=["'][^"']*recaptcha[^>]*><\/script>/g, "").replace(/<script(?![^>]*src)[^>]*>(?:(?!<\/script>)[\s\S])*?grecaptcha[\s\S]*?<\/script>/g, "").replace(/<noscript><iframe[^>]*googletagmanager[\s\S]*?<\/noscript>/g, "");
  }
  await writeFile(out, t);
}
for (const [from, to] of Object.entries(JSON.parse(await readFile("tools/redirects.json", "utf8")))) {
  const url = BASE + new URL(to).pathname, d = join("dist", from); await mkdir(d, { recursive: true });
  await writeFile(join(d, "index.html"), `<!doctype html><meta charset="utf-8"><title>Moved</title><link rel="canonical" href="${to}"><meta http-equiv="refresh" content="0;url=${url}"><a href="${url}">This page has moved</a>`);
}
await writeFile("dist/.nojekyll", "");
console.log(`${n} pages built`, { BASE, LIVE, forms: FORM_KEY ? "connected" : "NOT connected" });
