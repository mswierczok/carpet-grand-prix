import {it,expect} from "vitest";
import {runInNewContext} from "node:vm";
import {readFileSync} from "node:fs";
import * as T from "three";
import {ROOT} from "../helpers/project.js";

const A={};
for(const name of ["diorama3d","landscape43"])
  runInNewContext(readFileSync(new URL("src/rendering/"+name+".js",ROOT),"utf8"),{CGPThree:T,CGPArcade:A});
const surface={g:{len:4100},outerRadius:28,roadRadius:16,at:(s,l=0)=>({s,x:s,y:l,ang:0}),
  gap:(a,b)=>b-a,bridge:{heightAt:()=>0,specs:[{center:1436,plateau:53,ramp:100},{center:3833,plateau:53,ramp:100}]}};
const geometry=id=>A.Landscape43.edge({...surface,id},{terrain:()=>new T.MeshStandardMaterial()}).geometry.attributes.position;
it("snow banks leave the two decks and their ramps clear",()=>{
  const pos=geometry("russia");
  let max=0,min=Infinity;
  for(let i=0;i<pos.count;i++){
    max=Math.max(max,pos.getY(i));
    min=Math.min(min,Math.abs(pos.getZ(i)));
    if(surface.bridge.specs.some(b=>Math.abs(pos.getX(i)-b.center)<=b.ramp+b.plateau))throw Error("bank on ramp");
  }
  expect(max).toBeGreaterThan(3);
  expect(min).toBeGreaterThan(surface.roadRadius);
});
it("places three shallow lips inside the corridor and emits only on their driven side",()=>{
  const pos=geometry("bahrain");
  for(const [s,side] of [[625,1],[2180,-1],[2970,1]]){
    expect(A.Landscape43.lipAt(surface,s,s,14*side)).toBe(true);
    expect(A.Landscape43.lipAt(surface,s,s,-14*side)).toBe(false);
    expect(A.Landscape43.lipAt(surface,s,s,29*side)).toBe(false);
    let peak=0;
    for(let i=0;i<pos.count;i++)
      if(Math.abs(pos.getX(i)-s)<18&&side*pos.getZ(i)>0&&Math.abs(pos.getZ(i))<surface.outerRadius)
        peak=Math.max(peak,pos.getY(i));
    expect(peak).toBeGreaterThan(.39);
    expect(peak).toBeLessThan(1.6);
  }
});
