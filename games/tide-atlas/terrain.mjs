import * as T from './vendor/three.module.min.js';
import {visibleChart,noise} from './charts.mjs';
import {roofs} from './crafts.mjs';

const tau=Math.PI*2;
const hex=Math.sqrt(3);
const color=s=>new T.Color(s);
const roundKey=(x,z)=>Math.round(x*1000)+','+Math.round(z*1000);
const mix=(a,b,t)=>a+(b-a)*t;
const V=(x,y,z)=>new T.Vector3(x,y,z);
const seasonColors={spring:['#8fb967','#648748'],summer:['#80ad51','#547541'],autumn:['#c0ab58','#978449'],winter:['#b0bf96','#809e78']};
const coastColors=['#c5ad83','#ae9074','#8f8176','#d4be9b'];
export function islandTerrain(state){
  const vertices=new Map(), all=visibleChart(state), tiles=[];
  for(const t of all){
    const x=(t.col+(t.row%2)/2-6.2)*hex,z=(t.row-4)*1.5;
    const y=({rock:1.15,grove:.78,meadow:.57,dune:.36,tower:.74}[t.terrain]??.38)+noise(t.seed+772)*.21;
    const tile={...t,x,y,z,rim:[]};
    const corners=Array.from({length:6},(_,i)=>[x+Math.cos((i+.5)*tau/6),z+Math.sin((i+.5)*tau/6)]);
    function vertex(px,pz){
      const key=roundKey(px,pz);
      if(!vertices.has(key))vertices.set(key,{x:px,z:pz,tiles:[],seed:Math.round((px+22)*7223+(pz+14)*831)});
      const v=vertices.get(key);v.tiles.push(tile);tile.rim.push(v);
    }
    for(let i=0;i<6;i++){const a=corners[i],b=corners[(i+1)%6];vertex(...a);vertex((a[0]+b[0])/2,(a[1]+b[1])/2);}
    tiles.push(tile);
  }
  for(const v of vertices.values()){
    const near=v.tiles,n=near.length;
    const cx=near.reduce((a,t)=>a+t.x,0)/n,cz=near.reduce((a,t)=>a+t.z,0)/n;
    const dx=v.x-cx,dz=v.z-cz,len=Math.hypot(dx,dz);
    v.coast=len>.12;v.nx=v.coast?dx/len:0;v.nz=v.coast?dz/len:0;
    const variation=(noise(v.seed+96)-.42)*.40;
    v.x+=v.nx*variation+(noise(v.seed)-.5)*.09;v.z+=v.nz*variation+(noise(v.seed+6)-.5)*.09;
    v.y=v.coast?.25+noise(v.seed+9)*.27:near.reduce((a,t)=>a+t.y,0)/n+(noise(v.seed+10)-.5)*.16;
  }
  const root=new T.Group(),positions=[],colors=[],faces=[],byId=new Map(),season=state.tides?.season || 'spring';
  function tri(a,b,c,tint,id){
    positions.push(...a.toArray(),...b.toArray(),...c.toArray());for(let i=0;i<3;i++)colors.push(tint.r,tint.g,tint.b);
    faces.push(id);
  }
  const geomTypes={
    trunk:new T.CylinderGeometry(.73,1,1,7),cone:new T.ConeGeometry(1,1,7),
    round:new T.IcosahedronGeometry(1,0),bush:new T.IcosahedronGeometry(1,1),
    cube:new T.BoxGeometry(1,1,1),drum:new T.CylinderGeometry(1,1,1,12),
    roof:new T.ConeGeometry(1,1,4),pyramid:new T.ConeGeometry(1,1,5)
  };
  const parts=new Map(),dummy=new T.Object3D();let current=null;
  function put(type,x,y,z,sx,sy,sz,paint,ry=0,rx=0,rz=0){
    dummy.position.set(x,y,z);dummy.scale.set(sx,sy,sz);dummy.rotation.set(rx,ry,rz);dummy.updateMatrix();
    if(!parts.has(type))parts.set(type,[]);
    parts.get(type).push([dummy.matrix.clone(),paint,current?.id]);
  }
  function beam(a,b,r,paint){
    const axis=b.clone().sub(a),length=axis.length(),p=a.clone().lerp(b,.5);
    dummy.position.copy(p);dummy.scale.set(r,length,r);dummy.quaternion.setFromUnitVectors(V(0,1,0),axis.normalize());dummy.updateMatrix();
    if(!parts.has('cube'))parts.set('cube',[]);parts.get('cube').push([dummy.matrix.clone(),paint,current?.id]);
  }
  const plank='#895d3c',pale='#e8d0a2',rust='#b84f37';
  function pine(x,y,z,h,seed){
    put('trunk',x,y+h*.25,z,.053*h,h*.52,.053*h,plank);
    const hues=season==='winter'?['#356456','#427d68','#69967a']:['#355e49','#477957','#62905d'];
    for(let i=0;i<3;i++){
      const radius=h*(.30-.059*i),cy=y+h*(.43+i*.207),height=h*(.58-i*.088);
      put('cone',x,cy,z,radius,height,radius,hues[i],seed+i*.3);
      if(season==='winter')put('cone',x,cy+height*.175,z,radius*.65,height*.65,radius*.65,'#dfe9d9',seed+i*.3);
    }
  }
  function crag(x,y,z,h,seed){
    const twist=noise(seed)*.7,rad=h*.67,foot=[],middle=[],cap=[];
    const peak=V(x-rad*.12,y+h,z+rad*.1);
    for(let k=0;k<7;k++){
      const a=twist+k*tau/7,r=rad*(.7+.4*noise(seed+k)),dx=Math.cos(a)*r,dz=Math.sin(a)*r;
      foot.push(V(x+dx,y-.19,z+dz));middle.push(V(x+dx*.64,y+h*(.29+.13*noise(seed+15+k)),z+dz*.64));
      cap.push(V(x+dx*.31-.04,y+h*(.61+.13*noise(seed+45+k)),z+dz*.30));
    }
    for(let k=0;k<7;k++){
      const j=(k+1)%7,tint=color(['#84938b','#929d91','#7b8a82','#a6ac99'][k%4]);
      tri(foot[k],middle[k],foot[j],tint,current.id);tri(foot[j],middle[k],middle[j],tint.clone().multiplyScalar(.94),current.id);
      tri(middle[k],cap[k],middle[j],tint.clone().multiplyScalar(1.1),current.id);tri(middle[j],cap[k],cap[j],tint,current.id);
      tri(cap[k],peak,cap[j],color(season==='summer'?'#c7cabb':'#f5f1db'),current.id);
    }
  }
  function tower(x,y,z,lit=false){
    for(const [offset,h,rad,shade] of [[.09,.18,.36,'#a79b80'],[.46,.62,.22,'#faf0cf'],[.84,.19,.20,rust],[1.08,.31,.17,'#fff6e1'],[1.27,.06,.24,'#424e47'],[1.43,.27,.14,lit?'#ffe181':'#a9d8cf']]){
      put('drum',x,y+offset,z,rad,h,rad,shade);
    }
    for(let k=0;k<6;k++){const a=k*tau/6;put('cube',x+.143*Math.cos(a),y+1.43,z+.143*Math.sin(a),.024,.28,.024,'#415b55');}
    put('cone',x,y+1.64,z,.26,.24,.26,rust);put('trunk',x,y+1.83,z,.018,.2,.018,'#574c43');
    put('cube',x,y+.27,z+.207,.095,.17,.035,'#536455');
    if(lit)put('round',x,y+1.43,z,.113,.115,.113,'#ffdc70');
  }
  function house(t,b){
    const angle=b.angle*Math.PI/3,roof=roofs[b.roof][1],cs=Math.cos(angle),sn=Math.sin(angle);
    const block=(type,dx,dy,dz,sx,sy,sz,c,extra=0)=>put(type,t.x+dx*cs+dz*sn,t.y+dy,t.z-dx*sn+dz*cs,sx,sy,sz,c,angle+extra);
    if(b.style==='lookout'){
      block('drum',0,.53,0,.28,1.08,.28,'#d4bd91');block('cube',0,1.12,0,.66,.12,.66,plank);
      for(const dx of [-.24,.24])for(const dz of [-.24,.24])block('cube',dx,1.32,dz,.052,.43,.052,plank);
      block('roof',0,1.65,0,.53,.42,.53,roof,Math.PI/4);block('cube',0,.36,.28,.1,.16,.035,'#45544c');return;
    }
    const hall=b.style==='hall',atelier=b.style==='atelier',w=hall?1.01:atelier?.86:.72,d=hall?.77:.6,h=hall?.68:.51;
    block('cube',0,.035,0,w+.15,.1,d+.15,'#aca489');block('cube',0,h/2+.07,0,w,h,d,'#e7d2a6');
    block('roof',0,h+.26,0,w*.89,.48,d*.95,roof,Math.PI/4);
    block('cube',0,.23,d/2+.01,.16,.34,.035,plank);
    for(const dx of [-w*.32,w*.32]){block('cube',dx,h*.62,d/2+.02,.14,.17,.045,'#684f3c');block('cube',dx,h*.63,d/2+.048,.10,.12,.013,'#8bc5c6');}
    if(atelier)block('cube',-.12,h+.24,.14,.30,.1,.25,'#9bc6c4');
    if(hall){block('cube',0,.4,d*.67,.86,.09,.38,roof);for(const dx of [-.34,.34])block('trunk',dx,.18,d*.85,.035,.36,.035,pale);}
    if(!hall)block('cube',.24,h+.32,-.1,.13,.45,.12,'#b79175');
  }
  for(const t of tiles){
    current=t;byId.set(t.id,t);
    const center=V(t.x,t.y,t.z),ring=t.rim.map(v=>V(v.x,v.y,v.z));
    t.ring=ring;
    const shade=t.event?'#dac691':t.terrain==='dune'?'#d8c78f':t.terrain==='rock'?'#aab195':seasonColors[season][t.terrain==='grove'?1:0];
    for(let k=0;k<12;k++){
      const a=t.rim[k],b=t.rim[(k+1)%12],A=ring[k],B=ring[(k+1)%12],tint=color(shade).multiplyScalar(.92+noise(t.seed+k)*.125);
      tri(center,B,A,tint,t.id);
      const mid=k%2? a:b;
      if(mid.tiles.length!==1)continue;
      const out=(v,n,y)=>V(v.x+v.nx*n,y,v.z+v.nz*n);
      const layers=[[0,null],[.045,.16],[.105,.065],[.24,.01],[.43,-.025]];
      const shades=[coastColors[(t.seed+k)%4],'#bbab8b','#e7d49e','#b7d7a6'];
      for(let j=1;j<layers.length;j++){
        const [d0,y0]=layers[j-1],[d1,y1]=layers[j];
        const aa=out(a,d0,y0??a.y),bb=out(b,d0,y0??b.y),cc=out(a,d1,y1),dd=out(b,d1,y1),c=color(shades[j-1]);
        tri(aa,bb,cc,c,t.id);tri(cc,bb,dd,c.clone().multiplyScalar(.97),t.id);
      }
      if(noise(t.seed*14+k)>.73){
        const q=out(mid,.33+noise(mid.seed+3)*.19,0),r=.095+noise(t.seed+k+62)*.19;
        put('round',q.x,.015,q.z,r,r*.64,r*.72,'#8a9992',k*.9);
      }
      if(k%3===0){const q=out(mid,.28,.027);put('round',q.x,q.y,q.z,.11,.014,.04,'#eff3d4',noise(mid.seed)*tau);}
    }
    function ground(dx,dz){const r=Math.min(1,Math.hypot(dx,dz));return mix(t.y,t.rim.reduce((s,v)=>s+v.y,0)/12,r);}
    const building=state.buildings?.[t.id],info=state.places[t.id]||{};
    if(building)house(t,building);
    else if(t.beacon){
      tower(t.x,t.y,t.z,(info.visits||0)>=3);
      const seaward=t.rim.find(v=>v.coast);
      if(seaward){
        const dir=V(seaward.x-t.x,0,seaward.z-t.z).normalize(),side=V(-dir.z,0,dir.x);
        for(let i=0;i<6;i++){
          const mid=V(seaward.x,.21,seaward.z).addScaledVector(dir,.13*i);
          beam(mid.clone().addScaledVector(side,-.17),mid.clone().addScaledVector(side,.17),.10,'#ab8256');
          if(i%3===0)for(const sign of [-1,1]){const post=mid.clone().addScaledVector(side,sign*.16);put('trunk',post.x,.15,post.z,.034,.40,.034,plank);}
        }
      }
    }
    else if(t.event){
      const s=t.event.symbol;
      if(s==='lantern'){put('trunk',t.x,t.y+.48,t.z,.04,.96,.04,plank);put('bush',t.x+.15,t.y+.8,t.z,.23,.3,.23,rust);}
      else if(s==='moon'||s==='star')put('round',t.x,t.y+.45,t.z,.30,.39,.16,'#edbd63');
      else{put('round',t.x,t.y+.11,t.z,.34,.20,.22,'#ecbd91');for(let i=-2;i<3;i++)put('cube',t.x+i*.07,t.y+.21,t.z,.022,.045,.22,'#ae7a60',i*.16);}
      if(t.event.stage!=='shore'){put('roof',t.x+.41,t.y+.19,t.z+.22,.35,.4,.35,'#ca8250',.7);}
      if(t.event.stage==='market')house({...t,x:t.x-.27,z:t.z-.35},{angle:1,style:'cottage',roof:'terra'});
    }else if(t.terrain==='rock'){
      crag(t.x,t.y-.06,t.z,1.22+noise(t.seed+9)*.83,t.seed);
      crag(t.x+.43,t.y-.13,t.z+.19,.65+noise(t.seed+28)*.44,t.seed+4);
    }else if(t.terrain==='grove'){
      for(let i=0;i<6;i++){
        const a=i*2.4+noise(t.seed)*2,r=i===0?.09:.34+noise(t.seed+i+4)*.36,dx=Math.cos(a)*r,dz=Math.sin(a)*r;
        pine(t.x+dx,ground(dx,dz)-.02,t.z+dz,.74+noise(t.seed*3+i)*.70,i*.6);
      }
    }else{
      for(let i=0;i<4;i++){
        const dx=(noise(t.seed+913+i)-.5)*1.1,dz=(noise(t.seed+733+i)-.5)*1.1,gy=ground(dx,dz),sz=.07+noise(t.seed+i)*.10;
        put('round',t.x+dx,gy+.015,t.z+dz,sz,sz*.64,sz*.8,t.terrain==='dune'?'#aba98b':'#799558',i*.8);
      }
      if(t.terrain==='meadow'&&noise(t.seed+34)>.48){
        put('trunk',t.x-.14,t.y+.24,t.z,.047,.5,.047,plank);
        put('bush',t.x-.16,t.y+.68,t.z,.37,.40,.30,season==='autumn'?'#d8a04d':season==='spring'?'#d5a99b':'#80a371',2);
      }
    }
    if(info.title){
      put('trunk',t.x+.42,ground(.42,.30)+.28,t.z+.30,.022,.58,.022,'#755a3e');
      put('cube',t.x+.54,ground(.42,.3)+.48,t.z+.3,.24,.14,.023,info.mine?'#3a9883':'#d99755');
    }
    if(info.fenced)for(let i=0;i<12;i+=2){
      const middle=t.rim[i+1],same=middle.tiles.some(n=>n!==t&&state.places[n.id]?.fenced&&state.places[n.id]?.badge===info.badge);
      if(same)continue;
      const a=center.clone().lerp(ring[i],.98),b=center.clone().lerp(ring[(i+2)%12],.98);
      for(const f of [0,.5,1]){const p=a.clone().lerp(b,f);put('cube',p.x,p.y+.18,p.z,.067,.38,.067,'#805838');}
      for(const h of [.13,.29])beam(a.clone().add(V(0,h,0)),b.clone().add(V(0,h,0)),.052,'#ad8050');
    }
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.computeVertexNormals();
  const surface=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,flatShading:true,side:T.DoubleSide,roughness:.95}));
  surface.castShadow=true;surface.receiveShadow=true;surface.userData.faces=faces;root.add(surface);
  const paint=new T.MeshStandardMaterial({roughness:.86,flatShading:true});
  for(const [type,arr] of parts){
    const mesh=new T.InstancedMesh(geomTypes[type],paint,arr.length);
    mesh.userData.owners=arr.map(p=>p[2]);
    arr.forEach(([matrix,c],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color(c));});
    mesh.castShadow=true;mesh.receiveShadow=true;root.add(mesh);
  }
  return {root,byId,dispose(){geo.dispose();surface.material.dispose();paint.dispose();for(const g of Object.values(geomTypes))g.dispose();for(const o of root.children)o.dispose?.();}};
}
