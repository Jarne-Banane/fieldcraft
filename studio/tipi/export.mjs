import {crown,present,stats,H,R,D,W} from './roof.mjs'
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import * as T from 'three'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
globalThis.FileReader=class{readAsArrayBuffer(blob){blob.arrayBuffer().then(data=>{this.result=data;this.onloadend?.()})}}
for(let n of [4,8,16]){
 const roof=crown(n),parts=k=>roof.children.filter(obj=>obj.userData.key===k)
 for(const [key,count] of Object.entries({A:2,ply:2,B:2,tie:4,C:n>=8?4:0,seat:n>=8?4:0,E:n===16?8:0}))assert.equal(parts(key).length,count)
 assert.equal(parts("A")[0].userData.outerLength,20)
 for(const node of roof.children)assert.ok(node.geometry.attributes.position.array.every(Number.isFinite))
 const bounds=o=>new T.Box3().setFromObject(o,true)
 const approx=(a,b)=>assert.ok(Math.abs(a-b)<1e-5,a+' '+b)
 approx(bounds(parts('A')[0]).min.x,bounds(parts('A')[1]).max.x)
 for(let j=0;j<2;j++){
  let b=bounds(parts('B')[j]),p=bounds(parts('ply')[j])
  approx(j?b.max.z:b.min.z,j?p.min.z:p.max.z)
  assert.ok(b.max.y<=p.max.y)
 }
 for(let [key,block] of [['C','seat'],['E','lower']])for(const [i,o] of parts(key).entries()){
  let a=o.userData.azimuth,d=new T.Vector3(Math.cos(a),0,Math.sin(a))
  const seat=parts(block)[key==='C'?i:2*i+1],q=seat.geometry.attributes.position
  approx(Math.max(...Array.from({length:q.count},(_,k)=>new T.Vector3().fromBufferAttribute(q,k).dot(d))),o.userData.upperRadius)
  approx(bounds(seat).max.y,bounds(o).max.y)
 }
 for(const mode of ['closed','open','frame','veil']){
  present(roof,{mode,colors:true})
  assert.equal(roof.children.filter(x=>x.visible&&['A','B','C','E'].includes(x.userData.key)).length,n)
 }
 present(roof,{mode:'closed'})
 roof.scale.setScalar(.3048)
 const data=await new GLTFExporter().parseAsync(roof,{binary:true})
 const parsed=(await new GLTFLoader().parseAsync(data,'')).scene
 const box=bounds(parsed)
 assert.ok(box.max.x>=R*.3048&&box.max.x<R*.3048+.20)
 console.log(n,stats(n).area,data.byteLength,box.getSize(new T.Vector3()).toArray())
 if(n===8)writeFileSync('public/tipi/Terlingua-ABC.glb',Buffer.from(data))
}
