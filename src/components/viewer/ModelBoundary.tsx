"use client";
import React from "react";

export class ModelBoundary extends React.Component<{
  preview:string; name:string; children:React.ReactNode
},{failed:boolean}> {
  state={failed:false};
  static getDerivedStateFromError(){return {failed:true};}
  render(){
    if(!this.state.failed)return this.props.children;
    return <figure className="rounded-xl border border-stone-400 p-4">
      <img src={this.props.preview} alt={this.props.name} className="mx-auto max-h-[420px] w-full object-contain"/>
      <figcaption className="mt-3 text-center text-sm" role="status">
        Interactive view unavailable. Showing the saved model preview.{" "}
        <button className="underline" onClick={()=>this.setState({failed:false})}>Retry 3D</button>
      </figcaption>
    </figure>;
  }
}
