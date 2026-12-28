// Every link, picture and file our pages point to must exist in dist/.
import { readdir, readFile, access } from "node:fs/promises"; import { join } from "node:path";
const BASE = process.env.BASE ?? ""; const ok = new Map(), miss = new Map();
const walk = async (d) => (await Promise.all((await readdir(d, { withFileTypes: true })).map((e) => (e.isDirectory() ? walk(join(d, e.name)) : join(d, e.name))))).flat();
const has = async (p) => { if (!ok.has(p)) ok.set(p, await access(p).then(() => true, () => false)); return ok.get(p); };
let n = 0;
for (const f of (await walk("dist")).filter((x) => /\.(html|css)$/.test(x))) {
  const t = await readFile(f, "utf8"); const url = "http://x" + BASE + f.slice(4).replace(/index\.html$/, ""); const refs = [];
  if (f.endsWith(".html")) { for (const m of t.matchAll(/\s(?:href|src|poster|data-src)=["']([^"'#][^"']*)["']/g)) refs.push(m[1]); for (const m of t.matchAll(/\ssrcset=["']([^"']+)["']/g)) for (const s of m[1].split(",")) refs.push(s.trim().split(/\s+/)[0]); }
  for (const m of t.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/g)) refs.push(m[1]);
  for (const r of refs) { if (/^(data:|https?:|\/\/|tel:|mailto:|javascript:|#|&#|%23)/i.test(r)) continue; let u; try { u = new URL(r.replace(/&amp;|&#038;/g, "&"), url); } catch { continue; } n++;
    let p = decodeURIComponent(u.pathname); p = p.startsWith(BASE) ? "dist" + p.slice(BASE.length) : "OUTSIDE" + p; if (p.endsWith("/")) p += "index.html"; if (!(await has(p))) miss.set(p, [...(miss.get(p) ?? []), f]); }
}
console.log(`${n} links checked, ${miss.size} missing`); for (const [p, fs] of [...miss].slice(0, 25)) console.log(" ", p, "←", fs.length, "page(s), e.g.", fs[0]); process.exit(miss.size ? 1 : 0);
