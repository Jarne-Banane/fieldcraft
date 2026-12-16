const data=JSON.parse(document.getElementById("snapshot").textContent);
if(typeof document!=="undefined")document.getElementById("snapshot")?.remove();
// Decode images and models only when requested. Keep one object URL per asset.
export const files=new Proxy(Object.create(null),{
  get(cache,path){
    if(cache[path])return cache[path];
    if(!Object.hasOwn(data.assets,path))return undefined;
    const [mime,payload]=data.assets[path];
    const binary=atob(payload),bytes=new Uint8Array(binary.length);
    for(let i=0;i<bytes.length;i++)bytes[i]=binary.charCodeAt(i);
    return cache[path]=URL.createObjectURL(new Blob([bytes],{type:mime}));
  }
});
globalThis.__fieldcraftFiles=files;
for(const entry of [...data.cards,...data.models,...data.pods]){
  for(const k of ["glbUrl","modelUrl"])if(entry[k])entry[k]=files[entry[k].split("?")[0]];
}
export const loadProjectCardSummaries=()=>data.cards;
export const loadProject=slug=>data.models.find(p=>p.meta.slug===slug);
export const loadUtilityPods=()=>data.pods;
export const loadRegionsData=()=>data.regions;
export const loadWestTexasYards=()=>data.yards;
export const loadCieloVistaVarianceCsv=()=>data.ledger;
export const loadConnectionDetails=()=>data.details;
export const loadLeaderboardData=()=>data.ranking;
export const loadRootMarkdown=name=>data.docs[name];
