// Vendors the two third-party runtime libraries into lib/, after `npm install`.
// They are build-time copies, not npm runtime dependencies: the shipped extension
// only ever reads the plain JS/CSS files already inside lib/, never node_modules.
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, "..");

const copies = [
  ["node_modules/axe-core/axe.min.js", "lib/axe.min.js"],
  ["node_modules/jspdf/dist/jspdf.umd.min.js", "lib/jspdf.umd.min.js"],
];

for (const [from, to] of copies) {
  const src = path.join(root, from);
  const dest = path.join(root, to);
  if (!fs.existsSync(src)) {
    console.error(`Missing ${from}. Run "npm install" first.`);
    process.exit(1);
  }
  fs.copyFileSync(src, dest);
  console.log(`Copied ${from} -> ${to}`);
}

console.log('Done. Run "npm run icons" next to generate icons/*.png, then load the project folder as an unpacked extension.');
