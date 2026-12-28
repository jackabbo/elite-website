// Files Elementor loads only while the page is in use. Tries every name mentioned in its scripts; keeps those that exist.
import { readFile, writeFile, mkdir, access } from "node:fs/promises"; import { dirname, join } from "node:path";
const P = "/wp-content/plugins/", H = "https://eliteparkingsolutions.com"; const js = {};
for (const f of ["elementor/assets/js/frontend.min.js", "elementor/assets/js/frontend-modules.min.js", "elementor-pro/assets/js/frontend.min.js", "elementor-pro/assets/js/elements-handlers.min.js"]) js[f] = await readFile("raw" + P + f, "utf8").catch(() => "");
const all = Object.values(js).join("\n"), names = new Set([...all.matchAll(/["'`]([a-z][a-z0-9]*(?:-[a-z0-9]+)*)["'`]/g)].map((m) => m[1]).filter((n) => n.length > 2 && n.length < 45));
const want = new Set([P + "elementor/assets/lib/dialog/dialog.min.js", "/wp-content/uploads/elementor/css/post-848.css"]);
for (const m of all.matchAll(/lib\/[\w./-]+?\.(?:js|css)/g)) want.add(P + "elementor/assets/" + m[0]);
// only names that sit next to a loader call, to keep requests few
const near = new Set(); for (const m of all.matchAll(/(?:import|[Cc]hunk|rl|load\w*)[^;]{0,80}?["'`]([a-z][a-z0-9-]{2,44})["'`]/g)) near.add(m[1]);
for (const n of near) if (names.has(n)) want.add(P + `elementor/assets/js/chunks/${n}.min.js`);
console.log("trying", want.size); const got = [], no = []; const list = [...want];
await Promise.all(Array.from({ length: 4 }, async () => { while (list.length) { const u = list.shift(), out = join("raw", u); if (await access(out).then(() => 1, () => 0)) continue;
  const r = await fetch(H + u, { signal: AbortSignal.timeout(20000) }).catch(() => ({})); if (!r.ok || /html/.test(r.headers.get("content-type"))) { no.push(u.split("/").pop()); continue; } await mkdir(dirname(out), { recursive: true }); await writeFile(out, Buffer.from(await r.arrayBuffer())); got.push(u.split("/").pop()); } }));
console.log("saved", got.join(" ")); console.log("not there", no.length, no.slice(0, 40).join(" "));
