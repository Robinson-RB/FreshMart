const fs = require("fs");
const path = require("path");

const dist = path.join(__dirname, "..", "dist");
fs.rmSync(dist, { recursive: true, force: true });
fs.mkdirSync(dist, { recursive: true });
for (const file of ["package.json", "package-lock.json"]) {
  if (fs.existsSync(path.join(__dirname, "..", file))) {
    fs.copyFileSync(path.join(__dirname, "..", file), path.join(dist, file));
  }
}
fs.cpSync(path.join(__dirname, "..", "src"), path.join(dist, "src"), { recursive: true });
fs.cpSync(path.join(__dirname, "..", "public"), path.join(dist, "public"), { recursive: true });
fs.cpSync(path.join(__dirname, "..", "db"), path.join(dist, "db"), { recursive: true });
console.log("FreshMart build created in dist/");
