// node scripts/check-atelier.mjs [directory to export the Blender surface files]
import fs from 'node:fs'
import {model,binaryModel} from '../public/atelier/model.mjs'
import {cpu} from '../public/atelier/cpu.mjs'
import assert from 'node:assert/strict'
const read=p=>JSON.parse(fs.readFileSync('public/'+p,'utf8'))
const slugs=[...read('projects/catalog_index.json').map(p=>p.slug),...read('pods/catalog.json').pods.map(p=>p.pod_id)]
let frames=0
for (const slug of slugs){
 const data=model(slug)
 assert(data.surfaces.length>200,slug)
 assert(fs.existsSync('public/atelier/renders/'+slug+'.webp'),slug)
 if(process.argv[2]){fs.mkdirSync(process.argv[2],{recursive:true});fs.writeFileSync(process.argv[2]+'/'+slug+'.json',JSON.stringify(data))}
 for(const finish of ['Natural','Dark','Blond']){
  const bytes=binaryModel(data,finish),head=new DataView(bytes.buffer)
  assert.equal(head.getUint32(0,true),0x46546c67)
  assert.equal(head.getUint32(8,true),bytes.length)
  const scene=JSON.parse(new TextDecoder().decode(bytes.subarray(20,20+head.getUint32(12,true))))
  assert(scene.meshes.length>=4)
 }
 let rgba=null
 const canvas={clientWidth:210,clientHeight:177,getContext(){return {createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData:({data})=>{rgba=data;frames++}}}}
 const viewer=cpu(canvas,data)
 for(const opt of [data.camera,{az:190,el:17,drag:true},{mode:'Open roof',el:48},{mode:'Plan',el:90,az:0},{mode:'Section',cut:.52},{night:true,el:31,az:105,finish:'Blond'}]){
  viewer.render(opt)
  assert(rgba.some((v,i)=>i%4===0&&v<135),slug+JSON.stringify(opt))
 }
 viewer.dispose()
}
console.log(slugs.length+' models, '+frames+' frames, '+slugs.length*3+' exports')
