import React from "react";
export default function dynamic(load:()=>Promise<React.ComponentType>,opts:{loading?:()=>React.ReactNode}){
  const Lazy=React.lazy(()=>load().then(C=>({default:C})));
  return function Chunk(props:Record<string,unknown>){
    return <React.Suspense fallback={opts?.loading?.()??null}><Lazy {...props}/></React.Suspense>;
  };
}
