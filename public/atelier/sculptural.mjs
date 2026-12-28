// Fieldcraft • four studies in radial timber construction.
// Points are feet, Z up. Angles run from the entrance toward the right elevation.
const {sin:S,cos:C,PI}=Math, A=PI/8
const p=(a,r,z)=>[r*S(a),-r*C(a),z]
const mix=(a,b,t)=>a.map((n,i)=>n+t*(b[i]-n))
const up=([x,y,z],d)=>[x,y,z+d]
const shift=([x,y,z],a,d)=>[x+d*S(a),y-d*C(a),z]
const each=(n,f)=>{for(let i=0;i<n;i++)f(i,i*A)}
const floor=1.18
export function build(slug,kit){
 const {box,beam,rod,face}=kit
 const B='base', F='frame', H='shell', R='roof', I='inside', D='detail', U='upper'
 const post=(m,x,y,z0,z1,d,l)=>box(m,x,y,(z0+z1)/2,d,d,z1-z0,l)
 const leg=(m,x,y,z0,z1,d,l,n=10,e=d)=>rod(m,[x,y,z0],[x,y,z1],d,l,n,e)
 const edge=(m,q,w,d,l,closed=true)=>each(q.length-(closed?0:1),j=>beam(m,q[j],q[(j+1)%q.length],w,d,l))
 const ring=(m,r,z,w,d,l,n=16,o=0)=>each(n,i=>beam(m,p(i*2*PI/n+o,r,z),p((i+1)*2*PI/n+o,r,z),w,d,l))
 function pane(m,v,l,border='steel',w=.085){
   face(m,v,l); if(border)edge(border,v,w,w,l)
 }
 // The folded surfaces are split into triangles to keep each glass facet planar.
 function fold(m,a,b,c,d,l){face(m,[a,b,c],l);face(m,[c,d,a],l)}
 function foundation(r,o=0,inner=false){
   each(16,(i,a)=>{
     let x=a+o,[u,v]=p(x,r-.46,0)
     leg('concrete',u,v,-.2,.51,.52,B,16)
     box('steel',u,v,.55,.56,.56,.1,B,x)
     beam('walnut',p(x,.18,.74),p(x,r-.15,.74),.175,.55,B)
     if(inner&&!(i%2))leg('concrete',u/2,v/2,-.15,.52,.46,B,16)
   })
   if(!inner)leg('concrete',0,0,-.15,.54,.68,B,16)
   ring('char',r-.07,.77,.25,.66,B,16,o)
   ring('steel',r+.042,.53,.075,.125,B,16,o)
   ring('oak',r-.08,floor-.076,.205,.14,B,16,o)
   // Clip each plank against the perimeter. Alternating widths are avoided at the door.
   const hull=Array.from({length:16},(_,i)=>p(i*A+o,r-.045,floor))
   const n=2*Math.ceil(r/.52)
   for(let i=0;i<n;i++){
      const x=-r+(i+.5)*(2*r/n)
      const ys=[]
      each(16,j=>{
       const a=hull[j],b=hull[(j+1)%16]
       if((a[0]<=x&&b[0]>x)||(b[0]<=x&&a[0]>x))ys.push(mix(a,b,(x-a[0])/(b[0]-a[0]))[1])
      })
      if(ys.length===2)box(['#b8875e','#b3845e','#b68a63','oak'][i%4],x,(ys[0]+ys[1])/2,floor-.044,2*r/n-.009,Math.abs(ys[0]-ys[1]),.084,B)
   }
 }
 function porch(w,y,depth,offset=0){
   const end=y-depth
   box('char',offset,y-depth/2,.84,w-.13,depth,.47,B)
   const n=Math.ceil(depth/.48)
   each(n,j=>box(j%4===0?'oak':'cedar',offset,y-(j+.5)*depth/n,floor-.057,w,depth/n-.021,.109,B))
   for(const s of [-1,1]){
    leg('concrete',offset+s*(w/2-.68),end+.6,-.1,.63,.36,B)
    leg('concrete',offset+s*2,end-1.13,-.14,.34,.2,B)
   }
   each(2,i=>{
     let y0=end-1.08*i, sw=Math.min(7,w)-i*.2
     box('char',0,y0-.56,.64-i*.385,sw-.16,1.11,.22,B)
     each(3,k=>box('oak',0,y0-.215-.37*k,.737-i*.385,sw,.349,.119,B))
     for(let x of [-sw*.42,sw*.42])box('light',x,y0-1.119,.64-i*.385,.34,.024,.045,B)
   })
 }
 function agave(x,y,r=1,z=floor,l=D){
   leg('clay',x,y,z,z+1.04*r,.415*r,l,16,.63*r)
   leg('clay',x,y,z+.92*r,z+1.07*r,.655*r,l,16)
   leg('walnut',x,y,z+1.065*r,z+1.08*r,.585*r,l,16)
   each(19,j=>{
     let a=j*2.4,k=j/19,b=[x,y,z+1.07*r],t=shift(up(b,(.52+1.19*k)*r),a,(1.03-.8*k)*r)
     let mid=up(mix(b,t,.46),.17*r),m=['sage','#86977b','#5c7769','#6d8971'][j%4]
     for(let s of [-1,1])face(m,[b,shift(mid,a+PI/2,s*.14*r),t],l)
   })
 }
 function lounge(x,y,z,a,l=D){
   const pt=(u,v,h)=>[x+u*C(a)-v*S(a),y+u*S(a)+v*C(a),z+h]
   for(let s of [-1,1]){
     for(let t of [-1,1])beam('walnut',pt(s*1.04,t*1.12,.035),pt(s*1.04,t*.85,1.56),.13,.13,l)
     beam('oak',pt(s*1.04,-1.14,1.55),pt(s*1.04,1.12,1.55),.28,.11,l)
     beam('oak',pt(s*.95,.79,.73),pt(s*.95,1.43,2.65),.15,.14,l)
   }
   each(6,j=>box('cedar',...pt(0,-.94+j*.38,.88),2.06,.333,.145,l,a))
   box('linen',...pt(0,-.1,1.05),1.96,1.93,.26,l,a)
   box('linen',...pt(0,1.035,1.84),1.75,.245,1.55,l,a,0,-.332)
   box('leather',...pt(0,.65,1.4),1.25,.34,.55,l,a,0,-.31)
 }
 function lowTable(x,y,z,r,l){
   leg('walnut',x,y,z,z+1,r*.58,l,20,r*.43)
   leg('oak',x,y,z+1,z+1.15,r,l,28)
   leg('plaster',x+r*.3,y,z+1.15,z+1.43,.13,l)
   leg('walnut',x+r*.3,y,z+1.426,z+1.435,.10,l)
   box('sage',x-r*.25,y-.17,z+1.19,.53,.71,.07,l,.23)
 }
 function rug(x,y,z,w,d,l){
   box('linen',x,y,z+.016,w,d,.031,l)
   for(let s of [-1,1]){
    each(5,i=>box(i===2?'clay':'char',x,y+s*(d/2-.1-i*.074),z+.034,w-.1,i===2?.09:.027,.009,l))
    each(10,i=>box('clay',x+(.5-(i+.5)/10)*w,y+s*(d/2-.61),z+.035,.18,.18,.01,l,PI/4))
   }
 }
 function bed(x,y,z,l=I){
   box('walnut',x,y,z+.32,5.54,6.99,.558,l)
   box('linen',x,y,z+.862,5.21,6.7,.576,l)
   box('oak',x,y+3.39,z+1.18,5.67,.19,2.25,l)
   each(2,i=>box('linen',x+i*2.5-1.25,y+2.38,z+1.39,2.17,1.27,.45,l,i?.075:-.084,0,.21))
   box('sage',x,y-.78,z+1.2,5.27,5.09,.16,l)
   box('clay',x,y-2.01,z+1.31,5.53,1.69,.1,l)
   each(5,i=>box('linen',x,y-2.61+i*.08,z+1.37,5.54,i===2?.09:.023,.022,l))
   for(let s of [-1,1]){
    box('clay',x+s*2.7,y-2.01,z+.98,.12,1.69,.705,l)
    box('oak',x+s*3.46,y+2.85,z+.64,1.12,1.14,1.24,l)
    leg('brass',x+s*3.46,y+2.82,z+1.26,z+1.88,.066,l)
    leg('light',x+s*3.46,y+2.82,z+1.75,z+2.36,.33,l,14,.25)
   }
 }
 function door(x,y,z,w,h,l=H){
   // Pivot door with flush stiles, inset lower rail and offset bronze pull.
   for(const s of [-1,1])post('steel',x+s*(w/2-.08),y,z,z+h,.18,l)
   box('steel',x,y,z+.14,w,.185,.28,l)
   box('steel',x,y,z+h-.09,w,.185,.18,l)
   box('glass',x,y,z+h/2,w-.2,.038,h-.3,l)
   post('brass',x+.337*w,y-.29,z+2.51,z+4.55,.07,l)
   for(const q of [2.59,4.46])box('brass',x+.337*w,y-.17,z+q,.073,.22,.074,l)
 }
 function pendant(x,y,z,drop,l=R){
   leg('steel',x,y,z-drop,z,.024,l)
   leg('copper',x,y,z-drop-.34,z-drop+.19,.71,l,20,.127)
   leg('light',x,y,z-drop-.365,z-drop-.34,.64,l,20)
 }
 function scope(x,y,z,l=R){
   each(3,j=>beam('walnut',shift([x,y,z+.05],j*2*PI/3,1.21),[x,y,z+2.99],.128,.128,l))
   leg('steel',x,y,z+2.89,z+3.71,.171,l)
   let c=[x,y,z+3.84],tip=k=>shift(up(c,k*.56),1.16,k*.83)
   rod('linen',tip(-1.3),tip(1.61),.31,l,24)
   for(let k of [-1.3,-.24,.24,1.6])rod('steel',tip(k-.08),tip(k+.08),.336,l,20)
   rod('solar',tip(1.68),tip(1.69),.265,l,20)
   rod('brass',tip(-1.74),tip(-1.29),.121,l,12)
 }
 function spiral(){
   const r=12,h=8.84,w=2*r*S(A/2),off=-A/2,head=15.94
   foundation(r,off,true);porch(14,-10.6,6)
   each(16,(i,a)=>{
     const q=a+off, k=Math.min(i,16-i)
     const [x,y]=p(q,r-.195,0)
     box('oak',x,y,(h+floor)/2,.37,.42,h-floor,F,q)
     box('steel',x,y,floor+.22,.38,.437,.44,F,q)
     const s=(d,z,u=0)=>shift(p(a,r*C(A/2)+u,z),a+PI/2,d)
     if(k===0)door(0,-r*C(A/2),floor,w-.25,h-floor-.23)
     else if(k<=3||k===6){
       pane('glass',[s(-w/2+.18,floor+.13),s(w/2-.18,floor+.13),s(w/2-.18,h-.19),s(-w/2+.18,h-.19)],H,'steel',.13)
       beam('steel',s(-w/2,7.38),s(w/2,7.38),.15,.095,H)
       if(k===3)each(7,j=>box('oak',...s(-w/2+.29+j*.62,4.96,.22),.105,.46,7.4,H,a+.38))
     }else{
       box('char',...s(0,4.98),w,.26,7.59,H,a)
       each(10,j=>box(j%3?'char':'#423831',...s((j-4.5)*w/10,4.98,.145),w/10-.02,.09,7.59,H,a))
       box('pine',...s(0,4.98,-.154),w-.29,.055,7.56,H,a)
     }
     // The same offset endpoints define the three laminations, radial seams and spiralling skin.
     const tip=1.385
     const path=(u,t,d=0)=>up(mix(p(u,r,h+.42),p(u+tip,3.98,head),t),d)
     each(3,j=>{
       const a0=q+(j-1)*.011,a1=q+(j-1)*.036
       beam(j===1?'cedar':'oak',path(a0,-.095,-.458),path(a1,1.03,-.458),.143,.774,U)
     })
     rod('steel',path(q,.866,-.92),path(q,.866,-.34),.072,U,8)
     each(6,j=>{
       const t=-.114+j*1.114/6,b=t+1.114/6
       const v=path(q,t),v1=path(q+A,t),v2=path(q+A,b),v3=path(q,b)
       beam('pine',up(v,-.053),up(v1,-.053),.155,.16,U)
       fold(i%2?'roof':'#454949',v,v1,v2,v3,R)
       fold('oak',up(v,-.12),up(v1,-.12),up(v2,-.12),up(v3,-.12),R)
       for(let k of [0,.333,.667])beam(k?'steel':'copper',up(mix(v,v1,k),.039),up(mix(v3,v2,k),.039),k?.05:.096,k?.078:.123,R)
     })
     beam('cedar',path(q,-.114,-.228),path(q+A,-.114,-.228),.23,.455,R)
     beam('steel',path(q,-.114,.008),path(q+A,-.114,.008),.29,.14,R)
     // Clear crown with a raised curb. No central column or steel hub.
     const b=q+tip
     pane('glass',[p(b,3.95,16.24),p(b+A,3.95,16.24),[0,0,17]],R,null)
     beam('steel',p(b,3.95,16.26),[0,0,17],.081,.079,R)
   })
   ring('walnut',11.87,h-.058,.42,.395,F,16,off)
   ring('copper',12.06,h-.12,.075,.16,H,16,off)
   ring('cedar',3.95,15.986,.28,.54,R,16,off+1.385)
   ring('steel',3.95,16.22,.36,.15,R,16,off+1.385)
   leg('copper',0,0,16.988,17.079,.235,R,16)
   rug(.2,-1,floor,8,6.5,I)
   lowTable(0,-.8,floor+.045,1.46,I)
   for(let j=-2;j<=2;j++){
     const a=PI+j*.52
     box('walnut',...p(a,4.94,floor+.38),2.51,2.34,.53,I,a)
     box('linen',...p(a,4.87,floor+.83),2.47,2.4,.49,I,a)
     box('linen',...p(a,5.97,floor+1.59),2.81,.41,1.42,I,a,0,.11)
     if(j!==0)box(j%2?'clay':'sage',...p(a,5.54,floor+1.51),1.42,.38,.91,I,a,0,.22)
   }
   each(5,j=>{
     const a=PI+(j-2)*A
     box('oak',...p(a,10.75,2.45),4.16,1.62,2.54,I,a)
     box('stone',...p(a,10.75,3.79),4.22,1.7,.146,I,a)
     each(3,k=>box('walnut',...shift(p(a,9.93,2.45),a+PI/2,(k-1)*1.337),1.31,.076,2.38,I,a))
   })
   agave(7.19,4.6,1.4,floor,I);lounge(-3.4,-4.7,floor,2.52,I)
   lounge(4.71,-13.52,floor,-.49);agave(-5.38,-13.2,1.12)
   return {az:26,el:30}
 }
 function tower(){
   const z0=1,z1=14.75,cap=15,za=8.55,xp=2.55,yp=-7.88
   const route=(a,s,t,d=0)=>mix(p(a,10.98+d,z0),p(a+s*PI/2,8.978+d,z1),t)
   const rad=z=>{let t=(z-z0)/(z1-z0);return Math.hypot((1-t)*10.98,t*8.978)}
   const rr=z=>rad(z)-.611
   const front=v=>Math.abs(v[0])<xp&&v[1]<0&&v[2]<za
   foundation(11);porch(7.92,-10.55,4.22)
   each(16,(i,a)=>{
     for(const s of [-1,1]){
       const pos=t=>route(a,s,t,.156*s)
       const [x,y]=pos(0),[x1,y1]=pos(1)
       const cuts=[0,(za-z0)/(z1-z0),1]
       if(Math.abs(x1-x)>.001)for(let v of [-xp,xp]){let t=(v-x)/(x1-x);if(t>0&&t<1)cuts.push(t)}
       cuts.sort((a,b)=>a-b)
       for(let k=1;k<cuts.length;k++){
         const t=cuts[k-1],u=cuts[k]
         if(u-t>.001&&!front(pos((u+t)/2)))beam(s===1?'oak':'cedar',pos(t),pos(u),.391,.309,F)
       }
     }
     // A pair of radial bolt heads at each visible diagrid intersection.
     for(let j=1;j<=7;j++){
       const b=j*A/2,t=10.98*S(b)/(10.98*S(b)+8.978*C(b)),z=z0+t*(z1-z0),r=rad(z)
       if(front(p(a+b,r,z)))continue
       rod('steel',p(a+b,r-.4,z),p(a+b,r+.37,z),.055,F,8)
       rod('brass',p(a+b,r+.315,z),p(a+b,r+.405,z),.103,F,8)
     }
     let zs=[floor,2.98,5.15,6.34,za,10.23,12.96,14.68]
     let pt=(q,z)=>p(q,rr(z),z)
     for(let k=1;k<zs.length;k++){
       let b=zs[k-1],c=zs[k]
       if((i===0||i===15)&&c<=za)continue
       const v=pt(a,b),w=pt(a+A,b),u=pt(a+A,c),t=pt(a,c)
       const window=(k>4||k>=2&&(i<4||i>11||i===7||i===8))
       fold(window?'glass':'char',v,w,u,t,H)
       beam('steel',v,t,.088,.084,H)
       if(!window)for(let n of [.25,.5,.75])beam('roof',mix(v,w,n),mix(t,u,n),.068,.072,H)
       if(i===0&&c<=za||i===15&&c<=za){
         const s=i===0?1:-1
         fold('cedar',pt(s*A,b),[s*xp,yp,b],[s*xp,yp,c],pt(s*A,c),H)
       }
     }
     // Recessed decks are centered on a protected circular stair opening.
     const q=p(a,8.944,cap),w=p(a+A,8.944,cap),v=p(a+A,2.68,cap),u=p(a,2.68,cap)
     beam('steel',up(q,-.348),up(u,-.348),.245,.48,R)
     face('cedar',[up(q,-.123),up(w,-.123),up(v,-.123),up(u,-.123)],R)
     each(12,j=>{
       let lo=j/12,hi=(j+.963)/12
       face(j%2?'oak':'cedar',[mix(u,q,lo),mix(u,q,hi),mix(v,w,hi),mix(v,w,lo)],R)
     })
     beam('steel',p(a,8.93,cap-.19),p(a,8.93,18.45),.123,.123,R)
     each(8,j=>rod('zinc',p(a,8.93,15.22+j*.387),p(a+A,8.93,15.22+j*.387),.022,R,6))
     if(i>=3){
       beam('steel',p(a,2.68,cap-.17),p(a,2.68,18.06),.106,.106,R)
       beam('oak',p(a,2.68,18),p(a+A,2.68,18),.15,.15,R)
       face('glass',[p(a,2.68,15.1),p(a+A,2.68,15.1),p(a+A,2.68,17.95),p(a,2.68,17.95)],R)
     }
   })
   ring('steel',10.996,1.126,.46,.35,F)
   ring('steel',9.023,z1-.11,.51,.58,F)
   ring('oak',8.936,18.429,.19,.14,R)
   ring('copper',9.278,z1-.097,.093,.226,R)
   ring('steel',2.68,14.754,.185,.45,R)
   for(let z of [2.98,6.34,za,10.23,12.96])each(16,(i,a)=>{
     if((z<za)&&(i===0||i===15))return
     beam('steel',p(a,rr(z),z),p(a+A,rr(z),z),.123,.131,H)
   })
   for(let s of [-1,1]){
     let q=p(s*A,rr(za),za)
     face('steel',[q,[s*xp,yp,za],[0,yp,za],p(0,rr(za),za)],H)
     post('oak',s*xp,yp,floor,za,.33,F)
     beam('walnut',[s*xp,yp,floor],[s*xp,-10.56,floor],.19,.118,H)
     pane('glass',[[s*1.68,yp,floor],[s*2.45,yp,floor],[s*2.45,yp,za],[s*1.68,yp,za]],H)
     beam('steel',[s*xp,yp,za],[s*xp,-11,za],.17,.27,H)
   }
   door(0,yp,floor,3.38,za-floor)
   box('cedar',0,-9.13,za+.035,5.05,3.71,.176,H)
   box('steel',0,-9.13,za+.156,5.29,3.84,.105,H)
   box('light',0,-9.13,za-.076,2.34,.08,.038,H)
   // Stair and landing share the same angular intervals as the actual deck cutout.
   leg('steel',0,0,floor,18,.166,I)
   each(24,j=>{
     const a=(j-24)*PI/8,z=floor+(j+1)*(cap-floor)/24
     let q=p(a,2.48,z),v=p(a+A,2.48,z)
     for(let h of [-.121,0])face(h?'walnut':'oak',[up(q,h),up(v,h),p(a+A,.13,z+h),p(a,.13,z+h)],I)
     beam('walnut',up(q,-.06),up(v,-.06),.082,.12,I)
     beam('walnut',up(q,-.06),p(a,.14,z-.06),.082,.12,I)
     beam('steel',q,up(q,2.81),.053,.053,I)
     rod('oak',up(q,2.818),up(v,2.818+(cap-floor)/24),.071,I,9)
   })
   scope(4.84,-1.8,cap,R);lounge(-4.31,3.9,cap,1.04,R)
   lowTable(-5.76,1.27,cap,.82,R)
   lounge(4.37,2.57,floor,-.67,I);lounge(4.44,-2.91,floor,-2.24,I)
   lowTable(4.91,-.12,floor,1.08,I);agave(-2, -12.98,.9)
   each(4,j=>box('oak',-5.44,(j-1.5)*1.56,2.43,1.53,1.529,2.5,I))
   box('stone',-5.44,0,3.766,1.67,6.29,.17,I)
   return {az:24,el:20}
 }
 function dormer(){
   const r=11.5, apex=17.38,crown=14.57, joint=9.38
   const point=(a,z)=>p(a,r*(apex-z)/(apex-floor),z)
   foundation(r); porch(13,-9.92,6.22)
   each(16,(i,a)=>{
     const b=a+A,dorm=i===0||i===15, eave=dorm?joint:floor
     const v=point(a,eave),w=point(b,eave),x=point(b,crown),y=point(a,crown)
     const lo=point(a,i===0?joint:floor)
     beam('oak',shift(lo,a,-.25),shift(y,a,-.15),.24,.54,U)
     beam('steel',lo,y,.144,.145,R)
     if(i!==0){
       rod('steel',up(lo,-.053),mix(lo,y,.054),.191,F,8,.161)
       rod('brass',mix(lo,y,.034),shift(mix(lo,y,.034),a,.249),.078,F,8)
     }
     const glass=[2,5,7,8,10,13].includes(i)
     if(glass){
       const view0=2.32,view1=11.12
       for(const [base,cap,mat] of [[floor,view0,'roof'],[view0,view1,'glass'],[view1,crown,'roof']]){
         pane(mat,[point(a,base),point(b,base),point(b,cap),point(a,cap)],R,'steel',.112)
       }
       for(let h of [5.75,8.82])beam('steel',point(a,h),point(b,h),.087,.088,R)
       beam('steel',mix(v,w,.5),mix(x,y,.5),.088,.09,R)
     }else{
       face(i%2?'roof':'#464949',[v,w,x,y],R)
       face('oak',[shift(v,a,-.122),shift(w,b,-.122),shift(x,b,-.122),shift(y,a,-.122)],R)
       for(let k of [.25,.5,.75])beam('steel',up(mix(v,w,k),.055),up(mix(y,x,k),.055),.047,.104,R)
       each(4,j=>{
         const h=eave+(crown-eave)*(j+1)/5
         beam('cedar',shift(point(a,h),a,-.174),shift(point(b,h),b,-.174),.14,.14,U)
       })
     }
     if(!dorm)beam('steel',v,w,.213,.201,H)
     face('glass',[x,y,[0,0,apex]],R)
     beam('copper',y,[0,0,apex],.09,.074,R)
   })
   ring('oak',1.92,crown-.12,.272,.364,U);ring('copper',2.021,crown,.121,.194,R)
   leg('copper',0,0,apex-.14,apex,.19,R,16)
   // Projected gable. The rear valley endpoints are sampled from the same
   // two cone facets as the roof. No intact roof panel runs behind the door.
   const doorY=-11.52,ridge=[0,doorY,11.62],valley=point(0,joint)
   door(0,doorY,floor,3.18,6.99)
   box('oak',0,doorY,8.222,6.64,.408,.314,F)
   for(let s of [-1,1]){
     const jamb=[s*3.37,doorY,floor],head=up(jamb,7.219),low=point(s*A,floor),high=point(s*A,joint)
     const lip=shift(head,0,1.24),ridgeLip=shift(ridge,0,1.24)
     pane('glass',[[s*1.62,doorY,floor],jamb,head,[s*1.62,doorY,head[2]]],H,'steel',.14)
     pane('glass',[head,[0,doorY,head[2]],ridge],H,'steel',.136)
     fold('cedar',low,jamb,head,high,H)
     each(13,j=>beam('oak',mix(low,jamb,j/13),mix(high,head,j/13),.097,.134,H))
     beam('oak',jamb,head,.298,.331,F)
     beam('oak',head,ridge,.26,.27,F)
     beam('oak',head,high,.208,.244,F)
     if(s===1)beam('oak',ridge,valley,.18,.26,F)
     fold('roof',head,ridge,valley,high,R)
     face('roof',[head,ridge,ridgeLip,lip],R)
     beam('copper',valley,high,.193,.165,R)
     beam('cedar',lip,ridgeLip,.38,.382,R)
     beam('steel',up(lip,.121),up(ridgeLip,.121),.443,.168,R)
     beam('steel',lip,high,.14,.15,R)
     for(let j of [.25,.5,.75])beam('steel',up(mix(lip,ridgeLip,j),.064),up(mix(high,valley,j),.064),.069,.069,R)
     box('light',s*3.36,doorY-.223,6.56,.112,.112,1.09,H)
     box('steel',s*3.36,doorY-.223,7.131,.163,.182,.13,H)
   }
   bed(0,3.18,floor); rug(0,-3.22,floor,7.74,4.76,I)
   lounge(4.97,-1.13,floor,-1.31,I); lowTable(3.74,-3.26,floor,1.11,I)
   box('oak',-5.84,.16,2.37,1.72,6.28,2.37,I)
   box('stone',-5.84,.16,3.61,1.78,6.37,.153,I)
   each(4,j=>box('walnut',-4.94,j*1.54-2.16,2.36,.089,1.473,2.205,I))
   box('steel',-5.74,1.71,3.693,1.19,1.63,.081,I)
   pendant(-1.76,-3.8,11.21,2.16)
   lounge(4.49,-13.58,floor,-.69);agave(-4.48,-12.63,1.06)
   return {az:25,el:16}
 }
 function cube(){
   const r=12,loft=9.49,curb=10.68,eave=15.31,peak=20.88
   const top=(a,z=curb,d=4.24)=>p(a,d/Math.max(Math.abs(C(a)),Math.abs(S(a))),z)
   const lower=(a,z)=>mix(p(a,r,floor),top(a),(z-floor)/(curb-floor))
   const cut=8.66
   foundation(r);porch(13.52,-9.91,6.18)
   // Sixteen rafters carry a square lantern. Metal pans taper toward a common curb.
   each(16,(i,a)=>{
     const b=a+A,entrance=i===0||i===15,low=entrance?cut:floor
     const x=lower(a,low),y=lower(b,low),u=top(b),v=top(a)
     const postA=lower(a,i===0?cut:floor)
     beam('cedar',shift(postA,a,-.183),shift(v,a,-.168),.258,.416,U)
     beam('steel',postA,v,.132,.135,R)
     if(!entrance)beam('steel',x,y,.183,.215,H)
     if([1,4,7,8,11,14].includes(i)){
       fold('glass',x,y,u,v,R)
       edge('walnut',[x,y,u,v],.148,.148,R)
       for(const z of [3.19,7.15])beam('steel',lower(a,z),lower(b,z),.124,.106,R)
       beam('steel',mix(x,y,.5),mix(v,u,.5),.091,.106,R)
     }else{
       fold(i%2?'rust':'#984d32',x,y,u,v,R)
       fold('oak',up(x,-.18),up(y,-.18),up(u,-.18),up(v,-.18),R)
       each(4,j=>{
         let f=j/4
         const q=up(mix(x,y,f),.062),t=up(mix(v,u,f),.062)
         beam(j===0?'steel':'copper',q,t,.053,.109,R)
       })
       each(5,j=>{
         const z=low+(curb-low)*(j+1)/6
         beam('oak',up(lower(a,z),-.186),up(lower(b,z),-.186),.134,.134,U)
       })
     }
     beam('steel',v,u,.24,.24,U)
     // Loft glazing faces out over the folded skirt from all four sides.
     const q=top(a,eave,4.07),k=top(b,eave,4.07)
     pane('glass',[top(a,curb,4.07),top(b,curb,4.07),k,q],U,'steel',.109)
     beam('oak',top(a,curb,4.07),q,.155,.24,U)
     beam('walnut',top(a,curb,4.09),top(b,curb,4.09),.39,.45,U)
     beam('oak',q,k,.382,.254,U)
     const x1=top(a,eave,5.37),x2=top(b,eave,5.37),t=[0,0,peak]
     face('roof',[x1,x2,t],R)
     face('oak',[up(x1,-.143),up(x2,-.143),up(t,-.143)],R)
     beam('steel',x1,x2,.186,.257,R)
     beam('cedar',up(x1,-.2),up(t,-.2),.164,.24,R)
     beam('steel',up(x1,.057),t,.083,.135,R)
     beam('steel',up(mix(x1,x2,.5),.065),t,.067,.128,R)
   })
   // A demountable central frame carries the loft independently of the sloped shell.
   for(let s of [-1,1]){
     for(let t of [-1,1]){
       post('oak',s*3.73,t*3.73,floor,eave,.333,F)
       box('steel',s*3.73,t*3.73,floor+.276,.368,.368,.55,F)
       box('steel',s*3.73,t*3.73,loft-.397,.391,.391,.79,U)
     }
     box('cedar',0,s*3.73,loft-.4,8,.306,.596,U)
     box('cedar',s*3.73,0,loft-.4,.306,7.14,.596,U)
     box('pine',s*4.065,0,loft+.588,.109,8.21,1.176,U)
     box('oak',0,s*4.065,loft+.588,8.04,.109,1.176,U)
     // Low canopy projecting from the front pair of open sectors.
     const left=lower(s*A,floor),high=lower(s*A,cut)
     const sill=[s*4.1,-10.998,floor],head=up(sill,cut-floor),tip=[s*4.55,-12.526,8.39]
     fold('cedar',left,sill,head,high,H)
     each(11,j=>beam('oak',mix(left,sill,j/11),mix(high,head,j/11),.072,.102,H))
     beam('oak',sill,head,.303,.271,F)
     beam('oak',head,high,.275,.264,F)
     pane('glass',[[s*1.741,-10.998,floor],sill,head,[s*1.741,-10.998,cut]],H,'steel',.141)
     beam('steel',[s*2.91,-10.998,floor],[s*2.91,-10.998,cut],.085,.091,H)
     fold('roof',tip,[0,-12.526,8.39],lower(0,cut),high,R)
     face('roof',[tip,high,head],R)
     beam('steel',tip,high,.14,.19,R)
     each(10,j=>{
       const u=mix([0,-12.526,8.31],up(tip,-.08),j/10),v=mix(lower(0,cut),high,j/10)
       beam('oak',u,up(v,-.11),.277,.122,R)
     })
   }
   // The ladder passes through an actual framed opening on the east side.
   for(let x of [-3.45,-2.067,-.685,.697,1.09,3.45])box('oak',x,0,loft-.387,.149,7.12,.57,U)
   box('oak',2.27,.08,loft-.387,2.22,.154,.57,U)
   box('oak',2.27,1.864,loft-.387,.149,3.388,.57,U)
   each(18,j=>{
     let y=j*.443-3.766
     if(j>0&&j<9){
       box('oak',-1.414,y,loft-.071,5.183,.436,.14,U)
       box('oak',3.679,y,loft-.071,.652,.436,.14,U)
     }else box('oak',0,y,loft-.071,8.01,.436,.14,U)
   })
   const bx=-1.338
   box('walnut',bx,.31,loft+.218,4.417,6.61,.412,U)
   box('linen',bx,.31,loft+.624,4.312,6.501,.409,U)
   box('sage',bx,-.396,loft+.857,4.34,5.101,.186,U)
   box('clay',bx,-1.926,loft+1.013,4.547,1.529,.137,U)
   for(let s of [-1,1]){
     box('linen',bx+s*1.047,2.693,loft+1.116,1.921,1.271,.513,U,s*.07,0,.166)
     box('clay',bx+s*2.212,-1.926,loft+.709,.121,1.529,.625,U)
   }
   for(let h of [.923,1.063])box('linen',bx,-2.4+h*.49,loft+1.089,4.57,.047,.022,U)
   leg('brass',2.34,3.104,loft,loft+1.693,.056,U)
   leg('light',2.34,3.104,loft+1.46,loft+2.15,.43,U,16,.294)
   box('steel',0,-12.528,8.326,9.18,.188,.267,R)
   box('oak',0,-11,8.57,8.539,.334,.289,F)
   door(0,-10.998,floor,3.43,7.279)
   for(let x of [1.307,3.233]){
     beam('walnut',[x,-5.031,floor],[x,-.187,loft],.143,.203,I)
     beam('steel',[x,-.187,loft],[x,-.187,loft+2.42],.085,.085,U)
     beam('steel',[x,-3.338,loft],[x,-3.338,loft+2.42],.085,.085,U)
     beam('oak',[x,-3.338,loft+2.42],[x,-.187,loft+2.42],.122,.131,U)
   }
   beam('oak',[1.307,-3.338,loft+2.42],[3.233,-3.338,loft+2.42],.122,.131,U)
   each(11,j=>{
     let k=(j+1)/12
     beam('oak',[1.307,-5.031+k*4.844,floor+k*8.31],[3.233,-5.031+k*4.844,floor+k*8.31],.453,.118,I)
   })
   rug(0,.27,floor,6.7,6.61,I)
   lounge(-2.14,1.53,floor,-.797,I);lounge(2.14,1.53,floor,.797,I)
   lowTable(0,-.339,floor+.043,1.14,I)
   box('cedar',0,5.395,2.422,7.68,1.79,2.486,I)
   box('stone',0,5.395,3.751,7.81,1.94,.182,I)
   each(6,i=>box('walnut',i*1.262-3.155,4.458,2.468,1.23,.093,2.32,I))
   pendant(0,-.397,8.75,1.29,U)
   lounge(-4.7,-13.565,floor,.511);lowTable(-3.01,-13.419,floor,.7,D)
   agave(4.775,-13.285,1.04)
   return {az:27,el:19}
 }
 if(slug.startsWith('fibonacci'))return spiral()
 if(slug.startsWith('ocotillo'))return tower()
 if(slug.startsWith('terlingua-20'))return dormer()
 if(slug.startsWith('two-tier'))return cube()
}
