import { existsSync, readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { resolve } from "node:path";

const root = process.cwd();
const required = [
  "index.html",
  "styles.css",
  "src/main.js",
  "src/expansion.js",
  "src/world-systems.js",
  "src/modern-systems.js"
];
const failures = [];
for (const file of required) {
  if (!existsSync(resolve(root, file))) failures.push("Missing required file: " + file);
}
if (failures.length) {
  console.error(failures.join("\\n"));
  process.exit(1);
}

const html = readFileSync(resolve(root, "index.html"), "utf8");
for (const attr of ["./styles.css", "./src/expansion.css", "./src/main.js", "./src/expansion.js", "./src/world-systems.js", "./src/modern-systems.js"]) {
  const path = attr.replace(/^\.\//, "");
  if (!html.includes(attr)) failures.push("index.html does not reference " + attr);
  if (!existsSync(resolve(root, path))) failures.push("Referenced asset is missing: " + path);
}

const jsFiles = required.filter(file => file.endsWith(".js"));
for (const file of jsFiles) {
  const result = spawnSync(process.execPath, ["--check", file], { cwd: root, encoding: "utf8" });
  if (result.status !== 0) failures.push("JavaScript syntax error in " + file + ":\\n" + (result.stderr || result.stdout));
}
if (failures.length) {
  console.error("SOVARION project checks failed:\\n" + failures.join("\\n"));
  process.exit(1);
}
console.log("SOVARION checks passed: required files, local asset references, and JavaScript syntax.");
