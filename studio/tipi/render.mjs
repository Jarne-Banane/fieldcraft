import * as T from 'three'
import {MeshBVH} from 'three-mesh-bvh'
import {world,sky,sun,ground,noise,fb} from './land.mjs'
import sharp from 'sharp'
import {crown,present} from './roof.mjs'
const N=+process.argv[2]||8,view=process.argv[3]||'hero',width=+process.argv[4]||950
const peak=view==='peak',frame=view==='frame',hero=view==='hero',s=1
const bird=present(crown(N),{mode:hero?'closed':peak||frame?'frame':'open',colors:peak})
bird.scale.setScalar(.3048)
bird.rotation.y=Math.PI/8-1.24
let pos=[],cols=[],type=[]
for(let model of [bird,world]){
model.updateMatrixWorld()
model.traverse(m=>{if(!m.geometry||!m.visible)return
let g=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone();g.applyMatrix4(m.matrixWorld)
let {position:p,color:c}=g.attributes
for(let i=0;i<p.count;i++){pos.push(p.getX(i),p.getY(i),p.getZ(i));if(c)cols.push(c.getX(i),c.getY(i),c.getZ(i));else cols.push(...m.material.color.toArray());type.push(m===ground?2:model===world?0:m.userData.key==='skin'?3:1)}
})}
let G=new T.BufferGeometry();G.setAttribute('position',new T.Float32BufferAttribute(pos,3))
let tree=new MeshBVH(G,{maxDepth:70}),W=width,H=Math.round(W*.66),pixels=Buffer.alloc(W*H*3)
let camera=new T.PerspectiveCamera(peak?39:37,W/H,.01,400)
camera.position.set(...(peak?[-.22,5.34,2.4]:hero?[-2.26,1.55,10.4]:[1.75,3.35,10.8]));camera.lookAt(0,peak?4.30:2.17,0);camera.updateMatrixWorld()
let ray=new T.Ray(camera.position),sr=new T.Ray(),C=new T.Color(),fog=new T.Color(0xf6ba97)
sun.set(-.87,.48,.23).normalize()
for(let y=0;y<H;y++)for(let x=0;x<W;x++){
ray.direction.set((x+.5)*2/W-1,1-(y+.5)*2/H,0).unproject(camera).sub(camera.position).normalize()
let h=tree.raycastFirst(ray,T.DoubleSide),out
if(!h)out=sky(...ray.direction.toArray())
else{
let {point:p,face:{normal:n,a},distance:d}=h
if(n.dot(ray.direction)>0)n.negate()
sr.origin.copy(p).addScaledVector(n,.0005);sr.direction.copy(sun)
let diff=Math.max(0,n.dot(sun)),lit=diff&&tree.raycastFirst(sr,T.DoubleSide,.0001,55*s)?0:diff
let k=type[a]===1?.88+.064*Math.sin(380*(p.x+p.z)+p.y*30+3*noise(p.x*11,p.y*17))+.06*Math.random():type[a]===2?.44+.49*fb(p.x*1.7,p.z*1.7)+Math.random()*.29:1
let amb=.57+.16*n.y
if(type[a]===1||type[a]===2){sr.direction.copy(n);if(tree.raycastFirst(sr,T.DoubleSide,.0001,type[a]===2?1.7:.39))amb*=.55}
if(type[a]===3){k=.95+.055*Math.random()+.024*Math.sin(185*p.y);amb+=.05;lit*=.48}
C.fromArray(cols,3*a);C.r*=k*(amb+lit*1.77);C.g*=k*(amb+lit*1.31);C.b*=k*(amb*1.19+lit*.91)
C.lerp(fog,1-Math.exp(-.000051*Math.max(0,d/s-36)**2)).convertLinearToSRGB()
out=C.toArray().map(x=>x*255)}
for(let i=0;i<3;i++)pixels[(y*W+x)*3+i]=Math.min(255,out[i])
}
await sharp(pixels,{raw:{width:W,height:H,channels:3}}).resize(Math.min(1450,W)).webp({quality:90}).toFile('public/tipi/'+view+'.webp')
