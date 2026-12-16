require("../use-typescript.cjs");
const fs=require("node:fs"),path=require("node:path");
const proj=require("../../src/lib/projects"),data=require("../../src/lib/platformData");
const wp=require("next/dist/compiled/webpack/webpack");wp.init();
const pack=wp.webpack,here=__dirname,stage=path.resolve(".next/portable");
const local=file=>path.join(here,file);
const alias={"portable$":require.resolve("react"),"@/lib/projects$":local("snapshot.js"),"@/lib/platformData$":local("snapshot.js"),
  "next/navigation$":local("navigation.js"),"next/dynamic$":local("dynamic.tsx"),"next/link$":local("link.tsx"),
  "portable/jsx-runtime$":local("runtime.js"),"@":path.resolve("src")};
const dest=path.resolve(process.argv[2]||"Fieldcraft.html");
const compiler=pack({mode:"production",target:"web",entry:local("app.tsx"),devtool:false,
  output:{path:stage,filename:"app.js",publicPath:""},performance:{hints:false},
  resolve:{extensions:[".js",".ts",".tsx",".mjs",".json"],alias},
  module:{rules:[{test:/\.tsx?$/,exclude:/node_modules/,use:local("loader.cjs")}]},
  plugins:[new pack.optimize.LimitChunkCountPlugin({maxChunks:1})],
  optimization:{minimize:false,splitChunks:false}});
compiler.run((err,result)=>{
  if(err)throw err;
  if(result.hasErrors())throw Error(result.toString({all:false,errors:true}));
  const js=fs.readFileSync(path.join(stage,"app.js"),"utf8");
  const css=fs.readdirSync("out/_next/static/css").filter(f=>f.endsWith(".css")).map(f=>fs.readFileSync("out/_next/static/css/"+f,"utf8")).join("\n");
  const assets={};
  const types={html:"text/html;charset=utf-8",webp:"image/webp",pdf:"application/pdf",glb:"model/gltf-binary",png:"image/png",jpg:"image/jpeg",svg:"image/svg+xml",csv:"text/csv",md:"text/plain",dxf:"application/dxf",json:"application/json"};
  for(const file of fs.readdirSync("public",{recursive:true})){
    const mime=types[file.split(".").pop()];
    if(mime){
      const bytes=fs.readFileSync(path.join("public",file)), compress=file.startsWith("exhibit")&&file.endsWith(".glb");
      assets["/"+file.replaceAll("\\","/")]=[compress?"application/gzip":mime,(compress?require("node:zlib").gzipSync(bytes,{level:9}):bytes).toString("base64")];
    }
  }
  const docs=Object.fromEntries(["AGENT_SPEC.md","PROJECTS_SPEC.md","BENCHMARK.md"].map(n=>[n,data.loadRootMarkdown(n)]));
  const snapshot={assets,docs,cards:proj.loadProjectCardSummaries(),models:proj.loadAllProjects(),pods:data.loadUtilityPods(),
    regions:data.loadRegionsData(),details:data.loadConnectionDetails(),ledger:data.loadCieloVistaVarianceCsv(),
    ranking:data.loadLeaderboardData(),yards:data.loadWestTexasYards()};
  const html='<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Fieldcraft · West Texas collection</title><style>'+css+'</style></head><body><div id="root">Opening Fieldcraft…</div><script id="snapshot" type="application/json">'+JSON.stringify(snapshot).replaceAll("<","\\u003c")+'</script><script>'+js.replace(/<\/script/gi,"<\\/script")+'</script></body></html>';
  fs.writeFileSync(dest,html);
  console.log("Wrote",dest,html.length);
  compiler.close(()=>{});
});
