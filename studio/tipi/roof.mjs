import * as T from 'three'
const {PI,sin,cos,tan,hypot,sqrt,abs,min,max}=Math
const V=(...a)=>new T.Vector3(...a)
export const angle=55*PI/180,R=20*cos(angle),H=20*sin(angle), W=1.5/12, D=9.25/12
export const labels={A:'A · meeting pair',ply:'Plywood cheeks',B:'B · cross pair',tie:'Four-sided collar',seat:'Midpoint receiver',C:'C · diagonal',lower:'Second collar',E:'Infill rafter',skin:'Sunforger study',seam:'Seam & binding',deck:'Floor reference',trim:'Interior study'}
export const swatches={A:0xc25432,ply:0xf7cb72,B:0x198780,tie:0x655248,seat:0xed9751,C:0x5472ab,E:0x976582,lower:0x715859}
export function stats(n){
 const a=PI/n,edge=2*R*sin(a),flat=2*R*cos(a),area=flat*n*edge/4,alt=hypot(H,flat/2)
 return {edge,flat,area,alt,cloth:n*edge*alt/2,arc:2*n*Math.asin(edge/40),head:area*(1-6/H)**2}
}
export const stageOf={A:0,ply:1,B:2,tie:3,seat:3,C:4,lower:5,E:6,skin:7,seam:7,trim:7,deck:-1}
export const polar=(a,r,y,t=0)=>V(cos(a)*r-sin(a)*t,y,sin(a)*r+cos(a)*t)
function geometry(p,ind){
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(p.flatMap(q=>q.toArray()),3))
 g.setIndex(ind);g.computeVertexNormals();return g
}
// Planar prisms preserve the actual end planes at A, B and each receiver.
function prism(a,b){
 const n=a.length,p=[],ind=[]
 function face(poly){
  const j=p.length;p.push(...poly)
  for(let i=1;i<poly.length-1;i++)ind.push(j,j+i,j+i+1)
 }
 face([...a].reverse());face(b)
 for(let i=0;i<n;i++){const j=(i+1)%n;face([a[i],a[j],b[j],b[i]])}
 return geometry(p,ind)
}
function section(a,points,width,offset=0){
 const edge=t=>points.map(([r,y])=>polar(a,r,y,t))
 return prism(edge(offset-width/2),edge(offset+width/2))
}
export function crown(n=8){
 const root=new T.Group()
 root.userData.sides=n;root.name='Terlingua • '+n+' • concept only'
 let seq=0
 function add(g,key,color,axis=V(),extras={}){
  const mat=new T.MeshStandardMaterial({color,roughness:.88,side:T.DoubleSide,flatShading:key!=='skin'})
  const m=new T.Mesh(g,mat);m.name=labels[key]+' '+(++seq)
  m.userData={key,stage:stageOf[key],spread:axis.toArray(),...extras}
  m.castShadow=m.receiveShadow=true;root.add(m);return m
 }
 function box(key,a,r,y,len,h,w,c,dir=V(),t=0){
  return add(section(a,[[r-len/2,y-h/2],[r+len/2,y-h/2],[r+len/2,y+h/2],[r-len/2,y+h/2]],w,t),key,c,dir)
 }
 const wood={A:0xc07b45,B:0xb86a36,C:0xe2a564,E:0xc28456}
 function rafter(a,key,r,drop){
  const top=H-drop,k=top/(R-r),deep=D*hypot(1,k),foot=R-deep/k
  const pts=[[r,top-deep],[foot,0],[R,0],[r,top]]
  const run=hypot(R-r,top)
  add(section(a,pts,W),key,wood[key],polar(a,({A:.34,B:1.55,C:2.3,E:2.6})[key],key==='A'?.45:key==='B'?0:-.45),{azimuth:a,upperRadius:r,upperDrop:drop,outerLength:run})
 }
 for(let a of [0,PI])rafter(a,'A',0,0)
 for(let s of [1,-1]){
  const z=s*(W/2+.75/24)
  add(section(0,[[-1.32,H-2.08],[1.32,H-2.08],[.14,H-.26],[-.14,H-.26]],.75/12,z),'ply',0xf4c87e,V(0,.22,s*.82))
  rafter(s*PI/2,'B',W/2+.75/12,.34)
 }
 // Clip both tie ends directly to the narrow sides of adjacent timbers.
 function collar(count,rad,drop,key,rafterKey,thick,high){
  const a=PI/count,d=rad*cos(a),front=d+thick/2
  for(let j=0;j<count;j++){
   const t=(2*j+1)*a,side=x=>(x*sin(a)-W/2)/cos(a)
   const contour=y=>[polar(t,d-thick/2,y,-side(d-thick/2)),polar(t,d-thick/2,y,side(d-thick/2)),polar(t,front,y,side(front)),polar(t,front,y,-side(front))]
   add(prism(contour(H-drop-high),contour(H-drop)),key,0x935834,polar(t,.46,-.55))
   if(rafterKey){
    const off=.22
    box(key==='tie'?'seat':'lower',t,front+off/2,H-drop-.38,off,.76,.41,0xdb8b4f,polar(t,.87,-.62))
    rafter(t,rafterKey,front+off,drop)
   }
  }
 }
 collar(4,1.42,2.38,'tie',n===4?null:'C',.15,.55)
 if(n===16)collar(8,3.10,5.13,'lower','E',.15,.43)
 // Floor boards clipped to the polygon. These locate the footprint only.
 const {flat,edge}=stats(n)
 for(let x=-R+.01,i=0;x<R-.03;x+=.56,i++){
  const z=u=>min(...Array.from({length:n/2},(_,j)=>(flat/2-u*cos((2*j+1)*PI/n))/sin((2*j+1)*PI/n)))
  const e=min(R-.008,x+.548)
  const loop=y=>[V(x,y,-z(x)),V(x,y,z(x)),V(e,y,z(e)),V(e,y,-z(e))]
  add(prism(loop(-.26),loop(-.012)),'deck',[0x906747,0x976c49,0x8a6040,0x946a4c,0x845837][i%5])
 }
 const ap=flat/2,crest=H+.17,half=edge/2,rad=ap+.125
 const doors=n===16?[0,1]:[0]
 for(let j=0;j<n;j++){
  const a=(2*j+1)*PI/n,isDoor=doors.includes(j)
  const spread=polar(a,3,.6)
  // Normalized (u,v) over a single developed triangular face.
  function pt(u,v,out=0){
   const wave=.023*sin(u*27+j*12+v*3)+.012*sin(u*68+v*12)
   const belly=(.081*sin(PI*u*1.0)*sin(PI*v)+wave*v)*sin(u*PI)
   return polar(a,rad*v+out-belly,crest*(1-v)+.035*v,(u*2-1)*half*v*rad/ap)
  }
  function cloth(key,color,u0,u1,v0,v1,offset,nu=16,nv=26){
   let p=[],ind=[]
   for(let b=0;b<=nv;b++){
    const v=v0+(v1-v0)*b/nv,l=typeof u0==='function'?u0(v):u0,r=typeof u1==='function'?u1(v):u1
    for(let i=0;i<=nu;i++){
     const k=p.length;p.push(pt(l+(r-l)*i/nu,v,offset))
     if(b&&i)ind.push(k-nu-2,k-nu-1,k,k-nu-2,k,k-1)
    }
   }
   add(geometry(p,ind),key,color,spread,{bay:j})
  }
  const main=j%2?0xf0dbb8:0xf7e7c9
  const parts=isDoor?(n===16?(j===0?[-1]:[1]):[-1,1]):[0]
  for(const sign of parts){
   const mid=n===16?(sign<0?1:0):.5
   const gap=v=>min(.95*mid+.95*(1-mid),max(0,(v-.535)/.465)**.66*(n===16?.69:2.58/edge)/v)
   const l=sign>0?v=>mid+gap(v):0,r=sign<0?v=>mid-gap(v):1
   cloth('skin',main,l,r,.0001,1,0)
   cloth('seam',0xaa5435,l,r,.948,1,.018,14,3)
   cloth('seam',0x673929,l,r,.935,.942,.018,14,1)
   if(sign){
    const end=v=>mid+sign*gap(v)
    cloth('seam',0x8c4627,v=>end(v)-(sign<0?.018:0),v=>end(v)+(sign>0?.018:0),.536,1,.026,2,22)
   }
  }
  if(n!==16||j!==1)cloth('seam',0xd1ad7d,0,.009,.045,.999,.016,1,16)
  cloth('seam',0xb56b45,0,1,.0002,.096,.026,6,6)
  cloth('seam',0x75422b,0,1,.092,.099,.037,5,1)
 }
 // Woven floor mat and low cushions visible through the opening.
 const entry=n===16?PI/8:PI/n
 box('trim',entry,ap-3.45,.012,6.7,.032,4.2,0xb8542e)
 for(const t of [-1,1])for(let i=0;i<4;i++)box('trim',entry,ap-3.45+t*(2.92-i*.18),.035,.075,.009,4.19,[0x562d23,0xfad18d][i%2])
 for(let i=0;i<7;i++)box('trim',entry,ap-3.45,.033,2.3-abs(i-3)*.6,.01,.28,0xf6c884,V(),(i-3)*.28)
 return root
}
export function present(root,{stage=7,explode=0,mode='open',colors=false,selected='' }={}){
 for(const obj of root.children){
  const {key,stage:s,spread,bay}=obj.userData
  const skin=key==='skin'||key==='seam'
  obj.visible=(s<=stage||stage===1.5&&key==="B"&&obj.userData.azimuth<0)&&(!skin||mode!=='frame')
  if(skin&&mode==='open'&&(bay===0||(root.userData.sides>4&&(bay===1||bay===root.userData.sides-1))||(root.userData.sides===16&&(bay===2||bay===14))))obj.visible=false
  if(mode==='frame'&&key==='trim')obj.visible=false
  if(key==='deck'&&stage<3)obj.visible=false
  obj.position.fromArray(spread).multiplyScalar(explode)
  const mat=obj.material
  if(!obj.userData.baseColor)obj.userData.baseColor=mat.color.getHex()
  mat.color.set(colors&&swatches[key]?swatches[key]:obj.userData.baseColor)
  if(selected&&key===selected)mat.color.set(0xff9f28)
  mat.transparent=mode==='veil'&&skin
  mat.opacity=mat.transparent?.26:1
  mat.depthWrite=!mat.transparent
  mat.side=T.DoubleSide
 }
 return root
}
