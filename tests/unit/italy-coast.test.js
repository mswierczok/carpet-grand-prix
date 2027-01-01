import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";
import * as THREE from "three";
import {expect, it} from "vitest";
import {loadArcade} from "../helpers/arcade.js";

it("Italy – coast, retaining walls and buildings stay clear of both road arms",()=>{
  const {api:A,data}=loadArcade({race:true});
  const surface=A.RaceWeekend.create(data.tracks.italy).surface;
  const context=new Proxy({},{get:()=>()=>{}});
  const document={createElement:()=>({getContext:()=>context})};
  for(const module of ["diorama3d","italy-coast3d","italy-village3d","italy-water3d"])
    runInNewContext(readFileSync("src/rendering/"+module+".js","utf8"),{CGPArcade:A,CGPThree:THREE,document});
  const geometry=new Map(),skip=()=>{};
  const helpers={mesh(_,name,g){geometry.set(name,g);return {};},part:skip,contact:skip,tree:skip,grove:skip};
  const materials={basic:()=>({}),terrain:skip,lit:skip,canvasTexture:skip};
  const coast=A.ItalyCoast3D.create(surface,materials,helpers);
  A.ItalyVillage3D.create(surface,materials,{...helpers,...coast});
  let worst=-Infinity;
  for(let s=0;s<surface.g.len;s+=2){
    for(const lane of [-surface.radiusAt(s),0,surface.radiusAt(s)]){
      const {x,y}=surface.at(s,lane);
      worst=Math.max(worst,coast.ground(x,y)-surface.bridge.heightAt(s));
    }
  }
  expect(worst).toBeLessThan(.07);
  for(const name of ["riviera-facades","riviera-marina"]){
    const p=geometry.get(name).attributes.position;
    const points=new Map();
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),z=p.getZ(i);
      points.set(x+","+z,[x,z]);
    }
    expect(points.size).toBeGreaterThan(300);
    let margin=Infinity;
    for(const [x,z] of points.values())margin=Math.min(margin,coast.clearance(x,z));
    expect(margin).toBeGreaterThan(0);
  }
  for(const s of [560,670,930,1180,1370,1600,1850,2020]){
    const p=surface.at(s,65);
    expect(coast.ground(p.x,p.y)).toBeLessThan(A.ItalyWater3D.level);
  }
},120000);
