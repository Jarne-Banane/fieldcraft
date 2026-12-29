// node scripts/check-land.mjs  From the repository root.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {model,binaryModel} from '../public/atelier/model.mjs'
import {bounds,compound} from '../public/atelier/land.mjs'
import {cpu} from '../public/atelier/cpu.mjs'
const names=fs.readdirSync('public/atelier/renders').filter(s=>s.endsWith('.webp')).map(s=>s.slice(0,-5))
const close=(actual,want)=>assert(Math.abs(actual-want)<1e-6,actual+' vs '+want)
const place=(start,x,y,angle)=>({slug:names.find(name=>name.startsWith(start)),x,y,angle})
for(const slug of names){
  const {w,d,h}=bounds(slug),original=model(slug)
  const size=original.max.map((v,i)=>v-original.min[i])
  assert.deepEqual([w,d,h],size)
  const scene=compound([{slug,x:42,y:47,angle:90}],90,88)
  // Independent 90° check of every vertex's southwest-origin transform.
  const geometry=scene.surfaces.slice(-original.surfaces.length)
  for(let i=0;i<geometry.length;i++){
    const surface=geometry[i]
    const [material,layer,points]=original.surfaces[i]
    assert.equal(surface[0],material);assert.equal(surface[1],layer)
    assert.equal(surface[2].length,points.length)
    for(let j=0;j<points.length;j++){
      const [x,y,z]=points[j],[u,v,t]=surface[2][j]
      close(u,42-(y-original.min[1]-d/2))
      close(v,47+(x-original.min[0]-w/2))
      close(t,z-original.min[2])
    }
  }
  close(scene.min[0],0);close(scene.min[1],0)
  close(scene.max[0],90);close(scene.max[1],88)
}
const sites=[
  [92,72,[place('chih',24,48,0),place('ocot',66,47,-15),place('desert-micro',61,18,-90)]],
  [128,116,[place('terlingua-20',26,84,25),place('ocot',67,94,-15),place('terlingua-court',106,45,0),place('rain',96,18,35),place('cielo',38,28,-21),place('solar',87,75,0)]],
  [240,240,[place('terlingua-20',36,113,37),place('terlingua-20',148,153,-72)]],
  [46,43,[place('chih',24,26,0)]],
  [36,40,[]]
]
let frames=0
for(const [w,d,items] of sites){
  const data=compound(items,w,d)
  close(data.min[0],0);close(data.min[1],0)
  close(data.max[0],w);close(data.max[1],d)
  assert(data.surfaces.some(s=>s[1]==='Terrain'))
  if(items.length)assert(data.surfaces.some(s=>s[1]==='Gravel paths'))
  const bytes=binaryModel(data),header=new DataView(bytes.buffer)
  assert.equal(header.getUint32(0,true),0x46546c67)
  assert.equal(header.getUint32(8,true),bytes.length)
  assert.deepEqual(bytes,binaryModel(compound(items,w,d)))
  const canvas={clientWidth:218,clientHeight:156,getContext(){
    return {createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),
      putImageData:({data})=>{assert(data.some((v,i)=>i%4===0&&v<120));frames++}}
  }}
  const view=cpu(canvas,data)
  for(const camera of [data.camera,{az:0,el:90},{az:-23,el:21,night:true},{az:160,el:66,drag:true}])view.render(camera)
  view.dispose()
}
console.log(names.length+' envelope and rotation checks, '+sites.length+' deterministic site exports, '+frames+' render checks')
