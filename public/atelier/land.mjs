// A tabletop study, in feet. The southwest parcel corner is [0,0,0].
// Keep the furnished buildings at their original scale, including stairs,
// eaves and service hatches. No placement edits mutate a source model.
import {model} from './model.mjs'
import {draw} from './geometry.mjs'

const {abs,min,max,hypot,cos,sin,PI}=Math
const tau=2*PI
const dimensions=new Map(),cache=new Map()

function source(slug){
  if(!cache.has(slug)){
    const data=model(slug)
    const [w,d,h]=data.max.map((v,i)=>v-data.min[i])
    dimensions.set(slug,Object.freeze({w,d,h}))
    if(cache.size>=6)cache.delete(cache.keys().next().value)
    cache.set(slug,data)
  }
  return cache.get(slug)
}
export function bounds(slug){
  if(!dimensions.has(slug))source(slug)
  return dimensions.get(slug)
}

// Entrance offsets measured on the furnished studies in local model space.
// Every route is indicative landscaping, never a clearance or access check.
const entryX={
  'bigbend-24x32-hacienda':-1.7,'chihuahuan-12x24-outpost':-.97,
  'cielo-vista-16x32-cabin':-2.915,'desert-micro-shelter':-1.64,
  'mccoys-hack-12x16-dry-cabin':3.8,'terlingua-12x16-basecamp':-3.095,
  'two-story-micro-cabin-12x16':2.57,'terlingua-courtyard-tower':5.38,
  'desert-solar-ramada-carport':5.88,'rimshot-cantilever-observatory':9.9
}

function placement({slug,x,y,angle=0}){
  const data=source(slug),{w,d}=bounds(slug)
  const a=angle*PI/180,c=cos(a),s=sin(a)
  const cx=data.min[0]+w/2,cy=data.min[1]+d/2,z0=data.min[2]
  const toSite=(u,v)=>[x+c*u-s*v,y+s*u+c*v]
  const toLocal=([X,Y])=>[(X-x)*c+(Y-y)*s,(Y-y)*c-(X-x)*s]
  const place=([u,v,z])=>[x+c*(u-cx)-s*(v-cy),y+s*(u-cx)+c*(v-cy),z-z0]
  const stair=(entryX[slug]??0)-cx
  const door=toSite(stair,-d/2)
  return {slug,data,place,toLocal,toSite,door,approach:toSite(stair,-d/2-4.1),w,d}
}

// Segment vs. an expanded oriented rectangle. Work in each building's local
// axes so moving and turning a house also moves its landscape exclusions.
function crosses(A,B,lot,pad){
  const a=lot.toLocal(A),b=lot.toLocal(B)
  let left=0,right=1
  for(let k=0;k<2;k++){
    const r=(k===0?lot.w:lot.d)/2+pad,t=b[k]-a[k]
    if(abs(t)<1e-8){if(abs(a[k])>=r)return false;continue}
    const p=(-r-a[k])/t,q=(r-a[k])/t
    left=max(left,min(p,q));right=min(right,max(p,q))
    if(left>right)return false
  }
  return true
}
const dist=(a,b)=>hypot(a[0]-b[0],a[1]-b[1])
const blend=(a,b,t)=>[a[0]*(1-t)+b[0]*t,a[1]*(1-t)+b[1]*t]

