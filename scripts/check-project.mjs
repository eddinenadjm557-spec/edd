import { existsSync, readFileSync, readdirSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { resolve, join } from "node:path";

const root = process.cwd();
const failures = [];
const required = [
  "index.html",
  "styles.css",
  "src/main.js",
  "src/expansion.css",
  "src/expansion.js",
  "src/world-systems.js",
  "src/modern-systems.js",
  "src/mega-world.js"
];

for (const file of required) {
  if (!existsSync(resolve(root, file))) failures.push("Missing required file: " + file);
}
if (failures.length) {
  console.error(failures.join("\n"));
  process.exit(1);
}

const html = readFileSync(resolve(root, "index.html"), "utf8");
const localRefs = [...html.matchAll(/(?:src|href)="(\.\/[^"]+)"/g)].map(match => match[1]);
for (const attr of localRefs) {
  const path = attr.replace(/^\.\//, "").split(/[?#]/)[0];
  if (!existsSync(resolve(root, path))) failures.push("Referenced local asset is missing: " + path);
}

const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]);
const duplicateIds = ids.filter((id, index) => ids.indexOf(id) !== index);
if (duplicateIds.length) failures.push("Duplicate HTML id(s): " + [...new Set(duplicateIds)].join(", "));

const sourceFiles = readdirSync(resolve(root, "src"))
  .filter(file => file.endsWith(".js") || file.endsWith(".mjs"))
  .map(file => join("src", file));
for (const file of sourceFiles) {
  const result = spawnSync(process.execPath, ["--check", file], { cwd: root, encoding: "utf8" });
  if (result.status !== 0) failures.push("JavaScript syntax error in " + file + ":\n" + (result.stderr || result.stdout));
}

const expansion = readFileSync(resolve(root, "src/expansion.js"), "utf8");
const provinceBlock = expansion.match(/provinces:\s*\[([\s\S]*?)\],\s*provinceProjects/);
if (!provinceBlock) failures.push("Could not locate the Algerian provinces dataset.");
else {
  const provinces = [...provinceBlock[1].matchAll(/"([^"]+)"/g)].map(match => match[1]);
  if (provinces.length !== 58) failures.push("Expected 58 Algerian wilayas; found " + provinces.length);
  if (new Set(provinces).size !== provinces.length) failures.push("Duplicate Algerian wilaya names detected.");
}

const world = readFileSync(resolve(root, "src/world-systems.js"), "utf8");
const countryBlock = world.match(/const countries=\[([\s\S]*?)\];/);
if (!countryBlock) failures.push("Could not locate the world country roster.");
else {
  const countryRows = [...countryBlock[1].matchAll(/\["[a-z]{2}"/g)];
  if (countryRows.length < 150) failures.push("World country roster looks incomplete: " + countryRows.length + " entries.");
}

if (failures.length) {
  console.error("SOVARION project checks failed:\n" + failures.join("\n"));
  process.exit(1);
}
console.log("SOVARION checks passed: required files, local references, unique HTML IDs, JavaScript syntax, 58 wilayas and world roster.");
