// Film studies in feet, Z up, looking north from the south approach.
// Run from repo root with node scripts/cinema/models.mjs [output-directory]
import fs from 'node:fs'
import path from 'node:path'
import {IcosahedronGeometry, CylinderGeometry, ConeGeometry, Object3D, Vector3} from 'three'
import {vistaModel} from '../../public/atelier/vista.mjs'
import { model } from '../../public/atelier/model.mjs'
import { draw, palette } from '../../public/atelier/geometry.mjs'
const read = p => JSON.parse(fs.readFileSync('public/'+p,'utf8'))
const out = process.argv[2] || '../film/models'
fs.mkdirSync(out,{recursive:true})
const slugs = [...read('projects/catalog_index.json').map(p=>p.slug),...read('pods/catalog.json').pods.map(p=>p.pod_id)]
const axis=[0,1,2], center=p=>axis.map(k=>p.reduce((a,b)=>a+b[k],0)/p.length)
function stage(data) {
  const {slug,surfaces}=data
  const lights=[],alpineHome=slug.endsWith('-v2')
  const point=(x,y,z,power=1)=>lights.push({x,y,z,power})
  const set=draw((_,{box:B,rod:R,sphere:S})=>{
    const rods=(m,x,y,z,height,radius,top=radius)=>R(m,[x,y,z],[x,y,z+height],radius,'scene',12,top)
    const bollard=(x,y,h=1.78)=>{
      rods('steel',x,y,0,h-.31,.105)
      rods('light',x,y,h-.31,.23,.106)
      rods('steel',x,y,h-.08,.08,.145)
      point(x,y,h-.2,.28)
    }
    const pendant=(x,y,z,top,p=1)=>{
      rods('steel',x,y,z,top-z,.025)
      rods('brass',x,y,z-.3,.31,.44,.11)
      rods('light',x,y,z-.36,.065,.41)
      S('light',x,y,z-.42,.16,.16,.16,'scene')
      point(x,y,z-.55,p)
    }
    const strip=(x,y,z,w,d=.078,p=.44)=>{
      B('steel',x,y,z+.046,w+.065,d+.044,.053,'scene')
      B('light',x,y,z,w,d,.052,'scene')
      point(x,y,z-.15,p)
    }
    const lantern=(x,y,z,h=.84)=>{
      const cyl=(m,d,l,r)=>rods(m,x,y,z+h*d,h*l,h*r)
      cyl('steel',0,.13,.292)
      cyl('light',.13,.64,.23)
      cyl('steel',.77,.07,.32)
      rods('copper',x,y,z+h*.84,.156*h,.32*h,.123*h)
      for(let i of [-1,1])for(let j of [-1,1])rods('steel',x+i*h*.18,y+j*h*.18,z+h*.115,h*.672,.016)
      point(x,y,z+h*.45,.51*h)
    }
    // A shared supper setting. Keep it low enough to see the surrounding room.
    const dishes=(x,y,z,angle=0)=>{
      const co=Math.cos(angle),sn=Math.sin(angle)
      for(let ix of [-1,1])for(let iy of [-1,1]){
        const a=x+co*ix*1.37-sn*iy*.88,b=y+sn*ix*1.37+co*iy*.88
        rods('plaster',a,b,z,.055,.33,.406)
        rods('linen',a,b,z+.052,.018,.333)
        const u=a-co*.522*ix+sn*.384*iy,v=b-sn*.522*ix-co*.384*iy
        rods(ix===iy?'clay':'sage',u,v,z,.325,.123,.154)
        rods('walnut',u,v,z+.325,.009,.124)
      }
    }
    if(slug.startsWith('chihuahuan')){
      pendant(-7.68,-2.99,8.18,11.00,1.32)
      pendant(7.34,-9.57,8.98,12.34,.84)
      point(6.8,1.8,6.4,1.25);point(-1.5,1.4,6.8,1)
      for(const x of [-4.6,2.68])bollard(x,-16.18)
    } else if(slug.startsWith('ocotillo-24')){
      for(const x of [-4.4,4.4])bollard(x,-16.2)
      point(-2.9,-3.1,5.7,1.28);point(2.5,1.88,9.75,1.19)
      pendant(4.91,-.12,7.35,14.9,1.1)
      for(let j=0;j<8;j++){
        const a=j*Math.PI/4+Math.PI/8
        const x=Math.cos(a)*8.28,y=Math.sin(a)*8.28
        B('light',x,y,14.85,1.43,.095,.068,'scene',a+Math.PI/2)
        point(x,y,14.1,.33)
      }
    } else if(slug==='mesa-house-v2') {
      // House origin before centering is (14,14) at z=-0.4.
      for(const [x,y] of [[-9,-9],[7,-9],[-7,2],[3,5],[-7,14],[7,14]]){
        point(x,y,6.92,1.46)
        point(x,y,16.84,1.18)
      }
      point(-4.71,-14.8,6.3,.89)
      for(let x of [-6,1.1])bollard(x,-26.2,1.6)
      for(let x of [-9.12,8.73])strip(x,-21.05,7.65,3.16,.087,.49)
      lantern(10.3,-16.3,.316,1.14)
    } else if(slug==='ocotillo-court-v2') {
      for(let [x,y] of [[-9,7],[-1,8],[14,7],[25,8],[-7,20],[8,19],[21,20],[-22,-11],[-22,-19]])point(x,y,6.6,1.43)
      for(let x of [1.18,6.82])point(x,-23.04,4.73,.77)
      for(let x of [-8.60,-6.3,-4])point(x,-3.67,5.65,.84)
      strip(15,-26.55,9.72,8.8,.08,.74)
      lantern(-8.94,-18.1,1.81)
      for(let x of [1.05,6.95])bollard(x,-26.24,1.41)
    } else if(slug.startsWith('bigbend-')){
      const pueblo=slug.includes('pueblo')
      for(let x of [-9,9]){
        point(x,6.85,6.84,1.37)
        point(x,-7.48,6.51,1.31)
      }
      point(-1.54,-7.92,5.89,1.18)
      if(pueblo){
        for(let x of [-4.07,4.07])bollard(x,-20.04)
        pendant(7.57,-14.81,7.79,10.16,1.14)
        lantern(-11.13,-16.34,1.58,1.08)
      } else {
        for(let x of [-7.67,4.27])bollard(x,-16.93)
        lantern(19.13,-1.07,.482,1.02)
      }
    } else if(slug.startsWith('cielo-')){
      B('light',-.85,-8.88,8.83,.16,.16,.034,'scene')
      for(const p of [[1.7,-4.8,7.84,1.20],[-9.6,1.3,10.1,1.45],[-14.8,7.3,7.1,.46],[-.7,5.9,7.2,.8],[4.25,4.73,8,.59],[10.3,-2.5,10.5,1.4],[10.38,1.92,6.78,.52],[14.88,1.92,6.78,.52],[8.16,7.5,9.29,.7],[14.37,5.5,10.2,.66],[-.65,-8.96,8.72,.53]])point(...p)
      for(let i=0;i<4;i++)point(-2.915,-20.72-i,(3.42-i)*29/48,.063)
      for(let i=0;i<12;i++){
        let a=i*Math.PI/6
        R('oak',[-42+10.1*Math.cos(a),-79+10.1*Math.sin(a),-1.6],[-42-1.31*Math.cos(a),-79-1.31*Math.sin(a),15.71],.165,'scene',6)
      }
      B('walnut',-11,49,4,14,12,9,'scene')
      B('zinc',-11,49,8.69,14.9,13.4,.18,'scene',0,0,-.05)
    } else if(slug.startsWith('desert-micro')){
      pendant(.29,-.22,8.79,10.62,.96)
      strip(5.28,.52,7.35,.083,4.45,.78)
      lantern(1.35,-5.69,1.67)
      for(let x of [-4.04,.76])bollard(x,-9.17,1.38)
    } else if(slug.startsWith('desert-solar')){
      for(const y of [-2.1,2.1])pendant(5.857,y,7.15,11.75+y*.268,1.09)
      dishes(5.857,.014,2.912,Math.PI*.5)
      strip(-6.005,7.55,7.75,7.7,.08,.78)
      for(let x of [-5.89,5.89])strip(x,-7.69,8.31,5.69,.08,.79)
      for(let x of [-12.5,12.5])bollard(x,-8.49)
      point(-4.3,-.25,5.17,.81)
    } else if(slug.startsWith('fibonacci')){
      for(let i=0;i<16;i++){
        const a=(i-1)*Math.PI/8+1.385
        const x=Math.cos(a),y=Math.sin(a),r=3.88
        B('light',x*r,y*r,15.685,1.449,.075,.062,'scene',a+Math.PI/2)
        if(i%4===0)point(x*r,y*r,14.97,.77)
      }
      for(let x of [-7.7,7.7])bollard(x,-15.66)
      point(-4.7,-5.22,5.8,1.32);point(3.27,-4.4,5.57,1.51);point(0,5.33,5.74,1.43)
      lantern(-3.7,-14.99,1.18,1.23)
    } else if(slug.startsWith('mccoys-')){
      pendant(-3.21,-4.38,8.73,11.88,1.27)
      point(4.21,.28,6.25,1.21)
      for(let x of [.97,6.63])bollard(x,-11.26,1.49)
      lantern(-1.47,-7.1,2.93)
    } else if(slug.startsWith('rimshot-')){
      for(let x of [-17,-6,6,15])point(x,0,12.26,1.65)
      for(let i of [1,4,7,10])strip(-2.836+.936*(i+.5),-9.359,7.67-(i+1)*.59-.26,.24,3.97,.34)
      for(let x of [10.3,18.68])strip(x,-6.04,17.61,5.8,.08,.61)
      for(let y of [-6.99,-11.49])bollard(9.34,y)
    } else if(slug.startsWith('terlingua-12')){
      point(-3.75,-.15,6.21,1.25);point(4.89,-.28,6.32,1.11)
      for(let x of [2.33,4.90])strip(x,-7.15,7.27,1.88,.074,.49)
      for(let x of [-5.68,-.48])bollard(x,-11.23)
      lantern(4.37,-7.09,4.68)
    } else if(slug.startsWith('terlingua-20')){
      point(0,-7.34,5.74,1.4);point(.67,1.02,7.77,1.38)
      for(let x of [-7.23,7.23])bollard(x,-16.31)
      lantern(-2.41,-14.54,1.18,.87)
    } else if(slug.startsWith('terlingua-court')){
      point(-7.08,-6.55,6.54,1.35);point(-7.08,-6.55,15.75,1.48)
      point(-8.66,.35,14.88,1.26);point(8.39,8.08,6.53,1.29)
      pendant(9.52,-6.029,6.01,8.63,1.3)
      lantern(11.17,5.26,11.2,1.08)
      for(let x of [3.06,7.69])bollard(x,-17.44,2.11)
    } else if(slug.startsWith('two-story-')){
      pendant(2.331,-.867,7.65,10.07,1.02)
      point(-4.21,-1.89,5.98,1.21);point(-3.73,-1.54,14.75,1.24);point(3.46,-2.71,15.56,1.28)
      strip(2.57,-9.2,9.58,4.98,.076,.47)
      lantern(.094,-8.23,10.35,1.06)
      for(let x of [-.19,5.36])bollard(x,-11.83)
    } else if(slug.startsWith('two-tier-')){
      point(-1.92,-6.52,5.14,1.29);point(.08,.14,13.06,1.46)
      point(-3.45,2.99,5.07,1.12)
      strip(0,-12.512,8.142,6.64,.09,.82)
      for(let x of [-7.27,7.27])bollard(x,-16.84)
    } else if(slug.startsWith('rainwater-')){
      for(let x of [-4.3,4.3])bollard(x,-4.84,2.25)
      for(let x of [-2.6,2.6])point(x,-3.56,3.11,.68)
      for(let x of [-2.98,2.98])strip(x,-5.84,.46,1.41,.084,.21)
    } else if(slug.startsWith('solar-battery-')){
      for(let x of [-3.39,3.39])strip(x,-1.69,7.35,.09,.26,.57)
      point(-1.31,-2.39,4.26,.76);point(1.84,-2.39,4.23,.66)
      for(let x of [-4.66,4.66])bollard(x,-.93,1.3)
    } else if(slug.startsWith('wet-vent-')){
      strip(2.36,.749,2.03,1.69,.074,.29)
      point(-1.97,-.86,6.7,.88);point(1.04,-.17,5.06,.63)
    } else throw Error('Unstaged model '+slug)
  },slug)
  for(const [m,l,p] of surfaces)if(m==='light'&&!alpineHome&&!slug.startsWith('cielo-')){
    const [x,y,z]=center(p)
    point(x,y,z,z<1?.21:.57)
  }
  data.surfaces.push(...set.surfaces)
  if(!lights.length || !data.surfaces.some(s=>s[0]==='light'))throw Error('Unlit scene: '+slug)
  for(const [m,,p,faces] of data.surfaces) {
    if(!/^#[0-9a-f]{6}$/i.test(data.palette[m]||m) || !p.every(v=>v.every(Number.isFinite))
      || !faces.every(f=>f.every(i=>Number.isInteger(i)&&i>=0&&i<p.length)))throw Error('Invalid surface '+m+' on '+slug)
  }
  data.lights=lights
  for(const k of axis){data.min[k]=Math.min(data.min[k],set.min[k]);data.max[k]=Math.max(data.max[k],set.max[k])}
  fs.writeFileSync(path.join(out,slug+'.json'),JSON.stringify(data))
  console.log(slug, data.surfaces.length, data.min.map(v=>v.toFixed(1)).join(','),data.max.map(v=>v.toFixed(1)).join(','),lights.length)
}
for(const slug of slugs)stage(slug.startsWith('cielo-')?vistaModel(true):model(slug))

