import {draw} from './geometry.mjs'
import {groups,encoded} from './vista-data.mjs'
import {prints,inks} from './vista-art.mjs'

let data
function decode(){
 const s=atob(encoded),bytes=new Uint8Array(s.length)
 for(let i=0;i<s.length;i++)bytes[i]=s.charCodeAt(i)
 return new Int16Array(bytes.buffer)
}
function artwork(face){
 for(const [[x,y,z,dx,dy,dz],w,h,swatches] of prints){
  const pt=(i,j)=>[x+dx*i/w,y-dy*i/w,z-dz*j/h]
  for(let row=0;row<h;row++){
   let i=0
   while(i<w){
    const ink=swatches.charCodeAt(row*w+i)
    let end=i+1
    while(end<w&&swatches.charCodeAt(row*w+end)===ink)end++
    face(inks[ink-65],[pt(i,row+1),pt(end,row+1),pt(end,row),pt(i,row)],'inside')
    i=end
   }
  }
 }
}
// Match the slope of the existing shed roof and the rafter tails.
function eaves(B){
 const pitch=-Math.atan(.275),scale=1/Math.cos(pitch)
 const run=(m,x,w,a,b,offset,h)=>{
   const y=(a+b)*.5
   B(m,x,y,13.105-.275*y+offset,w,(b-a)*scale,h,'roof',0,0,pitch)
 }
 for(const s of [-1,1]){
   const a=s<0?-9.8:8.41,b=s<0?-8.41:9.72,dy=(b-a)/4
   run('#563e2d',0,36,a,b,-.008,.025)
   for(let j=0;j<4;j++){
     const start=a+j*dy
     if(j===1){
       for(let k=0;k<5;k++)run('#bc8c5e',0,36,start+k*dy/5,start+(k+.55)*dy/5,-.042,.04)
     }else run(j?'pine':'#c59163',0,36,start+.006,start+dy-.006,-.046,.05)
   }
   for(let j=0;j<5;j++)run(j%2?'pine':'#cc9867',s*(16.63+j*.30),.294,-8.41,8.41,-.046,.05)
   run('#e4e8eb',s*18.064,.15,-9.97,9.891,.85,.1)
 }
}
export function vistaModel(scene=false){
 data??=decode()
 const parts=[]
 const result=draw((slug,{box:B,face})=>{
  eaves(B)
  artwork(face)
  let i=0
  const point=()=>[data[i++]/640,data[i++]/640,data[i++]/640]
  for(const [m,l,count,size] of groups){
    if(l==='scene'&&!scene){i+=count*6+size;continue}
    for(let j=0;j<count;j++){
      const [a,b,c]=point(),[x,y,z]=point()
      B(m,(a+x)/2,(b+y)/2,(c+z)/2,x-a,y-b,z-c,l)
    }
    const end=i+size
    while(i<end){
      const n=data[i++],t=data[i++],v=[],f=[]
      for(let j=0;j<n;j++)v.push(point())
      for(let j=0;j<t;j++)f.push([data[i++],data[i++],data[i++]])
      parts.push([m,l,v,f])
    }
  }
  return {az:-24,el:16}
 },'cielo-vista-16x32-cabin')
 for(const part of parts){
   result.surfaces.push(part)
   for(const v of part[2])for(let j=0;j<3;j++){
     result.min[j]=Math.min(result.min[j],v[j])
     result.max[j]=Math.max(result.max[j],v[j])
   }
 }
 return result
}
