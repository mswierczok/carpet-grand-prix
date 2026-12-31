import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import * as T from "three";
import {loadArcade} from "../tests/helpers/arcade.js";

function vineyard() {
  const {api:A, data} = loadArcade({race:true});
  const context = new Proxy({ createRadialGradient: () => ({ addColorStop() {} }) },
    { get: (o, k) => o[k] || (() => {}) });
  const document = { createElement: () => ({ getContext: () => context }) };
  for (const name of ["camera3d","materials3d","diorama3d","landscape43","france3d","worlds3d"]) {
    runInNewContext(readFileSync("src/rendering/"+name+".js","utf8"), {
      CGPArcade: A, CGPThree:T, document
    });
  }
  const surface=A.RaceWeekend.create(data.tracks.france).surface;
  const group = new T.Group(), scene = new T.Scene();
  scene.add(new T.HemisphereLight(),group);
  scene.fog = new T.Fog(0);
  scene.background = new T.Color();
  const materials=A.Materials3D.create(null);
  const world = A.Worlds3D.create(surface,materials,{group},scene,new T.DirectionalLight());
  const camera = new T.PerspectiveCamera(56, 16/9, .3, 3000);
  const rig = A.Camera3D.create({distance:28.7,height:16.1,look:52});
  function draw(s,quality="low",overview=false) {
    const p = surface.at(s);
    const visual={s,x:p.x,y:p.y,heading:p.ang,speed:90,elevation:surface.bridge.heightAt(s)};
    const {position,target}=rig.update(visual,surface,1/30,{reset:true});
    camera.position.copy(position);
    camera.position.y+=.9*T.MathUtils.smoothstep(visual.elevation,18,24);
    camera.lookAt(target.x,target.y,target.z);
    camera.updateMatrixWorld();
    world.update(camera,{visual},overview,quality,s/90);
  }
  return {surface,group,camera,draw};
}
const {surface,group,camera,draw}=vineyard();
const near=group.getObjectByName("france-vines");
const far=group.getObjectByName("france-distant-vines");
function rows(mesh) {
  const values=[];
  if(mesh.visible)for(let i=0;i<mesh.count;i++){
    const a=mesh.instanceMatrix.array, j=i*16;
    values.push({x:a[j+12],y:a[j+13],z:a[j+14],yaw:Math.atan2(a[j+2],a[j])});
  }
  return values;
}
draw(0,"low",true);
const all=rows(far);
const round=x=>Number(x.toFixed(1));
// Cross-sections measure plant centres, in world units. Use the outer
// shoulder of the cellar on the right where the two roads diverge.
function section(s,side) {
  const f=surface.fork;
  const branch=side===1&&s>f.from&&s<f.to;
  const p=branch?f.at(s):surface.at(s);
  const limit=branch?f.half:surface.outerRadius;
  const dx=Math.cos(p.ang), dz=Math.sin(p.ang);
  let nearest=Infinity, rise=-Infinity,angle=0;
  for(const vine of all){
    const x=vine.x-p.x,z=vine.z-p.y;
    const gap=side*(z*dx-x*dz)-limit;
    if(gap<0||gap>165||Math.abs(x*dx+z*dz)>13)continue;
    rise=Math.max(rise,vine.y-surface.bridge.heightAt(s));
    if(gap<nearest){
      nearest=gap;
      angle=Math.acos(Math.abs(Math.cos(vine.yaw-p.ang)))*180/Math.PI;
    }
  }
  return Number.isFinite(nearest)?{gap:round(nearest),rise:round(rise),angle:round(angle)}:null;
}
const sections=[125,165,255,325,377,535,685,830,930,1085,1200,1350].map(s=>({
  s,left:section(s,-1),right:section(s,1)
}));
// Track individual transforms, regardless of instance buffer order. Only
// count upgrades of already submitted proxies whose centres are in view.
function sweep(quality) {
  draw(0,quality,true);
  let previous=new Set(), swaps=0,late=0,closest=Infinity,peak=0;
  let inView=0,missing=0;
  const key=p=>p.x+":"+p.z;
  const v=new T.Vector3();
  const projects=p=>{
    v.set(p.x,p.y,p.z).project(camera);
    return Math.abs(v.x)<=1&&Math.abs(v.y)<=1&&Math.abs(v.z)<=1;
  };
  for(let s=0;s<=1410;s+=3){
    draw(s,quality);
    const fine=rows(near);
    for(const p of fine){
      if(!previous.has(key(p))||!projects(p))continue;
      const d=Math.hypot(p.x-camera.position.x,p.z-camera.position.z);
      closest=Math.min(closest,d);
      swaps++;
      if(d<70)late++;
    }
    previous=new Set(rows(far).map(key));
    const detailed=new Set(fine.map(key));
    // Both fog ranges extend beyond 500. Check the entire original list
    // against the lens independently of the world's cell tests.
    for(const p of all){
      if(Math.hypot(p.x-camera.position.x,p.z-camera.position.z)>500||!projects(p))continue;
      inView++;
      if(!previous.has(key(p))&&!detailed.has(key(p)))missing++;
    }
    let triangles=0;
    for(const m of [near,far])if(m.visible)
      triangles+=m.count*(m.geometry.index?.count??m.geometry.attributes.position.count)/3;
    peak=Math.max(peak,triangles);
  }
  return {swaps,late,closest:round(closest),inView,missing,peak};
}
const survey={instances:all.length,sections,low:sweep("low"),medium:sweep("medium")};
if(process.argv.includes("--check")){
  // Submit the complete mesh, including the rear of the current view.
  // Three vertical probes every three units must fit below the vault.
  draw(0,"low",true);
  const f=surface.fork;
  const meshes=["vineyard-and-road","cellar-and-terraces"].map(name=>group.getObjectByName(name));
  const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,1,0),0,17);
  let probes=0;
  for(let s=0;s<surface.g.len;s+=3){
    for(const branch of (s>=f.from&&s<=f.to?[true,false]:[false])){
      for(const lane of [-1,0,1]){
        const width=lane>0?Math.min(surface.radiusAt(s),f.limitAt(s)):surface.radiusAt(s);
        const p=branch?f.at(s,lane*11):surface.at(s,lane*width*.90);
        ray.ray.origin.set(p.x,surface.bridge.heightAt(s)+.5,p.y);
        const hits=ray.intersectObjects(meshes,false);
        assert.equal(hits.length,0,`Terrain above s=${s}, lane ${lane}, cellar=${branch}`);
        probes++;
      }
    }
  }
  survey.probes=probes;
  for(const {s,left,right} of sections){
    for(const side of [left,right]){
      assert(side&&side.gap<21,`Missing verge at station ${s}`);
      assert(side.angle<18,`Crosswise row at station ${s}`);
    }
  }
  for(const profile of [survey.low,survey.medium]){
    assert(profile.swaps>0 && profile.late===0);
    assert(profile.inView>0 && profile.missing===0);
  }
}
console.log(JSON.stringify(survey,null,2));
