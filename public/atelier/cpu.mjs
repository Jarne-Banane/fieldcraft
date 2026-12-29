import {stains as stain,silver} from './vista-finishes.mjs'
// Orthographic architectural viewer. Clip individual components in world
// space, then rasterize visible surfaces and glass into separate depth buffers.
const {ceil,round,min,max,sin,cos,sqrt,abs,PI}=Math,rad=PI/180
const noHit=-1e7, photo=1152, draft=440
function section(poly,h,cap){
  const out=[]
  let a=poly[poly.length-1],inside=a[2]<=h
  for(const b of poly){
    const next=b[2]<=h
    if(next!==inside){
      const t=(h-a[2])/(b[2]-a[2])
      const v=[a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1]),h]
      out.push(v);cap.push(v)
    }
    if(next)out.push(b)
    a=b;inside=next
  }
  return out
}
// A single wall mesh can turn corners and contain several doors and windows.
// Pair crossings of the section outline into convex strips for the rasterizer.
function sliceOutline(cap,h,add){
  const edges=[],ys=[]
  for(let i=0;i+1<cap.length;i+=2){
    let a=cap[i],b=cap[i+1]
    if(a[1]>b[1])[a,b]=[b,a]
    if(b[1]-a[1]<1e-7)continue
    edges.push([a,b,(b[0]-a[0])/(b[1]-a[1])])
    ys.push(a[1],b[1])
  }
  ys.sort((a,b)=>a-b)
  for(let i=1;i<ys.length;i++){
    const lower=ys[i-1],upper=ys[i]
    if(upper-lower<1e-7)continue
    const mid=(lower+upper)/2,hits=[]
    for(const [a,b,slope] of edges){
      if(mid<a[1]||mid>b[1])continue
      hits.push([a[0]+(lower-a[1])*slope,a[0]+(upper-a[1])*slope])
    }
    hits.sort((a,b)=>a[0]+a[1]-b[0]-b[1])
    for(let j=0;j+1<hits.length;j+=2){
      const [x0,x1]=hits[j],[x2,x3]=hits[j+1]
      add([[x0,lower,h],[x2,lower,h],[x3,upper,h],[x1,upper,h]],'#b56039',1)
    }
  }
}
// Keep project coordinates immutable. A view can lift the envelope away
// from the furnished floor without changing the downloadable model.
const deck={base:0,inside:0,detail:0,frame:1,shell:1,upper:2,roof:3}
export function assemblyTier(layer){return deck[layer]??1}
function compile(data,mode,cut,hidden){
  const h=mode==='Section'?data.min[2]+cut*(data.max[2]-data.min[2]):Infinity
  const solids=[],glazing=[],points=[],indices=new Map(),swatches=[],lights=[]
  const explode=mode==='Explode',levels=[],lampLevels=[]
  // Adjacent layers sometimes share point objects along a seam. During
  // separation each such point must be copied once per moving assembly.
  const maps=explode?[indices,new Map(),new Map(),new Map()]:[indices]
  let level=0
  const vertex=p=>{
    const index=maps[level]
    let id=index.get(p)
    if(id===undefined){
      id=points.length;index.set(p,id);points.push(p)
      if(explode)levels.push(level)
    }
    return id
  }
  function add(poly,material,grain,axis=0){
    if(poly.length<3)return
    const a=poly[0],b=poly[1],u=b[0]-a[0],v=b[1]-a[1],w=b[2]-a[2]
    let nx=0,ny=0,nz=0,len=0
    for(let k=2;k<poly.length&&len<1e-9;k++){
      const c=poly[k],x=c[0]-a[0],y=c[1]-a[1],z=c[2]-a[2]
      nx=v*z-w*y;ny=w*x-u*z;nz=u*y-v*x;len=sqrt(nx*nx+ny*ny+nz*nz)
    }
    if(len<1e-9)return
    let id=0
    if(material!=='glass'){
      id=1+swatches.length
      swatches.push([material,nx/len,ny/len,nz/len,grain,axis])
    }
    ;(id?solids:glazing).push({verts:poly.map(vertex),id})
  }
  let serial=0
  for(const [m,l,p,f] of data.surfaces){
    const grain=1+(((++serial*47)%101)-50)*.001
    if(l==='roof'&&(mode==='Plan'||mode==='Open roof')||l==='upper'&&mode==='Plan')continue
    if(explode){
      if(hidden.includes(l))continue
      level=assemblyTier(l)
    }
    if(p.every(v=>v[2]>h))continue
    const sliced=p.some(v=>v[2]>h),cap=[]
    let axis=0
    if(m in stain.Dark||m==='walnut'||m==='char'||m==='light'){
      let x=Infinity,y=Infinity,z=Infinity,X=-Infinity,Y=-Infinity,Z=-Infinity
      for(const v of p){
        x=min(x,v[0]);y=min(y,v[1]);z=min(z,v[2])
        X=max(X,v[0]);Y=max(Y,v[1]);Z=max(Z,v[2])
      }
      if(m==='light'&&lights.length<12){
        lights.push([(X+x)*.5,(Y+y)*.5,(Z+z)*.5])
        if(explode)lampLevels.push(level)
      }
      axis=Z-z>max(X-x,Y-y)?2:X-x>Y-y?0:1
    }
    for(const ord of f){
      const poly=ord.map(i=>p[i])
      add(sliced?section(poly,h,cap):poly,m,grain,axis)
    }
    if(cap.length>=3&&f.length>1){
      if(f.length>12&&l==='shell'){
        sliceOutline(cap,h,add)
        continue
      }
      let x=0,y=0
      for(const v of cap){x+=v[0];y+=v[1]}
      x/=cap.length;y/=cap.length
      const ordered=cap.sort((a,b)=>Math.atan2(a[1]-y,a[0]-x)-Math.atan2(b[1]-y,b[0]-x))
      const edge=ordered.filter((v,i)=>i===0||abs(v[0]-ordered[i-1][0])+abs(v[1]-ordered[i-1][1])>1e-7)
      add(edge,'#b56039',1)
    }
  }
  const total=points.length
  const pool={points,solids,glazing,swatches,lights,X:new Float32Array(total),Y:new Float32Array(total),Z:new Float32Array(total)}
  if(explode){
    const tiers=Array.from(new Set(levels)).sort()
    const source=points.slice(),lamps=lights.slice()
    // Fit the projection to the available canvas. On a phone favour a
    // vertical lift. On a wide screen let the assemblies fan out sideways.
    const [x,y,z]=data.max.map((v,i)=>v-data.min[i])
    const span=max(x,y),az=(data.camera.az??30)*rad
    const upper=levels.indexOf(2)!==-1
    const rank=[0,1,2,3].map(t=>tiers.indexOf(t))
    const delta=(a,b)=>a===0?(upper ? .81 : .88):b===3&&upper?1.25:upper?1.1:.9
    const steps=[0]
    for(let i=1;i<tiers.length;i++)steps.push(steps[i-1]+delta(tiers[i-1],tiers[i]))
    // Two light witness lines join each pair of tiers. Anchor the lines
    // at actual vertices near the corresponding left and right edges.
    pool.guides=[]
    const corners=tiers.map(()=>[null,null])
    const middle=(data.min[0]+data.max[0])/2
    for(let i=0;i<total;i++){
      const pair=corners[rank[levels[i]]],p=source[i]
      const score=Math.abs(p[0]-middle)-Math.abs(p[1])*.55
      const side=p[0]<middle?0:1
      if(!pair[side]||pair[side].score<score)pair[side]={score,i}
      levels[i]=steps[rank[levels[i]]];points[i]=[0,0,0]
    }
    for(let j=1;j<corners.length;j++)for(let s=0;s<2;s++){
      const a=corners[j-1][s],b=corners[j][s]
      if(a&&b)pool.guides.push([a.i,b.i])
    }
    for(let i=0;i<lamps.length;i++){lampLevels[i]=steps[rank[lampLevels[i]]];lights[i]=[0,0,0]}
    pool.spread=(amount,aspect)=>{
      const wide=min(1,max(0,(aspect-.53)/1.42))
      const run=amount*span*(.12+1.15*wide)
      const rise=amount*(.46*span*(1-.68*wide)+z*(upper ? .40 : .67))
      const dx=cos(az)*run,dy=sin(az)*run
      function place(v,s,t){
        v[0]=s[0]+dx*t;v[1]=s[1]+dy*t;v[2]=s[2]+rise*t
      }
      for(let i=0;i<total;i++)place(points[i],source[i],levels[i])
      for(let i=0;i<lamps.length;i++)place(lights[i],lamps[i],lampLevels[i])
    }
  }
  return pool
}
// Horizontal spans with linear depth interpolation. No triangulation, sorting
// or painter's-order approximations. Edges use half-open pixel intervals.
function raster(pool,faces,w,h,depth,ids,work){
  const {X,Y,Z}=pool, {lx,rx,lz,rz}=work
  for(let k=0;k<faces.length;k++){
    const {verts,id}=faces[k]
    let lower=h,upper=0
    for(let j=0;j<verts.length;j++){
      const y=Y[verts[j]]
      if(y<lower)lower=y
      if(y>upper)upper=y
    }
    lower=max(0,ceil(lower));upper=min(h,ceil(upper))
    if(lower>=upper)continue
    for(let y=lower;y<upper;y++){lx[y]=1e8;rx[y]=-1e8}
    let a=verts[verts.length-1]
    for(let j=0;j<verts.length;j++){
      const b=verts[j],ya=Y[a],yb=Y[b]
      const top=max(0,ceil(min(ya,yb))),end=min(h,ceil(max(ya,yb)))
      if(end>top){
        const dx=(X[b]-X[a])/(yb-ya),dz=(Z[b]-Z[a])/(yb-ya)
        let x=X[a]+dx*(top-ya),z=Z[a]+dz*(top-ya)
        for(let y=top;y<end;y++,x+=dx,z+=dz){
          if(x<lx[y]){lx[y]=x;lz[y]=z}
          if(x>rx[y]){rx[y]=x;rz[y]=z}
        }
      }
      a=b
    }
    for(let y=lower;y<upper;y++){
      const x0=max(0,ceil(lx[y])),x1=min(w,ceil(rx[y]))
      if(x1<=x0)continue
      const dz=(rz[y]-lz[y])/(rx[y]-lx[y])
      let z=lz[y]+dz*(x0-lx[y])
      for(let i=y*w+x0,end=y*w+x1;i<end;i++,z+=dz){
        if(z>depth[i]){depth[i]=z;if(ids)ids[i]=id}
      }
    }
  }
}
function workRows(h){
  return {lx:new Float32Array(h),rx:new Float32Array(h),lz:new Float32Array(h),rz:new Float32Array(h)}
}
// A pair of box filters approximates a soft penumbra. Work on a reduced
// occupancy mask so the result is inexpensive and reusable across orbits.
function penumbra(map,size,stride){
  const n=size/stride
  const p=new Float32Array(n*n),tmp=new Float32Array(n*n)
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    if(map[y*size+x]>.015)p[(y/stride|0)*n+(x/stride|0)]+=1/(stride*stride)
  }
  for(let k=0;k<2;k++){
    for(let y=0;y<n;y++)for(let x=2,i=y*n+2;x<n-2;x++,i++)tmp[i]=(p[i-2]+p[i-1]+p[i]+p[i+1]+p[i+2])*.2
    for(let i=n*2;i<(n-2)*n;i++)p[i]=(tmp[i-2*n]+tmp[i-n]+tmp[i]+tmp[i+n]+tmp[i+2*n])*.2
  }
  return {p,n,stride}
}
function soft(mask,x,y){
  const {n,p,stride}=mask
  const u=x/stride-.5,v=y/stride-.5
  if(u<=0||v<=0||u>=n-1||v>=n-1)return 0
  const i=u|0,j=v|0,f=u-i,t=v-j,k=i+j*n
  return ((1-f)*p[k]+f*p[k+1])*(1-t)+((1-f)*p[k+n]+f*p[k+n+1])*t
}
// Oblique projection to z=0 keeps the shadow footprint fixed as the camera moves.
function shadows(pool,size,sky=false){
  const {X,Y,Z,points}=pool
  let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity
  for(let i=0;i<points.length;i++){
    const [x,y,z]=points[i]
    X[i]=sky?x:x+.86*z;Y[i]=sky?y:y+.47*z;Z[i]=z
    x0=min(x0,X[i]);x1=max(x1,X[i]);y0=min(y0,Y[i]);y1=max(y1,Y[i])
  }
  const pad=sky?27:42
  const factor=(size-2*pad)/max(1,x1-x0,y1-y0)
  x0-=pad/factor;y0-=pad/factor
  for(let i=0;i<points.length;i++){X[i]=(X[i]-x0)*factor;Y[i]=(Y[i]-y0)*factor}
  const depth=new Float32Array(size*size).fill(noHit)
  raster(pool,pool.solids,size,size,depth,null,workRows(size))
  const mask=sky?penumbra(depth,size,2):size===photo?penumbra(depth,size,4):null
  return {depth,x0,y0,factor,size,mask}
}
function colors(pool,data,finish,night,eye,ids){
  // The furnished cabin contains many detailed faces behind walls. Only
  // evaluate lighting for the faces actually visible in this depth pass.
  const count=pool.swatches.length+1
  const lighting=pool.lighting??=new Float32Array(count*8)
  const seen=pool.seen??=new Uint8Array(count)
  seen.fill(0)
  for(let j=0;j<ids.length;j++)seen[ids[j]]=1
  for(let i=0;i<pool.swatches.length;i++){
    if(!seen[i+1])continue
    let [mat,x,y,z,grain,axis]=pool.swatches[i]
    const n=(i+1)*8
    const tint=stain[finish]?.[mat]||data.palette[mat]||mat
    const rgb=parseInt(tint.slice(1),16)
    const timber=mat in stain.Dark||mat==='walnut'||mat==='char'
    const metal=silver.has(mat)||mat==='zinc'||mat==='steel'||mat==='roof'||mat==='solar'
    const facing=eye[0]*x+eye[1]*y+eye[2]*z
    if(facing<0){x=-x;y=-y;z=-z}
    const incidence=max(0,(-.86*x-.47*y+z)*.714)
    const spec=metal?.25*(1-abs(facing))+.084*z:0
    const exposure=(timber?grain:1)*(night?.81:1)
    lighting[n]=(rgb>>16)*exposure
    lighting[n+1]=(rgb>>8&255)*exposure
    lighting[n+2]=(rgb&255)*exposure
    lighting[n+3]=.683+.14*z+.052*x+spec
    lighting[n+4]=incidence*.488
    lighting[n+5]=mat==='light'?2:timber?1:metal?3:0
    lighting[n+6]=max(.74,min(4,.66/max(incidence,.1)))
    lighting[n+7]=axis===2?(abs(x)>.6?4:5):abs(z)>.6?axis:2+axis
  }
  return lighting
}
function contact(v,b,d,limit){
  const left=v[d-b]-v[d],right=v[d+b]-v[d]
  const a=left>0&&left<limit?left:0,c=right>0&&right<limit?right:0
  return max(0,(a+c)-max(0,min(limit,-left))-max(0,min(limit,-right)))/limit
}
// Resolve the remaining stairsteps after oversampling. Contrast normal to
// the edge is preserved on straight vertical and horizontal cuts.
function smoothEdges(dst,src,w,h){
  src.set(dst)
  const stride=4*w
  for(let y=1;y<h-1;y++){
    const start=y*stride
    for(let x=start+4;x<start+stride-4;x+=4){
      const i=x+1,here=src[i]
      const a=src[i-4],b=src[i+4],c=src[i-stride],d=src[i+stride]
      const range=max(a,b,c,d,here)-min(a,b,c,d,here)
      if(range<23)continue
      const dx=abs(a-here)+abs(b-here),dy=abs(c-here)+abs(d-here)
      const edge=min(dx,dy)/(dx+dy)
      const weight=min(.132,.022+.238*edge)
      for(let j=x;j<x+3;j++){
        dst[j]=src[j]+(src[j-4]+src[j+4]+src[j-stride]+src[j+stride]-4*src[j])*weight
      }
    }
  }
}
function timber(axis,x,y,z){
  const u=axis===4?y:axis===5?x:axis<2?(axis?x:y):z
  const v=axis>3?z:axis%2?y:x
  const grain=u*33+.91*sin(v*1.23+u*.94)
  return .024*sin(grain)+.022*sin(grain*.374+v*.29)
}
export function cpu(canvas,data){
  const ctx=canvas.getContext('2d',{alpha:false})
  let pooled,signature='',shadow,ambient,buf,destroyed=false,last='',offset='',plan=null
  function render({az=30,el=22,zoom=1,panX=0,panY=0,mode='Exterior',cut=.5,finish='Natural',night=false,alphaLand=false,drag=false,spread=.85,hidden=[]}={}){
    const cw=canvas.clientWidth,ch=canvas.clientHeight
    if(destroyed||!cw||!ch)return
    const ratio=min(drag?1:max(1.88,globalThis.devicePixelRatio||1),sqrt((drag?146000:1560000)/(cw*ch)),(drag?640:1900)/max(cw,ch))
    const w=max(1,round(cw*ratio)),h=max(1,round(ch*ratio)),pixels=w*h
    // The resize observer also fires on mount. Keep the completed frame.
    const key=[cw,ch,w,h,az,el,zoom,panX,panY,mode,cut,finish,night,drag,spread,hidden].join('|')
    if(last===key&&w===canvas.width&&h===canvas.height)return
    if(!buf||w!==canvas.width||h!==canvas.height){
      canvas.width=w;canvas.height=h
      buf={img:ctx.createImageData(w,h),depth:new Float32Array(pixels),glass:new Float32Array(pixels),ids:new Uint32Array(pixels),work:workRows(h)}
    }
    const next=mode+(mode==='Section'?cut:mode==='Explode'?hidden.join(','):'')
    if(signature!==next||!pooled){
      signature=next;pooled=compile(data,mode,cut,hidden);shadow=ambient=null;offset=''
    }
    const pool=pooled
    if(pool.spread){
      const nextOffset=spread+'@'+cw+'/'+ch
      if(nextOffset!==offset){
        pool.spread(spread,cw/ch);shadow=ambient=null;offset=nextOffset
      }
    }
    if(!shadow||!drag&&shadow.size<photo)shadow=shadows(pool,drag?draft:photo)
    if(!drag&&!ambient)ambient=shadows(pool,320,true)
    const {X,Y,Z,points}=pool
    const {depth,glass,ids,work,img}=buf
    const sa=sin(az*rad),ca=cos(az*rad),se=sin(el*rad),ce=cos(el*rad)
    const ux=sa*se,uy=-ca*se,uz=-ce,fx=sa*ce,fy=-ca*ce,fz=se
    let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity
    for(let i=0;i<points.length;i++){
      const [x,y,z]=points[i]
      X[i]=ca*x+sa*y;Y[i]=ux*x+uy*y+uz*z;Z[i]=fx*x+fy*y+fz*z
      x0=min(x0,X[i]);y0=min(y0,Y[i]);x1=max(x1,X[i]);y1=max(y1,Y[i])
    }
    // Keep the complete building's framing stationary while the section moves.
    if(mode==='Section'){
      for(const s of data.surfaces)for(const p of s[2]){
        const x=ca*p[0]+sa*p[1],y=ux*p[0]+uy*p[1]+uz*p[2]
        x0=min(x0,x);y0=min(y0,y);x1=max(x1,x);y1=max(y1,y)
      }
    }
    const explode=mode==='Explode'
    const fit=zoom*min(w*(explode ? .91 : .87)/max(1,x1-x0),h*(explode ? .91 : .81)/max(1,y1-y0))
    const cx=w*.5-(x0+x1)*.5*fit+panX*ratio,cy=h*(explode ? .5 : .483)-(y0+y1)*.5*fit+panY*ratio
    plan=mode==='Plan'?{cx,cy,fit,w,h,cw,ch}:null
    for(let i=0;i<points.length;i++){X[i]=cx+X[i]*fit;Y[i]=cy+Y[i]*fit}
    depth.fill(noHit);glass.fill(noHit);ids.fill(0)
    raster(pool,pool.solids,w,h,depth,ids,work)
    raster(pool,pool.glazing,w,h,glass,null,work)
    const c=colors(pool,data,finish,night,[fx,fy,fz],ids)
    const {depth:map,factor,size,x0:sx,y0:sy}=shadow
    const dst=img.data, limit=12/fit,step=max(2,round(3*ratio))
    const plane=max(.028,se)
    let seed=197
    // A small percentage-closer filter around the light sample keeps thin
    // battens legible. The contact term only darkens concave depth changes.
    for(let y=0,i=0;y<h;y++){
      const v=(y-cy)/fit,gy=v*ce/plane
      const yy=y/h
      for(let x=0;x<w;x++,i++){
        const id=ids[i]*8,u=(x-cx)/fit,d=id?depth[i]:gy
        const wx=u*ca+v*ux+d*fx,wy=u*sa+v*uy+d*fy,wz=id?v*uz+d*fz:0
        const a=(wx+.86*wz-sx)*factor,b=(wy+.47*wz-sy)*factor
        let sun=1,ao=1,r,g,blue
        if(a>2&&b>2&&a<size-3&&b<size-3){
          const px=a|0,py=b|0,j=px+py*size
          const height=wz+(id?c[id+6]:.38)/factor
          if(drag)sun=map[j]>height?0:1
          else{
            const f=a-px,t=b-py
            const v0=(map[j]>height?0:1-f)+(map[j+1]>height?0:f)
            const v1=(map[j+size]>height?0:1-f)+(map[j+size+1]>height?0:f)
            sun=(1-t)*v0+t*v1
            if(!id){
              sun=.16*sun+.84*(1-soft(shadow.mask,a,b))
            }
          }
        }
        seed=Math.imul(seed,1664525)+1013904223|0
        const noise=drag?0:(seed>>24)*.021
        if(!drag){
          const ax=(wx-ambient.x0)*ambient.factor,ay=(wy-ambient.y0)*ambient.factor
          if(ax>1&&ay>1&&ax<319&&ay<319){
            if(!id)ao-=(explode ? .044 : .236)*soft(ambient.mask,ax,ay)
            else{
              const ix=ax|0,iy=ay|0,fx=ax-ix,fy=ay-iy,j=iy*320+ix
              const z=ambient.depth,test=wz+.19
              const north=(z[j]>test?1-fx:0)+(z[j+1]>test?fx:0)
              const south=(z[j+320]>test?1-fx:0)+(z[j+321]>test?fx:0)
              ao-=.141*(north*(1-fy)+south*fy)*soft(ambient.mask,ax,ay)
            }
          }
        }
        if(!id){
          const grade=yy*10-16*((x/w-.5)**2)+noise
          const contactShade=explode?7:night?10:45
          const lit=grade-contactShade*(1-sun)
          r=((night?27:235)+lit)*ao;g=((night?34:230)+lit)*ao;blue=((night?46:218)+lit*.91)*ao
        }else{
          if(!drag&&x>step&&x<w-step&&y>step&&y<h-step){
            ao-=.132*(contact(depth,step,i,limit)+contact(depth,step*w,i,limit))
            ao-=.076*(contact(depth,1,i,limit*.38)+contact(depth,w,i,limit*.38))
          }
          const k=c[id+5]
          const surface=drag?0:k===1?timber(c[id+7],wx,wy,wz):k===3?.046*sin(yy*6.3+.76):0
          const sky=c[id+3]+surface,direct=c[id+4]*sun
          r=c[id]*(sky*(night?.58:.987)+direct*(night?.7:1.09))*ao+noise
          g=c[id+1]*(sky*(night?.736:1)+direct*(night?.787:1.025))*ao+noise
          blue=c[id+2]*(sky*(night?.976:1.018)+direct*(night?1:.934))*ao+noise
          if(k===2){r=255;g=213;blue=134}
        }
        if(night&&!drag){
          let glow=0
          for(let j=0;j<pool.lights.length;j++){
            const p=pool.lights[j],dx=wx-p[0],dy=wy-p[1],dz=wz-p[2]
            const d2=dx*dx+dy*dy+dz*dz
            if(d2<69&&dz<.8)glow+=max(0,1/(1+d2*.142)-.092)*min(1,.84-dz)
          }
          glow=min(glow,1.14)
          r+=glow*146;g+=glow*74;blue+=glow*17
        }
        if(glass[i]>d+.0001){
          const reflection=night?(.43+.16*yy):(.45+.16*yy)
          const glint=(.56-yy)*103
          r=r*(1-reflection)+(night?249:95+glint)*reflection
          g=g*(1-reflection)+(night?159:131+glint)*reflection
          blue=blue*(1-reflection)+(night?66:145+glint)*reflection
        }
        dst[i*4]=r;dst[i*4+1]=g;dst[i*4+2]=blue;dst[i*4+3]=alphaLand&&!id&&glass[i]===noHit?0:255
      }
    }
    if(!drag&&explode&&spread>.15){
      for(const [a,b] of pool.guides){
        const dx=X[b]-X[a],dy=Y[b]-Y[a],len=Math.hypot(dx,dy)
        for(let t=0;t<len;t++){
          if(t/ratio%7>3.7)continue
          const x=round(X[a]+dx*t/len),y=round(Y[a]+dy*t/len)
          if(x<0||y<0||x>=w||y>=h)continue
          const j=y*w+x
          if(ids[j]||glass[j]>noHit)continue
          const c=night?229:96
          for(let q=j*4;q<j*4+3;q++)dst[q]=.4*dst[q]+.6*c
        }
      }
    }
    if(!drag){
      if(!buf.copy)buf.copy=new Uint8ClampedArray(dst.length)
      smoothEdges(dst,buf.copy,w,h)
    }
    ctx.putImageData(img,0,0)
    last=key
  }
  function dispose(){destroyed=true;pooled=buf=shadow=ambient=data=null}
  // In plan view, the camera is fixed at azimuth 0 and elevation 90.
  // Invert the exact raster projection, including subpixel rounding, so
  // the two picked locations stay put while the user pans and zooms.
  function locate(x,y){
    if(!plan)return null
    const {cx,cy,fit,w,h,cw,ch}=plan
    return [(x*w/cw-cx)/fit,(cy-y*h/ch)/fit]
  }
  function annotate(points,keyboard){
    if(!plan||!buf||!ctx.setTransform)return
    const {cx,cy,fit,w,h,cw,ch}=plan
    const sx=cw/w,sy=ch/h
    const marks=points.map(([x,y])=>[(cx+fit*x)*sx,(cy-fit*y)*sy])
    ctx.putImageData(buf.img,0,0)
    ctx.save()
    ctx.setTransform(1/sx,0,0,1/sy,0,0)
    ctx.lineCap='round'
    const line=(a,b,width,color)=>{
      ctx.beginPath();ctx.strokeStyle=color;ctx.lineWidth=width
      ctx.moveTo(...a);ctx.lineTo(...b);ctx.stroke()
    }
    const paper='#fffbf2',clay='#a73d16'
    const scale=fit*sx
    const feet=[20,10,5,2,1,.5,.25,.125].find(v=>scale*v<min(cw*.3,105))
    if(feet&&ch>175){
      const y=ch-15,x=16,end=x+feet*scale
      for(const [width,color] of [[4,paper],[1.65,'#30342c']]){
        line([x,y],[end,y],width,color)
        line([x,y],[x,y-6],width,color)
        line([end,y],[end,y-6],width,color)
      }
      const label=feet>=1?feet+'′':feet*12+'″'
      ctx.font='600 13px DM, sans-serif'
      ctx.textBaseline='bottom';ctx.lineWidth=3
      ctx.strokeStyle=paper;ctx.strokeText(label,end+8,y+4)
      ctx.fillStyle='#30342c';ctx.fillText(label,end+8,y+4)
    }
    if(marks.length===2){
      line(marks[0],marks[1],5,paper)
      line(marks[0],marks[1],2.4,clay)
    }
    for(const [x,y] of marks){
      ctx.beginPath();ctx.arc(x,y,5,0,PI*2)
      ctx.fillStyle=clay;ctx.fill();ctx.lineWidth=2.4;ctx.strokeStyle=paper;ctx.stroke()
    }
    if(keyboard){
      const x=cw*.5,y=ch*.5
      for(const [width,color] of [[4,paper],[1.6,clay]]){
        line([x-8,y],[x+8,y],width,color)
        line([x,y-8],[x,y+8],width,color)
      }
    }
    ctx.restore()
  }
  return {render,locate,annotate,dispose}
}
