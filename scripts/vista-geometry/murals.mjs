// Sample the supplied GLB's four printed artworks for the flat-colour viewer.
// Node.js script, run with the source GLB as the first argument.
import fs from 'node:fs'
import sharp from 'sharp'
const raw=fs.readFileSync(process.argv[2])
const start=raw.readUInt32LE(12)+28
const d=JSON.parse(raw.subarray(20,start-8))
// The shared palette keeps the printed motifs compact in the GLB export.
const palette='36251b 4c3025 63382d 733e31 844638 9b5443 af6040 c47945 d4904e eca45e f2aa6a f6b87c f8c488 eec19b fbdbab fff4d4 fcedc6 f8dfa5 dabc82 bc9160 a47647 86613d 68523b 483831 735749 847058 9e8870 c5ab95 b58473 9d746b 8d6153 c6725a d64f29 595349 5c564c 737065 8d8575 b3a592'.split(' ')
const rgb=palette.map(col=>col.match(/../g).map(c=>parseInt(c,16)))
const prints=[]
for(const mesh of [15,16,17,19]){
 const primitive=d.meshes[mesh].primitives.find(p=>{
  const ix=d.materials[p.material].pbrMetallicRoughness.baseColorTexture?.index
  return ix>=6
 })
 const mat=d.materials[primitive.material].pbrMetallicRoughness
 const image=d.images[d.textures[mat.baseColorTexture.index].source]
 const {byteOffset,byteLength}=d.bufferViews[image.bufferView]
 const buffer=raw.subarray(start+byteOffset,start+byteOffset+byteLength)
 const {min,max}=d.accessors[primitive.attributes.POSITION]
 const x=-min[2]/.3048-16.04,y=8-min[0]/.3048,z=max[1]/.3048+2.8
 const width=(max[2]-min[2])/0.3048,side=(max[0]-min[0])/.3048,height=(max[1]-min[1])/.3048
 const w=width+side>3?76:33,h=Math.round(w*height/(width+side))
 const pixels=await sharp(buffer).resize(w,h,{fit:'fill'}).removeAlpha().raw().toBuffer()
 let index=''
 for(let i=0;i<pixels.length;i+=3){
  let best=Infinity,p=0
  for(let k=0;k<rgb.length;k++){
   const [r,g,b]=rgb[k]
   const delta=(r-pixels[i])**2+(g-pixels[i+1])**2+(b-pixels[i+2])**2
   if(delta<best){best=delta;p=k}
  }
  index+=String.fromCharCode(p+65)
 }
 prints.push([[x-width,y,z,width,side,height].map(c=>+c.toFixed(5)),w,h,index])
}
fs.writeFileSync(new URL('../../public/atelier/vista-art.mjs',import.meta.url),'// Generated from the embedded artwork by scripts/vista-geometry/murals.mjs\nexport const inks='+JSON.stringify(palette.map(c=>'#'+c))+',prints='+JSON.stringify(prints)+'\n')
