// Exercise every portable route with React's server renderer and the embedded data.
// No browser, canvas, network, or external service is required.
const fs=require("node:fs"),assert=require("node:assert/strict"),path=require("node:path");
const html=fs.readFileSync(process.argv[2]||"Fieldcraft.html","utf8");
const data=JSON.parse(html.split('<script id="snapshot" type="application/json">')[1].split("</script>")[0]);
const stage=path.resolve(".next/portable");
const original=fs.readFileSync(path.resolve("scripts/portable/app.tsx"),"utf8");
const entry=path.join(stage,"server-test.tsx");
const snapshot=path.join(stage,"data.mjs");
const pkg=require("next/dist/compiled/webpack/webpack");pkg.init();
const pack=pkg.webpack;
const local=name=>path.join(__dirname,name);
fs.writeFileSync(snapshot,fs.readFileSync(local("snapshot.js"),"utf8").replace(/const data=.+/,"const data=globalThis.testData;"));
fs.writeFileSync(entry,original.split('createRoot(document.getElementById')[0].replace('"./snapshot.js"','"@/lib/platformData"')+`
import {renderToStaticMarkup} from "react-dom/server";
export function markup(){return renderToStaticMarkup(<App/>);}
export const paths=Object.keys(routes);
`);
const compiler=pack({target:"node",mode:"production",entry,devtool:false,output:{path:stage,filename:"test-render.js",library:{type:"commonjs2"}},
 resolve:{extensions:[".js",".ts",".tsx",".mjs",".json"],alias:{"@/lib/projects$":snapshot,"@/lib/platformData$":snapshot,"./snapshot.js$":snapshot,
 "next/navigation$":local("navigation.js"),"next/dynamic$":local("dynamic.tsx"),"next/link$":local("link.tsx"),
 "portable/jsx-runtime$":local("runtime.js"),"portable$":require.resolve("react"),"@":path.resolve("src")}},
 module:{rules:[{test:/\.tsx?$/,exclude:/node_modules/,use:local("loader.cjs")}]},
 plugins:[new pack.optimize.LimitChunkCountPlugin({maxChunks:1})],optimization:{minimize:false,splitChunks:false}});
compiler.run((err,res)=>{
  if(err)throw err;
  if(res.hasErrors())throw Error(res.toString({all:false,errors:true}));
  globalThis.testData=data;
  const {markup,paths}=require(path.join(stage,"test-render.js"));
  const works=require("../../src/lib/collection.json");
  const routes=[...paths,"/workshop/?tab=stock","/workshop/?tab=horse",...works.map(w=>"/work/"+w.slug+"/"),...data.cards.map(p=>"/projects/"+p.slug+"/")];
  for(const route of routes){
    globalThis.location={protocol:"file:",hash:"#"+route};
    const rendered=markup();
    assert.ok(rendered.includes("<main"),route);
    assert.ok(!rendered.includes("Return to catalog"),route);
    assert.ok(!rendered.includes('src="/projects/'),route);
    if(route==="/workshop/")assert.equal((rendered.match(/<article/g)||[]).length,15);
    if(route==="/workshop/?tab=stock")assert.equal((rendered.match(/<details/g)||[]).length,4);
    if(route==="/workshop/?tab=horse")assert.equal((rendered.match(/<details/g)||[]).length,142);
    if(route==="/"){
      assert.equal((rendered.match(/<article/g)||[]).length,24);
      assert.ok(rendered.includes("Crosswind"));
      assert.ok(rendered.includes('href="#/work/crosswind-xiv/'));
    }
    if(route==="/work/terlingua-20-glass-dormer-tipi/")assert.ok(rendered.includes('iframe')&&rendered.includes('src="blob:'),route);
    if(route.startsWith("/work/")){
      assert.ok(rendered.includes("ex-notes")&&!rendered.includes('src="/exhibit/'),route);
    }
    if(route==="/shelters/"){
      assert.equal((rendered.match(/<article/g)||[]).length,data.cards.length);
      assert.ok(rendered.includes('href="#/budget/'),route);
    }
  }
  console.log("Static React rendering passed for",routes.length,"portable routes.");
  compiler.close(()=>{});
});
