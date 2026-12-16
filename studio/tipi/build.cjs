const fs=require("node:fs"),path=require("node:path"),wp=require("next/dist/compiled/webpack/webpack");wp.init();
const out=path.resolve(".next/teepee"),dest=path.resolve('public/tipi')
const compiler=wp.webpack({mode:"production",target:"web",entry:path.resolve(__dirname,"app.mjs"),devtool:false,performance:{hints:false},
 output:{path:out,filename:"model.js",publicPath:""},
 optimization:{minimize:false,splitChunks:false}})
compiler.run((err,res)=>{
 if(err)throw err
 if(res.hasErrors())throw Error(res.toString({all:false,errors:true}))
 const js=fs.readFileSync(out+"/model.js","utf8")
 let html=fs.readFileSync(__dirname+"/layout.html","utf8")
 for(const k of ["hero","peak"])html=html.replace("@"+k+"@","data:image/webp;base64,"+fs.readFileSync(dest+"/"+k+".webp").toString('base64'))
 html=html.replace("@script@",()=>js.replace(/<\/script/gi,"<\\/script"))
 new (require('node:vm').Script)(html.split('<script>')[1].split('</script>')[0])
 fs.writeFileSync(dest+"/Terlingua.html",html)
 console.log('Self contained viewer',html.length)
 compiler.close(()=>{})
})
