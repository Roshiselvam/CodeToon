import fs from "node:fs";
import path from "node:path";

const root = path.resolve(process.cwd(), "..");
const targets = [path.join(root, "frontend", "src"), path.join(root, "frontend", "index.html"), path.join(root, "backend", "src")];
const patterns = [/ðŸ/u, /â€/u, /â†/u, /âœ/u, /Ã©/u, /Â /u, /ï¿½/u, /à®/u];
const hits = [];

function filesAt(target) {
  if (fs.statSync(target).isFile()) return [target];
  const result = [];
  for (const entry of fs.readdirSync(target, { withFileTypes: true })) {
    const full = path.join(target, entry.name);
    if (entry.isDirectory()) result.push(...filesAt(full));
    else result.push(full);
  }
  return result;
}

for (const target of targets) {
  for (const file of filesAt(target)) {
    const lines = fs.readFileSync(file, "utf8").split(/\r?\n/);
    lines.forEach((line, index) => {
      if (patterns.some((pattern) => pattern.test(line))) hits.push(`${path.relative(root, file)}:${index + 1}`);
    });
  }
}

if (hits.length) {
  console.error(`Mojibake found:\n${hits.join("\n")}`);
  process.exitCode = 1;
} else {
  console.log("Encoding check passed: no mojibake patterns found.");
}
