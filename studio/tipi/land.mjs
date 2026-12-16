import * as T from 'three'
let seed=394;const r=()=> (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
export const world=new T.Group(),sun=new T.Vector3(-.88,.388,.32).normalize()
const {sin,cos,abs,pow,PI,max,min,floor}=Math,hash=(x,y)=>{let a=Math.imul(x,8719)^Math.imul(y,144451);a=Math.imul(a^(a>>>13),1597334677);return ((a^(a>>>15))>>>0)/4294967295}
const mix=(a,b,t)=>a+t*(b-a),smooth=t=>t*t*(3-2*t)
export function noise(x,y){let i=floor(x),j=floor(y),u=smooth(x-i),v=smooth(y-j);return mix(mix(hash(i,j),hash(i+1,j),u),mix(hash(i,j+1),hash(i+1,j+1),u),v)}
export function fb(x,y){let a=0;for(let s=.52;s>.012;s*=.5){a+=s*noise(x,y);x=x*2.07+31;y=y*2.03+17}return a}
export function sky(x,y,z){
 let t=max(0,y),f=1/(t+.093),h=max(0,-x*.575+y*.139-z*.806)
 let l=1-Math.exp(-4.9*t),n=fb(x*f*2+39,z*f*3.1),cloud=smooth(min(1,max(0,(n-.548)*6)))*min(1,t*9),g=pow(h,14)*.52+pow(h,180)*.6+pow(h,1600)*1.1
 return [mix(255,37,l),mix(174,87,l),mix(123,150,l)].map((c,i)=>min(255,mix(c,[255,180+74*t,147+88*t][i]-max(0,n-.63)*182,cloud*.86)+g*[166,110,56][i]))
}
let color=c=>new T.Color(c)
function mesh(g,shadow=true){let m=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,flatShading:true}));m.receiveShadow=shadow;m.castShadow=shadow;world.add(m);return m}
function field(w,h,fn,shadow){
 let g=new T.PlaneGeometry(1,1,w,h),p=g.attributes.position,c=[]
 for(let i=0;i<p.count;i++){let [x,y,z,col]=fn(i%(w+1)/w,floor(i/(w+1))/h);p.setXYZ(i,x,y,z);c.push(...col.toArray())}
 g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.computeVertexNormals();return mesh(g,shadow)
}
let height=(x,z)=>min(1,max(0,(Math.hypot(x,z)-7)/19))*(fb(x*.093,z*.093)*4-1.91)-.05
export const ground=field(174,174,(u,v)=>{
 let x=150*(u-.5),z=150*(v-.5),y=height(x,z)
 return [x,y,z,color(0x865332).lerp(color(0xe4b084),fb(x*.32,z*.32)).multiplyScalar(.84+r()*.2)]
},false);ground.receiveShadow=true
for(let j=0;j<3;j++)field(1080,42,(u,v)=>{
 let a=-u*2*PI,X=sin(a),Z=cos(a),x=X*7+j*7,z=Z*7
 let n=fb(x,z),q=fb(x*6+.5*v,z*6+v),t=fb(x*17+v*2,z*17-v),m=fb(x*2,z*2)
 let mesa=smooth(min(1,max(0,(n-.33)*3.3)))
 let top=[4,8,12][j]+mesa*[5,10,11][j]+q*1.5+t*.55-3
 let y=top-(top+3)*v+(.2-t*.4)*v,b=[68,98,143][j]+7*m+5*q+1.5*t-2*v-27*max(0,v-.31)**.76-1.3*smooth(min(1,v*5))
 let c=color([0x8a5240,0x995e48,0x604054][j]).lerp(color(0x572e2c),v*.62).multiplyScalar((.53+t*.6+q*.31)*(1+.083*sin(y*4+a*40)+.048*sin(y*13)+.16*cos(v*25)))
 return [X*b,y,Z*b,c]
},false)
let bits=[],dummy=new T.Object3D(),up=new T.Vector3(0,1,0),V=(...a)=>new T.Vector3(...a)
function piece(geo,pos,scale,c,dir){
 dummy.position.copy(pos);dummy.scale.copy(scale);dummy.rotation.set(0,r()*6,0)
 if(dir)dummy.quaternion.setFromUnitVectors(up,dir.normalize())
 dummy.updateMatrix();let g=geo.clone().applyMatrix4(dummy.matrix),p=g.attributes.position,cols=[]
 for(let i=0;i<p.count;i++)cols.push(c.r,c.g,c.b)
 g.setAttribute('color',new T.Float32BufferAttribute(cols,3));bits.push(g)
}
let rock=new T.DodecahedronGeometry(1),pebble=new T.IcosahedronGeometry(1),blade=new T.ConeGeometry(1,1,4,1,true).toNonIndexed(),ball=new T.IcosahedronGeometry(1,1)
function stem(o,d,w,c){piece(blade,o.clone().addScaledVector(d,.5),V(w,d.length(),w),color(c),d)}
function flush(){if(bits.length){mesh(mergeGeometries(bits));bits=[]}}
for(let i=0;i<4800;i++){
 let a=r()*6.283,b=r()**.82*39,x=b*sin(a),z=b*cos(a),s=.016+r()**5*(b<7?.087:.48)
 piece(s>.22?rock:pebble,V(x,height(x,z)+s*.2,z),V(s*1.24,s*.77,s),color([0x714032,0xa56243,0xd59868,0x865548,0xe5b583][i%5]).multiplyScalar(.72+r()*.44))
 if(i%800===799)flush()
}
for(let i=0;i<480;i++){
 let a=r()*6.283,b=9+37*r(),x=b*sin(a),z=b*cos(a),s=.48+r()**2*1.22
 if(i<4){[x,z,s]=[[-11.9,3,1.92],[11.4,4.2,1.35],[12,-3,1.7],[-11,-3,1.35]][i]}
 if(x< -6&&x> -24&&z< -4&&z> -17)continue;if(abs(x)<9.6&&abs(z)<17)continue; if(z>16&&abs(x)<14)continue; if(i>3&&b<36&&b>12&&i%11===2)s*=.36; if(i>3&&b<33&&b>15)s*=.67
 let o=V(x,height(x,z),z)
 if(i%8===1){
 for(let j=0;j<8;j++){
 let d=V(r()-.5,.55+r(),r()-.5).normalize().multiplyScalar(s*.78)
 for(let k=0;k<2;k++){
 let q=o.clone().addScaledVector(d,.44+k*.76)
 piece(ball,q,V(.25*s,.405*s,.071*s),color(k?0x647346:0x425038),d.clone())
 if(b<16||i===1)for(let a=0;a<9;a++){
 let qq=V((a%3-1)*.123*s,(floor(a/3)-1)*.192*s,.064*s).applyQuaternion(dummy.quaternion).add(q)
 piece(pebble,qq,V(.014,.026,.015),color(0xd6b46e),d.clone())}
 if(k&&r()<.59)piece(pebble,q.addScaledVector(d,.52),V(.083,.115,.08),color(0xd64232))
 }}
 }else if(i%11===2){
 for(let j=0;j<13;j++){let d=V(r()*2-1,1.3+r()*1.81,r()*2-1).multiplyScalar(s);stem(o,d.clone(),.038,0x65412d);stem(o.clone().addScaledVector(d,.94),d.multiplyScalar(.109),.049,0xe54419)}
 }else{
 let n=i%4===0?135:29
 for(let j=0;j<n;j++){let a=j*2.4,u=r(),l=s*(n===135?1.29:.68)*(.6+r()*.62)
 stem(o,V(l*cos(a)*u,l*(1.04-u*.83),l*sin(a)*u),l*(n===135?.033:.033),[0x787532,0xb49a44,0x565e32,0xd7a245,0x758149][~~(r()*5)])}
 }
 if(bits.length>1000)flush()
}
flush()
 
