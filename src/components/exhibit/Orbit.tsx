"use client";
import {useEffect,useRef,useState} from "react";
import * as T from "three";
import {GLTFLoader} from "three/examples/jsm/loaders/GLTFLoader.js";
import {OrbitControls} from "three/examples/jsm/controls/OrbitControls.js";
import {RoomEnvironment} from "three/examples/jsm/environments/RoomEnvironment.js";
import {modelBytes} from "@/lib/binary";

function dispose(model:T.Object3D){
 model.traverse(o=>{
   if(!(o instanceof T.Mesh))return;
   o.geometry.dispose();
   for(const m of [o.material].flat()){
     for(const v of Object.values(m))if(v instanceof T.Texture)v.dispose();
     m.dispose();
   }
 })
}

export function Orbit({path}:{path:string}){
 const host=useRef<HTMLDivElement>(null);
 const [error,fail]=useState(false),[ready,loaded]=useState(false);
 const [spin,turn]=useState(false),[wire,lines]=useState(false),[gap,spread]=useState(0);
 const config=useRef({spin,wire,gap}),home=useRef(()=>{});
 useEffect(()=>{config.current={spin,wire,gap}},[spin,wire,gap]);
 useEffect(()=>{
   const box=host.current!;
   let stopped=false,frame=0,renderer:T.WebGLRenderer|undefined,controls:OrbitControls|undefined;
   let object:T.Group|undefined,env:T.WebGLRenderTarget|undefined,resize:ResizeObserver|undefined;
   async function launch(){
    const {scene:model}=await new GLTFLoader().parseAsync(await modelBytes(path),"");
    if(stopped){dispose(model);return}
    object=model;
    const render=new T.WebGLRenderer({antialias:true,alpha:true});
    renderer=render;render.setPixelRatio(Math.min(2,devicePixelRatio));
    box.append(render.domElement);
    const scene=new T.Scene(),camera=new T.PerspectiveCamera(32,1,.001,200);
    const orbit=new OrbitControls(camera,render.domElement);controls=orbit;
    orbit.enableDamping=true;orbit.autoRotateSpeed=1.25;orbit.minDistance=.15;orbit.maxDistance=16;
    const room=new RoomEnvironment(),light=new T.PMREMGenerator(render);
    env=light.fromScene(room);scene.environment=env.texture;scene.environmentIntensity=.64;
    light.dispose();room.dispose();
    scene.add(new T.HemisphereLight(0xfff6e2,0xe7c6b8,1.05));
    const sun=new T.DirectionalLight(0xffefd8,2);sun.position.set(4,7,5);scene.add(sun);
    const bounds=new T.Box3().setFromObject(model,true);
    const center=bounds.getCenter(new T.Vector3()),extent=bounds.getSize(new T.Vector3()).length();
    if(!isFinite(extent)||extent<=0)throw new Error("Empty model");
    const mount=new T.Group();mount.add(model);scene.add(mount);model.updateMatrixWorld(true);
    const parts:{obj:T.Mesh;base:T.Vector3;delta:T.Vector3}[]=[];
    const mats=new Set<T.MeshStandardMaterial>();
    model.traverse(node=>{
      if(!(node instanceof T.Mesh)||!node.parent)return;
      const c=new T.Box3().setFromObject(node,true).getCenter(new T.Vector3());
      const delta=node.parent.worldToLocal(c).sub(node.parent.worldToLocal(center.clone()));
      parts.push({obj:node,base:node.position.clone(),delta});
      for(const m of [node.material].flat())mats.add(m);
    });
    model.position.sub(center);mount.scale.setScalar(2/extent);
    const reset=()=>{
      const d=1.03/(Math.sin(camera.fov*Math.PI/360)*Math.min(1,camera.aspect));
      camera.position.set(.46,.23,1).normalize().multiplyScalar(d);
      orbit.target.set(0,0,0);orbit.update();
    };
    home.current=reset;
    resize=new ResizeObserver(()=>{
      const w=box.clientWidth,h=box.clientHeight;
      if(w&&h){camera.aspect=w/h;camera.updateProjectionMatrix();render.setSize(w,h);reset()}
    });
    resize.observe(box);reset();
    let prevGap=-1,prevWire=false;
    const draw=()=>{
      if(stopped)return;
      const c=config.current;
      if(c.gap!==prevGap){
        for(const p of parts)p.obj.position.copy(p.base).addScaledVector(p.delta,c.gap/125);
        prevGap=c.gap;
      }
      if(prevWire!==c.wire){mats.forEach(m=>{m.wireframe=c.wire});prevWire=c.wire}
      orbit.autoRotate=c.spin;orbit.update();render.render(scene,camera);frame=requestAnimationFrame(draw);
    };
    draw();loaded(true);
   }
   launch().catch(()=>{if(!stopped)fail(true)});
   return ()=>{stopped=true;cancelAnimationFrame(frame);resize?.disconnect();controls?.dispose();if(object)dispose(object);
     env?.dispose();renderer?.dispose();renderer?.domElement.remove()};
 },[path]);
 if(error)throw Error("Viewer unavailable");
 return <div className="ex-orbit">
    <div className="ex-canvas" ref={host}>{!ready&&<span role="status">Opening the model…</span>}</div>
    <div className="ex-controls">
      <button aria-pressed={spin} onClick={()=>turn(!spin)}>Spin</button>
      <button aria-pressed={wire} onClick={()=>lines(!wire)}>Wireframe</button>
      <label>Separate <input type="range" min={0} max={100} value={gap} onChange={e=>spread(+e.target.value)}/></label>
      <button onClick={()=>{turn(false);lines(false);spread(0);home.current()}}>Reset</button>
    </div>
 </div>
}
