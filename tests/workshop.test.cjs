require('../scripts/use-typescript.cjs');
const test=require('node:test'),assert=require('node:assert/strict');
const {layout,horseGroups}=require('../src/lib/workshop');
const {collection,designs,selectWorks,familyOf,primary,related,workById}=require('../src/lib/exhibit');
const groups=require('../src/lib/families.json');
const reviews=require('../src/lib/notes.json');
const fs=require('node:fs');
test('Family index is reversible and saved, ranked and voted variants remain reachable',()=>{
 const find=(q='',group='All',sort='',v={})=>selectWorks(group,q,'',sort,[60,61],v,false);
 assert.equal(groups.length,34);
 assert.equal(new Set(groups.flat()).size,groups.flat().length);
 assert.equal(designs.length,121);
 assert.equal(find().length,121);
 assert.equal(find('','Shelters').length,15);
 assert.equal(find('','Saved').length,2);
 assert.equal(find('','All','My picks',{60:4})[0].id,60);
 assert.equal(familyOf(workById(61)).length,14);
 assert.deepEqual(find('Headwind XIII').map(w=>w.id),[60]);
 assert.deepEqual(find('','3D models').filter(w=>!w.model),[]);
 for(const w of collection){
   assert.ok(familyOf(w).includes(w));
   assert.equal(find('#'+w.rank)[0],w);
   assert.ok(related(w).every(r=>primary(r)!==primary(w)));
 }
 assert.equal(reviews.length,15);assert.ok(reviews.every(r=>workById(r[0])));
});
test('Shop layout reconciles all lengths, trim, kerfs, pieces and remaining material',()=>{
 const first=layout([1,2,1],.125);
 assert.deepEqual(first.map(b=>b.cuts.reduce((s,c)=>s+c.length,0)),[70,41,55,26]);
 assert.deepEqual(layout([3,6,3],.125).map(b=>b.stock),['2×6','2×6','2×6','2×4','2×4','1×4','1×4','1×2']);
 for(const quantities of [[0,0,0],[0,1,0],[1,2,1],[3,6,3],[20,20,20]])for(const kerf of [.09375,.125,.15625]){
  const result=layout(quantities,kerf);
  assert.equal(result.flatMap(b=>b.cuts).length,14*quantities[0]+12*quantities[1]+4*quantities[2]);
  for(const b of result){
   assert.ok(b.free>=0);
   assert.equal(2+b.free+b.cuts.reduce((s,c)=>s+c.length+kerf,0),96);
  }
 }
});
test('All horse records survive grouping and all three armadillos match the stock schedule',()=>{
 assert.equal(horseGroups.length,142);assert.equal(horseGroups.filter(g=>g.length>1).length,90);
 assert.equal(new Set(horseGroups.flat().map(row=>row[0])).size,254);
 assert.ok(horseGroups.flat().every(row=>row.length===8));
 const buf=fs.readFileSync('public/exhibit/11.glb');
 const doc=JSON.parse(buf.subarray(20,20+buf.readUInt32LE(12)));
 assert.equal(doc.meshes.length,38);
 for(const [name,dims] of [['Adult',[29,9.5,5.5]],['Pup A',[13.25,4.75,3.5]],['Pup B',[13.25,4.75,3.5]]]){
  const boxes=doc.meshes.filter(m=>m.name.startsWith(name)).map(m=>doc.accessors[m.primitives[0].attributes.POSITION]);
  dims.forEach((v,i)=>assert.ok(Math.abs(v-(Math.max(...boxes.map(b=>b.max[i]))-Math.min(...boxes.map(b=>b.min[i])))/.0254)<.0001));
 }
});
