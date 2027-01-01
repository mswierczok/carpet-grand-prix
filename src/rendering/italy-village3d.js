(() => {
  "use strict";
  const A=globalThis.CGPArcade,T=globalThis.CGPThree;
  const {batch,noise}=A.Diorama3D;
  const {sin,cos,PI}=Math;
  const ivory="#fff2d6",iron="#293e45";

  // Closed shutters, glazing and cornices stay legible when the nearby
  // balcony railings and planted terraces drop out of the instance stream.
  function atlas(materials){
    const sheet=document.createElement("canvas");
    sheet.width=sheet.height=1024;
    const c=sheet.getContext("2d");
    const rect=(color,...args)=>{c.fillStyle=color;c.fillRect(...args);};
    const disc=(color,x,y,r)=>{
      c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,2*PI);c.fill();
    };
    const plaster=["#ffe3ab","#f39a72","#fff0d3","#f6c063","#f1b3a5","#bed9ce"];
    for(let i=0;i<16;i++){
      c.save();c.translate(i%4*256,Math.floor(i/4)*256);
      if(i<12){
        const floors=i<6?2:3,step=234/floors;
        rect(plaster[i%6],0,0,256,256);
        for(let j=0;j<320;j++)rect("#5b352110",noise(j,i)*252,noise(i,j)*253,4,3);
        rect("#67473855",0,0,256,21);rect(ivory,0,4,256,9);
        for(const x of [3,239])for(let y=13;y<250;y+=17)rect("#fff6e2aa",x,y,14,15);
        for(let j=0;j<floors;j++){
          c.save();c.translate(0,14+j*step);c.scale(1,step/85);
          rect("#603b2c4d",0,83,256,4);rect(ivory,0,79,256,4);
          for(const x of [55,128,201]){
            if(x===128&&j===floors-1){
              disc(ivory,x,34,26);rect(ivory,x-26,34,52,49);
              disc("#4a3435",x,34,20);rect("#4a3435",x-20,34,40,52);
              for(const u of [-17,1])rect("#83442b",x+u,36,16,46);
              rect("#c7a466",x-4,56,8,3);
              continue;
            }
            rect("#48282445",x-28,18,62,54);
            rect(ivory,x-17,12,34,52);
            rect(iron,x-13,16,26,46);rect("#87b8c380",x-11,23,10,37);
            rect(ivory,x-1,16,2,46);rect(ivory,x-13,35,26,2);
            for(const u of [-30,17]){
              rect([iron,"#336862","#376789"][i%3],x+u,16,13,48);
              for(let k=19;k<62;k+=5)rect("#ffffff32",x+u+1,k,11,2);
            }
            rect("#fffbea",x-19,62,38,5);
          }
          c.restore();
        }
      }else if(i===12){
        rect("#cd6b40",0,0,256,256);
        for(let y=0;y<256;y+=16)for(let x=0;x<256;x+=10){
          rect(noise(x,y)>.4?"#a94421":"#b65628",x,y,9,15);
          rect("#ed8d54",x+2,y,3,14);rect("#68362b",x,y+14,10,2);
        }
      }else if(i===13){
        rect("#a58a69",0,0,256,256);
        for(let y=0;y<256;y+=16)for(let x=-16;x<256;x+=32)
          rect(noise(x,y)>.5?"#cfb596":"#ddc6a9",x+y%32,y,30,14);
      }else if(i===15){
        // Recessed arcades in the stone retaining walls below the villas.
        rect("#bd9d78",0,0,256,256);
        for(let y=0;y<256;y+=16)for(let x=-16;x<256;x+=32)
          rect(noise(x,y)>.5?"#cfb596":"#ddc6a9",x+y%32,y,30,14);
        rect("#8c684f",0,0,256,14);
        for(const x of [44,128,212]){
          disc(ivory,x,74,40);rect(ivory,x-40,74,80,182);
          disc("#624435",x,74,33);rect("#624435",x-33,74,66,182);
          disc("#402d27",x,82,28);rect("#402d27",x-28,82,56,174);
          rect("#805333",x-26,92,52,164);
          for(let u=-24;u<26;u+=10)rect("#54301f",x+u,92,2,164);
        }
      }else{
        rect("#fad497",0,0,256,256);
        for(const x of [6,224])rect(ivory,x,0,26,256);
        for(const y of [6,111,225])rect(ivory,0,y,256,11);
        for(const x of [86,170]){
          disc(iron,x,56,36);rect(iron,x-36,56,72,48);
          disc("#cca062",x,85,14);rect("#d1a26a",x-23,93,46,5);
        }
        disc(iron,128,172,46);disc(ivory,128,172,39);
        rect(iron,125,140,6,36);rect(iron,128,170,22,6);
      }
      c.restore();
    }
    return materials.lit("#fff",materials.canvasTexture(sheet),{side:T.DoubleSide,shininess:9});
  }

  function create(surface,materials,{root,part,mesh,contact,tree,grove,ground,clearance}){
    const walls=batch(),marina=batch(),white=new T.Color("#fff");
    const gp=surface.rivieraGP;
    const lots=[];
    if(gp){
      // Keep seating, frame and roofs behind the start straight's outer rail.
      for(let bay=0;bay<5;bay++){
        const x=405+44*bay;
        lots.push({x,z:271,r:27});
        contact(x,271,47,24);
        part("solid",x,1.3,271,43,3,26,"#bca889");
        for(let j=0;j<6;j++){
          const z=281-j*3.8,h=3+j*1.65;
          part("solid",x,h/2,z,43,h,4,"#adb3bb");
          part("solid",x,h+.35,z,42,.7,2.4,["#1e7759","#fff6da","#cd3823"][Math.floor(j/2)]);
          for(let k=0;k<12;k++)if(noise(k+j,bay)>.16){
            const u=x-19+k*3.45;
            part("trim",u,h+1.6,z,1.6,2,1,["#223545","#c54229","#f3ba32","#fff9ed"][(j+k+bay)%4]);
            part("slats",u,h+3,z,1,1,1,"#d29c75");
          }
        }
        for(const u of [-20,20])part("solid",x+u,10,260,.8,20,.8,iron);
        part("solid",x,20,270,43.8,1,27,ivory,0,-.12);
        part("solid",x,21.5,283,43.8,1.5,.9,["#187759",ivory,"#be3526"][bay%3]);
      }
      for(let i=0;i<24;i++){
        const x=400+9*i;
        part("solid",x,1.3,354,8.9,2.8,1.3,i%2?"#ce3126":ivory);
      }
    }
    function vacant(x,z,r){
      return clearance(x,z)>r+2&&ground(x,z)>-.5&&
        lots.every(p=>Math.hypot(p.x-x,p.z-z)>r+p.r);
    }
    function frame(x,z,angle){
      const a=cos(angle),b=sin(angle);
      const point=(u,y,v)=>[x+a*u-b*v,y,z+b*u+a*v];
      const detail=(type,u,y,v,w,h,d,color,tilt=0)=>
        part(type,...point(u,y,v),w,h,d,color,-angle,tilt,x,z);
      return {point,detail};
    }
    function house(x,z,angle,w,d,h,tile,villa=false){
      const r=Math.hypot(w,d)*.5+1;
      if(!vacant(x,z,r))return;
      const {point,detail}=frame(x,z,angle);
      const corners=(y,pad=0)=>[[-1,-1],[1,-1],[1,1],[-1,1]]
        .map(([a,b])=>point(a*(w/2+pad),y,b*(d/2+pad)));
      const levels=corners(0).map(([px,,pz])=>ground(px,pz));
      if(Math.min(...levels)<-1)return;
      lots.push({x,z,r});
      const bottom=Math.min(...levels)-2;
      const base=Math.max(ground(x,z),...levels)+.35,top=base+h;
      const vertex=(p,id,u,v)=>[...p,white,1,(id%4+.02+.96*u)/4,1-(Math.floor(id/4)+.98-.96*v)/4];
      function storey(lo,hi,id){
        for(let j=0;j<4;j++){
          const side=(points,v)=>[vertex(points[j],id,0,v),vertex(points[(j+1)%4],id,1,v)];
          walls.band(side(lo,0),side(hi,1),false);
        }
      }
      if(base-bottom>9){
        const split=Math.max(bottom,base-15);
        if(split>bottom)storey(corners(bottom),corners(split),13);
        storey(corners(split),corners(base),15);
      }else storey(corners(bottom),corners(base),13);
      storey(corners(base),corners(top),tile);
      // The eaves project beyond the walls. The two short hips meet the
      // ridge instead of crossing the long roof faces at the gables.
      const eaves=corners(top-.1,1.3),peak=top+d*.27,ridge=w*.24;
      for(let j=0;j<4;j++){
        const a=vertex(eaves[j],12,0,0),b=vertex(eaves[(j+1)%4],12,1,0);
        const tip=(u,t)=>vertex(point(u,peak,0),12,t,1);
        const side=j<2?1:-1;
        if(j%2)walls.tri(a,tip(side*ridge,.5),b);
        else walls.band([a,b],[tip(-side*ridge,.26),tip(side*ridge,.74)],false);
      }
      contact(x,z,w,d,angle);
      if(tile===14){
        detail("cap",0,peak+.9,0,w*.6,2,w*.6,ivory);
        detail("fir",0,peak+7,0,w*.69,12,w*.69,"#45887f");
        detail("solid",0,peak+14,0,.5,4,.5,"#d4ab56");
        return;
      }
      detail("trim",w*.28,peak-1,0,1.7,5,1.8,"#f6d5aa");
      const balcony=base+h*(tile<6?.5:.34),span=w*(villa?.95:.76);
      detail("solid",0,balcony,d/2+1.1,span,.65,2.7,ivory);
      detail("trim",0,balcony+2,d/2+2.35,span,.26,.26,iron);
      for(let j=-4;j<=4;j++)
        detail("slats",j*span/8,balcony+1,d/2+2.35,.17,2,.17,iron);
      if(villa){
        for(const u of [-.42,-.22,.22,.42])
          detail("solid",u*w,(balcony+base)/2,d/2+1.6,1.1,balcony-base,1.1,ivory);
      }else{
        const shade=tile%2?"#c64433":"#237677";
        detail("solid",0,base+5.7,d/2+1,w*.52,.5,2.9,shade,.31);
        for(let j=-2;j<=2;j++)detail("slats",j*w*.1,base+5.74,d/2+1,w*.05,.51,2.9,ivory,.31);
      }
    }

    // The hotel terrace backs onto the pits. Higher up, the clock tower
    // and a loggia mark the entrance to the old town from both switchbacks.
    house(239,358,-1.34,32,19,26,6,true);
    house(250,394,.13,24,17,22,7);
    house(281,399,.12,22,14,18,2);
    house(352,257,.15,36,21,26,2,true);
    house(318,267,.15,20,16,23,3);
    house(293,218,1.4,23,15,28,8);
    house(302,185,1.3,25,17,20,1);
    house(329,220,.2,15,15,29,14);
    house(369,220,-1.5,26,19,25,7);
    house(340,180,.2,32,20,20,4);
    house(390,177,-1.37,27,17,24,11);
    house(131,139,-2.14,30,19,22,2,true);
    house(105,185,-1.58,25,18,24,10);
    house(103,223,-1.52,31,20,24,6);
    house(102,269,-1.46,33,23,21,5,true);

    // The promenade follows the inside face of the straight. The small
    // buildings share a setback but vary in colour, frontage and height.
    for(let i=0;i<10;i++){
      const p=surface.at(660+21*i,-43);
      house(p.x,p.y,p.ang,12+2*(i%2),10,14+2*(i%4),[0,4,8,2,10,6,14,11,7,5][i],i%4===0);
    }
    if(gp){
      for(let j=0;j<3;j++)for(let i=0;i<12;i++){
        const k=i+12*j;
        house(114+46*i+15*sin(k),-25-38*j+12*cos(i),.3*sin(k),29,20,16+3*(k%5),k%12,i%5===0);
      }
      for(let i=0;i<8;i++)house(94+33*sin(i),48+i*28,-1.34,23,16,19+i%3*3,i);
    }
    // Inland villages sit on plinths sampled from the same relief as the
    // cliffs. Even the distant terraces keep the silhouette of tiled roofs.
    house(729,198,-.82,37,24,22,0,true);
    house(760,230,-.55,25,19,28,10);
    house(698,207,1.36,20,14,20,5);
    house(850,387,-.56,23,16,19,4);
    house(839,422,.04,31,21,28,6,true);
    house(869,455,-.74,24,17,23,11);
    for(let row=0;row<2;row++)for(let j=0;j<6;j++){
      const i=row*6+j;
      house(414+j*37+row*14,154-42*row+4*sin(i),.18*cos(i),26,17,17+i%5*2,i);
    }
    for(let j=0;j<11;j++){
      const x=298+40*j;
      house(x,824+60*sin(x*.016)+12*sin(j),PI+.4*cos(j),28,18,19+j%4*3,j);
      const z=195+j*46;
      house(1300+32*cos((z+217)/72),z,1.57+.22*sin(j),26,16,18+j%3*5,11-j);
      house(1345+32*cos((z+247)/72),z+30,1.57+.22*cos(j),35,23,25+j%3*5,j);
    }

    // Distant cypresses break up the opposite shore. A single tapered
    // instance keeps the silhouette, without a near-detail trunk and crown.
    for(let i=0;i<95;i++){
      const u=140+12*i,x=i%2?u:1285+32*cos((u+217)/72)+30*noise(i);
      const z=i%2?819+60*sin(u*.016)+40*noise(i):u-340;
      const y=ground(x,z),h=19+16*noise(i,5);
      if(y>0&&vacant(x,z,3))part("fir",x,y+h*.43,z,6,h,6,"#2c573f",i);
    }

    // Alternate dark, tall Italian cypresses and small silvery olive crowns.
    for(let s=12;s<surface.g.len;s+=14){
      for(const side of [-1,1]){
        if(gp && (s>3320||s<112))continue;
        if(side>0&&(gp?s>610&&s<920:s>525&&s<835))continue;
        const {x,y:z}=surface.at(s,side*(38+noise(s,side)*13));
        if(!vacant(x,z,3.8))continue;
        const y=ground(x,z);
        const olive=noise(s,7)<.24;
        tree(x,y,z,2*s+(olive?0:1),olive?10:17+noise(s,8)*10);
        if(noise(s,5)<.45){
          grove("sprigs",x,y,z,4.7,8,"#48823f",s);
          grove("sprigs",x,y+1,z,3.5,6,s%3?"#ea527d":"#fff7dd",s+1);
        }
      }
    }

    function palm(x,y,z,i){
      const h=13+4*noise(i);
      contact(x,z,4,4,0);
      part("trunk",x,y+h/2,z,1.1,h,1.1,"#926344");
      for(let j=0;j<10;j++){
        const a=i+j*2.4,length=7+noise(i,j)*3;
        const {point}=frame(x,z,a);
        const base=y+h,arch=base+1+j%4,tip=arch-2-4*noise(j,i);
        const leaf=new T.Color(j%2?"#468145":"#749a38");
        const mid=[...point(length*.52,arch,0),leaf];
        for(const side of [-1,1]){
          const edge=[...point(length*.53,arch-.74,side*1.1),leaf];
          marina.tri([...point(0,base,0),leaf],edge,mid);
          marina.tri(mid,edge,[...point(length,tip,0),leaf]);
        }
      }
    }

    // One loft for the hull, deck and smoked cabin glazing. Closed rings
    // also keep a clean waterline when seen from below in the lake mirror.
    function yacht(x,z,angle,length,sail=false){
      const {point,detail}=frame(x,z,angle);
      const hull=[[-.48,-.86],[-.12,-1],[.21,-.85],[.43,-.42],[.53,0],[.43,.42],[.21,.85],[-.12,1],[-.48,.86]];
      const ring=(y,scale,color,offset=0)=>hull.map(([u,v])=>
        [...point((offset+u*scale)*length,y,.155*v*length*scale),new T.Color(color)]);
      const navy="#1c4058",glass="#295673",deck="#fffcf5";
      const sections=[
        ring(-2.8,.85,navy),ring(-1.65,.96,navy),
        ring(-1.64,.96,deck),ring(-.12,1,deck),ring(.02,1.02,ivory),
        ring(.02,.65,ivory,-.1),ring(.88,.63,deck,-.1),
        ring(.89,.63,glass,-.1),ring(2.4,.51,glass,-.14),
        ring(2.42,.51,deck,-.14),ring(2.86,.55,deck,-.14)
      ];
      for(let j=1;j<sections.length;j++)marina.band(sections[j-1],sections[j]);
      const lid=sections.at(-1);
      for(let j=2;j<lid.length;j++)marina.tri(lid[0],lid[j-1],lid[j]);
      if(sail){
        const h=length*1.18;
        detail("solid",0,h/2,0,.32,h,.32,ivory);
        for(const side of [-1,1]){
          const fabric=(u,y,v,c)=>[...point(side*u*length,y*h,v*length),new T.Color(c)];
          const hem=t=>[fabric(.02,t,0,deck),fabric(.18,t,.06,"#ffeac7"),fabric(.38,t,0,deck)];
          const lo=hem(.22),hi=hem(.28),peak=fabric(.02,side<0?.98:.83,0,deck);
          const stripe=edge=>edge.map(([x,y,z])=>[x,y,z,new T.Color("#cf503b")]);
          marina.band(hem(.15),lo,false);
          marina.band(stripe(lo),stripe(hi),false);
          marina.tri(hi[0],peak,hi[1]);marina.tri(hi[1],peak,hi[2]);
        }
      }else{
        detail("solid",-length*.14,3.8,0,length*.26,1.9,length*.105,glass);
        detail("solid",-length*.14,4.92,0,length*.33,.42,length*.135,deck);
        detail("trim",-length*.18,6,0,.34,2,.34,iron);
        detail("trim",-length*.18,7.2,0,.85,.55,2.4,deck);
      }
    }
    for(let i=0;i<9;i++){
      const s=(gp?642:554)+i*31;
      const p=surface.at(s,40.5);
      palm(p.x,.02,p.y,i);
      const lamp=surface.at(s+9,41);
      const {detail}=frame(lamp.x,lamp.y,p.ang);
      detail("solid",0,5,0,.44,10,.44,iron);
      detail("solid",0,10.4,0,1.2,1.6,1.2,ivory);
      detail("trim",0,11.3,0,1.5,.4,1.5,iron);
      for(let j=0;j<3;j++)
        detail("solid",.43,7.83-1.42*j,-1.62,.12,1.44,2.7,["#1b9566",ivory,"#d63a37"][j]);
      const box=surface.at(s+17,37);
      part("solid",box.x,.7,box.y,7,1.5,2,"#d3a078",-box.ang);
      grove("sprigs",box.x,.95,box.y,2.5,6.6,"#d83868",i);
      if(i%2===0){
        const pier=surface.at(s,67);
        const dock=frame(pier.x,pier.y,pier.ang);
        dock.detail("solid",0,-1.1,0,3.6,.7,49,"#b38459");
        for(const v of [-18,0,18])for(const u of [-1.6,1.6])
          dock.detail("trim",u,-1.16,v,.58,3.5,.58,iron);
        for(const side of [-1,1]){
          const [x,,z]=dock.point(side*9.5,0,3);
          yacht(x,z,PI/2+pier.ang,29+noise(i,side)*11);
        }
      }
    }
    for(const s of [625,776,1030,1220,1360,1440,1565,1780,2035]){
      const {x,y:z,ang}=surface.at(gp?s+80:s,94+noise(s)*46);
      if(ground(x,z)<-2.2)yacht(x,z,ang+.46,34+noise(s)*17,true);
    }
    mesh(root,"riviera-facades",walls.build(),atlas(materials)).castShadow=true;
    mesh(root,"riviera-marina",marina.build(),materials.terrain()).castShadow=true;
  }
  A.ItalyVillage3D={create};
})();
