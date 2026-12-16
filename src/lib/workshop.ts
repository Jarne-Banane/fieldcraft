import animals from "./blank-spec.json";
import register from "./horse.json";
export {animals};
export const horseGroups=Array.from(register.reduce((map,row)=>{
 const key=row.slice(2).join("|");
 if(!map.has(key))map.set(key,[]);
 map.get(key)!.push(row);
 return map;
},new Map<string,string[][]>()).values()).sort((a,b)=>b.length-a.length||a[0][0].localeCompare(b[0][0]));
type Blank={label:string,length:number};
type Board={stock:string,number:number,free:number,cuts:Blank[]};
export function layout(counts:number[],kerf:number){
 const boards:Board[]=[];
 const blanks:Record<string,Blank[]>={"2×6":[],"2×4":[],"1×4":[],"1×2":[]};
 for(const [i,count] of counts.entries()){
   for(let copy=1;copy<=count;copy++){
     const s=animals[i];
     if(s){
       const name=s.name+" "+copy;
       s.plates.forEach((length,j)=>blanks[s.stock].push({length,label:name+" · plate "+(j+1)}));
       for(const side of ["A","B"])blanks[s.head].push({length:s.length,label:name+" · head "+side});
       blanks["1×2"].push({length:s.tail,label:name+" · tail"});
     }else for(const length of [9,9,6,6])blanks["2×4"].push({length,label:"Owl pair "+copy+" · "+(length===9?"parent":"chick")});
   }
 }
 for(const [stock,list] of Object.entries(blanks)){
  const bins:Board[]=[];
  for(const piece of list.sort((a,b)=>b.length-a.length)){
    const size=piece.length+kerf;
    let board=bins.filter(b=>b.free>=size).sort((a,b)=>a.free-b.free)[0];
    if(!board){board={stock,number:bins.length+1,free:94,cuts:[]};bins.push(board)}
    board.free-=size;board.cuts.push(piece);
  }
  boards.push(...bins);
 }
 return boards;
}
export function download(name:string,rows:(string|number)[][]){
 const data=rows.map(row=>row.map(cell=>'"'+String(cell).replaceAll('"','""')+'"').join(",")).join("\r\n");
 const a=document.createElement("a");
 a.href=URL.createObjectURL(new Blob(["\ufeff",data],{type:"text/csv;charset=utf-8"}));a.download=name;a.click();
 setTimeout(()=>URL.revokeObjectURL(a.href),10000);
}
