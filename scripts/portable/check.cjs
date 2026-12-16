// Static integrity checks. This does not require a browser or execute the application.
const fs=require("node:fs"),assert=require("node:assert/strict"),vm=require("node:vm");
const html=fs.readFileSync(process.argv[2]||"Fieldcraft.html","utf8");
const start='<script id="snapshot" type="application/json">';
const sep="</script><script>";
assert.ok(html.includes(start)&&html.includes(sep));
const data=JSON.parse(html.slice(html.indexOf(start)+start.length,html.indexOf(sep)));
const script=html.slice(html.indexOf(sep)+sep.length,html.lastIndexOf("</script>"));
assert.ok(!/<\/script/i.test(script));
new vm.Script(script);
const raw=fs.readdirSync("public",{recursive:true}).filter(p=>fs.statSync("public/"+p).isFile());
for(const f of raw){
  const entry=data.assets["/"+f.replaceAll("\\","/")];
  assert.ok(entry,f);
  assert.ok(fs.readFileSync("public/"+f).equals(entry[0]==="application/gzip"?require("node:zlib").gunzipSync(Buffer.from(entry[1],"base64")):Buffer.from(entry[1],"base64")),f);
}
assert.equal(data.models.length,data.cards.length);
for(const entry of [...data.models,...data.pods,...data.cards]){
  const href=entry.glbUrl||entry.modelUrl;
  assert.ok(data.assets[href.split("?")[0]],href);
}
console.log("Embedded script compiles.",raw.length,"source assets match byte-for-byte.");
