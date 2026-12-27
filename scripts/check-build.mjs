// Last step of `npm run build`, so a deploy stops if the app isn't at the front or an old address leads nowhere.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const problems = [], read = (file) => (existsSync(file) ? readFileSync(file, "utf8") : (problems.push(`${file} is missing`), ""));
const html = read("dist/index.html"), src = /<script type="module"[^>]* src="([^"]+)"/.exec(html)?.[1];
if (!html.includes("<title>Capability Atlas</title>")) problems.push("dist/index.html has the wrong title");
if (!src || !read(join("dist", src)).includes("Weekly sales report")) problems.push("dist/index.html does not load the menu");
for (const old of ["first-version", "second-version"]) {
  const page = read(`dist/${old}/index.html`);
  if (!page.includes('location.replace("../"') || /type="module"/.test(page)) problems.push(`dist/${old}/ should only send people to the front page`);
}
if (problems.length) { console.error(`Wrong build:\n- ${problems.join("\n- ")}`); process.exit(1); }
console.log("Build checked: one app at the front, and the old addresses lead to it.");
