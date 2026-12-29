export type Design={slug:string;name:string;type:string;price:number;w:number;d:number;h:number;pod:boolean;hours:number;lines:string[][]}
export type Item={slug:string;x:number;y:number;angle:number}
export type Plan={width:number;depth:number;items:Item[]}
export type Part=Item&Design
export const maxCount=6
export const camp:Plan={width:92,depth:72,items:[
 {slug:'chihuahuan-12x24-outpost',x:24,y:54,angle:0},
 {slug:'ocotillo-24-hyperboloid',x:66,y:47,angle:-15},
 {slug:'desert-micro-shelter',x:61,y:18,angle:-90}
]}
export const camps=[
 {name:'Stargazer camp',plan:camp},
 // The cabin model opens toward local -Y. A quarter turn faces the porch east.
 {name:'Cielo Vista',plan:{width:92,depth:80,items:[
  {slug:'cielo-vista-16x32-cabin',x:38,y:54,angle:90},
  {slug:'desert-solar-ramada-carport',x:50,y:20,angle:0},
  {slug:'rainwater-cistern-pad-2500gal',x:73,y:66,angle:0},
  {slug:'solar-battery-shed-4x8',x:74,y:31,angle:90}
 ]}},
 {name:'Two teepees',plan:{width:64,depth:48,items:[
  {slug:'teepee-hangout',x:19,y:23,angle:15},
  {slug:'teepee-sleeper',x:47,y:32,angle:-35}
 ]}},
 {name:'Tipi village',plan:{width:108,depth:84,items:[
  {slug:'terlingua-20ft-glass-dormer-tipi',x:24,y:58,angle:30},
  {slug:'two-tier-central-cube-tipi',x:80,y:58,angle:-30},
  {slug:'fibonacci-spiral-dome',x:52,y:23,angle:0}
 ]}},
 {name:'Empty lot',plan:{width:100,depth:80,items:[]}}
]
export const clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(v,b))
export const angle=(x:number)=>((x+180)%360+360)%360-180
const rad=(deg:number)=>deg*Math.PI/180
// The bounding rectangles include every step, awning and overhang in the study.
// Separating axes give the signed gap along each rotated side normal.
function radius(p:Part,a:number){
 const v=rad(p.angle)-a
 return (Math.abs(p.w*Math.cos(v))+Math.abs(p.d*Math.sin(v)))/2
}
export function extent(p:Part){return [radius(p,0),radius(p,Math.PI/2)]}
export function overlaps(a:Part,b:Part,gap=0){
 return [a.angle,b.angle].every(deg=>[rad(deg),rad(deg+90)].every(t=>
   Math.abs((a.x-b.x)*Math.cos(t)+(a.y-b.y)*Math.sin(t))<radius(a,t)+radius(b,t)+gap-.00001))
}
export function edge(p:Part,plan:Plan){
 const [x,y]=extent(p)
 return Math.min(p.x-x,plan.width-p.x-x,p.y-y,plan.depth-p.y-y)
}
export function suggest(plan:Plan,parts:Part[],design:Design):Item|null{
 for(const space of [6,2,0]){
  let best=Infinity,spot:Item|null=null
  for(const rot of [0,90]){
   const trial={...design,angle:rot,x:0,y:0}
   const [u,v]=extent(trial)
   for(let y=Math.ceil(v+space);y<=plan.depth-v-space;y++) for(let x=Math.ceil(u+space);x<=plan.width-u-space;x++){
    const dist=(x-plan.width/2)**2+(y-plan.depth/2)**2
    if(dist>=best)continue
    trial.x=x;trial.y=y
    if(!parts.some(p=>overlaps(trial,p,space))){
     best=dist
     spot={slug:design.slug,x,y,angle:rot}
    }
   }
  }
  if(spot)return spot
 }
 return null
}
export function encode(p:Plan){
 return [p.width+'x'+p.depth,...p.items.map(o=>[o.slug,o.x,o.y,o.angle].join(','))].join('~')
}
export function decode(code:string,catalog:Design[]):Plan|null{
 const [size,...objects]=code.split('~')
 if(!/^\d{2,3}x\d{2,3}$/.test(size)||objects.length>maxCount)return null
 const [width,depth]=size.split('x').map(Number)
 if(width<48||width>240||depth<48||depth>240)return null
 const items:Item[]=[]
 for(const obj of objects){
  const arr=obj.split(','),slug=arr[0]
  const [x,y,a]=arr.slice(1).map(Number)
  if(arr.length!==4||arr.slice(1).some(v=>!/^[-]?\d+$/.test(v))||!catalog.some(o=>o.slug===slug)||![x,y,a].every(Number.isSafeInteger)||x<0||x>width||y<0||y>depth||Math.abs(a)>360)return null
  items.push({slug,x,y,angle:angle(a)})
 }
 return {width,depth,items}
}
