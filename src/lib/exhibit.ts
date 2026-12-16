import rows from "./collection.json";
export type Work=typeof rows[number];
export const collection:Work[]=rows;
export const workPath=(w:Work)=>"/work/"+w.slug+"/";
export const number=(v:number)=>String(v).padStart(2,"0");
export const worksBySlug=new Map(rows.map(w=>[w.slug,w]));
export const series=[...new Set([...rows].sort((a,b)=>a.id-b.id).map(w=>w.g))];
export const groups=["All","Sculptures","Shelters","Utilities","3D models","Shop files","Saved"];
export const sorts=["Click appeal","Name","Series order","My picks"];
import families from "./families.json";
const byId=new Map(rows.map(w=>[w.id,w]));
export const workById=(id:number)=>byId.get(id)!;
const bundle=new Map<number,Work[]>();
for(const ids of families){
 const versions=ids.map(workById);
 for(const id of ids)bundle.set(id,versions);
}
export const familyOf=(w:Work)=>bundle.get(w.id)||[w];
export const primary=(w:Work)=>familyOf(w)[0];
export const designs=rows.filter(w=>primary(w)===w);
export const related=(w:Work)=>designs.filter(x=>x!==primary(w)&&x.g===w.g)
 .sort((a,b)=>Math.abs(a.id-w.id)-Math.abs(b.id-w.id)||a.rank-b.rank).slice(0,4);
export function selectWorks(group:string,query:string,family:string,sort:string,saved:number[],votes:Record<number,number>,every=true){
  const terms=query.toLowerCase().replaceAll("×","x").trim().split(/\s+/);
  let items=rows.filter(w=>{
    const incl=[true,w.kind==="Sculpture",w.kind==="Shelter",w.kind==="Utility",!!w.model,!!w.docs.length,saved.includes(w.id)];
    if(incl[groups.indexOf(group)]===false || (family&&family!==w.g))return false;
    const text=[w.t,w.n,w.g,w.kind,w.s,w.tags,w.hook,"#"+w.rank].join(" ").toLowerCase().replaceAll("×","x");
    return terms.every(term=>/^#\d+$/.test(term)?w.rank===Number(term.slice(1)):text.includes(term));
  });
  if(sort===sorts[1])items.sort((a,b)=>a.t.localeCompare(b.t));
  if(sort===sorts[2])items.sort((a,b)=>a.id-b.id);
  if(sort===sorts[3])items.sort((a,b)=>(votes[b.id]||0)-(votes[a.id]||0));
  if(!every&&group!=="Saved"){
    // Match first so an exact rank or a file unique to a variant stays reachable.
    const leads=new Map<number,Work>();
    for(const w of items){
      const key=primary(w).id,old=leads.get(key);
      if(!old||w.id===key&&(sort!==sorts[3]||(votes[w.id]||0)===(votes[old.id]||0)))leads.set(key,w);
    }
    items=items.filter(w=>leads.get(primary(w).id)===w);
  }
  return items;
}
