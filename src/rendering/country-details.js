(() => {
  "use strict";
  const A=globalThis.CGPArcade, T=globalThis.CGPThree;
  // Three small sets of tabletop models per course, repeated at different scales.
  const scenes={
    bahrain:["oasis","dunes","sandstone"],
    canada:["maple","fir","boulder"],
    korea:["neon","garden","glass"],
    france:["flowers","cottage","grove"],
    england:["hedge","stand","oak"],
    russia:["birch","pond","fir"],
    italy:["cypress","villa","grove"],
    japan:["cherry","summit","neon"],
    luxembourg:["cottage","grove","oak"],
    switzerland:["summit","fir","cottage"],
    portugal:["villa","coast","cypress"],
    india:["flowers","garden","sandstone"],
    brazil:["tropical","grove","coast"],
    "south-africa":["acacia","ochre","scrub"],
    usa:["glass","stand","garden"],
    belgium:["oak","fir","grove"],
    sweden:["birch","fir","boulder"],
    germany:["fir","stand","cottage"],
    china:["bamboo","ridge","glass"],
    australia:["gum","ochre","coast"],
    hungary:["grove","flowers","oak"],
    "abu-dhabi":["glass","oasis","dunes"],
  };
  // No changes to the layout used by the road, trackside signs or collision code.
  function plan(surface,layout,room,occupied){
    const sites=[], themes=scenes[surface.id], length=surface.g.len;
    const cfg=A.TrackEnvironments.get(surface.id)&&A.TrackEnvironments.scene(surface);
    const bounds=cfg?.playBounds||room.bounds;
    const reserved=occupied.filter(o=>o.at&&o.w&&o.d);
    for(let i=0;i<12;i++){
      const motif=themes[i%3], far=["summit","ridge","glass","neon"].includes(motif);
      const scale=1-.09*(Math.floor(i/3)%3),w=46*scale,d=32*scale,r=Math.hypot(w,d)/2;
      for(let j=0;j<52;j++){
        const s=(.043+i/12+Math.floor(j/4)*.027)%1*length;
        if(surface.bridge&&[-32,0,32].some(n=>surface.bridge.heightAt(s+n)>0))continue;
        const side=(i+j)%2?1:-1;
        const at=surface.at(s,side*(surface.outerRadius+(far?68:40)+(j%4>=2?17:0)));
        if(at.x<bounds.minX+r||at.y<bounds.minY+r||at.x>bounds.maxX-r||at.y>bounds.maxY-r)continue;
        if(reserved.some(o=>{
          const x=at.x-o.at.x,y=at.y-o.at.y,a=o.at.ang||0;
          return Math.abs(x*Math.cos(a)+y*Math.sin(a))<o.w/2+r &&
            Math.abs(y*Math.cos(a)-x*Math.sin(a))<o.d/2+r;
        }))continue;
        const pose={x:at.x,y:at.y,ang:at.ang+(side>0?Math.PI:0)};
        const clearance=layout.clearance(pose,w,d);
        if(clearance<(far?32:15))continue;
        const site={motif,at:pose,w,d,scale,clearance};
        sites.push(site);reserved.push(site);break;
      }
    }
    return sites;
  }
  function add(o,sites){
    const cream="#fff1cd",pine="#286550",leaf="#70a657",red="#d95738",stone="#818995",blue="#3e6176";
    // Shared faceted moulds. All faces join the existing static material batches.
    const frond=new T.SphereGeometry(1,5,3),crown=new T.SphereGeometry(1,7,4),cone=new T.CylinderGeometry(.02,1,1,8);
    let foliage=false;
    const blob=(x,y,z,w,h,d,c,rot=0)=>o.part(crown,c,[x,y,z],[w,h,d],[0,0,rot],foliage?"leaf":"cloth");
    const peak=(x,y,z,w,h,c)=>o.part(cone,c,[x,y,z],[w,h,w],[0,0,0],foliage?"leaf":"wood");
    const box=(x,y,z,w,h,d,c,a=0)=>o.block([x,y,z],[w,h,d],c,[0,0,a]);
    function tree(x,z,h,c,kind){
      const birch=kind==="birch";
      box(x,h*.3,z,2,h*.6,2,birch?cream:"#835339");
      if(birch)for(const y of [2,6,9])box(x,y,z,2.1,.7,2.1,"#48444b");
      foliage=true;
      if(kind==="fir"||kind==="cypress"){
        const w=kind==="fir"?7:3.8;
        peak(x,h*.49,z,w,h*.66,pine);peak(x,h*.74,z,w*.76,h*.56,c);
      }else if(kind==="palm"){
        for(let i=0;i<7;i++)o.withTransform([x,h*.59,z],[1,1,1],[0,i*.898,0],()=>{
          o.part(frond,i%2?pine:leaf,[4,1,0],[5,1.3,1.7],[0,0,.3],"leaf");
          o.part(frond,leaf,[8,1,0],[3.8,.85,1.5],[0,0,-.55],"leaf");
        });
      }else{
        const flat=kind==="acacia";
        blob(x,h*.64,z,flat?10:6,flat?3:h*.31,6,c);
        blob(x-3,h*.75,z+1,5,flat?2:4.5,4,c);
        blob(x+3,h*.64,z+2,4,3.5,4,c);
      }
      foliage=false;
    }
    function model(m){
      const desert=["dunes","oasis","sandstone","scrub","ochre","acacia"].includes(m);
      const rock=m==="ochre"?"#c5683c":stone;
      blob(0,.35,0,21,1.25,12,desert?"#dfb675":m==="pond"?"#53b7cf":"#88a85b");
      if(["summit","ridge","dunes","grove","boulder","ochre"].includes(m)){
        for(const [x,h] of [[-9,24],[4,39],[13,16]]){
          if(m==="ridge"||m==="summit"){
            peak(x,h/2,0,10,h,blue);
            peak(x,h*.87,0,3.2,h*.29,m==="summit"?cream:"#93ac96");
          }else blob(x,1,0,9,h*(m==="dunes"?.21:.27),9,m==="dunes"?"#f6d395":m==="grove"?leaf:rock);
        }
        if(m==="grove"||m==="boulder")tree(-10,6,21,pine,"fir");
      }else if(m==="neon"||m==="glass"){
        for(const [x,h] of [[-12,22],[0,35],[12,16]]){
          box(x,h/2,0,11,h,12,blue);
          box(x,h,0,12,2,13,cream);
          for(let y=4;y<h-2;y+=5)box(x,y,0,11.3,1.8,12.3,"#80cedb");
        }
        if(m==="neon"){
          box(0,21,7,9,21,2,"#273854");
          for(let y=15;y<29;y+=6){
            box(0,y,8,6,1.3,1,"#ff6e84",.32);
            box(0,y-1,8,1.2,4,1,"#ffc45c");
          }
        }
      }else if(["villa","cottage","sandstone","stand"].includes(m)){
        const roof=m==="villa"?red:blue;
        box(-3,6,0,26,12,14,m==="sandstone"?"#ebb673":cream);
        for(let x=-13;x<=7;x+=5)box(x,6,7,3,6,1,blue);
        if(m==="villa"||m==="cottage"){
          for(const side of [-1,1])box(-3+side*7,15,0,17,2,17,roof,-side*.41);
          box(-3,13,0,16,5,14,cream);
          box(2,17,-3,3,7,3,red);
        }else{
          box(-3,13,0,29,2,17,cream);
          if(m==="sandstone")blob(-3,14,0,6,5,6,"#d89247");
          else for(let j=0;j<3;j++)box(-3,3+j*2,12-j*2,27,2,3,j%2?cream:red);
        }
        tree(14,0,24,pine,m==="villa"?"cypress":m==="sandstone"?"palm":"oak");
      }else if(m==="bamboo"){
        for(let x=-14;x<=14;x+=4){
          const h=21+x%7;
          box(x,h/2,0,1.6,h,1.6,pine);
          for(const sign of [-1,1])blob(x+sign*2,h+sign*3,0,4,1,2,leaf,sign*.55);
        }
      }else{
        const kind=({oasis:"palm",coast:"palm",tropical:"palm",pond:"birch"})[m]||m;
        const colors=({maple:["#ec9b2c","#c54e35",leaf],cherry:["#c44c38","#ffb5c5","#ee91aa"],
          gum:["#729986","#689080","#93b799"],acacia:["#929637","#748440"],birch:["#b5bd52",leaf]})[m]||[pine,leaf,"#47834e"];
        tree(-11,-1,22,colors[0],kind);
        tree(9,-3,29,colors[1],kind);
        if(m==="hedge")box(0,4,7,36,7,6,"#4f803d");
        else if(m!=="pond")blob(1,3,6,6,3,4,colors[2]||leaf);
        if(m==="pond")for(let j=0;j<3;j++)box(3*j,1.65,5+j*2,5,.3,.5,cream);
        if(m==="flowers"||m==="garden")for(let i=0;i<9;i++)blob(3*i-12,4+i%3,8,1.6,1.5,1.6,[red,cream,"#fdb943"][i%3]);
      }
    }
    for(const {at,scale,motif} of sites)
      o.withTransform([at.x,0,at.y],[scale,scale,scale],[0,-at.ang,0],()=>model(motif));
    frond.dispose();crown.dispose();cone.dispose();
  }
  A.CountryDetails=Object.freeze({plan,add});
})();
