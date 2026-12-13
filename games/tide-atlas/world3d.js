import * as T from './vendor/three.module.min.js';
import {islandTerrain} from './terrain.js';

const seaPalette={winter:['#396e89','#9edbc5'],spring:['#4295a0','#88cfc1'],summer:['#31899a','#78d0bf'],autumn:['#508b92','#9ac7af']};
function water(){
  const uniforms={depthMap:{value:null},time:{value:0},deep:{value:new T.Color()},light:{value:new T.Color()}};
  const material=new T.ShaderMaterial({uniforms,vertexShader:`
    varying vec2 pos;
    void main(){vec4 world=modelMatrix*vec4(position,1.);pos=world.xz;gl_Position=projectionMatrix*viewMatrix*world;}`,
  fragmentShader:`
    uniform float time;uniform vec3 deep,light;uniform sampler2D depthMap;varying vec2 pos;
    float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
    void main(){
      float shallows=texture2D(depthMap,clamp(vec2(pos.x/36.+.5,.5-pos.y/36.),0.,1.)).r;
      float banks=.10+.22*noise(pos*.23)+.67*shallows;
      vec3 c=mix(deep,light,banks);
      vec2 q=vec2(pos.x*.85+pos.y*.25,pos.y*2.6);
      float f=sin(q.y*5.+sin(q.x*2.+time*.22)*1.8+noise(pos*.7)*3.+time*.62);
      float broken=smoothstep(.53,.75,noise(vec2(q.x*1.4,q.y*.8)-time*.09));
      float crest=smoothstep(.90,.99,f)*broken;c+=vec3(.075,.11,.095)*crest;
      float caustic=abs(sin(pos.x*3.+sin(pos.y*2.+time*.15))+sin(pos.y*3.3+time*.19));
      c+=vec3(.022,.036,.03)*(1.-smoothstep(.0,.14,caustic))*shallows;
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`});
  const plane=new T.Mesh(new T.PlaneGeometry(220,220),material);plane.rotation.x=-Math.PI/2;plane.position.y=-.019;return plane;
}
function depthTexture(tiles){
  const size=384,cv=document.createElement('canvas');cv.width=cv.height=size;
  const ctx=cv.getContext('2d');ctx.fillStyle='#000';ctx.fillRect(0,0,size,size);
  for(const tile of tiles.values()){
    const x=(tile.x/36+.5)*size,y=(tile.z/36+.5)*size,r=size/36*2.85;
    const gradient=ctx.createRadialGradient(x,y,r*.25,x,y,r);gradient.addColorStop(0,'rgba(255,255,255,1)');gradient.addColorStop(.5,'rgba(255,255,255,.64)');gradient.addColorStop(1,'rgba(255,255,255,0)');
    ctx.fillStyle=gradient;ctx.fillRect(x-r,y-r,r*2,r*2);
  }
  const texture=new T.CanvasTexture(cv);texture.generateMipmaps=false;texture.minFilter=T.LinearFilter;return texture;
}
function sailboat(scale){
  const boat=new T.Group();
  function part(geometry,shade,x,y,z,sx,sy,sz){
    const m=new T.Mesh(geometry,new T.MeshStandardMaterial({color:shade,side:T.DoubleSide,flatShading:true}));
    m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.castShadow=true;boat.add(m);return m;
  }
  part(new T.SphereGeometry(1,7,4),'#81543d',0,.10,0,.25,.14,.58);
  part(new T.BoxGeometry(),'#e1b27b',0,.16,0,.36,.08,.8);
  part(new T.CylinderGeometry(1,1,1,6),'#594f3c',0,.62,0,.019,.94,.019);
  function sail(side,h,shade){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([0,.99,0,.085,.61,side*.29,0,.29,side*.44,0,.99,0,0,.29,side*.44,0,.30,0],3));g.computeVertexNormals();part(g,shade,0,h,0,1,1,1);}
  sail(-1,0,'#fff1cb');sail(1,-.07,'#d58762');boat.scale.setScalar(scale);return boat;
}
export function createWorld(stage,onSelect){
  const canvas=stage.querySelector('canvas'), label=stage.querySelector('.map-pin');
  const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'low-power',alpha:false});
  const touch=matchMedia('(pointer: coarse)').matches;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1,touch?1.35:1.8));
  renderer.outputColorSpace=T.SRGBColorSpace;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-14,14,9,-9,.1,150);
  const hemi=new T.HemisphereLight('#fff5dc','#8da7a3',1.65);scene.add(hemi);
  const sun=new T.DirectionalLight('#fff0d7',2.45);sun.position.set(-13,24,-11);sun.castShadow=true;
  sun.shadow.mapSize.setScalar(touch?1024:1536);Object.assign(sun.shadow.camera,{left:-18,right:18,top:16,bottom:-16,far:65});
  sun.shadow.normalBias=.026;sun.shadow.bias=-.00025;scene.add(sun);
  const floor=water();scene.add(floor);
  const shadow=new T.Mesh(new T.PlaneGeometry(100,100),new T.ShadowMaterial({opacity:.15}));shadow.rotation.x=-Math.PI/2;shadow.position.y=-.013;shadow.receiveShadow=true;scene.add(shadow);
  const boats=[sailboat(.95),sailboat(.65)];boats.forEach(b=>scene.add(b));
  let model=null,state=null,selected=null,stamp='',yaw=-.28,pitch=.75,zoomed=false,visible=true,frame=0,prev=0;
  const focus=new T.Vector3(),aim=new T.Vector3(),ray=new T.Raycaster(),ndc=new T.Vector2();
  const outline=new T.LineLoop(new T.BufferGeometry(),new T.LineBasicMaterial({color:'#ffdf85',depthTest:false}));
  outline.renderOrder=10;scene.add(outline);
  const crewLayer=stage.querySelector('.crew-pins'),crewPoint=new T.Vector3();
  const lamp=document.createElement('div');
  lamp.className='lamp';lamp.hidden=true;lamp.setAttribute('aria-hidden','true');stage.append(lamp);
  function positionVisitors(){
    for(const pin of crewLayer.children){
      const t=model?.byId.get(pin.dataset.crewTile);
      if(!t){pin.hidden=true;continue;}
      crewPoint.set(t.x+.32,t.y+1.55,t.z).project(camera);
      pin.hidden=Math.abs(crewPoint.x)>1 || Math.abs(crewPoint.y)>1;
      pin.style.left=(crewPoint.x*.5+.5)*100+'%';pin.style.top=(-crewPoint.y*.5+.5)*100+'%';
    }
  }
  function visitors(groups){
    const signature=JSON.stringify([...groups]);
    if(crewLayer.dataset.signature===signature)return;
    crewLayer.dataset.signature=signature;
    crewLayer.replaceChildren(...Array.from(groups,([id,count])=>{
      const pin=document.createElement('button');pin.type='button';pin.dataset.crewTile=id;pin.textContent=count;
      pin.setAttribute('aria-label','联系 '+id+' 的 '+count+' 位岛友');return pin;
    }));
    cameraAt();
  }
  function cameraAt(){
    const aspect=canvas.clientWidth/Math.max(1,canvas.clientHeight),r=zoomed?1.56:1;
    const half=Math.max(6.5,13.1/aspect)/r;
    camera.left=-half*aspect;camera.right=half*aspect;camera.top=half;camera.bottom=-half;
    const t=model?.byId.get(selected);aim.set(zoomed&&t?t.x:0,zoomed&&t?t.y:.42,zoomed&&t?t.z:0);
    focus.copy(aim);
    camera.position.set(focus.x+32*Math.sin(yaw)*Math.cos(pitch),focus.y+32*Math.sin(pitch),focus.z+32*Math.cos(yaw)*Math.cos(pitch));
    camera.lookAt(focus);camera.updateProjectionMatrix();camera.updateMatrixWorld();
    positionVisitors();
    lamp.hidden=!t?.beacon || (state?.places?.[selected]?.visits||0)<3;
    if(!lamp.hidden){
      const q=new T.Vector3(t.x,t.y+1.45,t.z).project(camera);
      lamp.style.left=(q.x*.5+.5)*100+'%';lamp.style.top=(-q.y*.5+.5)*100+'%';
    }
    if(t){
      const p=new T.Vector3(t.x,t.y+(t.beacon?2.15:state.buildings?.[t.id]?1.6:t.terrain==='rock'?1.9:1.05),t.z).project(camera);
      const x=(p.x*.5+.5)*100+'%',y=(-p.y*.5+.5)*100+'%';
      const above=crewLayer.querySelector('[data-crew-tile="'+selected+'"]')?'27px':'4px';
      // Keep the selected pin readable even at a crowded, shared stop.
      label.style.left='clamp(21%, '+x+', 79%)';
      label.style.top='max(32px, calc('+y+' - '+above+'))';
    }
  }
  function draw(){renderer.render(scene,camera);}
  function resize(){
    const w=canvas.clientWidth,h=canvas.clientHeight;if(!w || !h)return;
    renderer.setSize(w,h,false);cameraAt();draw();
  }
  function update(s,id){
    const signature=JSON.stringify([s.volume,s.tides?.season,s.tides?.events.map(e=>[e.tile,e.stage]),Object.entries(s.places).map(([k,p])=>[k,p.badge,p.mine,p.fenced,p.visits>=3]),s.buildings]);
    state=s;selected=id;
    if(signature!==stamp){
      const next=islandTerrain(s);if(model){scene.remove(model.root);model.dispose();}model=next;scene.add(model.root);renderer.shadowMap.needsUpdate=true;stamp=signature;
      floor.material.uniforms.depthMap.value?.dispose();floor.material.uniforms.depthMap.value=depthTexture(model.byId);
      const colors=seaPalette[s.tides?.season]||seaPalette.spring;
      floor.material.uniforms.deep.value.set(colors[0]);floor.material.uniforms.light.value.set(colors[1]);
    }
    const t=model.byId.get(id);if(!t)return;
    const points=t.ring.map(v=>new T.Vector3(t.x,t.y,t.z).lerp(v,.96).add(new T.Vector3(0,.055,0)));
    outline.geometry.dispose();outline.geometry=new T.BufferGeometry().setFromPoints(points);
    label.textContent=id+' · '+(s.places[id]?.title || t.beacon || t.event?.title || ({grove:'松林',meadow:'草甸',rock:'山脊',dune:'沙岸'}[t.terrain]||'潮岛'));
    cameraAt();draw();
  }
  let drag=null;
  canvas.addEventListener('pointerdown',e=>{if(e.button!==0 || !e.isPrimary)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY,yaw,pitch,moved:false};canvas.setPointerCapture(e.pointerId);});
  canvas.addEventListener('pointermove',e=>{if(!drag || e.pointerId!==drag.id)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(e.pointerType==='touch' && !drag.moved && Math.abs(dy)>Math.abs(dx) && Math.abs(dy)>5)return;
    if(Math.hypot(dx,dy)>(e.pointerType==='touch'?8:5))drag.moved=true;
    if(drag.moved){yaw=drag.yaw-dx*.008;pitch=T.MathUtils.clamp(drag.pitch+dy*.004,.46,1.25);cameraAt();draw();}});
  canvas.addEventListener('pointercancel',()=>{drag=null;});
  canvas.addEventListener('pointerup',e=>{
    if(!drag || drag.id!==e.pointerId)return;const moved=drag.moved;drag=null;if(moved||!model)return;
    const box=canvas.getBoundingClientRect();ndc.set((e.clientX-box.left)/box.width*2-1,-(e.clientY-box.top)/box.height*2+1);
    ray.setFromCamera(ndc,camera);
    const hit=ray.intersectObjects(model.root.children,false)[0];
    const id=hit && (hit.object.userData.faces?.[hit.faceIndex] || hit.object.userData.owners?.[hit.instanceId]);
    if(id)onSelect(id);
  });
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  function animate(ms){
    frame=requestAnimationFrame(animate);
    if(!visible || document.hidden || (ms-prev)<(reduced?600:48))return;prev=ms;
    const t=reduced?0:ms*.001;floor.material.uniforms.time.value=t;
    boats.forEach((b,i)=>{b.position.set(i?6.7:-8.5,.01+Math.sin(t*1.3+i)*.045,(i?3:-.3)+Math.sin(t*.09+i)*.33);b.rotation.set(.035*Math.sin(t+i),i?-1.8:1.1,.05*Math.cos(t+i));});
    draw();
  }
  stage.classList.add('live-3d');const observer=new ResizeObserver(resize);observer.observe(stage);
  const io=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;});io.observe(stage);
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();stage.classList.remove('live-3d');stage.dispatchEvent(new Event('flat-map'));cancelAnimationFrame(frame);io.disconnect();observer.disconnect();});
  resize();frame=requestAnimationFrame(animate);
  return {update,visitors,zoom(value){zoomed=value;cameraAt();draw();},reset(){yaw=-.28;pitch=.75;zoomed=false;cameraAt();draw();}};
}
