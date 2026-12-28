// Orthographic architectural viewer. Clip individual components in world
// space, then rasterize visible surfaces and glass into separate depth buffers.
const {ceil,round,min,max,sin,cos,sqrt,abs,PI}=Math,rad=PI/180
const noHit=-1e7, photo=1152, draft=440
const stain={
  Dark:{oak:'#634532',cedar:'#603926',pine:'#906a4c'},
  Blond:{oak:'#e7c491',cedar:'#d6ad79',pine:'#edcf9b'}
}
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
function compile(data,mode,cut){
  const h=mode==='Section'?data.min[2]+cut*(data.max[2]-data.min[2]):Infinity
  const solids=[],glazing=[],points=[],indices=new Map(),swatches=[],lights=[]
  const vertex=p=>{
    let id=indices.get(p)
    if(id===undefined){id=points.length;indices.set(p,id);points.push(p)}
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
    if(p.every(v=>v[2]>h))continue
    const sliced=p.some(v=>v[2]>h),cap=[]
    let axis=0
    if(m in stain.Dark||m==='walnut'||m==='char'||m==='light'){
      let x=Infinity,y=Infinity,z=Infinity,X=-Infinity,Y=-Infinity,Z=-Infinity
      for(const v of p){
        x=min(x,v[0]);y=min(y,v[1]);z=min(z,v[2])
        X=max(X,v[0]);Y=max(Y,v[1]);Z=max(Z,v[2])
      }
      if(m==='light'&&lights.length<12)lights.push([(X+x)*.5,(Y+y)*.5,(Z+z)*.5])
      axis=Z-z>max(X-x,Y-y)?2:X-x>Y-y?0:1
    }
    for(const ord of f){
      const poly=ord.map(i=>p[i])
      add(sliced?section(poly,h,cap):poly,m,grain,axis)
    }
    if(cap.length>=3&&f.length>1){
      let x=0,y=0
      for(const v of cap){x+=v[0];y+=v[1]}
      x/=cap.length;y/=cap.length
      const ordered=cap.sort((a,b)=>Math.atan2(a[1]-y,a[0]-x)-Math.atan2(b[1]-y,b[0]-x))
      const edge=ordered.filter((v,i)=>i===0||abs(v[0]-ordered[i-1][0])+abs(v[1]-ordered[i-1][1])>1e-7)
      add(edge,'#b56039',1)
    }
  }
  const total=points.length
  return {points,solids,glazing,swatches,lights,X:new Float32Array(total),Y:new Float32Array(total),Z:new Float32Array(total)}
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
function colors(pool,data,finish,night,eye){
  const lighting=new Float32Array((pool.swatches.length+1)*8)
  pool.swatches.forEach(([mat,x,y,z,grain,axis],i)=>{
    const n=(i+1)*8
    const tint=stain[finish]?.[mat]||data.palette[mat]||mat
    const rgb=parseInt(tint.slice(1),16)
    const timber=mat in stain.Dark||mat==='walnut'||mat==='char'
    const metal=mat==='zinc'||mat==='steel'||mat==='roof'||mat==='solar'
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
  })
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
  let pooled,signature='',shadow,ambient,buf,destroyed=false,last=''
  function render({az=30,el=22,zoom=1,panX=0,panY=0,mode='Exterior',cut=.5,finish='Natural',night=false,drag=false}={}){
    const cw=canvas.clientWidth,ch=canvas.clientHeight
    if(destroyed||!cw||!ch)return
    const ratio=min(drag?1:max(1.88,globalThis.devicePixelRatio||1),sqrt((drag?146000:1560000)/(cw*ch)),(drag?640:1900)/max(cw,ch))
    const w=max(1,round(cw*ratio)),h=max(1,round(ch*ratio)),pixels=w*h
    // The resize observer also fires on mount. Keep the completed frame.
    const key=[cw,ch,w,h,az,el,zoom,panX,panY,mode,cut,finish,night,drag].join('|')
    if(last===key&&w===canvas.width&&h===canvas.height)return
    if(!buf||w!==canvas.width||h!==canvas.height){
      canvas.width=w;canvas.height=h
      buf={img:ctx.createImageData(w,h),depth:new Float32Array(pixels),glass:new Float32Array(pixels),ids:new Uint32Array(pixels),work:workRows(h)}
    }
    const next=mode+(mode==='Section'?cut:'')
    if(signature!==next||!pooled){
      signature=next;pooled=compile(data,mode,cut);shadow=ambient=null
    }
    const pool=pooled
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
    const fit=zoom*min(w*.87/max(1,x1-x0),h*.81/max(1,y1-y0))
    const cx=w*.5-(x0+x1)*.5*fit+panX*ratio,cy=h*.483-(y0+y1)*.5*fit+panY*ratio
    for(let i=0;i<points.length;i++){X[i]=cx+X[i]*fit;Y[i]=cy+Y[i]*fit}
    depth.fill(noHit);glass.fill(noHit);ids.fill(0)
    raster(pool,pool.solids,w,h,depth,ids,work)
    raster(pool,pool.glazing,w,h,glass,null,work)
    const c=colors(pool,data,finish,night,[fx,fy,fz])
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
            if(!id)ao-=.236*soft(ambient.mask,ax,ay)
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
          const contactShade=night?10:45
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
        dst[i*4]=r;dst[i*4+1]=g;dst[i*4+2]=blue;dst[i*4+3]=255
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
  return {render,dispose}
}