for(let i=0;i<380;i++){
 let x=r()*86-43,z=r()*86-43
 if(x< -6&&x> -24&&z< -4&&z> -17)continue;if(Math.hypot(x,z)<11||z>10&&abs(x)<14)continue
 let o=V(x,height(x,z),z),s=.31+r()*.7
 for(let j=0;j<13;j++){
 let d=V(r()-.5,.1+r()*.77,r()-.5).multiplyScalar(1.3*s)
 stem(o,d.clone(),s*.044,0x443228)
 piece(pebble,o.clone().add(d),V(.31*s,.22*s,.27*s),color([0x67582c,0x755027,0x9e722c,0x463e1c][j%4]))}
 if(bits.length>850)flush()
}
flush()
// Islands of lechuguilla, sotol and ocotillo around the clearing
function yucca(x,z,h,n){
 let o=V(x,height(x,z),z)
 for(let i=0;i<n;i++){
 let a=i*2.4+0.18*r(),m=(i+1)/n,l=h*(.8+r()*.34),u=sin(m*1.46),t=V(cos(a)*u,cos(m*1.46),sin(a)*u).multiplyScalar(l)
 let col=[0x687347,0x576340,0x778550,0x384f39,0x8c914d][i%5]
 stem(o,t.clone(),l*(n>50?.023:.059),col)
 stem(o.clone().addScaledVector(t,.91),t.clone().multiplyScalar(.14),.008,0xc99a54)
 }
}
for(let p of [[-6.82,1.5,.87,78],[5.62,2,.77,35],[5.84,2.45,.52,31],[-6.7,1.75,.4,21],[-6.51,2.1,.32,20],[5.25,-1,.77,46],[-5.87,-3.8,1.25,95],[-5.4,-3.6,.65,42],[2.9,-4.4,.57,36],[5.1,-2.3,1.2,74]])yucca(...p)
for(let [x,z,h] of [[-12.4,-12.5,2.5],[6.9,-3.3,2.35],[-6.5,-12.3,3.3],[7.6,5.8,2.2]]){
 for(let j=0;j<16;j++){
 let o=V(x,height(x,z),z),a=j*2.4,u=.65*r(),s=h*(.56+r()*.55)
 for(let k=0;k<4;k++){
 let d=V(cos(a)*u+.07*(r()-.5),1-k*.045,sin(a)*u+.07*(r()-.5)).multiplyScalar(s/4)
 let p=o.clone().addScaledVector(d,.49)
 piece(blade,p,V(.019,s*.39,.018),color(k>2?0x676632:0x533629),d.clone())
 o.add(d)
 }
 stem(o,V(.04*cos(a),.14,.04*sin(a)),.037,0xef4723)
 }
}
flush()
