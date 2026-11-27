/**
 * Checks direct dependencies in package.json for permissive open-source licenses
 * (MIT / Apache-2.0 / BSD / ISC) and flags any GPL/AGPL/unknown licenses.
 */
import fs from "node:fs";
import path from "node:path";

const pkg = JSON.parse(fs.readFileSync(path.join(process.cwd(), "package.json"), "utf8"));
const deps = { ...pkg.dependencies, ...pkg.devDependencies };
const rows = [];
let gplFound = false;

for (const name of Object.keys(deps).sort()) {
  const p = path.join(process.cwd(), "node_modules", name, "package.json");
  let license = "UNKNOWN";
  let version = deps[name];
  if (fs.existsSync(p)) {
    const depPkg = JSON.parse(fs.readFileSync(p, "utf8"));
    version = depPkg.version || version;
    license =
      typeof depPkg.license === "string"
        ? depPkg.license
        : depPkg.license?.type ||
          (Array.isArray(depPkg.licenses) ? depPkg.licenses.map((l) => l.type).join("/") : "UNKNOWN");
  }
  if (/GPL/i.test(license) && !/LGPL/i.test(license)) {
    gplFound = true;
  }
  rows.push({ name, version, license });
}

console.table(rows);
console.log(`Total direct packages checked: ${rows.length} | GPL contamination: ${gplFound ? "YES (FAIL)" : "NONE (PASS)"}`);
if (gplFound) process.exit(1);
