/* Browser renderer. World-space APIs take Unity coordinates. Only the renderer flips Z. */
(function(D,T){
'use strict';
const rad=Math.PI/180;
// The template uses a linear fog ramp in camera space.
T.ShaderChunk.fog_fragment=T.ShaderChunk.fog_fragment.replace('exp( - fogDensity * fogDensity * vFogDepth * vFogDepth )',
 'exp(fogDensity<0.0 ? fogDensity*vFogDepth : -fogDensity*fogDensity*vFogDepth*vFogDepth)').replace(
 'smoothstep( fogNear, fogFar, vFogDepth )','clamp((vFogDepth-fogNear)/max(0.0001,fogFar-fogNear),0.,1.)');
function renderer(canvas,sim,world){
 const {c,roads,objects,sample}=sim;
 let quality=c.quality,guideVisible=world.guideVisible!==false;
 const gpu=new T.WebGLRenderer({canvas,antialias:c.aa,preserveDrawingBuffer:true,alpha:false});
 gpu.shadowMap.type=T.PCFSoftShadowMap;
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(),light=new T.DirectionalLight(),amb=new T.AmbientLight(0xffffff,Math.PI);
 scene.add(amb,light,light.target);
 light.shadow.normalBias=.04;light.shadow.bias=-.00025;
 function applyShadows(){
  const enabled=quality>0&&!!c.shadow,size=c.shadowSize??(quality===2?2048:1024);
  if(!enabled||light.shadow.mapSize.x!==size){
   light.shadow.dispose();light.shadow.map=light.shadow.mapPass=null;
  }
  light.shadow.mapSize.setScalar(size);
  gpu.shadowMap.enabled=light.castShadow=enabled;
 }
 applyShadows();
 Object.assign(light.shadow.camera,{left:-24,right:24,top:24,bottom:-24,near:1,far:115});light.shadow.camera.updateProjectionMatrix();
 scene.background=new T.Color();scene.fog=new T.Fog(0xffffff,1,100);
 const geometry={box:new T.BoxGeometry(),diamond:new T.OctahedronGeometry(.5),ball:new T.IcosahedronGeometry(.5,1),
  cone:new T.ConeGeometry(.5,1,7),column:new T.CylinderGeometry(.5,.5,1,7),ring:new T.TorusGeometry(.45,.055,6,40),pyramid:new T.ConeGeometry(.7,1,4)};
 const refs=D.prefabs(scene,sim,geometry);
 const unit=[1,1,1],origin=[0,0,0],tmp=new T.Object3D(),groups={},nodes=new Map(),items=[],particles=[],tails=new Map(),flags=[];
 const place=(m,p)=>m.position.set(p[0],p[1],-p[2]);
 function set(m,p,sz=unit,r=0){
  place(m,p);m.scale.fromArray(sz);
  if(typeof r==='number')m.rotation.set(0,-r*rad,0);
  else m.rotation.set(-r[0]*rad,-r[1]*rad,r[2]*rad,'YXZ');
  return m;
 }
 function mesh(shape,color,parent=scene,emission=0){
  const m=new T.Mesh(geometry[shape]||geometry.box,new T.MeshStandardMaterial({color,flatShading:true,emissive:color,emissiveIntensity:emission}));
  m.receiveShadow=m.castShadow=true;parent.add(m);return m;
 }
 function solid(shape,pos,size,color,rot=0){
  if(!Object.hasOwn(geometry,shape))throw Error('未知几何体 '+shape);
  set(tmp,pos,size,rot);tmp.updateMatrix();
  (groups[shape]??=[]).push([tmp.matrix.clone(),new T.Color(color)]);
 }
 const box=(...a)=>solid('box',...a);
 const context={THREE:T,scene,camera,objects:nodes,box,solid,mesh,set,sample,sim,geometry,items};
 world.build?.(context);
 for(const [shape,rows] of Object.entries(groups)){
  const m=new T.InstancedMesh(geometry[shape],new T.MeshStandardMaterial({flatShading:true}),rows.length);
  rows.forEach(([mat,col],i)=>{m.setMatrixAt(i,mat);m.setColorAt(i,col)});
  m.castShadow=m.receiveShadow=true;scene.add(m);
 }
 function instances(capacity,color,glow=0,shape='box'){
  const m=new T.InstancedMesh(geometry[shape],new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:glow}),Math.max(1,capacity));
  m.count=0;m.frustumCulled=false;m.castShadow=m.receiveShadow=true;scene.add(m);return m;
 }
 function put(m,p,size,r){
  set(tmp,p,size,r);tmp.updateMatrix();m.setMatrixAt(m.count++,tmp.matrix);m.instanceMatrix.needsUpdate=true;
 }
 const ground=instances(c.ground==='road'?roads.length:c.pool+1,c.env.road,0,c.ground==='platform'?'box':'Ground');
 if(c.ground==='platform')put(ground,[c.start[0],c.start[1]-1,c.start[2]],[c.platform[0],1,c.platform[1]],0);
 if(c.ground==='road')for(const p of roads)put(ground,[p.x,p.y-.5-c.height/2,p.z],[c.width,c.height,p.length],p.h);
 ground.castShadow=false;
 const player=mesh('box',c.env.line,scene,0);player.name='Player';
 tails.set('player',instances(c.pool,c.env.line,0,'Tail'));
 for(const n of [...c.nodes,...c.actors]){
  let m;
  if(n.shape==='image'||n.shape==='text'){
   const mat=new T.SpriteMaterial({color:n.color||'#ffffff',transparent:true});
   if(n.shape==='image')mat.map=new T.TextureLoader().load(globalThis.DLMTP_MEDIA?.[n.src]??n.src);
   else{
    const cv=document.createElement('canvas');cv.width=1024;cv.height=192;
    const ctx=cv.getContext('2d');ctx.fillStyle='white';ctx.font='bold 106px sans-serif';ctx.textAlign='center';ctx.fillText(n.text,512,132,1000);
    mat.map=new T.CanvasTexture(cv);
   }
   mat.map.colorSpace=T.SRGBColorSpace;m=new T.Sprite(mat);scene.add(m);
  }else m=mesh(n.shape||'box',n.color||'#ffffff');
  nodes.set(n.id,m);
 }
 for(const a of c.actors)tails.set(a.id,instances(c.pool+1,a.color||'#ffffff'));
 for(const o of objects){
  const g=new T.Group();set(g,[o.x,o.y,o.z],unit,o.h);scene.add(g);
  refs.setup(g,o);
  switch(o.type){
   case 'percentage':{
    const cv=document.createElement('canvas');cv.width=256;cv.height=96;const ctx=cv.getContext('2d');
    ctx.fillStyle='#fff';ctx.font='bold 65px Arial';ctx.fillText(o.text||Math.round(o.t/c.duration*100)+'%',10,72);
    const sp=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(cv)}));set(sp,[0,2,0],[4,1.5,1]);g.add(sp);break;
   }
  }
  items.push(g);
 }
 const ray=new T.Raycaster(),surfaces=[ground];
 ray.ray.direction.set(0,-1,0);
 sim.shardFloor=(x,y,z,drop)=>{
  ray.ray.origin.set(x,y+.001,z);
  ray.far=drop+.071;
  return ray.intersectObjects(surfaces,false)[0]?.point.y;
 };
 // Use a separate simulation to account for jump power, gravity, speed
 // changes and landing height. It never writes to the live player.
 const flights=[];
 if(c.guide&&JSON.stringify([c.objects,c.events,c.hooks]).includes('"type":"jump"')){
  const preview=new D.Simulation({...world,guide:false,noDeath:true},(name,data,run)=>{
   if(name==='jump')flights.push([run.s.t,Infinity]);
   if(name==='land'&&flights.length&&flights.at(-1)[1]===Infinity){
    for(const span of flights)if(span[1]===Infinity)span[1]=run.s.t;
   }
  });
  preview.start(true);preview.advance(sim.guides.at(-1)?.t||0);
 }
 const cfg=c.guide||{},color=cfg.color||'#86492f';
 if(c.guide){
  const loader=new T.TextureLoader(),plane=new T.PlaneGeometry();
  const boxMap=loader.load(DLMTP_UI.GuidanceBox),hitMap=loader.load(DLMTP_UI.Triggered);
  hitMap.colorSpace=T.SRGBColorSpace;
  const lineMap=loader.load(DLMTP_UI.GuidanceLine);
  // The horizontal strip occupies the central 16 rows of an 80px sprite.
  const strip=new T.PlaneGeometry();
  const uv=strip.attributes.uv;
  for(let i=0;i<4;i++)uv.setXY(i,uv.getY(i),.4+.2*uv.getX(i));
  function sprite(map){
   const m=new T.Mesh(plane,new T.MeshBasicMaterial({map,color,transparent:true,depthWrite:false,side:T.DoubleSide}));
   scene.add(m);return m;
  }
  const points=sim.guides;
  points.forEach(({pos,haveLine=true,canBeTriggered=true},i)=>{
   const box=sprite(boxMap),next=points[i+1]?.pos;
   box.name='GuidanceBox';set(box,pos,[1.5,1.5,1],[90,0,0]);
   const flash=sprite(hitMap);flash.name='GuidanceTriggered';flash.material.color.set(0xffffff);
   flash.rotation.x=-Math.PI/2;flash.position.copy(box.position);flash.position.y+=.012;
   const f={box,flash,pos,at:points[i].t,lines:[],supported:false};
   flags.push(f);
   if(next&&haveLine&&cfg.createLines!==false){
    f.delta=new T.Vector3(next[0]-pos[0],next[1]-pos[1],pos[2]-next[2]);
    f.distance=f.delta.length();f.delta.normalize();f.until=points[i+1].t;
    f.makeLine=()=>{const m=sprite(lineMap);m.name='GuidanceLine';m.geometry=strip;return m};
   }
  });
 }
 // Clip geometry only at physical gaps and airborne spans. Visibility is
 // scheduled for each complete dash, independent of tap success.
 function rebuild(f){
  const base=f.box.position,dir=f.delta,margin=.75+(cfg.lineGap??.2);
  const support=(x,y,z)=>c.ground==='pave'&&Math.abs(y-c.start[1]+.45)<.1||
    Number.isFinite(sim.shardFloor(x,y+.03,z,.065));
  f.supported=support(base.x,base.y,base.z);
  for(const m of f.lines)m.visible=false;
  f.used=0;
  if(!dir||f.distance<=2*margin)return;
  const end=f.distance-margin;
  // Invert the actual piecewise speed curve, including speed triggers
  // between two boxes, to schedule the midpoint of each visible part.
  function timeAt(distance){
   let lo=f.at,hi=f.until;
   if(cfg.points)return lo+(hi-lo)*distance/f.distance;
   for(let n=0;n<22;n++){
    const mid=(lo+hi)/2,p=sample(mid);
    if((p.x-base.x)*dir.x+(-p.z-base.z)*dir.z<distance)lo=mid;else hi=mid;
   }
   return (lo+hi)/2;
  }
  function span(a,b){
   const pattern=cfg.lengthPattern||[.5,.2,2,.2];
   for(let i=0,x=a;x<b;i++){
    const y=Math.min(b,x+pattern[i%pattern.length]);
    if(i%2===0&&y-x>.005){
     const m=f.lines[f.used]??=f.makeLine();f.used++;
     m.position.copy(base).addScaledVector(dir,(x+y)/2);
     m.scale.set(.125,y-x,1);
     m.rotation.set(-Math.PI/2+Math.asin(dir.y),Math.atan2(-dir.x,-dir.z),0,'YXZ');
     m.userData.off=timeAt((x+y)/2)+(cfg.linePartTimeOffset??-.1);
    }
    x=y;
   }
  }
  const point=new T.Vector3();
  function supported(d){
   point.copy(base).addScaledVector(dir,d);
   if(!support(point.x,point.y,point.z))return false;
   if(!flights.length)return true;
   for(const [a,b] of flights){
    if(b<=f.at||a>=f.until)continue;
    const project=time=>{
     const p=sample(time);return (p.x-base.x)*dir.x+(-p.z-base.z)*dir.z;
    };
    if(d>=project(Math.max(a,f.at))&&d<=project(Math.min(b,f.until)))return false;
   }
   return true;
  }
  let from=margin,on=supported(margin);
  const count=Math.ceil((end-margin)/.08);
  for(let j=1;j<=count;j++){
   const d=margin+(end-margin)*j/count,next=supported(d);
   if(next===on)continue;
   let l=d-(end-margin)/count,r=d;
   for(let k=0;k<10;k++){const mid=(l+r)/2;if(supported(mid)===on)l=mid;else r=mid}
   if(on)span(from,l);else from=r;
   on=next;
  }
  if(on)span(from,end);
 }
 const skin=D.skinView(scene,sim);
 const impact=D.impact(scene,sim,geometry.box);
 const effect=postPass(gpu,c);
 const fog=scene.fog,expFog=new T.FogExp2(),background=scene.background;
 const hemi=new T.HemisphereLight();scene.add(hemi);
 const sunlight=new T.DirectionalLight();sunlight.target=light.target;scene.add(sunlight);
 const skies=new Map(),pending=[],samples=new Map();
 const media=url=>globalThis.DLMTP_MEDIA?.[url]??url;
 function loadSky(spec){
  if(!spec)return background;
  const key=JSON.stringify(spec);
  if(skies.has(key))return skies.get(key);
  let tex;
  const faces=Array.isArray(spec)?spec:spec.faces;
  if(faces||typeof spec==='string'||spec.src){
   pending.push(new Promise((ok,fail)=>{
    tex=faces?new T.CubeTextureLoader().load(faces.map(media),ok,undefined,fail):
     new T.TextureLoader().load(media(spec.src||spec),ok,undefined,fail);
   }));
  }else{
   const cv=document.createElement('canvas');cv.width=512;cv.height=256;
   const ctx=cv.getContext('2d'),ramp=ctx.createLinearGradient(0,0,0,256);
   ramp.addColorStop(0,spec.top||'#487ddd');ramp.addColorStop(.5,spec.horizon||'#d2efff');ramp.addColorStop(1,spec.bottom||'#eae4db');
   ctx.fillStyle=ramp;ctx.fillRect(0,0,512,256);tex=new T.CanvasTexture(cv);
  }
  if(!faces)tex.mapping=T.EquirectangularReflectionMapping;
  tex.colorSpace=T.SRGBColorSpace;skies.set(key,tex);return tex;
 }
 loadSky(c.env.skybox);
 function sampleSprite(src){
  if(!src||samples.has(src))return;
  samples.set(src,null);
  pending.push(new Promise((ok,fail)=>{
   const img=new Image();
   img.onerror=()=>fail(Error('无法读取背景取色图 '+src));
   img.onload=()=>{
    try{
     const cv=document.createElement('canvas');cv.width=cv.height=32;
     const ctx=cv.getContext('2d');ctx.drawImage(img,0,0,32,32);
     const pixels=ctx.getImageData(0,0,32,32).data,counts=new Map();
     let best=0;
     for(let i=0;i<pixels.length;i+=4)if(pixels[i+3]>127){
      const rgb=(pixels[i]<<16)|(pixels[i+1]<<8)|pixels[i+2];
      const n=(counts.get(rgb)||0)+1;counts.set(rgb,n);
      if(n>best){samples.set(src,rgb);best=n}
     }
     ok();
    }catch(err){fail(Error('取色需要同源图片或打包资源 '+src))}
   };
   img.src=media(src);
  }));
 }
 sampleSprite(c.env.spriteBackground);
 const preload=o=>{
  if(o.type==='spriteBackground')sampleSprite(o.src);
  if(o.type==='skybox')loadSky(o.value);
  if(o.value?.skybox)loadSky(o.value.skybox);
  for(const child of [...o.actions||[],...o.onRevive||[],...o.onFinished||[]])preload(child);
 };
 [...c.events,...c.objects,...Object.values(c.hooks).flat()].forEach(preload);
 for(const tr of c.tracks)if(tr.target==='env')for(const [,v] of tr.keys)loadSky(v.skybox);
 let lastW=0,lastH=0,still=0,idle=0;
 function resize(){
  const ratio=Math.min(devicePixelRatio||1,[.8,1.25,2][quality]);
  const w=Math.floor(canvas.clientWidth*ratio),h=Math.floor(canvas.clientHeight*ratio);
  if(!w||!h||w===lastW&&h===lastH)return;
  gpu.setSize(w,h,false);camera.aspect=w/h;effect.resize(w,h);lastW=w;lastH=h;
 }
 function burst(p,color,n=14){
  if(quality===0)return;
  for(let j=0;j<n;j++){
   const a=Math.random()*Math.PI*2,m=mesh('Fragment',color,scene,0);m.castShadow=false;
   particles.push({m,p:p.slice(),v:[5*Math.sin(a),2+Math.random()*6,5*Math.cos(a)],age:0});
  }
 }
 function clear(reason){
  impact.clear();skin.reset();
  for(const f of flags){

   f.shown=false;f.hit=undefined;f.age=1;
  }
  for(const {m} of particles){scene.remove(m);m.material.dispose()}particles.length=0;refs.prune(true);still=idle=0}
 // Clip each trail segment to the viewing frustum, then fit an orthographic
 // shadow camera to the visible trail plus the original local shadow region.
 const frustum=new T.Frustum(),vp=new T.Matrix4(),a0=new T.Vector3(),a1=new T.Vector3();
 const bounds=new T.Box3(),point=new T.Vector3(),sun=new T.Vector3();
 function fitShadow(s){
  camera.updateMatrixWorld();
  frustum.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  const target=light.target.position;
  sun.subVectors(light.position,target).normalize();
  bounds.setFromCenterAndSize(target,point.setScalar(26));
  for(const seg of s.tail){
   a0.set(seg.x,seg.y,-seg.z);a1.set(seg.x2,seg.y,-seg.z2);
   let lo=0,hi=1;
   for(const plane of frustum.planes){
    const d=plane.distanceToPoint(a0)+3,e=plane.distanceToPoint(a1)+3;
    if(d<0&&e<0){lo=2;break}
    if(d<0)lo=Math.max(lo,d/(d-e));
    if(e<0)hi=Math.min(hi,d/(d-e));
   }
   if(lo>hi)continue;
   bounds.expandByPoint(point.lerpVectors(a0,a1,lo));
   bounds.expandByPoint(point.lerpVectors(a0,a1,hi));
  }
  bounds.getCenter(target);
  const radius=Math.max(24,Math.ceil(bounds.getSize(point).length()/2)+3);
  light.position.copy(target).addScaledVector(sun,radius+32);
  const cam=light.shadow.camera;
  if(cam.right!==radius||cam.far!==2*radius+64){
   Object.assign(cam,{left:-radius,right:radius,top:radius,bottom:-radius,far:2*radius+64});
   cam.updateProjectionMatrix();
  }
 }
 function paint(dt=0){
  resize();
  const s=sim.s,{env:e,camera:k,post}=s.state,t=s.t;
  const setColor=(col,value)=>Array.isArray(value)?col.setRGB(...value,T.SRGBColorSpace):col.set(value);
  setColor(background,samples.get(e.spriteBackground)??e.background);
  scene.background=loadSky(e.skybox);
  scene.environment=e.ambientMode==='Skybox'&&e.skybox?scene.background:null;
  const mode=String(e.fogMode).toLowerCase();
  scene.fog=!e.fogEnabled?null:mode==='linear'?fog:expFog;
  setColor(fog.color,e.fog);fog.near=e.near;fog.far=e.far;
  expFog.color.copy(fog.color);
  expFog.density=(['exp','exponential'].includes(mode)?-1:1)*Math.max(0,e.density);
  const tri=e.ambientMode==='Trilight',intensity=.89*Math.PI*(e.ambientIntensity??1);
  setColor(amb.color,tri?e.equator:e.ambient);amb.intensity=intensity*(tri?.4:1);
  setColor(hemi.color,e.sky);setColor(hemi.groundColor,e.ground);hemi.intensity=tri?intensity*.6:0;
  setColor(light.color,e.light);light.intensity=e.intensity*.91*Math.PI;
  sunlight.color.copy(light.color);sunlight.intensity=light.intensity*(1-D.clamp(e.shadowStrength));
  light.intensity-=sunlight.intensity;
  const ang=e.angle[0]*rad,yaw=e.angle[1]*rad;
  light.target.position.set(s.x,s.y,-s.z);
  light.position.set(-Math.sin(yaw)*Math.cos(ang),Math.sin(ang),Math.cos(yaw)*Math.cos(ang)).multiplyScalar(55).add(light.target.position);
  const base=k.follow?s.anchor:(k.anchor||s.anchor);
  const anchor=new T.Vector3(base[0],base[1],-base[2]);
  camera.rotation.set(-k.pitch*rad,-k.yaw*rad,k.roll*rad,'YXZ');
  camera.position.set(0,0,k.distance).applyQuaternion(camera.quaternion).add(anchor);
  camera.position.x+=k.offset[0]+k.shake*Math.sin(93*t);camera.position.y+=k.offset[1]+k.shake*Math.cos(107*t);camera.position.z-=k.offset[2];
  camera.near=k.near;camera.far=k.far;camera.fov=k.fov;camera.updateProjectionMatrix();
  if(light.castShadow)fitShadow(s);
  sunlight.position.copy(light.position);
  ground.material.color.set(e.road);
  set(player,[s.x,s.y,s.z],unit,s.h);const falling=s.status==='dead'&&['Drowned','Border'].includes(s.reason);
  if(falling){
   const [dx,dz]=D.vec(s.h),a=Math.min(.65,still);
   player.position.x+=(dx*s.speed+s.v[0])*a+s.gravity[0]*a*a/2;
   if(s.reason==='Drowned'||!s.ground)player.position.y+=s.v[1]*a+s.gravity[1]*a*a/2;
   player.position.z-=(dz*s.speed+s.v[2])*a+s.gravity[2]*a*a/2;
  }
  player.visible=s.body;
  if(skin.id===0||skin.id===1)impact.update(dt);else impact.clear();player.material.color.set(e.line);player.material.emissive.set(e.line);
  const tail=tails.get('player');tail.count=0;tail.material.color.set(e.line);tail.material.emissive.set(e.line);
  const thickness=skin.paint(s,player,tail,s.status==='waiting'?idle:t+still,dt,camera);
  if(c.ground==='pave')ground.count=0;
  for(const a of s.tail){
   const len=Math.hypot(a.x2-a.x,a.z2-a.z),x=(a.x+a.x2)/2,z=(a.z+a.z2)/2;
   if(thickness&&len>.001){
    const trim=skin.id===3?.6:0,from=trim*(a.startOverlap??.5),to=trim*(a.endOverlap??0);
    if(len>from+to)put(tail,[x+(a.x2-a.x)*(from-to)/(2*len),a.y-(1-thickness)*.5,z+(a.z2-a.z)*(from-to)/(2*len)],[1,.995*thickness,len-from-to],a.h);
   }
   if(c.ground==='pave')put(ground,[x,a.y-.5-c.height/2,z],[c.width,c.height,len+c.width],a.h);
  }
  for(const [id,m] of nodes){
   const a=s.state[id];m.visible=a.active&&(a.quality??0)<=c.quality;
   if(s.form===id)set(m,[s.x+s.offset[0],s.y+s.offset[1],s.z+s.offset[2]],a.size,s.h);
   else set(m,a.pos,a.size,a.h??a.rotation);
   m.material.color.set(a.color);m.material.opacity=a.alpha??1;m.material.transparent=m.material.opacity<1||!!m.isSprite;
   if(m.material.emissive){m.material.emissive.set(a.color);m.material.emissiveIntensity=a.emission||0}
  }
  for(const a of c.actors){
   const f=s.state[a.id],m=tails.get(a.id);m.count=0;m.visible=f.active&&f.trail!==false;
   f.tail.forEach((p,i)=>{const q=f.tail[i+1]||f.pos;put(m,p.map((v,j)=>(v+q[j])/2),[1,1,Math.hypot(p[0]-q[0],p[2]-q[2])],Math.atan2(q[0]-p[0],q[2]-p[2])/rad)});
  }
  if(s.status==='waiting'&&!s.resume)idle+=dt;
  if(s.status==='completed'||s.status==='dead')still+=dt;else still=0;
  if(c.ground==='pave')ground.boundingSphere=null;
  surfaces.length=1;
  for(const n of c.nodes)if(n.collider==='ground'){
   const m=nodes.get(n.id);
   if(m.visible){m.updateMatrixWorld();surfaces.push(m)}
  }
  items.forEach((g,i)=>refs.update(g,objects[i],s,t+idle+still,t+still));
  if(quality>0)for(const q of s.dust)refs.effect('Dust','dust-'+q.t,t+still-q.t,q.pos);
  refs.prune();
  const {hits,enabled}=s.guide,showGuidance=guideVisible&&enabled;
  const surfaceKey=flags.length&&showGuidance?surfaces.slice(1).map(m=>m.id+':'+m.matrixWorld.elements.join(',')).join('|'):'';
  for(const [i,f] of flags.entries()){
   f.shown=f.at<=(cfg.initialTime??5)||t>=f.at-(cfg.advanceTime??2.5);
   if(showGuidance&&f.shown&&f.surfaceKey!==surfaceKey){rebuild(f);f.surfaceKey=surfaceKey}
   const show=showGuidance&&f.shown&&!s.ending;
   f.box.visible=show&&f.supported&&hits[i]==null&&(i!==0||t<.1);
   if(f.hit!==hits[i]){f.hit=hits[i];f.age=!showGuidance||hits[i]==null?1:Math.max(0,t-hits[i])}
   else if(f.hit!=null)f.age+=dt;
   const age=f.hit==null?1:f.age;
   f.flash.visible=showGuidance&&age<1/1.8;
   f.flash.material.opacity=Math.max(0,1-1.8*age);
   f.flash.scale.setScalar(1.5*Math.pow(1.05,60*age));
   f.lines.forEach((m,k)=>m.visible=show&&k<f.used&&t<=m.userData.off);
  }
  for(let j=particles.length-1;j>=0;j--){
   const {m,p,v}=particles[j],a=particles[j].age+=dt;
   if(a>.72){scene.remove(m);m.material.dispose();particles.splice(j,1);continue}
   place(m,[p[0]+v[0]*a,p[1]+v[1]*a-10*a*a,p[2]+v[2]*a]);m.scale.setScalar(.21*(1-a/.72));m.rotation.set(a*5,a*4,a*7);
  }
  world.frame?.({...context,time:t,state:s,dt});
  if(c.postFX&&quality===2)effect.draw(scene,camera,post,e);
  else gpu.render(scene,camera);
 }
 function setQualityLevel(level){
  if(![0,1,2].includes(level))return false;
  if(level!==quality){quality=level;applyShadows();paint()}
  return true;
 }
 function setGuidanceVisible(visible){
  if(!!visible!==guideVisible){guideVisible=!!visible;paint()}
 }
 return {skin,gpu,scene,camera,paint,burst,clear,nodes,items,live:refs.live,ready:Promise.all([skin.ready,refs.ready,...pending]),
  get quality(){return quality},setQualityLevel,setGuidanceVisible,dispose(){
   clear();skin.dispose();for(const tex of skies.values())tex.dispose();refs.dispose();effect.dispose();
   scene.traverse(m=>{m.geometry?.dispose();m.material?.map?.dispose();m.material?.dispose();if(m.isInstancedMesh)m.dispose()});
   light.shadow.dispose();gpu.dispose();
   // The next world may reuse this canvas and initialize empty 3D textures.
   const gl=gpu.getContext();
   gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,0);
   gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,0);
  }};
}
function postPass(gpu,c){
 const rt=new T.WebGLRenderTarget(1,1,{depthTexture:new T.DepthTexture(1,1)});
 rt.samples=c.aa&&gpu.capabilities.isWebGL2?Math.min(gpu.capabilities.maxSamples,4):0;
 if(gpu.extensions.has('EXT_color_buffer_float'))rt.texture.type=T.HalfFloatType;
 const uniforms={tex:{value:rt.texture},depth:{value:rt.depthTexture},pixel:{value:new T.Vector2()},tint:{value:new T.Color()}};
 for(const k of [...Object.keys(D.defaults.post),'zNear','zFar'])uniforms[k]={value:0};
 const mat=new T.ShaderMaterial({uniforms,depthWrite:false,depthTest:false,
 vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
 fragmentShader:'varying vec2 v;uniform sampler2D tex,depth;uniform vec2 pixel;uniform vec3 tint;uniform float ao,bloom,vignette,contrast,saturation,exposure,dof,focus,motionBlur,zNear,zFar;\n'+
 'float z(vec2 p){return zNear*zFar/(zFar-texture2D(depth,p).x*(zFar-zNear));}\n'+
 'void main(){vec3 c=texture2D(tex,v).rgb;bool heavy=ao!=0.||dof!=0.||motionBlur!=0.;float d=heavy?z(v):0.;vec3 sum=vec3(0.);float occ=0.;vec3 glow=vec3(0.);float blur=clamp(abs(d-focus)*dof*.07,0.,1.);'+
 'for(int i=0;i<8;i++){float a=float(i)*.785398;vec2 dir=vec2(cos(a),sin(a));vec2 q=v+pixel*dir*4.;if(heavy){float dz=d-z(q);occ+=smoothstep(.03,.5,dz)*(1.-smoothstep(1.,3.,dz));}vec3 s=texture2D(tex,q).rgb;glow+=max(s-.88,0.);if(heavy)sum+=texture2D(tex,v+pixel*(dir*blur*5.+vec2(0.,motionBlur*float(i)*1.8))).rgb;}'+
 'c=mix(c,sum*.125,max(blur,clamp(motionBlur,0.,1.)));c=(c*(1.-ao*occ*.125)+(exp2(bloom*.1)-1.)*glow*.125)*exposure*tint;c=mix(vec3(dot(c,vec3(.2126,.7152,.0722))),c,saturation);c=(c-.18)*contrast+.18;gl_FragColor=vec4(c*(1.-vignette*dot(v-.5,v-.5)*2.),1.);\n#include <colorspace_fragment>\n}'});
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),mat),cam=new T.OrthographicCamera(-1,1,1,-1,0,2);quad.frustumCulled=false;
 return {resize(w,h){rt.setSize(w,h);uniforms.pixel.value.set(1/w,1/h)},draw(sc,ca,p,e){
  for(const k of Object.keys(D.defaults.post))uniforms[k].value=p[k];
  uniforms.zNear.value=ca.near;uniforms.zFar.value=ca.far;uniforms.tint.value.set(e.tint);
  gpu.setRenderTarget(rt);gpu.render(sc,ca);gpu.setRenderTarget(null);gpu.render(quad,cam);
 },dispose(){rt.dispose();quad.geometry.dispose();mat.dispose()}};
}
D.renderer=renderer;
})(globalThis.DLMTP,globalThis.THREE);



