"use client";

import { useRef } from "react";
import "./product-image-zoom-target.css";

export default function ProductImageZoomTarget({label,onZoom}:{
  label:string;
  onZoom:()=>void;
}) {
  const start=useRef<{x:number;y:number}|null>(null);
  const moved=useRef(false);
  return <button
    type="button"
    className="pdp-image-zoom-target"
    aria-label={label}
    onPointerDown={event=>{
      start.current={x:event.clientX,y:event.clientY};
      moved.current=false;
    }}
    onPointerMove={event=>{
      const point=start.current;
      if(point&&Math.hypot(event.clientX-point.x,event.clientY-point.y)>8)moved.current=true;
    }}
    onPointerCancel={()=>{moved.current=true;start.current=null;}}
    onClick={event=>{
      start.current=null;
      if(event.detail===0||!moved.current)onZoom();
    }}
  ><span aria-hidden="true">+</span></button>;
}
