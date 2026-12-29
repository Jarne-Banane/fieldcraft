// Concept geometry in feet. Furniture and fabric layers are for space
// planning. No connection, membrane or footing design is implied.
const {sin,cos,PI}=Math
const polar=(a,r,h)=>[cos(a)*r,sin(a)*r,h]
const mix=(p,q,t)=>p.map((v,i)=>v+(q[i]-v)*t)
const two=2*PI
export function build(slug,{box,beam,face,rod,sphere}){
 const hang=slug==='teepee-hangout'
 const ground=(n,r,offset,m)=>{
  for(let i=0;i<n;i++){
   const a=offset+two*i/n,b=a+two/n
   face(m,[[0,0,.025],polar(a,r,.025),polar(b,r,.025)],'base')
   beam(hang?'#ae8a62':'#634737',polar(a,r,.044),polar(b,r,.044),.045,.035,'base')
  }
 }
 const lamp=(x,y,z)=>{
   const at=d=>[x,y,z+d]
   rod('steel',at(0),at(.08),.176,'detail')
   rod('light',at(.08),at(.43),.146,'detail',16)
   rod('steel',at(.43),at(.51),.184,'detail',16,.126)
   for(let s of [-1,1])rod('steel',[x+s*.15,y,z+.08],[x+s*.15,y,z+.45],.015,'detail')
   for(let i=0;i<10;i++){
    const arch=j=>[x+.114*cos(j*PI/10),y,z+.51+.125*sin(j*PI/10)]
    rod('steel',arch(i),arch(i+1),.012,'detail',5)
   }
 }
 if(hang){
  const H=Math.sqrt(300),a=i=>(i+.5)*PI/4,at=(i,h)=>polar(a(i),10*(1-h/H),h)
  ground(8,10,PI/8,'#d7c2a0')
  for(let i=0;i<8;i++){
    rod('steel',polar(a(i),9.92,.01),polar(a(i),9.92,.27),.29,'base',8)
    beam(i%2?'oak':'#cb945f',at(i,.18),at(i,H-.85),.315,.39,'upper')
    for(let h of [.4,.68])beam('char',at(i,h),at(i,h+.055),.33,.41,'upper')
  }
  rod('walnut',[0,0,H-1.03],[0,0,H-.55],.57,'upper',8,.4)
  rod('copper',[0,0,H-.55],[0,0,H],.455,'upper',8,.015)
  // Two separate partial panels. Keep the front and the apex open.
  for(let i of [1,2]){
    const q=[at(i,2.7),at(i+1,2.7),at(i+.5,10.75)]
    const mid=mix(mix(q[0],q[1],.5),q[2],.33)
    mid[1]-=.45
    for(let j=0;j<3;j++){
      const side=t=>mix(mix(q[j],q[(j+1)%3],t),mid,.065*Math.sin(t*PI))
      for(let k=0;k<12;k++){
        const p=side(k/12),r=side((k+1)/12)
        face(i===1?'#f4d59e':'#ebc78e',[p,r,mid],'roof')
        rod('#ae8658',p,r,.035,'roof',6)
      }
    }
    for(let k of [i,i+1])rod('char',q[2],at(k,11),.025,'roof',6)
  }
  for(let i=0;i<4;i++){
   const wire=t=>{const p=mix(at(i,7.1),at(i+1,7.1),t);p[2]-=.65*sin(t*PI);return p}
   for(let j=0;j<12;j++){
    rod('char',wire(j/12),wire((j+1)/12),.018,'upper',5)
    if(j%3===1){const [x,y,z]=wire(j/12)
     rod('steel',[x,y,z],[x,y,z-.105],.04,'upper',6)
     sphere('light',x,y,z-.163,.075,.075,.099,'upper')}
   }
  }
  // Ground rug with a woven border, two 5-foot benches, two canvas chairs.
  box('#985233',0,0,.054,6,7.5,.035,'inside')
  for(let s of [-1,1]){
    for(let j=0;j<5;j++)box(['linen','char','adobe','linen','clay'][j],0,s*(3.56-.134*j),.08,6,.095,.013,'inside')
    for(let i=0;i<27;i++)box('linen',i*.22-2.86,s*3.81,.061,.035,.2,.036,'detail')
    for(let i of [-1,1]){
      box('oak',s*4.42+i*.36,-.7,1.41,.69,5,.18,'inside')
      box('cedar',s*4.42,-.7+i*1.94,.69,1.13,.28,1.29,'inside')
    }
    box('walnut',s*4.42,-.7,.82,.19,3.95,.27,'inside')
    const angle=s*.39,x=s*2.34,y=3.64
    const pt=(u,v,z)=>[x+u*cos(angle)-v*sin(angle),y+u*sin(angle)+v*cos(angle),z]
    const fabric=s===1?'#a95030':'sage'
    for(let k of [-1,1]){
     beam('walnut',pt(k*.93,-.91,.03),pt(k*.93,1.12,3.11),.087,.112,'inside')
     beam('oak',pt(k*.93,.89,.08),pt(k*.93,-.83,1.45),.12,.105,'inside')
     beam('oak',pt(k*.93,-.76,1.95),pt(k*.93,.4,1.95),.166,.088,'inside')
     beam('oak',pt(k*.93,-.55,1.27),pt(k*.93,-.55,1.94),.08,.08,'inside')
    }
    for(const [v,z,w,h] of [[-.82,1.39,0,1.19],[0,1.19,.5,1.34],[.5,1.34,1.09,3.04]]){
     face(fabric,[pt(-.93,v,z),pt(.93,v,z),pt(.93,w,h),pt(-.93,w,h)],'inside')
     rod('walnut',pt(-.96,w,h),pt(.96,w,h),.045,'inside')
    }
   }
   for(let i of [-1,1])for(let j of [-1,1])box('cedar',1.3*i,1.3*j,.7,.2,.2,1.31,'inside')
   for(let i=0;i<6;i++)box(i%2?'oak':'pine',0,i*.52-1.3,1.38,3.14,.5,.14,'inside')
   lamp(.25,.25,1.45)
   for(let s of [-1,1]){
     rod('plaster',[s,-.36,1.45],[s,-.36,1.8],.142,'detail')
     rod('walnut',[s,-.36,1.8],[s,-.36,1.81],.125,'detail')
   }
   return {az:19,el:16}
 }
 // Approximate 12-foot polygonal fly. Two 20-by-72-inch foam pads
 // flank the mast. The low quilt band leaves open head and foot vents.
 ground(12,6,0,'#8f6347')
 rod('walnut',[0,0,.03],[0,0,8.2],.085,'frame')
 const at=(i,h,gap=0)=>polar(i*PI/6,6*(1-h/8.2)-gap,h)
 for(let i=0;i<12;i++){
   const a=at(i,.12),b=at(i+1,.12),c=at(i,7.69),d=at(i+1,7.69)
   const cloth=i%2?'#ecc994':'#f2d8af'
   if(i===8||i===9){
     const tip=at(9,5.29),foot=i===8?a:b
     face(cloth,[foot,tip,i===8?d:c,i===8?c:d],'roof')
     rod('#97562a',foot,tip,.058,'roof',8)
     for(let k=0;k<5;k++)rod(k%2?'#c59257':'#edc895',mix(foot,at(9,.15),k*.029),tip,.048,'roof',6)
   } else {
     face(cloth,[a,b,d,c],'roof')
     rod('leather',a,b,.047,'roof',6)
   }
   rod('#c69964',i===9?at(i,5.29):a,c,.029,'roof',6)
   rod('char',at(i,.03),at(i,.18),.052,'base',6)
   face('#ab6a39',[at(i,7.36,-.21),at(i+1,7.36,-.21),[0,0,8.2]],'roof')
   if(i===8||i===9)continue
   const point=(u,t,inset=0)=>{
     const h=.32+t*2.03
     return mix(at(i,h,.36+inset),at(i+1,h,.36+inset),u)
   }
   for(let j=0;j<6;j++)for(let k=0;k<4;k++){
     const x=j/6,y=k*.25
     const q=[point(x,y),point(x+1/6,y),point(x+1/6,y+.25),point(x,y+.25)]
     const mid=point(x+1/12,y+.125,.069)
     for(let m=0;m<4;m++)face(m%2?'#efe6cc':'#e9dabc',[q[m],q[(m+1)%4],mid],'shell')
   }
   rod('#a57d4f',point(0,1),point(1,1),.036,'shell',7)
   rod('walnut',point(0,0),point(0,1),.037,'shell',6)
 }
 for(const s of [-1,1]){
    const x=s*1.62,w=20/12
    box('#526869',x,0,.076,w,6,.088,'base')
    box('linen',x,0,.20,w-.01,5.95,.18,'inside')
    box('plaster',x,-.49,.33,w+.04,4.96,.10,'inside')
    sphere('plaster',x,2.39,.395,.78,.53,.19,'inside')
    box('rust',x,-1.9,.435,w+.09,1.58,.09,'inside')
    for(let i=0;i<12;i++)box(['linen','clay','char','adobe'][i%4],x,-2.54+i*.12,.49,w+.1,.04,.016,'detail')
 }
 lamp(0,2.44,.025)
 return {az:15,el:14}
}
