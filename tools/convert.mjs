// raw/ (exact copy of the WordPress site) → source/ (no WordPress parts; our own links written as %BASE%/...).
// Only needed when the site is copied again from WordPress.
import { readdir, readFile, writeFile, mkdir, rm, copyFile } from "node:fs/promises";
import { dirname, join } from "node:path";
const SITE = /https?:\/\/(?:www\.)?eliteparkingsolutions\.com(?=[\/"'?#\s)&<]|$)/g, ESC = /https?:\\\/\\\/(?:www\.)?eliteparkingsolutions\.com(?=\\\/|"|&)/g;
const walk = async (d) => (await Promise.all((await readdir(d, { withFileTypes: true })).map((e) => (e.isDirectory() ? walk(join(d, e.name)) : join(d, e.name))))).flat();
function html(t) {
  const keep = []; const stash = (re) => { t = t.replace(re, (m) => `\u0000${keep.push(m) - 1}\u0000`); };
  // WordPress plumbing that has nothing to talk to on a static site.
  t = t.replace(/<link[^>]+(?:rel=["'](?:https:\/\/api\.w\.org\/|EditURI|wlwmanifest|shortlink|alternate|pingback)["'])[^>]*>\s*/g, "")
    .replace(/<script[^>]*type=["']speculationrules["'][^>]*>[\s\S]*?<\/script>\s*/g, "")
    .replace(/<script[^>]*>(?:(?!<\/script>)[\s\S])*?cdn-cgi\/challenge-platform[\s\S]*?<\/script>\s*/g, "")
    .replace(/\sdata-token(?:-time)?="[^"]*"/g, "").replace(/<input[^>]+wpforms\[time_token\][^>]*>/g, "");
  // Addresses that must stay complete: canonical, sharing tags, Google's structured data.
  stash(/<link[^>]+rel=["']canonical["'][^>]*>/g); stash(/<meta[^>]+(?:property|name)=["'](?:og:|twitter:|article:)[^>]*>/g); stash(/<script[^>]*application\/ld\+json[^>]*>[\s\S]*?<\/script>/g);
  t = t.replace(SITE, "%BASE%").replace(ESC, "%BASE%").replace(/((?:href|src|action)=["'])\/(?!\/)/g, "$1%BASE%/").replace(/(href=["'])%BASE%(["'])/g, "$1%BASE%/$2");
  return t.replace(/\u0000(\d+)\u0000/g, (_, i) => keep[i]);
}
await rm("source", { recursive: true, force: true });
for (const f of await walk("raw")) {
  const out = join("source", f.slice(4)); await mkdir(dirname(out), { recursive: true });
  if (/\.html$/.test(f)) await writeFile(out, html(await readFile(f, "utf8")));
  else if (/\.css$/.test(f)) await writeFile(out, (await readFile(f, "utf8")).replace(SITE, "%BASE%"));
  else await copyFile(f, out);
}
await writeFile("source/404.html", html(await readFile("tools/404-raw.html", "utf8")));
