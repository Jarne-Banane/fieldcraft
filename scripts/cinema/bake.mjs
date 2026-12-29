// Pack all architectural faces and their local grain direction for the cinema renderer.
import fs from 'node:fs'
import path from 'node:path'
const dir=process.argv[2]||'models'
const names=['ocotillo-24','chihuahuan','terlingua-20','bigbend-24x32-pueblo','two-story','desert-micro','mccoys','terlingua-12','cielo-vista','desert-solar','solar-battery','wet-vent','rainwater','bigbend-24x32-hacienda','terlingua-courtyard','mesa-house-v2','ocotillo-court-v2','two-tier','fibonacci','rimshot','teepee-hangout','teepee-sleeper']
let manifest=[]
for(const [ix,start] of names.entries()){
 const filename=fs.readdirSync(dir).find(n=>n.startsWith(start)&&n.endsWith('.json'))
 if(!filename) continue
 const {slug,palette,surfaces,lights}=JSON.parse(fs.readFileSync(path.join(dir,filename)))
 const lo=[1e3,1e3,1e3],hi=[-1e3,-1e3,-1e3],out=[]
 for(const [m,l,p,f] of surfaces){
  if(l!=='scene')for(const a of p)for(let k=0;k<3;k++){lo[k]=Math.min(lo[k],a[k]);hi[k]=Math.max(hi[k],a[k])}
  const col=parseInt((palette[m]||m).replace('#',''),16)
  if(isNaN(col))throw Error(m)
  const t=m==='glass'||m==='water'?1:m==='light'?2:['oak','cedar','pine','walnut','char','timber','wood','birch','plywood','deck'].includes(m)?3:['roof','brass','zinc','steel','iron','copper','galv','metal'].includes(m)?4:m==='solar'?5:['rust','stone','clay','concrete','adobe','plaster'].includes(m)?6:0
  let d=[1,0,0],long=0
  for(const face of f)for(let k=0;k<face.length;k++){
    const a=p[face[k]],b=p[face[(k+1)%face.length]],v=a.map((x,i)=>x-b[i])
    let r=Math.hypot(...v)
    if(r>long){d=v.map(x=>x/r);long=r}
  }
  for(const face of f)for(let k=2;k<face.length;k++)out.push(t,col,...d,...p[face[0]],...p[face[k-1]],...p[face[k]])
 }
 const flat=[...lo,...hi,lights.length,...lights.flatMap(o=>[o.x,o.y,o.z,o.power]),out.length/14,...out]
 fs.writeFileSync(path.join(dir,ix+'.bin'),Buffer.from(new Float32Array(flat).buffer))
 manifest.push(slug); console.log(ix,slug,lo.map((x,i)=>Math.round(hi[i]-x)).join('x'),lights.length)
}
fs.writeFileSync('order.txt',manifest.join('\n')+'\n')
