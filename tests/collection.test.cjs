require('../scripts/use-typescript.cjs');
const fs=require('fs'),test=require('node:test'),assert=require('node:assert/strict');
const {collection,workPath,selectWorks,groups,related,sorts}=require('../src/lib/exhibit');
const sharp=require('sharp');
test('Continuous ranks, unique paths, reachable photos and studio files',async()=>{
 const paths=new Set(),ids=new Set(),files=new Set();
 for(const [i,w] of collection.entries()){
  assert.equal(w.rank,i+1);
  assert.ok(w.t&&w.n&&w.views.length&&/^[a-z0-9-]+$/.test(w.slug));
  paths.add(workPath(w));ids.add(w.id);
  for(const item of [...w.views,w.thumb,...w.docs,...[w.model,w.alternate].filter(Boolean)]){
   assert.ok(fs.statSync('public'+item).size>0,item);files.add(item);
  }
  assert.ok(related(w).every(x=>x.id!==w.id&&x.g===w.g));
 }
 assert.equal(paths.size,193);assert.equal(ids.size,193);
 for(const file of files)if(/\.(png|jpg|webp)$/i.test(file)){
   const m=await sharp('public'+file).metadata();assert.ok(m.width>0&&m.height>0,file)
 }
 console.log(files.size,'unique assets');
});
test('Search and personal order keep global ranks stable',()=>{
 const find=(g,q='',sort='',v={})=>selectWorks(groups[g],q,'',sort,[1,2],v);
 assert.deepEqual(groups.map((k,i)=>find(i).length),[193,175,15,3,63,42,2]);
 assert.equal(find(0,'#1')[0].t,'Crosswind XIV');
 assert.equal(find(0,'#12')[0].t,'Before the Bolt');
 assert.ok(find(1,'javelina').length>=10);
 assert.equal(find(1,'',sorts[3],{2:9})[0].id,2);
 assert.equal(collection[0].rank,1);
});
test('Load all 46 sculpture scenes with Three.js and decode embedded image bytes',async()=>{
 const {GLTFLoader}=await import('three/examples/jsm/loaders/GLTFLoader.js');
 const {Box3}=await import('three');
 global.self=global;
 let images=0;
 // Node has no graphics context. Decode the embedded maps with Sharp for a real pixel check.
 global.createImageBitmap=async blob=>{
   const {info}=await sharp(Buffer.from(await blob.arrayBuffer())).raw().toBuffer({resolveWithObject:true});
   images++;return {width:info.width,height:info.height,close(){}};
 };
 let loaded=0;
 for(const w of collection.filter(w=>w.kind==='Sculpture'&&w.model).flatMap(w=>w.alternate?[w,{...w,model:w.alternate}]:[w])){
   const bytes=fs.readFileSync('public'+w.model),doc=JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)));
   assert.ok(!(doc.images||[]).some(img=>img.uri&&!img.uri.startsWith('data:')),w.slug);
   const scene=(await new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer,'')).scene;
   const b=new Box3().setFromObject(scene,true);
   assert.ok(!b.isEmpty()&&[...b.min,...b.max].every(Number.isFinite),w.slug);loaded++;
 }
 console.log(loaded,'scenes,',images,'textures');assert.equal(loaded,46);assert.ok(images>0);
})
