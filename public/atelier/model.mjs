import {build as teepee} from "./teepees.mjs"
import {stains,silver} from './vista-finishes.mjs'
import {vistaModel} from './vista.mjs'
import {draw} from './geometry.mjs'
import {build as home} from './houses.mjs'
import {build as cabin} from './cabins.mjs'
import {build as sculptural} from './sculptural.mjs'
import {build as services} from './services.mjs'
export function model(slug){
 if(slug.startsWith('teepee-'))return draw(teepee,slug)
 if(slug.startsWith('cielo-'))return vistaModel()
 const build=/^(rainwater|solar-|wet-)/.test(slug)?services:/^(bigbend|terlingua-court|rimshot)/.test(slug)?home:/^(fibonacci|ocotillo|terlingua-20|two-tier)/.test(slug)?sculptural:cabin
 return draw(build,slug)
}
// Write a Y-up, metric glTF scene grouped by layer, merging like materials.
// The complete design stays available even when viewing a cut plane.
export function binaryModel(data,finish='Natural'){
 const alt=stains[finish]||{}
 const gl={asset:{version:'2.0',generator:'Fieldcraft / design study'},scene:0,scenes:[{nodes:[]}],nodes:[],meshes:[],materials:[],buffers:[],bufferViews:[],accessors:[]}
 const groups={},mats={},chunks=[]
 let len=0
 function add(array,type,lo,hi){
  const bufferView=gl.bufferViews.push({buffer:0,byteOffset:len,byteLength:array.byteLength,target:type==='SCALAR'?34963:34962})-1
  chunks.push(array);len+=array.byteLength
  return gl.accessors.push({bufferView,count:array.length/(type==='SCALAR'?1:3),componentType:type==='SCALAR'?5125:5126,type,min:lo,max:hi})-1
 }
 for(let [m,layer,p,faces] of data.surfaces){
  let g=groups[layer]??={};const part=g[m]??={pos:[],ix:[]}
  const base=part.pos.length/3
  for(const [x,y,z] of p)part.pos.push(.3048*x,.3048*z,-.3048*y)
  for(const v of faces)for(let i=2;i<v.length;i++)part.ix.push(base+v[0],base+v[i-1],base+v[i])
 }
 for(const [name,group] of Object.entries(groups)){
  const primitives=[]
  for(const [m,p] of Object.entries(group)){
   if(mats[m]===undefined){
    const hex=alt[m]||data.palette[m]||m
    const transparent=m==='glass'||m==='water'
    const rgb=[1,3,5].map(i=>(parseInt(hex.slice(i,i+2),16)/255)**2.2)
    const metal=silver.has(m)||['steel','brass','zinc','roof','solar','copper'].includes(m)
    mats[m]=gl.materials.push({name:m,doubleSided:true,alphaMode:transparent?'BLEND':'OPAQUE',pbrMetallicRoughness:{baseColorFactor:[...rgb,transparent?.40:1],roughnessFactor:transparent?.15:metal?.42:.8,metallicFactor:metal?.43:0}})-1
   }
   const coords=new Float32Array(p.pos),lo=[1e5,1e5,1e5],hi=[-1e5,-1e5,-1e5]
   coords.forEach((v,i)=>{let k=i%3;lo[k]=Math.min(v,lo[k]);hi[k]=Math.max(v,hi[k])})
   primitives.push({material:mats[m],attributes:{POSITION:add(coords,'VEC3',lo,hi)},indices:add(new Uint32Array(p.ix),'SCALAR')})
  }
  const mesh=gl.meshes.push({name,primitives})-1
  gl.scenes[0].nodes.push(gl.nodes.push({name,mesh})-1)
 }
 gl.buffers.push({byteLength:len})
 const json=JSON.stringify(gl),j=new TextEncoder().encode(json.padEnd(Math.ceil(json.length/4)*4,' '))
 const bytes=new Uint8Array(28+j.length+len)
 bytes.set(new Uint8Array(new Uint32Array([0x46546c67,2,bytes.length,j.length,0x4e4f534a]).buffer))
 bytes.set(j,20);bytes.set(new Uint8Array(new Uint32Array([len,0x004e4942]).buffer),20+j.length)
 let offset=28+j.length
 for(const c of chunks){bytes.set(new Uint8Array(c.buffer),offset);offset+=c.byteLength}
 return bytes
}
