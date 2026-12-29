// Generate the north-up scaled overhead plates used by the site editor.
import {model} from '../public/atelier/model.mjs'
import {cpu} from '../public/atelier/cpu.mjs'
import fs from 'node:fs'
import sharp from 'sharp'
const all=["teepee-hangout","teepee-sleeper"]
for(const slug of all){
  const m=model(slug),w=m.max[0]-m.min[0],d=m.max[1]-m.min[1]
  let pixels
  const canvas={clientWidth:Math.round(300*w/Math.max(w,d)),clientHeight:Math.round(300*d/Math.max(w,d)),
    getContext:()=>({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData:img=>{pixels=img.data}})}
  const r=cpu(canvas,m)
  r.render({az:0,el:90,zoom:1/.81,panY:canvas.clientHeight*.017,alphaLand:true})
  const raw={width:canvas.width,height:canvas.height,channels:4}
  await sharp(pixels,{raw}).resize({width:360,height:360,fit:'inside'}).webp({quality:85}).toFile('public/land/top/'+slug+'.webp')
  r.dispose()
}
for (const slug of all){
 let rgba
 const canvas={clientWidth:540,clientHeight:365,getContext:()=>({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData:img=>{rgba=img.data}})}
 const r=cpu(canvas,model(slug))
 r.render({az:0,el:90,mode:'Plan',zoom:1.045})
 await sharp(rgba,{raw:{width:canvas.width,height:canvas.height,channels:4}}).resize(895).webp({quality:87}).toFile('public/land/plans/'+slug+'.webp')
 r.dispose()
}
for(const slug of all){
 let rgba
 const canvas={clientWidth:660,clientHeight:462,getContext:()=>({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData:img=>{rgba=img.data}})}
 const data=model(slug),r=cpu(canvas,data)
 r.render({...data.camera,zoom:1.08})
 await sharp(rgba,{raw:{width:canvas.width,height:canvas.height,channels:4}}).resize(1000).webp({quality:90}).toFile('public/atelier/renders/'+slug+'.webp')
 r.dispose()
}
