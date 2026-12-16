const fs=require("fs"),assert=require("node:assert/strict");
const data=require("../src/lib/collection.json");
for(const w of data){
  const html=fs.readFileSync("out/work/"+w.slug+"/index.html","utf8");
  assert.ok(html.includes("ex-notes")&&html.includes(w.views[0])&&html.includes("og:image"),w.slug);
  for(const d of w.docs)assert.ok(html.includes(d),d);
}
const files=fs.readdirSync("public",{recursive:true}).filter(f=>fs.statSync("public/"+f).isFile());
for(const f of files)assert.ok(fs.readFileSync("public/"+f).equals(fs.readFileSync("out/"+f)),f);
console.log(data.length,"work pages and",files.length,"exported files match.");