// Grow a single network of footpaths out from the south parcel line. Use a
// small visibility graph around the eaves to avoid paths cutting through walls.
function trails(lots,W,D){
  const paths=[],corners=[],doors=[]
  const valid=([x,y])=>x>=2&&x<=W-2&&y>=2&&y<=D-2
  const clear=(A,B,skip)=>!lots.some(l=>l!==skip&&crosses(A,B,l,2))
  for(const lot of lots){
    const {w,d,door,approach,toSite,slug}=lot
    if(valid(approach)&&valid(door)&&clear(door,approach,lot)&&!slug.startsWith('wet-'))doors.push(lot)
    for(const u of [-1,1])for(const v of [-1,1]){
      const p=toSite(u*(w/2+3.8),v*(d/2+3.8))
      if(valid(p)&&clear(p,p))corners.push(p)
    }
  }
  let start
  for(let i=0;i<W/2;i++){
    const x=W*.43+2*Math.ceil(i/2)*(i%2?1:-1)
    if(valid([x,5])&&clear([x,0],[x,5])){start=[x,5];break}
  }
  if(!start)return paths
  const tree=[start]
  doors.sort((a,b)=>dist(a.approach,start)-dist(b.approach,start))
  for(const {approach,door} of doors){
    const nodes=[approach,...corners],n=nodes.length
    const cost=Array(n).fill(Infinity),prev=Array(n).fill(-1),seen=new Set()
    let best=Infinity,from=-1,join
    cost[0]=0
    for(;;){
      let i=-1
      for(let k=0;k<n;k++)if(!seen.has(k)&&cost[k]<best&&(i<0||cost[k]<cost[i]))i=k
      if(i<0)break
      seen.add(i)
      const p=nodes[i]
      for(const q of tree){
        const c=cost[i]+dist(p,q)
        if(c<best&&clear(p,q)){best=c;join=q;from=i}
      }
      for(let j=1;j<n;j++)if(!seen.has(j)){
        const q=nodes[j],c=cost[i]+dist(p,q)+.4
        if(c<cost[j]&&c<best&&clear(p,q)){cost[j]=c;prev[j]=i}
      }
    }
    if(from<0)continue
    const route=[join]
    for(let i=from;i>=0;i=prev[i])route.push(nodes[i])
    route.push(door)
    if(!paths.length)route.unshift([start[0],0])
    // Smooth corners into gentle bends, staying inside the reserved shoulder.
    const path=[route[0]]
    for(let i=1;i<route.length-1;i++){
      const A=route[i-1],B=route[i],C=route[i+1]
      const length=min(4,.45*dist(A,B),.45*dist(B,C))
      if(length<.05){path.push(B);continue}
      const L=blend(B,A,length/dist(A,B)),R=blend(B,C,length/dist(B,C))
      for(let k=0;k<=4;k++){
        const t=k/4;path.push(blend(blend(L,B,t),blend(B,R,t),t))
      }
    }
    path.push(door)
    const samples=[path[0]]
    for(let i=1;i<path.length;i++){
      const A=path[i-1],B=path[i],steps=Math.ceil(dist(A,B)/1.8)
      for(let j=1;j<=steps;j++)samples.push(blend(A,B,j/steps))
    }
    tree.push(...samples.slice(1,-2));paths.push(samples)
  }
  return paths
}

