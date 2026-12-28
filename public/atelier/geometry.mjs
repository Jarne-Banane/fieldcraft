// World space is Z up, in feet. One surface stream drives the rostrum render,
// interactive sections, overhead views and portable model exports.
export const palette={
 oak:'#c18d58',cedar:'#ad653c',pine:'#e0b67e',walnut:'#71412d',char:'#3b3530',
 steel:'#343739',zinc:'#9ea7a8',rust:'#9b482b',copper:'#c47744',brass:'#bf904f',roof:'#393f42',
 solar:'#1b3248',glass:'#69858b',adobe:'#d8af86',plaster:'#f2e9d7',clay:'#b85c3e',
 concrete:'#ada79c',stone:'#d4c09d',linen:'#ece0c9',sage:'#758769',leather:'#a75e32',light:'#ffd397',water:'#47898d'
}
const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],scale=(a,x)=>[a[0]*x,a[1]*x,a[2]*x],
sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],
unit=a=>scale(a,1/(Math.hypot(...a)||1)), cos=Math.cos,sin=Math.sin
function basis(a,b){
 const v=unit(sub(b,a)),x=Math.abs(v[2])>.999999?[1,0,0]:unit([-v[1],v[0],0])
 return [x,cross(v,x)]
}
const sides=[[0,3,2,1],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]]
export function draw(build,slug){
 const surfaces=[],min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity]
 let index=0
 function emit(m,p,f,l='shell'){
   ++index
   if(!palette[m]&&!/^#[\da-f]{6}$/i.test(m))throw Error('Unknown finish '+m)
   for(const v of p)for(let i=0;i<3;i++){
     let x=v[i];if(!Number.isFinite(x))throw Error('bad point at '+index+' '+JSON.stringify(v))
     if(x<min[i])min[i]=x;if(x>max[i])max[i]=x
   }
   surfaces.push([m,l,p,f])
 }
 function square(m,a,b,u,v,l){
   let k=add(u,v),j=sub(u,v)
   let at=o=>[sub(o,k),add(o,j),add(o,k),sub(o,j)]
   emit(m,[...at(a),...at(b)],sides,l)
 }
 function box(m,x,y,z,w,d,h,l,rz=0,ry=0,rx=0){
   const c=cos(rz),s=sin(rz),t=cos(ry),r=sin(ry),i=cos(rx),j=sin(rx)
   let u=scale([c*t,s*t,-r],Math.abs(w)/2),v=scale([c*r*j-s*i,s*r*j+c*i,t*j],Math.abs(d)/2)
   let n=scale([c*r*i+s*j,s*r*i-c*j,t*i],Math.abs(h)/2)
   square(m,sub([x,y,z],n),add([x,y,z],n),u,v,l)
 }
 function beam(m,a,b,w,h,l){
   const [x,y]=basis(a,b);square(m,a,b,scale(x,Math.abs(w)/2),scale(y,Math.abs(h)/2),l)
 }
 function rod(m,a,b,r,l,n=12,r2=r){
   const [x,y]=basis(a,b),p=[],f=[]
   n=Math.max(3,Math.round(n))
   for(let i=0;i<n;i++){
     const t=2*Math.PI*i/n,v=add(scale(x,cos(t)),scale(y,sin(t)))
     p.push(add(a,scale(v,r)),add(b,scale(v,r2)))
     const j=(i+1)%n
     f.push([2*i,2*j,2*j+1,2*i+1])
   }
   f.push(Array.from({length:n},(_,i)=>2*(n-i-1)),Array.from({length:n},(_,i)=>2*i+1))
   emit(m,p,f,l)
 }
 function sphere(m,x,y,z,w,d,h,l){
   const p=[[x,y,z-h]],f=[],n=12,N=6
   for(let j=1;j<N;j++){
     let b=Math.PI*(j/N-.5)
     for(let i=0;i<n;i++){
       let a=2*Math.PI*i/n,k=(j-1)*n+1+i,q=(j-1)*n+1+(i+1)%n
       p.push([x+w*cos(a)*cos(b),y+d*sin(a)*cos(b),z+h*sin(b)])
       if(j===1)f.push([0,q,k]);if(j<N-1)f.push([k,q,q+n,k+n]);else f.push([k,q,(N-1)*n+1])
     }
   }
   p.push([x,y,z+h]);emit(m,p,f,l)
 }
 function face(m,p,l){emit(m,p,[p.map((_,i)=>i)],l)}
 const camera=build(slug,{box,beam,rod,sphere,face})||{}
 return {slug,surfaces,min,max,camera,palette}
}
