import * as T from 'three'
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js'
import {GLTFExporter} from 'three/examples/jsm/exporters/GLTFExporter.js'
import {crown,present,stats,swatches,labels,stageOf,H,R} from './roof.mjs'
const $=id=>document.getElementById(id),all=s=>Array.from(document.querySelectorAll(s))
const {PI,cos,sin,ceil,round,min,max}=Math, V=(...v)=>new T.Vector3(...v)
let layout='bay',n=8,model,stage=7,mode='open',view='whole',selected='',spin=false,dirty=true
const presets=[4,8,16],names=['Square','Octagon','16 sides']
function save(blob,name){
 const link=document.createElement('a')
 link.href=URL.createObjectURL(blob);link.download=name;link.click()
 setTimeout(()=>URL.revokeObjectURL(link.href),15000)
}
const pressed=(e,on)=>e.setAttribute('aria-pressed',String(on))
function cards(){
 $('cards').innerHTML=presets.map((s,i)=>{
  const t=stats(s),poly=r=>Array.from({length:s},(_,j)=>[110+r*cos(2*PI*j/s),97+r*sin(2*PI*j/s)].join(',')).join(' ')
  const lines=Array.from({length:s},(_,j)=>'<line x1="110" y1="97" x2="'+(110+86*cos(2*PI*j/s))+'" y2="'+(97+86*sin(2*PI*j/s))+'" stroke="#826c48" stroke-width=".7"/>').join('')
  return '<button class="card" data-n="'+s+'"><svg viewBox="0 0 220 194" aria-hidden="true"><circle cx="110" cy="97" r="86" fill="none" stroke="#aa9982" stroke-dasharray="3 4"/><polygon points="'+poly(86)+'" fill="#eadbc2" stroke="#9e5735" stroke-width="1.5"/><polygon points="'+poly(86*(1-6/H))+'" fill="#a9beae" stroke="#345349"/>'+lines+'</svg><div class="micro">'+s+' faces · '+t.edge.toFixed(1)+'′ per edge</div><h3>'+names[i]+'</h3><p>'+['The simplest crown. Only A and B, with four long spans of fabric.','Four C rafters land at the collar midpoints. All eight bays share one pattern.','Eight infill rafters end at a second collar. More joints, narrower fabric bays.'][i]+'</p><div class="between"><span>'+round(t.area)+' ft² floor</span><span>'+round(t.head)+' ft² at 6′</span></div></button>'
 }).join('')
}
function net(){
 const {edge,cloth,arc,alt}=stats(n),width=+$('bolt').value,feet=width/12,count=ceil(edge/feet)
 $('inches').textContent=width+'″'
 $('fabric').innerHTML='One face spans <strong>'+edge.toFixed(2)+' feet</strong> at the hem and rises '+alt.toFixed(2)+' feet along its middle. The full ideal skin covers <strong>'+round(cloth)+' square feet</strong> before the door opening.'
 $('yard').innerHTML='At this width the base spans <strong>'+count+' strip'+(count>1?'s':'')+'</strong> when laid parallel to the face centerline. The area alone equals '+(cloth/feet/3).toFixed(1)+' linear yards. Offcuts, seams, laps, shrinkage and hems increase the order.'
 let s='<rect width="500" height="420" fill="#fffaed"/><g fill="#263b34" font-family="Arial" font-size="13"><text x="12" y="20">UNFOLDED COVER  /  '+n+' FACES</text>'
 const pt=i=>{const a=(i/n-.5)*arc;return (250+205*sin(a))+','+(241-205*cos(a))}
 for(let i=0;i<n;i++)s+='<polygon points="250,241 '+pt(i)+' '+pt(i+1)+'" fill="'+(i===0?'#bc613e':i%2?'#f0dfc5':'#f9eedc')+'" stroke="#9f7c52"/>'
 const wrapping=layout==='wrap'
 const peakSpan=205*(1-cos(arc/2)),band=feet*205/20,numBands=ceil(peakSpan/band)
 if(wrapping){
   const outer=Array.from({length:n+1},(_,i)=>pt(i)).join(' ')
   s+='<defs><clipPath id="fan"><path d="M250 241 L'+outer+' Z"/></clipPath></defs><g clip-path="url(#fan)">'
   for(let i=0;i<numBands;i++){
     s+='<rect x="8" width="484" y="'+(36+i*band)+'" height="'+band+'" stroke="#184338" stroke-width="1.5" fill="'+(i%2?'#8dae99':'#ccbea0')+'" fill-opacity=".82"/>'
   }
   for(let i=1;i<n;i++)s+='<path d="M250 241 L'+pt(i)+'" stroke="#766751" stroke-width="1" stroke-dasharray="5 4"/>'
   s+='</g>'
   $('yard').innerHTML='<strong>'+numBands+' parallel bands</strong> span the flat drawing. The area alone equals '+(cloth/feet/3).toFixed(1)+' linear yards. The two short ends of the last band may be separate pieces. Allow more for waste, shrinkage and finishing.'
 }
 $('seamNote').textContent=wrapping?'Solid lines are strip joins, dashed lines are roof folds. This layout trades repeated triangle cuts for long seams and an awkward full-size cover. It still needs a closure and cap.':'With the strips running up the slope, one template handles every bay. The door and the cap need separate details. Strip count ignores seam take-up.'
 const l=alt*8.9,b=edge*8.9/2
 s+='<text x="250" y="268" text-anchor="middle">20′ radial edges · '+(arc*180/PI).toFixed(1)+'° total</text><path stroke="#d5bf9f" d="M12 306H488"/><text x="12" y="331">ONE BAY</text>'
 s+='<polygon points="195,365 '+(195+l)+','+(365-b)+' '+(195+l)+','+(365+b)+'" fill="#f3dfb9" stroke="#995637"/>'
 for(let i=1;i<count;i++){
  const offset=(i-count/2)*feet*8.9
  s+='<line x1="'+(195+l*Math.abs(offset)/b)+'" y1="'+(365+offset)+'" x2="'+(195+l)+'" y2="'+(365+offset)+'" stroke="#a04d28" stroke-dasharray="4 3"/>'
 }
 s+='<text x="12" y="358">'+count+' across at '+width+'″</text><text x="12" y="378">'+alt.toFixed(2)+'′ face height</text><text x="394" y="369">'+edge.toFixed(2)+'′</text></g>'
 $('net').setAttribute('viewBox','0 0 500 450')
 if(wrapping)s=s.replace('UNFOLDED COVER','STRIP LAYOUT').replace('ONE BAY','BAY REFERENCE')
 $('net').innerHTML=s.replace('height="420"','height="450"')
}
cards();net()
$('bolt').oninput=net
$('pattern').onclick=()=>save(new Blob([new XMLSerializer().serializeToString($('net'))],{type:'image/svg+xml'}),'Terlingua-'+n+'-net-study.svg')
const host=$('mount'),scene=new T.Scene(),cam=new T.PerspectiveCamera(38,1,.035,300)
const canvas=document.createElement('canvas')
canvas.tabIndex=0;canvas.setAttribute('aria-label','Orbit the Terlingua frame. Arrow keys turn the model. Plus and minus zoom.')
host.append(canvas)
let renderer,ctx
try{
 const context=canvas.getContext('webgl2',{antialias:true,alpha:true,preserveDrawingBuffer:true})
 if(!context)throw Error('No WebGL')
 renderer=new T.WebGLRenderer({canvas,context,alpha:true,antialias:true,preserveDrawingBuffer:true})
 renderer.setPixelRatio(min(devicePixelRatio,2))
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
 renderer.setClearColor(0,0)
}catch{ctx=canvas.getContext('2d')}
const control=new OrbitControls(cam,canvas)
control.minDistance=.5;control.maxDistance=98
control.maxPolarAngle=PI*.95;control.enableDamping=false;control.zoomSpeed=.83
control.addEventListener('change',()=>{dirty=true})
const light=new T.DirectionalLight(0xffe1b9,2.3)
light.position.set(16,28,9);light.castShadow=true
light.shadow.mapSize.set(2048,2048)
Object.assign(light.shadow.camera,{left:-19,right:19,top:22,bottom:-18,near:.1,far:68})
light.shadow.normalBias=.016;light.shadow.bias=-.00018
const rim=new T.DirectionalLight(0xffe6b9,1.2);rim.position.set(-9,10,-18)
scene.add(new T.HemisphereLight(0xfff9e9,0xe7ceb1,1.85),light,rim)
const base=new T.Mesh(new T.CircleGeometry(30,96),new T.ShadowMaterial({opacity:.21}))
base.rotation.x=-PI/2;base.position.y=-.29;base.receiveShadow=true;scene.add(base)
const grid=new T.GridHelper(44,22,0xb9a88d,0xb9a88d)
grid.position.y=-.28;grid.material.transparent=true;grid.material.opacity=.27;scene.add(grid)
// Lightweight hidden-surface fallback for systems without accelerated graphics.
const sun=light.position.clone().normalize()
function draft(){
 const w=canvas.width,h=canvas.height,c=ctx,faces=[]
 if(!c)return
 c.clearRect(0,0,w,h);cam.updateMatrixWorld();model.updateMatrixWorld()
 const project=p=>{const v=p.clone().project(cam);return [(v.x+1)*w/2,(1-v.y)*h/2,v.z]}
 for(const m of model.children){
  if(!m.visible)continue
  const g=m.geometry,q=g.attributes.position,idx=g.index.array
  const p=Array.from({length:q.count},(_,i)=>V().fromBufferAttribute(q,i).applyMatrix4(m.matrixWorld)),v=p.map(project)
  for(let k=0;k<idx.length;k+=3){
   const a=idx[k],b=idx[k+1],e=idx[k+2],u=v[a],r=v[b],t=v[e]
   if(u[2]>1||r[2]>1||t[2]>1)continue
   const norm=p[b].clone().sub(p[a]).cross(p[e].clone().sub(p[a])).normalize()
   const color=m.material.color.clone().multiplyScalar(.55+.52*Math.abs(norm.dot(sun))).getStyle()
   faces.push([u[2]+r[2]+t[2],u,r,t,color,m.material.opacity])
  }
 }
 for(const [,a,b,e,col,alpha] of faces.sort((a,b)=>b[0]-a[0])){
  c.globalAlpha=alpha;c.fillStyle=c.strokeStyle=col;c.beginPath();c.moveTo(...a.slice(0,2));c.lineTo(...b.slice(0,2));c.lineTo(...e.slice(0,2));c.closePath();c.fill();c.stroke()
 }
 c.globalAlpha=1
}
function draw(){
 if(renderer)renderer.render(scene,cam);else draft()
 dirty=false
}
function camera(name){
 view=name
 const f=max(1,1.12/cam.aspect),boom=+$('explode').value/100
 const a=n===4?.69:.42
 const params={flat:[2.85,.92,.42,42*f],whole:[6.65,a,.17,42*f+boom*9],peak:[H-1.94,1.05,.16,(8.65+6*boom)*max(1,.94/cam.aspect)],plan:[.05,.45,PI/2-.0001,39*f+boom*9],inside:[H-2,1.35,-1.35,10.3]}
 const [y,theta,elev,d]=params[name]
 cam.fov=name==='inside'?78:38;cam.updateProjectionMatrix()
 const flat=stage===1.5
 control.target.set(0,flat?2.8:y,flat?7.6:0)
 cam.position.set(cos(theta)*cos(elev)*d,sin(elev)*d,sin(theta)*cos(elev)*d).add(control.target)
 cam.lookAt(control.target);control.update();dirty=true
 all('[data-view]').forEach(b=>pressed(b,b.dataset.view===name))
}
function resize(){
 const w=max(host.clientWidth,1),h=max(host.clientHeight,1)
 if(renderer)renderer.setSize(w,h,false)
 else{canvas.width=w*min(1.6,devicePixelRatio);canvas.height=h*min(1.6,devicePixelRatio)}
 cam.aspect=w/h;camera(view)
}
const descriptions=[
 ['A · meeting pair','Their plumb ends meet on one plane at the point. The 20-foot dimension follows the outside corner line.'],
 ['Plywood cheeks','Two gussets sandwich the A pair. Rotate around the point to see both outside faces.'],
 ['B · cross pair','A B end faces each gusset, slightly below the top. A fastening and bearing detail is still required.'],
 ['The collar','Four short ties close a square between A and B. The midpoint blocks receive the diagonals in the eight- and sixteen-sided studies.'],
 ['C · four diagonals','Each shorter C end meets a midpoint receiver. The cover bridges the remaining short distance to the apex.'],
 ['Second collar','A second, wider band spans the eight A, B and C members. This is one possible location for another set of receivers.'],
 ['Eight infill members','These end at the second collar. They divide the hem into sixteen bays without crowding the tip.'],
 ['The envelope','The ivory skin and rust binding suggest a Sunforger cover. Select Bare to inspect the joints, or Sheer to read the silhouette.']
]
descriptions[1.5]=["First B · flat mockup","The A pair lies flat here. One B stands out of that plane at 90°. Its free end needs independent support. This view illustrates orientation only, not a lifting procedure."]
const stages=()=>[0,1,1.5,2,3,...(n>=8?[4]:[]),...(n===16?[5,6]:[]),7]
function update(){
 const explode=+$('explode').value/100
 model.rotation.x=stage===1.5?PI/2:0
 present(model,{mode,stage,explode,colors:$('color').checked,selected})
 grid.visible=base.visible=(stage>=3||stage===1.5)&&view!=='inside'
 $('amount').textContent=round(explode*100)+'%'
 const ids=stages()
 $('current').textContent=(ids.indexOf(stage)+1)+' / '+ids.length
 $('steps').innerHTML=ids.map((s,i)=>'<button data-layer="'+s+'" aria-pressed="'+(stage===s)+'" title="'+descriptions[s][0]+'" aria-label="'+descriptions[s][0]+'">'+(s===1.5?'B₁':['A','Ply','B₂','Tie','C','II','+8','All'][s])+'</button>').join('')
 $('stepTitle').textContent=descriptions[stage][0]
 $('explain').textContent=descriptions[stage][1]
 $('key').innerHTML=Object.keys(swatches).filter(key=>model.children.some(m=>m.userData.key===key&&m.visible)).map(k=>'<button data-part="'+k+'" aria-pressed="'+(selected===k)+'"><i style="background:#'+swatches[k].toString(16).padStart(6,'0')+'"></i>'+({ply:'Ply',tie:'Ties',seat:'Seat',lower:'Tier II',E:'Infill'}[k]||k)+'</button>').join('')
 const item=model.children.find(m=>m.userData.key===selected)
 $('caption').firstChild.textContent=item?labels[selected]+(item.userData.outerLength?' · '+item.userData.outerLength.toFixed(2)+'′ outer line':''):'Drag to orbit · Pinch or scroll to zoom'
 all('[data-mode]').forEach(b=>pressed(b,b.dataset.mode===mode))
 all('[data-n]').forEach(b=>pressed(b,+b.dataset.n===n))
 dirty=true
}
function shape(value){
 n=value;selected='';stage=7
 if(model){scene.remove(model);for(const m of model.children){m.geometry.dispose();m.material.dispose()}}
 model=crown(n);scene.add(model);camera('whole');update();net()
}
function inspect(){
 stage=7;mode='frame';selected='';$('explode').value=37;$('color').checked=true;camera('peak');update()
}
function zoom(f){const v=cam.position.clone().sub(control.target).multiplyScalar(f);cam.position.copy(control.target).add(v);control.update();dirty=true}
document.addEventListener('click',e=>{
 const b=e.target.closest('button')
 if(!b)return
 const d=b.dataset
 if(d.layout){layout=d.layout;all('[data-layout]').forEach(btn=>pressed(btn,btn.dataset.layout===layout));net()}
 if(d.n){shape(+d.n);if(b.closest('#cards'))$('studio').scrollIntoView()}
 if(d.mode){mode=d.mode;stage=7;selected='';if(view==='flat')camera('whole');update()}
 if(d.view){
  if(stage===1.5&&d.view!=='whole'){stage=2;mode='frame'}
  if(d.view==='peak'&&mode!=='frame'){mode='frame';selected=''}
  camera(d.view);update()
 }
 if(d.layer!==undefined){stage=+d.layer;selected='';mode=stage===7?'open':'frame';camera(stage===7?'whole':stage===1.5?'flat':'peak');update()}
 if(d.part){selected=selected===d.part?'':d.part;mode='frame';$('color').checked=true;update()}
})
$('inspect').onclick=()=>{shape(8);inspect();$('studio').scrollIntoView()}
$('explode').oninput=()=>{if(view==='peak')camera('peak');update()}
$('color').onchange=()=>{selected='';update()}
$('plus').onclick=()=>zoom(.81);$('minus').onclick=()=>zoom(1.24)
$('spin').onclick=()=>{spin=!spin;pressed($('spin'),spin)}
$('reset').onclick=()=>{spin=false;pressed($('spin'),false);$('color').checked=true;$('explode').value=0;mode='open';shape(n)}
let start
canvas.onpointerdown=e=>start=[e.clientX,e.clientY]
canvas.onpointerup=e=>{
 if(!start||Math.hypot(start[0]-e.clientX,start[1]-e.clientY)>4)return
 const rect=canvas.getBoundingClientRect(),ray=new T.Raycaster()
 ray.setFromCamera({x:2*(e.clientX-rect.left)/rect.width-1,y:1-2*(e.clientY-rect.top)/rect.height},cam)
 const hit=ray.intersectObjects(model.children.filter(o=>o.visible&&!o.material.transparent),false)[0]?.object.userData.key
 selected=hit&&hit!==selected?hit:'';update()
}
canvas.onkeydown=e=>{
 const k=e.key
 if(k==='+'||k==='-')zoom(k==='+'?.8:1.25)
 if(k.startsWith('Arrow')){
  e.preventDefault()
  const p=new T.Spherical().setFromVector3(cam.position.clone().sub(control.target))
  p.theta+=k==='ArrowLeft'?-.15:k==='ArrowRight'?.15:0
  p.phi+=k==='ArrowUp'?-.12:k==='ArrowDown'?.12:0
  cam.position.setFromSpherical(p.makeSafe()).add(control.target);control.update()
 }
}
$('still').onclick=()=>{draw();const out=document.createElement('canvas');out.width=canvas.width;out.height=canvas.height
 const c=out.getContext('2d');c.fillStyle='#eee8da';c.fillRect(0,0,out.width,out.height);c.drawImage(canvas,0,0)
 out.toBlob(b=>save(b,'Terlingua-'+n+'-'+view+'.png'))}
$('save').onclick=async()=>{
 const b=$('save');b.disabled=true
 try{
  const copy=model.clone();copy.scale.setScalar(.3048);copy.userData.units='meters';copy.userData.status='Concept only'
  const data=await new GLTFExporter().parseAsync(copy,{binary:true,onlyVisible:true})
  save(new Blob([data],{type:'model/gltf-binary'}),'Terlingua-'+n+'-'+mode+'.glb')
 }catch{b.textContent='Export failed · retry'}finally{b.disabled=false}
}
if(window.parent!==window){const report=()=>window.parent.postMessage({tipiHeight:Math.ceil(document.body.getBoundingClientRect().height)},'*');new ResizeObserver(report).observe(document.body);report()}
shape(8);resize();new ResizeObserver(resize).observe(host)
let last=0
function tick(now){
 if(spin&&now-last>24){cam.position.sub(control.target).applyAxisAngle(V(0,1,0),.008).add(control.target);control.update();last=now}
 if(dirty)draw()
 requestAnimationFrame(tick)
}
tick(0)