const plants='Desert garden',rock='Limestone',soil='Terrain',walk='Gravel paths'
function landscape(lots,W,D,kit){
  const {box,rod,face}=kit
  let seed=78345
  const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  const range=(a,b)=>a+(b-a)*rnd(),pick=a=>a[Math.floor(rnd()*a.length)]
  const polar=(x,y,z,r,a)=>[x+r*cos(a),y+r*sin(a),z]
  const scale=min(1.55,max(.65,Math.sqrt(W*D)/84))
  // Thin dark reveal below a section through three irregular strata.
  const thickness=2.12*scale
  box('#594539',W/2,D/2,-thickness-.14,W-.66,D-.66,.28,soil)
  const rim=[[0,0],[W,0],[W,D],[0,D]]
  face('#bea583',rim.map(([x,y])=>[x,y,0]),soil)
  face('#876443',rim.map(([x,y])=>[x,y,-thickness]).reverse(),soil)
  const strata=(x,y)=>[0,-.28-.065*sin(.24*x+.28*y),-1.24-.28*cos(.14*x+.18*y)-.09*sin(.42*y-.16*x),-1.38-.26*cos(.14*x+.18*y)-.09*sin(.42*y-.16*x),-2.12].map(z=>[x,y,z*scale])
  for(let i=0;i<4;i++){
    const a=rim[i],b=rim[(i+1)%4],n=Math.ceil(dist(a,b)/4)
    let p=strata(...a)
    for(let j=1;j<=n;j++){
      const q=strata(...blend(a,b,j/n))
      ;['#c6a684','#a66b46','#d5a975','#785239'].forEach((col,k)=>face(col,[p[k],p[k+1],q[k+1],q[k]],soil))
      p=q
    }
  }
  function oval(color,x,y,z,w,d,n,group,angle=0){
    const c=cos(angle),s=sin(angle),p=[]
    for(let i=0;i<n;i++){
      const a=tau*i/n,u=cos(a)*w,v=sin(a)*d
      p.push([x+c*u-s*v,y+s*u+c*v,z])
    }
    face(color,p,group)
  }
  // Flecks of exposed caliche; keep the grade flat throughout the lot.
  for(let i=0;i<160*scale;i++){
    const r=range(.2,1.6)*scale,x=range(r,W-r),y=range(r,D-r)
    oval(pick(['#b99e7c','#bda280','#c4aa86','#c7af8f']),x,y,range(.0001,.002),r,r*range(.17,.56),6,soil,range(-.12,.47))
  }
  const paths=trails(lots,W,D),samples=paths.flat()
  for(const path of paths){
    let last
    for(let i=0;i<path.length;i++){
      const [x,y]=path[i],a=path[max(i-1,0)],b=path[min(path.length-1,i+1)]
      const angle=Math.atan2(b[1]-a[1],b[0]-a[0])+PI/2
      const pair=[-1,1].map(sign=>{
        const [u,v]=polar(x,y,.012,range(1.43,1.72)*sign,angle)
        return [max(0,min(W,u)),max(0,min(D,v)),.012]
      })
      if(last){
        face('#cfb899',[last[0],pair[0],pair[1],last[1]],walk)
        if(rnd()<.65&&x>.3&&y>.3&&x<W-.3&&y<D-.3)oval('#c4aa89',x,y,.018,.29,.11,5,walk,angle)
      }
      last=pair
    }
    // Three inset limestone treads at each entry.
    for(let i=0;i<3;i++){
      const e=path.at(-1),b=path.at(-2)
      const a=Math.atan2(b[1]-e[1],b[0]-e[0])
      const [x,y]=polar(...e,0,.55+i*1.21,a)
      if(x>1.5&&y>1.5&&x<W-1.5&&y<D-1.5)box('#c1ad94',x,y,.06,.95,2.81,.12,walk,a)
    }
  }
  function free(x,y,r){
    if(x-r<.05||x+r>W-.05||y-r<.05||y+r>D-.05)return false
    for(const lot of lots){
      const [u,v]=lot.toLocal([x,y])
      if(abs(u)<lot.w/2+r+.25&&abs(v)<lot.d/2+r+.25)return false
      if(lot.slug.startsWith('desert-solar')&&abs(u+6)<5+r&&v<0&&v>-27-r)return false
    }
    return !samples.some(p=>(x-p[0])**2+(y-p[1])**2<(r+2)**2)
  }
  // Flattened, irregular facets make weathered limestone and leaf masses.
  function mass(col,x,y,z,w,d,h,group,n=6){
    const low=[],mid=[],top=[],a0=rnd()*tau
    for(let k=0;k<n;k++){
      const a=tau*k/n+a0,u=cos(a)*w*range(.84,1),v=sin(a)*d*range(.84,1)
      low.push([x+u*.7,y+v*.7,z])
      mid.push([x+u,y+v,z+h*range(.25,.66)])
      top.push([x+u*.6,y+v*.6,z+h*(.9+.1*cos(a))])
    }
    for(let k=0;k<n;k++){
      const i=(k+1)%n
      face(col,[low[k],low[i],mid[i],mid[k]],group)
      face(col,[mid[k],mid[i],top[i],top[k]],group)
    }
    face(col,top,group)
    if(z>0)face(col,low.reverse(),group)
  }
  function agave(x,y,r){
    const a0=rnd()*tau
    for(let i=0;i<17;i++){
      const a=a0+i*2.4,h=(.25+.054*i)*r
      const l=r*(1-i/24),w=r*(.13-.003*i)
      const u=polar(x,y,.21*h,.38*l,a)
      const tip=polar(x,y,h,l,a),m=[u[0],u[1],.41*h]
      const base=[x,y,0]
      for(const sign of [-1,1]){
        const j=polar(...u,w,a+sign*PI/2)
        const col=sign<0?'#536c58':'#769181'
        face(col,[base,j,m],plants);face(col,[m,j,tip],plants)
      }
    }
  }
  function ocotillo(x,y,r){
    for(let k=0;k<10;k++){
      const a=k*2.4+r,h=r*range(2.1,3.85),len=r*range(.25,.89)
      const low=polar(x,y,0,len*.12,a),elbow=polar(x,y,h*.47,len*.52,a+.21),tip=polar(x,y,h,len,a)
      const col=pick(['#5e6835','#8a8349','#655834'])
      rod(col,low,elbow,.073,plants,4,.061)
      rod(col,elbow,tip,.061,plants,4,.05)
      if(k%3!==0)rod('#d74a20',tip,polar(...tip,.11,a).map((v,j)=>j===2?v+.46:v),.123,plants,5,.065)
    }
  }
  function mesquite(x,y,r){
    const h=r*range(1.32,1.67),b=[x+.085*r,y,h*.23]
    rod('#68533a',[x,y,0],b,r*.069,plants,6,r*.057)
    for(let k=0;k<8;k++){
      const a=k*2.4+r,reach=r*(k<6?range(.41,.67):.14)
      const fork=polar(...b,reach*.52,a+.37);fork[2]=h*range(.44,.55)
      const tip=polar(x,y,h*(k<6?range(.65,.86):.92),reach,a)
      rod('#68533a',b,fork,r*.038,plants,4,r*.029)
      rod('#68533a',fork,tip,r*.028,plants,4,r*.014)
      mass(pick(['#75804a','#91934e','#627043','#777538']),tip[0],tip[1],tip[2]-.11*r,r*.39,r*.36,r*range(.24,.45),plants)
      const hold=seed
      const out=polar(x,y,tip[2]-.16*r,r*range(.62,.73),a+.52)
      rod('#68533a',fork,out,r*.02,plants,4,r*.01)
      mass(pick(['#89914e','#899554','#69753c']),out[0],out[1],out[2]-.08*r,r*.27,r*.27,r*.26,plants,5)
      seed=hold
    }
  }

  const busy=[]
  function reserve(x,y,r){
    if(!free(x,y,r)||busy.some(([u,v,w])=>hypot(u-x,v-y)<w+r+.1))return false
    busy.push([x,y,r]);return true
  }
  // Plant in drifts, preferentially at the edges. Keep the foreground open.
  const count=Math.round(20*scale)
  for(let j=0;j<count;j++){
    const tree=j<Math.round(2.65*scale),r=tree?range(4.5,6.4):range(1.16,2.61)
    for(let tries=0;tries<44;tries++){
      let x=range(r,W-r),y=range(r,D-r)
      if(j===0&&tries<16){x=range(.07,.22)*W;y=range(.36,.83)*D}
      if(j===1&&tries<16){x=range(.71,.93)*W;y=range(.55,.9)*D}
      if(tree&&y<.32*D||!reserve(x,y,r*1.06))continue
      oval('#ad8d6a',x,y,.003,r,r*.75,9,soil,.24)
      if(tree)mesquite(x,y,r)
      else if(j%3===0)ocotillo(x,y,r)
      else agave(x,y,r)
      // Larger weathered outcrops, then offshoots and fragments.
      for(let k=0;k<11;k++){
        const size=k===0?range(.9,2.35):k===1?range(.67,1.38):range(.14,.77)
        const [u,v]=polar(x,y,0,r+size+range(.14,3.9),range(0,tau))
        if(!reserve(u,v,size))continue
        if(k===1){agave(u,v,size);continue}
        if(k===0||size>.55)mass(pick(['#a88e70','#b9a286','#937456','#b5906a']),u,v,0,size,size*.79,size*range(.61,1.01),rock,5)
        else oval(pick(['#9d7c5a','#d0b492','#b19171']),u,v,.026,size,size*.69,5,rock,rnd()*tau)
      }
      break
    }
  }
  // Dense small growth near the rocks contrasts with open sand. Use a
  // second pass so the smaller plants never displace a tree or a boulder.
  for(const [x,y,r] of busy.slice()){
    if(r<.48)continue
    const n=1+Math.round(1.2*r)
    for(let j=0;j<n;j++){
      const t=range(.37,.81),[u,v]=polar(x,y,0,r+range(.63,2.6),tau*rnd())
      if(!reserve(u,v,t))continue
      for(let i=0;i<9;i++){
        const a=tau*rnd(),h=t*range(.5,1.6)
        const tip=polar(u,v,h,t*range(.25,.9),a)
        face(pick(['#96834c','#b29558','#92844e']),[polar(u,v,0,.1,a+PI/2),polar(u,v,0,.1,a-PI/2),tip],plants)
      }
    }
  }
  // A few low, hooded lamps pick out the paths after sunset. Limit their
  // share of the renderer's dynamic light budget to leave room indoors.
  const lamps=[]
  for(const path of paths){
    for(let i=2;i<path.length-3&&lamps.length<4;i++){
      const [x,y]=path[i],a=path[i-1],b=path[i+1]
      const axis=Math.atan2(b[1]-a[1],b[0]-a[0])
      const [u,v]=polar(x,y,0,2.52,axis+PI/2*(lamps.length%2?1:-1))
      if(lamps.some(p=>dist(p,[u,v])<14)||!reserve(u,v,.35))continue
      lamps.push([u,v])
      box('steel',u,v,.84,.335,.335,1.68,walk,axis)
      box('light',u,v,1.81,.29,.29,.26,walk,axis)
      box('steel',u,v,2,.46,.46,.12,walk,axis)
      i+=7
    }
  }
  return {az:26,el:33}
}

/** items use model envelope centres, x east and y north in feet, angle in
 *  degrees counterclockwise. Plinth geometry is entirely below model grade. */
export function compound(items,width,depth){
  const lots=items.map(placement)
  const out=draw((slug,kit)=>landscape(lots,width,depth,kit),'fieldcraft-site')
  for(const {data,place} of lots){
    for(const [material,layer,points,faces] of data.surfaces){
      const placed=points.map(place)
      for(const p of placed)for(let k=0;k<3;k++){
        if(p[k]<out.min[k])out.min[k]=p[k]
        if(p[k]>out.max[k])out.max[k]=p[k]
      }
      out.surfaces.push([material,layer,placed,faces])
    }
  }
  return out
}
