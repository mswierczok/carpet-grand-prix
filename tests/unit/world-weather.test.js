import {it,expect,vi} from "vitest";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";
import * as T from "three";
import {ROOT} from "../helpers/project.js";

function scene(id){
  const paths=[],clearRect=vi.fn();
  const context={clearRect,drawImage(){},fillRect(){},moveTo(x,y){paths.push([x,y])},lineTo(x,y){paths.at(-1).push(x,y)},beginPath(){},stroke(){}};
  const document={createElement:()=>({width:300,height:150,getContext:()=>context})};
  const A={Diorama3D:{noise:i=>(i*.13)%1}};
  runInNewContext(readFileSync(new URL("src/rendering/weather3d.js",ROOT),"utf8"),{CGPThree:T,CGPArcade:A,document});
  const surface={id,project:(_,hint)=>({x:hint,y:0,s:hint,ang:0}),g:{len:3525},gap:(s,t)=>t-s,at:(s,l=0)=>({x:s,y:l,ang:0}),tunnel:id==="japan"?{center:200,half:25}:null};
  const group=new T.Group(),track={group:{getObjectByName:()=>({material:new T.MeshPhongMaterial()})}};
  const materials={basic:(color,opts)=>new T.MeshBasicMaterial({color,...opts}),canvasTexture:canvas=>new T.CanvasTexture(canvas)};
  const weather=A.WorldWeather.create(surface,materials,track,group,{value:0},[],[]);
  function draw(time,s,speed=130,paused=false,quality="medium"){
    const entries=Array.from({length:13},(_,i)=>({id:i,player:i===0,visual:Object.freeze({x:s,y:i-6,s,heading:0,speed,vx:speed,vy:0})}));
    weather.update({race:{elapsed:time},paused,entries,visual:entries[0].visual},quality,false);
  }
  return {draw,paths,clearRect,get:name=>group.getObjectByName(name)};
}

it("zeichnet vier getrennte Reifen je Fahrzeug, pausiert, überlagert und löscht erst beim Neustart",()=>{
  const {draw,paths,clearRect,get}=scene("bahrain");
  draw(0,1430);draw(.03,1434);
  expect(paths).toHaveLength(52);
  expect(new Set(paths.slice(0,4).map(p=>p.join())).size).toBe(4);
  expect(paths[2][0]-paths[0][0]).toBeCloseTo(7.17*1024/400);
  expect(paths[0][1]-paths[1][1]).toBeCloseTo(4.2*512/200);
  draw(.03,1434,130,true);draw(.03,1434);
  expect(paths).toHaveLength(52);
  draw(.06,1437);
  expect(paths).toHaveLength(104);
  expect(clearRect).not.toHaveBeenCalled();
  expect(get("dust").count).toBeGreaterThan(0);
  draw(0,0,0,true);
  expect(clearRect).toHaveBeenCalledOnce();
  draw(.1,800);expect(get("dust").count).toBe(0);
  draw(.2,625);expect(get("dust").count).toBeGreaterThan(0);
});

it("unterdrückt Regen im Tunnel, hält Spray aktiv und begrenzt den Pool bei Boosttempo",()=>{
  const {draw,get}=scene("japan");
  draw(1,110,0);expect(get("spray").visible).toBe(false);
  draw(2,110,35);const slow=get("spray").count;
  expect(get("rain").visible).toBe(true);
  draw(3,200,120);expect(get("rain").visible).toBe(false);
  expect(get("spray").count).toBeGreaterThan(slow);
  const buffer=get("spray").instanceMatrix;
  draw(4,300,300,false,"high");
  expect(get("rain").visible).toBe(true);
  expect(get("spray").instanceMatrix).toBe(buffer);
  expect(get("spray").count).toBeLessThanOrEqual(buffer.count);
  expect(get("spray").count).toBeGreaterThan(13*40);
});

it("trennt Schneespuren an Überführungen und zeichnet über die Ziellinie ohne Querverbindung",()=>{
  const {draw,paths,clearRect,get}=scene("russia");
  draw(0,1436);draw(.03,1440);
  expect(paths).toHaveLength(52);
  const x=paths[0][0];
  draw(2,2511);draw(2.03,2515);
  expect(paths).toHaveLength(104);
  expect(paths[52][0]-x).toBeCloseTo((2511-1436)*4096/3525);
  draw(3,3520);draw(3.05,3528);
  expect(paths.some(([a])=>a<0)).toBe(true);
  expect(paths.some(([, ,b])=>b>4096)).toBe(true);
  expect(paths.every(([a,,b])=>Math.abs(a-b)<10)).toBe(true);
  const n=paths.length;
  draw(3.05,3528,0,true);
  expect(paths).toHaveLength(n);
  expect(clearRect).not.toHaveBeenCalled();
  draw(0,0,0,true);
  expect(clearRect).toHaveBeenCalledOnce();
  expect(get("powder").count).toBe(0);
});

it.each([["russia","powder"],["bahrain","dust"]])("begrenzt und leert den Partikelpool in %s", (id,key)=>{
  const {draw,get}=scene(id);
  const mesh=get(key),buffer=mesh.instanceMatrix;
  draw(0,1450,35);
  const low=mesh.count;
  draw(1,1510,230,false,"high");
  expect(mesh.instanceMatrix).toBe(buffer);
  expect(mesh.count).toBeGreaterThan(low);
  expect(mesh.count).toBeLessThanOrEqual(13*72);
  expect(buffer.array.every(Number.isFinite)).toBe(true);
  draw(1.03,1510,0);
  expect(mesh.count).toBeGreaterThan(0);
  draw(1.6,1510,0);
  expect(mesh.count).toBe(0);
});
