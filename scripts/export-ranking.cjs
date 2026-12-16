const fs=require("fs"),rows=require("../src/lib/collection.json");
const families=require("../src/lib/families.json");
const family=w=>families.find(ids=>ids.includes(w.id))||[w.id];
const table=[["Predicted click rank","Creation","Category","Series","Stage","Description","Hook or note","3D model","Studio documents","Site path","Design family","Versions","Featured version","Review flag"],...rows.map(w=>[w.rank,w.t,w.kind,w.g,w.st,w.s,w.hook||w.n,w.model?"Yes":"No",w.docs.length,"/work/"+w.slug+"/",rows.find(x=>x.id===family(w)[0]).t,family(w).length,w.id===family(w)[0]?"Yes":"No",w.warning])];
fs.writeFileSync("public/click-ranking.csv","\ufeff"+table.map(row=>row.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(",")).join("\r\n")+"\r\n");