// The two Alpine studios are packed in single-file viewers. Read only their
// part tables and palettes as data, without running the bundled viewer code.
function alpine(slug) {
  const html=fs.readFileSync('public/studies/'+slug+'/viewer.html','utf8')
  const start=html.indexOf('parts:[['),end=html.indexOf(',pal:{',start)
  if(start<0||end<0)throw Error('No embedded parts table in '+slug)
  const parts=JSON.parse(html.slice(start+6,end).replace(/([,\[]-?)\.(\d)/g,'$10.$2').replace(/\\x([\da-f]{2})/gi,'\\u00$1'))
  const swatches=Object.fromEntries(Array.from(html.slice(end,html.indexOf('},layers:',end)).matchAll(/(\w+):"([a-f0-9]{6})"/g),([,k,v])=>[k,'#'+v]))
  const colors={...palette,...swatches,light:'#ffd393'}
  const shapes={s:new IcosahedronGeometry(.5,1),c:new CylinderGeometry(.5,.5,1,12).rotateX(Math.PI/2),t:new ConeGeometry(.5,1,5).rotateX(Math.PI/2)}
  const templates={}
  for(const [kind,g] of Object.entries(shapes)){
    const p=[],f=[],hash=new Map(),indices=[]
    const pos=g.getAttribute('position')
    for(let i=0;i<pos.count;i++){
      const v=new Vector3().fromBufferAttribute(pos,i),k=v.toArray().map(c=>Math.round(c*1e6)).join(',')
      if(!hash.has(k))hash.set(k,p.push(v)-1)
      indices.push(hash.get(k))
    }
    const order=g.index?[...g.index.array].map(id=>indices[id]):indices
    for(let i=0;i<order.length;i+=3){
      const tri=order.slice(i,i+3);if(new Set(tri).size===3)f.push(tri)
    }
    templates[kind]=[p,f]
  }
  // Keep rectangular faces as quads. The film shader infers grain direction
  // from the longest edge and should never sample an internal face diagonal.
  const [, , boxVertices, boxFaces] = draw((_,g)=>{g.box('oak',0,0,0,1,1,1)},slug).surfaces[0]
  templates.b=[boxVertices.map(v=>new Vector3(...v)),boxFaces]
  const mesa=slug==='mesa-house-v2'
  // Both studies use the same finished floor datum. The desert grade sits
  // 0.40 feet lower. Include only planting immediately integral to the design.
  const ox=14,oy=mesa?14:-2
  const obj=new Object3D()
  const surfaces=[],lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity]
  const hide=new Set(['base','steel','water','ossf','cold','hot','waste','air','power','wire','solar'])
  for(const part of parts){
    const [l,group,name,material,kind,x,y,z,w,d,h,rx,ry,rz]=part
    if(hide.has(l))continue
    if(l==='court' && mesa && (y < -16 || name==='Side walk'))continue
    if(l==='land' && (mesa || !['Splash apron','Shop walk'].includes(name)))continue
    if(l==='plant'){
      if(mesa && !(name==='Yucca' && x>=0 && x<=28 && y>=-10.8 && y<=-8.3))continue
      if(!mesa && !(x>=.5 && x<=23.55 && y>=-25.7 && y<=-10))continue
    }
    if(!colors[material] || !templates[kind])throw Error('Unknown study part '+JSON.stringify(part))
    obj.position.set(x-ox,y-oy,z+.4)
    obj.rotation.set(...[rx,ry,rz].map(a=>a*Math.PI/180),'ZYX')
    obj.scale.set(w,d,h);obj.updateMatrix()
    const [v,f]=templates[kind],p=v.map(a=>a.clone().applyMatrix4(obj.matrix).toArray())
    if(p.every(a=>a[2]<0))continue
    for(const a of p)for(const k of axis){lo[k]=Math.min(lo[k],a[k]);hi[k]=Math.max(hi[k],a[k])}
    const m=({amber:'light',lit:'light',iron:'steel',roofmetal:'roof',cement:'concrete'})[material]||material
    surfaces.push([m,l,p,f])
  }
  colors.roof=swatches.roofmetal||palette.roof
  colors.steel=swatches.iron
  colors.concrete=swatches.cement
  return {slug,surfaces,min:lo,max:hi,palette:colors,camera:mesa?{az:30,el:16}:{az:28,el:25}}
}
for(const slug of ['mesa-house-v2','ocotillo-court-v2'])stage(alpine(slug))
