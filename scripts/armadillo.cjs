// All source dimensions in inches. Origin at the first plate of the adult.
const fs=require("fs"),spec=require("../src/lib/blank-spec.json");
const bytes=[],scene={asset:{version:"2.0",generator:"Fieldcraft • indoor prototypes"},scene:0,scenes:[{nodes:[]}],nodes:[],meshes:[],accessors:[],bufferViews:[],buffers:[{byteLength:0}],
materials:["bd7746","c68b53","dfa366","d39760","915232","b66536"].map(hex=>({name:"Pine "+hex,pbrMetallicRoughness:{metallicFactor:0,roughnessFactor:.8,baseColorFactor:[...hex.match(/../g).map(v=>(parseInt(v,16)/255)**2.2),1]},doubleSided:true}))};
function add(data,bounds){
 const buffer=Buffer.from(new Float32Array(data.flat()).buffer);
 const view=scene.bufferViews.push({buffer:0,byteOffset:scene.buffers[0].byteLength,byteLength:buffer.length,target:34962})-1;
 scene.buffers[0].byteLength+=buffer.length;bytes.push(buffer);
 const ext=fn=>[0,1,2].map(i=>fn(...data.map(x=>x[i])));
 return scene.accessors.push({type:"VEC3",componentType:5126,count:data.length,bufferView:view,...(bounds?{min:ext(Math.min),max:ext(Math.max)}:{})})-1;
}
function animal(s,x,z,prefix){
 const {step:d,depth,length:l,height:h,plates}=s;
 function timber(name,xy,w,material,off=0){
  const points=[-w/2,w/2].flatMap(dz=>xy.map(([u,y])=>[x+u,y,z+dz+off].map(n=>Math.fround(n*.0254))));
  const p=[],n=[];
  for(let [a,b,c,e] of [[3,2,1,0],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]]){
   const diff=i=>points[i].map((v,j)=>v-points[a][j]),u=diff(b),v=diff(c);
   const normal=[0,1,2].map(i=>u[(i+1)%3]*v[(i+2)%3]-v[(i+1)%3]*u[(i+2)%3]);
   for(let i of [a,b,c,a,c,e]){p.push(points[i]);n.push(normal.map(k=>k/Math.hypot(...normal)))}
  }
  const mesh=scene.meshes.push({name:prefix+" "+name,primitives:[{attributes:{POSITION:add(p,true),NORMAL:add(n,false)},material}]})-1;
  scene.scenes[0].nodes.push(scene.nodes.push({name:prefix+" "+name,mesh})-1);
 }
 function box(name,x,y,l,h,w,color){timber(name,[[x,y],[x+l,y],[x+l,y+h],[x,y+h]],w,color)}
 plates.forEach((len,i)=>box("Plate "+(i+1),i*d,i===0||i===plates.length-1?0:d,d,len,depth,i===0||i===plates.length-1?4:[1,2,3,0][i%4]));
 for(let sign of [-1,1])timber(sign>0?"Head A":"Head B",[[-l,d],[0,d],[0,d+h],[-l+h,d+h]],d,5,sign*d/2);
 box("Tail",plates.length*d,d,s.tail,.75,1.5,4);
}
animal(spec[0],0,0,"Adult");animal(spec[1],2,6,"Pup A");animal(spec[1],16,6,"Pup B");
const json=JSON.stringify(scene),header=Buffer.from(json+' '.repeat((4-json.length%4)%4)),bin=Buffer.concat(bytes);
const int=i=>{const b=Buffer.alloc(4);b.writeUInt32LE(i);return b};
fs.writeFileSync("public/exhibit/11.glb",Buffer.concat([Buffer.from("glTF"),int(2),int(28+header.length+bin.length),int(header.length),Buffer.from("JSON"),header,int(bin.length),Buffer.from("BIN\0"),bin]));
