import assert from 'node:assert/strict'
import {model,binaryModel} from '../public/atelier/model.mjs'
import {compound} from '../public/atelier/land.mjs'
import {readFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
const slugs=['teepee-hangout','teepee-sleeper']
const items=slugs.map((slug,i)=>({slug,x:[19,47][i],y:[23,32][i],angle:[15,-35][i]}))
const models=[...slugs.map(model),compound(items,64,48)]
for(const d of models){
 assert.ok(d.surfaces.length>350)
 for(const [m,l,p,f] of d.surfaces){
   assert.ok(p.every(v=>v.every(Number.isFinite)),l)
   assert.ok(f.every(face=>face.every(i=>p[i])),m)
 }
 const b=binaryModel(d),header=new DataView(b.buffer)
 assert.equal(header.getUint32(8,true),b.length)
 const json=JSON.parse(new TextDecoder().decode(b.slice(20,20+header.getUint32(12,true))))
 assert.ok(json.meshes.length>=3)
 console.log(d.slug,d.surfaces.length,'surfaces',json.meshes.map(m=>m.name))
}
for(const [i,slug] of [...slugs,'cielo-vista-tour'].entries()){
 const file='out/cinema-media/'+slug+'.mp4'
 const duration=execFileSync('ffprobe',['-v','error','-show_entries','format=duration','-of','csv=p=0',file])
 assert.equal(+duration,i===2?28:7)
 console.log(slug, Number(duration),'seconds')
}
const page=readFileSync('out/teepees/index.html','utf8')
for(const term of ['$346.77','$95.98','$250.79','Start from scratch','Download list','Print estimate'])assert.ok(page.includes(term),term)
