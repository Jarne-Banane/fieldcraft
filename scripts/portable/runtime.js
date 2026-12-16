import * as lib from "react/jsx-runtime";
export {Fragment} from "react/jsx-runtime";
import {files} from "./snapshot.js";
const adapt=fn=>(type,props,key)=>{
  if(typeof type==="string"&&props){
    if((type==="img"||type==="iframe")&&typeof props.src==="string"){
      const file=files[props.src.split("?")[0]];
      if(file)props={...props,src:file};
    }
    if(type==="a"&&typeof props.href==="string"&&props.href.startsWith("/")){
      const path=props.href.split("?")[0];
      if(files[path]) props={...props,href:files[path],download:props.download===true?path.split("/").pop():props.download};
      else props={...props,href:"#"+props.href};
    }
  }
  return fn(type,props,key);
};
export const jsx=adapt(lib.jsx),jsxs=adapt(lib.jsxs);
