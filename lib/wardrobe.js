(()=>{
const T=THREE,{models,hats,fits,make,remove}=DLMTP.skinCatalog;
const open=document.createElement('button'),panel=document.createElement('dialog');
open.id='skins-open';open.setAttribute('aria-label','切换皮肤');open.title='切换皮肤';open.hidden=true;
panel.id='wardrobe';panel.setAttribute('aria-label','皮肤');
panel.innerHTML='<section></section><article><div class="live"></div><strong></strong><span>已装备</span><button id="switch-tab" aria-label="切换头饰"></button></article><button id="leave" aria-label="关闭">×</button>';
document.body.append(open,panel);
const grid=panel.firstChild,tab=panel.querySelector('#switch-tab'),cache=new Map();
let renderer,items=[],owner,marker,prevFrame=0;
// HeadShopButtonRuntime. Only the three skins offered in the source shop
// control its red reminder. The template uses 10 for the Chinese brush.
const reminderIds=[0,1,10],historyKey='dlmtp.skin.v2.headShopTried';
const projected=new T.Vector3(),corner=new T.Vector3(),invFrame=new T.Matrix4();
const hitRay=new T.Ray(),collider=new T.Box3(new T.Vector3(-1.25,-1.25,-1.25),new T.Vector3(1.25,1.25,1.25));
const rad=Math.PI/180;
let tried,playerVisual,shown=false,spin=0,fromScale=0,progress=0,changedAt=0,badgeAt=0,waitingSize=1;
let havePose=false,aimX=0,aimY=0,loaded=false,firstPaint=false,triedKey;
function readTried(g){
 const key=DLMTP.levelStorageKey(historyKey,g.sim.c.title);
 if(key===triedKey)return;
 triedKey=key;tried=[];
 try{
  const saved=(localStorage.getItem(key)||'').split(',');
  tried=reminderIds.filter(id=>saved.includes(String(id)));
 }catch{}
}
function noteTried(id){
 readTried(game);
 if(!reminderIds.includes(id)||tried.includes(id))return;
 tried.push(id);
 try{localStorage.setItem(triedKey,tried.join(','))}catch{}
}
function easeScale(now){
 const t=Math.min(1,Math.max(0,(now-changedAt)/(shown?350:250)));
 const u=shown?t-1:t,b=u*u*(2.70158*u+(shown?1.70158:-1.70158));
 // Interrupt a tween at its current value, including any overshoot.
 return shown?fromScale+(1-fromScale)*(1+b):fromScale*(1-b);
}
function retarget(visible,now){
 if(visible===shown)return;
 fromScale=easeScale(now);changedAt=now;shown=visible;
 if(visible)badgeAt=now;
 open.hidden=!shown;
}
function place(camera,s,w,h){
 // Keep the selector on the player's
 // horizontal plane and anchor it in player space. Compensate for very
 // short screens so the cube and the start position remain distinct.
 const vp=camera.matrixWorld.elements;
 const yaw=Math.atan2(vp[8],vp[10]),heading=s.h*rad;
 if(!havePose){
  aimX=-Math.cos(yaw+heading);
  aimY=-Math.sin(yaw+heading);
  havePose=true;
 }
 const depth=-projected.set(s.x,s.y,-s.z).applyMatrix4(camera.matrixWorldInverse).z;
 const pixel=2*depth*Math.tan(camera.fov*rad*.5)/Math.max(h,1);
 const offset=Math.min(w*.29*pixel,Math.max(3.42,pixel*Math.max(66,Math.min(w,h)*.155)));
 const right=aimX*offset,forward=aimY*offset,cs=Math.cos(heading),sn=Math.sin(heading);
 marker.position.set(s.x+cs*right+sn*forward,s.y,-s.z+sn*right-cs*forward);
 // Unity Euler order Z,X,Y. Converting to Three reflects the Z axis.
 marker.rotation.set(34.74348*rad,yaw+48.86322*rad,-15.754534*rad,'YXZ');
 waitingSize=Math.max(1,pixel*Math.max(24,Math.min(36,Math.min(w,h)*.05)));
}
function aimButton(camera,w,h){
 const {frame}=marker.userData,pt=projected.copy(marker.position).project(camera);
 const x=(pt.x+1)*w*.5,y=(1-pt.y)*h*.5;
 let dx=26,dy=26;
 // Project all eight corners of Cubee's 2.5-unit box. Keep a small
 // touch margin while it scales into view and on narrow devices.
 for(let i=0;i<8;i++){
  corner.set(i&1?1.25:-1.25,i&2?1.25:-1.25,i&4?1.25:-1.25).applyMatrix4(frame.matrixWorld).project(camera);
  dx=Math.max(dx,Math.abs(corner.x-pt.x)*w*.5);
  dy=Math.max(dy,Math.abs(corner.y-pt.y)*h*.5);
 }
 open.style.left=x+'px';open.style.top=y+'px';
 open.style.width=Math.ceil(2*dx)+'px';open.style.height=Math.ceil(2*dy)+'px';
 open.hidden=pt.z< -1||pt.z>1||x<0||x>w||y<0||y>h;
}
function hitsButton(e){
 const camera=owner.view.camera,frame=marker.userData.frame;
 const r=open.getBoundingClientRect(),cx=e.clientX-r.left-r.width/2,cy=e.clientY-r.top-r.height/2;
 if(cx*cx+cy*cy<=26*26)return true;
 invFrame.copy(frame.matrixWorld).invert();
 hitRay.origin.copy(camera.position);
 hitRay.direction.set(e.clientX*2/innerWidth-1,1-e.clientY*2/innerHeight,.5).unproject(camera).sub(hitRay.origin).normalize();
 hitRay.applyMatrix4(invFrame);
 return !!hitRay.intersectBox(collider,corner)&&corner.applyMatrix4(frame.matrixWorld).distanceToSquared(camera.position)<=250000;
}
function updateMarker(now,seconds,camera){
 const waiting=available();
 const visible=waiting&&loaded&&!panel.open;
 retarget(visible,now);
 progress=easeScale(now);
 marker.visible=shown||progress>.0001;
 if(!marker.visible){
  if(marker.scale.x!==0){marker.scale.setScalar(0);marker.userData.dot.visible=false}
  return;
 }
 camera.updateMatrixWorld();
 if(waiting)place(camera,game.state,innerWidth,innerHeight);
 const {frame,cube,dot}=marker.userData;
 if(shown){
  if(firstPaint&&!document.hidden)spin=(spin+seconds*Math.PI/6)%(2*Math.PI);
  firstPaint=true;
  frame.rotation.y=-spin;cube.rotation.y=spin;
  if(playerVisual?.material?.color)cube.material.color.copy(playerVisual.material.color);
  else cube.material.color.set(game.state.state.env.line);
 }
 marker.scale.setScalar(Math.max(.0001,waitingSize*progress));
 dot.visible=tried.length<reminderIds.length;
 if(dot.visible){
  dot.position.set(.45,.45,.12).applyQuaternion(camera.quaternion).applyQuaternion(inverse.copy(marker.quaternion).invert());
  dot.quaternion.copy(inverse);
  dot.scale.setScalar(.25*(1.25-.25*Math.cos((now-badgeAt)*Math.PI/500)));
 }
 marker.updateMatrixWorld(true);
 if(shown)aimButton(camera,innerWidth,innerHeight);
}
const inverse=new T.Quaternion();
// Reserve the existing effect's peak draw capacity on selection, before
// its first GPU upload. Both the card and the equipped model can rise
// from 5 to 100 live particles. Emission and lifetimes stay with skinView.
function prepareBuffers(skin){
 if(skin.id!==11)return;
 for(const {mesh} of skin.fx.byName('AirParticles')){
  if(mesh.instanceMatrix.count>=100)continue;
  mesh.instanceMatrix=new T.InstancedBufferAttribute(new Float32Array(100*16),16);
  mesh.instanceColor=new T.InstancedBufferAttribute(new Float32Array(100*3),3);
  mesh.geometry.setAttribute('fade',new T.InstancedBufferAttribute(new Float32Array(100),1));
 }
}
function attach(g){
 prepareBuffers(g.view.skin);
 demo?.dispose();demo=null;owner=g;shown=false;loaded=false;open.hidden=true;
 firstPaint=false;spin=fromScale=progress=changedAt=badgeAt=0;havePose=false;
 playerVisual=g.view.scene.getObjectByName('Player');readTried(g);
 marker=new T.Group();marker.name='SkinSelector';g.view.scene.add(marker);
 marker.visible=false;
 const anim=new T.Group(),parent=new T.Group();
 anim.name='Anim';parent.name='Parent';anim.rotation.x=-20*rad;
 marker.add(anim);anim.add(parent);
 const src=DLMTP_ASSETS.models.Frame,geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(src.p,3));
 geo.setAttribute('normal',new T.Float32BufferAttribute(src.n,3));geo.setIndex(src.tri);
 const rim=new T.ShaderMaterial({
  vertexShader:'varying vec3 n,v;void main(){vec4 p=modelMatrix*vec4(position,1.);n=mat3(modelMatrix)*normal;v=cameraPosition-p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
  fragmentShader:'varying vec3 n,v;void main(){vec3 N=normalize(n);float face=.5*N.y+.5;float edge=1.-clamp(dot(N,normalize(v)),0.,1.);float r=edge*edge*edge;gl_FragColor=vec4(clamp(vec3(face)+vec3(.62,.95,1.)*(2.*r*r),0.,1.),1.);\n#include <colorspace_fragment>\n}'
 });
 const frame=new T.Mesh(geo,rim);
 // Release this world's preview before the host disposes its shared renderer.
 geo.addEventListener('dispose',()=>{
  if(owner!==g)return;
  clearTimeout(previewTimer);previewId++;
  demo?.dispose();demo=null;
  pendingSelection=null;
 });
 frame.name='Cubee';frame.scale.setScalar(.6);
 const box=new T.BoxGeometry(),ix=box.index.array;
 box.setIndex(Array.from(ix.slice(0,18)).concat(Array.from(ix.slice(24))));
 const cube=new T.Mesh(box,new T.MeshLambertMaterial({color:g.state.state.env.line}));
 cube.name='SmallCube';cube.scale.setScalar(.5);
 parent.add(frame,cube);
 const dot=new T.Mesh(new T.SphereGeometry(.5,10,7),new T.MeshBasicMaterial({color:0xff0000,fog:false}));
 dot.name='SkinNotification';dot.visible=false;
 marker.add(dot);marker.userData={frame,cube,dot};
 g.ready.then(()=>{
  if(owner!==g)return;
  loaded=true;
  if(!available())return;
  prepareImages();
  const {id,hat}=g.view.skin;
  if(!panel.open&&!demo)demo=createPreview(id,hat);
 },()=>{});
}
function available(){return game.state.status==='waiting'&&!game.state.resume}
function position(now){
 if(!window.game){requestAnimationFrame(position);return}
 if(owner!==game){if(panel.open)panel.close();attach(game)}
 const camera=game.view.camera,dt=Math.max(0,(now-prevFrame)*.001),elapsed=Math.min(.08,dt);prevFrame=now;
 const goal=panel.open&&!closing&&available()?1.3:1;
 const zoom=available()?camera.zoom+(goal-camera.zoom)*(1-Math.exp(-elapsed*15)):1;
 camera.zoom=Math.abs(goal-zoom)<.001?goal:zoom;
 camera.updateProjectionMatrix();
 updateMarker(now,Math.min(1/3,dt),camera);
 if(!available()&&panel.open){equip(game);panel.close()}
 if(!available()&&demo){demo.dispose();demo=null}
 if(panel.open){
  const cam=game.view.camera,st=game.state;
  cam.updateMatrixWorld();
  const pos=projected.set(st.x,st.y,-st.z).project(cam);
  panel.style.setProperty('--cx',((1+pos.x)*50)+'%');
  panel.style.setProperty('--cy',((1-pos.y)*50)+'%');
  const y=innerHeight*(1-pos.y)/2;
  panel.style.setProperty('--cardY',Math.min(innerHeight*.83,Math.max(innerHeight*.55,y+Math.min(innerHeight*.32,Math.max(110,innerWidth*.245))))+'px');
 }
 if(panel.open&&demo)demo.tick(elapsed);
 requestAnimationFrame(position);
}
requestAnimationFrame(position);
// PNGs are direct 144px renders from the unchanged model catalog. No readbacks on the opening path.
const thumbs={"fffa6c":["f7c71dbc5f7ee145","0bcb31ab34647c67","4f21a72f85ea58cf","f7c71dbc5f7ee145","d520d50be2bcf521","bb32d9d530b367e2","f7c71dbc5f7ee145","4af5e935be6b7695","f561a892c40f0acd","58c5e3eb66aed7dd","e83d2a958c81ab9a","ec5d3d1ebbded143","004fc9b08992d87b","b2cb4efab36929ed","6d38e4ba75081be2","f7c71dbc5f7ee145","15f2715912689452","da63bc572c11eef5","221f879e0fbebe2b","31ad217e3bb03640","441ba198094cfade","9003d41717b1a390","2673c178bc5e4e92","88b8368a69ac0be9"]};
let listColor='',generation=0,thumbTimer,previewTimer,previewId=0;
function prepareImages(){
 const color=String(game.state.state.env.line).toLowerCase(),baked=thumbs[color.slice(1)];
 if(listColor===color&&grid.firstChild)return;
 listColor=color;generation++;
 clearTimeout(thumbTimer);
 items=Object.keys(models).map(Number);
 const list=document.createDocumentFragment();
 for(const [k,i] of items.entries()){
  const b=document.createElement('button'),img=new Image();
  b.dataset.id=i;img.draggable=false;img.alt=b.title=models[i].name;
  if(baked&&baked[i])img.src='assets/wardrobe/'+baked[i]+'.png';
  else img.style.opacity=0;
  b.append(img);b.onclick=()=>{if(performance.now()>lockUntil)choose(k)};list.append(b);
 }
 grid.replaceChildren(list);
}
// Other template colors can still be rendered progressively, one image at a time.
function fillMissing(token){
 if(token!==generation||!panel.open||closing||drag)return;
 const n=items.length;
 for(let j=0;j<n;j++){
  const k=(cursor+(j%2?1:-1)*Math.ceil(j/2)+n)%n,img=grid.children[k].firstChild;
  if(!img.complete||img.naturalWidth)continue;
  if(!renderer)renderer=new T.WebGLRenderer({alpha:true,antialias:true});
  img.src=thumbnail(items[k],0);img.style.opacity='';
  thumbTimer=setTimeout(()=>fillMissing(token),45);break;
 }
}
function thumbnail(id,hat){
 const color=game.state.state.env.line,key=[color,id,hat].join('/');
 if(cache.has(key))return cache.get(key);
 const sc=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.01,100);
 const sun=new T.DirectionalLight(0xfff8ec,2.1);sun.position.set(3,6,-4);
 sc.add(new T.HemisphereLight(0xffffff,0xc9d5ff,2),sun);
 camera.position.set(-3,3.6,-5);camera.lookAt(0,0,0);
 const m=make(id,color,hat,true);m.animate({status:'waiting',travel:0,t:0},0,0);if(m.glow)m.glow.quaternion.copy(camera.quaternion);m.updateMatrixWorld(true);
 const box=new T.Box3().setFromObject(m,true),scale=.91/Math.max(.01,box.getBoundingSphere(new T.Sphere()).radius);
 m.scale.setScalar(scale);m.position.copy(box.getCenter(new T.Vector3())).multiplyScalar(-scale);
 sc.add(m);renderer.setSize(144,144,false);renderer.render(sc,camera);
 const url=renderer.domElement.toDataURL();remove(m);cache.set(key,url);return url;
}

const card=panel.querySelector('article'),live=card.querySelector('.live'),poster=new Image();
poster.alt='';live.append(poster);
const reflectedPrograms=new WeakSet();
let cursor=0,drag=null,closing=false,lockUntil=0;
function width(){return grid.firstChild.offsetWidth*1.415}
function sizeUI(){
 const w=innerWidth,h=innerHeight,unit=Math.min(w,h);
 panel.style.setProperty('--size',Math.max(33,Math.min(w*.081,h*.105,84))+'px');
 panel.style.setProperty('--cardW',Math.min(w*.62,h*1.15,470)+'px');
 panel.style.setProperty('--cardH',Math.max(55,Math.min(w*.16,h*.24,116))+'px');
 panel.style.setProperty('--leave',Math.max(38,Math.min(unit*.08,64))+'px');
}
function layout(delta=0,instant=false){
 const step=width(),n=items.length;
 for(const [k,b] of [...grid.children].entries()){
  let d=k-cursor;
  d-=Math.round(d/n)*n;
  const x=d*step+delta,selected=d===0;
  b.style.transition=instant||Math.abs(x)>innerWidth*.7?'none':'';
  b.style.transform='translate(-50%,-50%) translateX('+x+'px) rotate(45deg) scale('+(selected?1.32:.98)+')';
  b.setAttribute('aria-pressed',selected);
 }
}
let demo,pendingSelection;
function queueSelection(id,hat){
 game.view.skin.remember(id,hat);
 pendingSelection={owner:game,id,hat};
 noteTried(id);
}
function equip(g){
 const selection=pendingSelection;
 if(selection?.owner!==g)return;
 pendingSelection=null;
 const {id,hat,prepared}=selection;
 if(prepared)prepared.apply();
 else if(g.view.skin.id!==id||g.view.skin.preferredHat!==hat)g.view.skin.select(id,hat);
 prepareBuffers(g.view.skin);
}
function createPreview(id,hat,selection){
 const g=game,gpu=g.view.gpu;
 const scene=new T.Scene(),cam=new T.OrthographicCamera(-3,3,3,-3,.05,80);
 const s={state:{env:{line:g.state.state.env.line}},status:'playing',speed:10,travel:0,t:0,x:0,y:0,z:0,h:90,body:true,trail:true,ground:true,blocks:0,gravity:[0,-9.81,0],tail:[{x:0,y:0,z:0,h:90}],visualPath:[]};
 const skin=DLMTP.skinView(scene,{s,c:{preview:true,skin:id,hat,pool:8}});
 prepareBuffers(skin);
 let staged;
 if(selection){
  staged=selection.prepared=g.view.skin.prepare(id,selection.hat);
  prepareBuffers(staged);
 }
 const floor=new T.Mesh(new T.PlaneGeometry(48,48),new T.MeshStandardMaterial({color:0xc4d6de,roughness:1}));
 floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;
 const key=new T.DirectionalLight(0xfff6df,2.5);key.castShadow=true;key.shadow.mapSize.set(512,512);
 key.shadow.normalBias=.025;key.shadow.bias=-.0005;
 scene.add(new T.HemisphereLight(0xffffff,0xc2d3ee,.85),key,key.target,floor);
 const src=DLMTP_ASSETS.models.Tail,tailGeo=new T.BufferGeometry();
 tailGeo.setAttribute('position',new T.Float32BufferAttribute(src.p,3));tailGeo.setIndex(src.tri);tailGeo.setAttribute('normal',new T.Float32BufferAttribute(src.n,3));
 const tail=new T.InstancedMesh(tailGeo,new T.MeshStandardMaterial({emissiveIntensity:0,roughness:.7}),8),tmp=new T.Object3D(),player=new T.Object3D();
 tail.frustumCulled=false;tail.castShadow=tail.receiveShadow=true;tail.count=0;scene.add(tail);
 const viewport=new T.Vector4(),scissor=new T.Vector4(),size=new T.Vector2();
 let ready=false;
 scene.background=new T.Color(0xffe6ac);
 function draw(){
  if(!ready)return;
  const r=live.getBoundingClientRect();
  if(!r.width||!r.height)return;
  const test=gpu.getScissorTest();
  gpu.getViewport(viewport);gpu.getScissor(scissor);gpu.getSize(size);
  const x=Math.floor(size.x*r.left/innerWidth),y=Math.floor(size.y*(1-r.bottom/innerHeight));
  const w=Math.ceil(size.x*r.right/innerWidth)-x,h=Math.ceil(size.y*(1-r.top/innerHeight))-y;
  try{
   gpu.setViewport(x,y,w,h);gpu.setScissor(x,y,w,h);gpu.setScissorTest(true);gpu.render(scene,cam);
  }finally{gpu.setScissorTest(test);gpu.setScissor(scissor);gpu.setViewport(viewport)}
 }
 const classic=id===0||id===1;
 const radius=classic?4.8:[5,10,11,14,20,21,22,23].includes(id)?4.6:[3,13,15,17].includes(id)?2.6:3.5;
 cam.left=cam.bottom=-radius;cam.right=cam.top=radius;cam.updateProjectionMatrix();
 const sr=Math.max(6,radius*1.5);
 Object.assign(key.shadow.camera,{left:-sr,right:sr,top:sr,bottom:-sr,near:.5,far:30});
 key.shadow.camera.updateProjectionMatrix();
 const follow=classic?7:10;
 let fx=0,fz=0;
 function tick(dt){
  s.t+=dt;
  const h=Math.floor(s.t/(classic?.48:1.08))%2?0:90;
  if(h!==s.h){s.turnSign=h?1:-1;s.h=h;s.lastTurn=s.t;s.tail.push({x:s.x,y:0,z:s.z,h});if(s.tail.length>6)s.tail.shift()}
  s.travel+=dt*s.speed;if(h)s.x+=dt*s.speed;else s.z+=dt*s.speed;
  s.visualPath.push({t:s.t,x:s.x,y:0,z:s.z,h,travel:s.travel,ground:true});if(s.visualPath.length>350)s.visualPath.shift();
  player.position.set(s.x,0,-s.z);player.rotation.y=-h*Math.PI/180;
  const k=dt>0?1-Math.exp(-dt*follow):1;
  fx+=(s.x-fx)*k;fz+=(-s.z-fz)*k;
  floor.position.set(fx,-.506,fz);key.position.set(fx-4,7,fz-3);key.target.position.set(fx,0,fz);
  cam.position.set(fx-6,classic?5.5:7.2,fz+6);cam.lookAt(fx,classic?.15:([5,10,11,14,20,21,22,23].includes(id)?.63:.18),fz);
  const thickness=skin.paint(s,player,tail,s.t,dt,cam);tail.count=0;
  if(tail.visible&&thickness)for(let i=0;i<s.tail.length;i++){
   const a=s.tail[i],b=s.tail[i+1]||s;
   const [dx,dz]=DLMTP.vec(a.h);
   const start=id===3?.2:.5,end=b===s?0:(id===3?.2:.5);
   const ax=a.x-dx*start,az=a.z-dz*start,bx=b.x+dx*end,bz=b.z+dz*end;
   const len=Math.hypot(bx-ax,bz-az);if(len<.001)continue;
   tmp.position.set((ax+bx)*.5,-(1-thickness)*.5,-(az+bz)*.5);tmp.rotation.y=-a.h*Math.PI/180;
   tmp.scale.set(1,.995*thickness,len);tmp.updateMatrix();tail.setMatrixAt(tail.count++,tmp.matrix);
  }
  tail.instanceMatrix.needsUpdate=true;draw();
 }
 tick(0);
 let disposed=false,compiling=true;
 async function prepare(){
  const nextFrame=()=>new Promise(resolve=>requestAnimationFrame(resolve));
  const textures=new Map();
  const scenes=staged?[staged.objects,scene]:[scene];
  for(const object of scenes)object.traverse(m=>{
   const map=m.material?.map;
   if(!map?.image)return;
   const key=[map.source.uuid,map.wrapS,map.wrapT,map.minFilter,map.magFilter,map.generateMipmaps,
    map.flipY,map.premultiplyAlpha,map.colorSpace].join('/');
   textures.set(key,map);
  });
  // Clone both models before uploading. Three uses a shared atlas source
  // for the equipped skin and preview, and cloning invalidates that source.
  for(const map of textures.values()){
   await nextFrame();
   if(disposed||g!==game)return;
   gpu.initTexture(map);
  }
  const programs=new Set();
  function compile(object,camera,environment){
   for(const material of gpu.compile(object,camera,environment)){
    const cached=gpu.properties.get(material).programs;
    if(cached)for(const program of cached.values())programs.add(program);
   }
  }
  const linear=g.sim.c.postFX&&g.view.quality===2;
  if(staged){
   await nextFrame();
   if(disposed||g!==game)return;
   const target=linear?new T.WebGLRenderTarget(1,1):null,previous=gpu.getRenderTarget();
   try{
    if(target)gpu.setRenderTarget(target);
    compile(staged.objects,g.view.camera,g.view.scene);
   }finally{
    if(target){gpu.setRenderTarget(previous);target.dispose()}
   }
  }
  await nextFrame();
  if(disposed||g!==game)return;
  compile(scene,cam,null);
  // Linking and reflecting every newly encountered shader on a single draw
  // blocks some mobile drivers. Let each ready program initialize by itself.
  for(const program of programs){
   if(reflectedPrograms.has(program))continue;
   do{await nextFrame();if(disposed||g!==game)return}while(!program.isReady());
   program.getUniforms();
   reflectedPrograms.add(program);
  }
 }
 function release(){
  staged?.dispose();
  if(selection&&selection.prepared===staged)selection.prepared=null;
  skin.dispose();
  // InstancedMesh.dispose only frees instance data. The preview owns its
  // remaining trail meshes, but texture maps belong to the shared skin catalog.
  scene.traverse(m=>{
   if(m.isInstancedMesh){m.geometry.dispose();m.material.dispose()}
  });
  floor.geometry.dispose();floor.material.dispose();tail.dispose();key.shadow.dispose();
 }
 prepare().then(()=>{
  compiling=false;
  if(disposed||g!==game){disposed=true;release();return}
  function activate(){
   if(disposed||g!==game)return;
   ready=true;
   if(demo!==preview||!panel.open||closing)return;
   live.classList.add('running');poster.hidden=true;
  }
  if(demo===preview&&panel.open&&!closing&&selection&&selection===pendingSelection){
   equip(g);
   // The next frame draws the new player before the card starts drawing.
   requestAnimationFrame(activate);
  }else activate();
 },()=>{
  compiling=false;
  if(selection&&selection===pendingSelection&&g===game&&!disposed)equip(g);
  if(demo===preview)demo=null;
  disposed=true;release();
 });
 const preview={id,hat,get ready(){return ready},tick(dt){if(ready)tick(dt)},dispose(){
  if(disposed)return;
  disposed=true;ready=false;
  if(!compiling)release();
 }};
 return preview;
}
function refresh(){
 const skin=game.view.skin,{id,hat:saved}=pendingSelection||skin;
 const hat=fits(id,saved)?saved:0;
 panel.querySelector('strong').textContent=models[id].name;
 tab.disabled=!Object.keys(hats).some(k=>fits(id,k));
 tab.textContent=tab.disabled?'不支持头饰':(hats[hat]?.name||'无头饰')+'  ›';
 clearTimeout(previewTimer);
 const token=++previewId,img=grid.children[cursor].firstChild;
 if(img.src){poster.src=img.src;poster.hidden=false}else poster.hidden=true;
 live.classList.remove('running');
 if(demo&&demo.id===id&&demo.hat===hat){
  if(demo.ready){equip(game);live.classList.add('running');poster.hidden=true}
  clearTimeout(thumbTimer);fillMissing(generation);
  return;
 }
 demo?.dispose();demo=null;
 function startPreview(){
  if(!panel.open||closing||!available()||previewId!==token)return;
  demo=createPreview(id,hat,pendingSelection);
  clearTimeout(thumbTimer);fillMissing(generation);
 }
 // Paint the selector and card before any new GPU programs are compiled.
 previewTimer=setTimeout(()=>requestAnimationFrame(startPreview),drag?110:32);
 if(!drag)card.animate([{opacity:.7,transform:'translate(-50%,-45%)'},{opacity:1,transform:'translate(-50%,-50%)'}],{duration:150});
}
function choose(k){
 if(!panel.open||closing||!available())return;
 const n=items.length;k=(k%n+n)%n;
 if(k!==cursor){
  cursor=k;
  queueSelection(items[k],pendingSelection?.hat??game.view.skin.preferredHat);
  refresh();
 }
 if(!drag)layout();
}
function populate(){
 prepareImages();sizeUI();
 cursor=items.indexOf(game.view.skin.id);
 refresh();layout(0,true);
 grid.animate([{opacity:0,scale:'.76'},{opacity:1,scale:'1'}],{duration:310,easing:'cubic-bezier(.2,.8,.25,1)'});
}
grid.onpointerdown=e=>{
 if(!e.isPrimary||e.button!==0)return;
 drag={x:e.clientX,id:e.pointerId,moved:false,origin:cursor};
};
grid.onpointermove=e=>{
 if(!drag||drag.id!==e.pointerId)return;
 const dx=e.clientX-drag.x;
 if(!drag.moved&&Math.abs(dx)<5)return;
 drag.moved=true;grid.setPointerCapture(e.pointerId);
 const stride=width(),steps=Math.round(-dx/stride);
 choose(drag.origin+steps);layout(dx+steps*stride,true);
};
grid.onpointerup=e=>{
 if(!drag||drag.id!==e.pointerId)return;
 const d=drag;drag=null;
 if(!d.moved)return;
 lockUntil=performance.now()+90;
 if(demo)fillMissing(generation);
 layout();
};
grid.onpointercancel=()=>{drag=null;layout()};
grid.onwheel=e=>{e.preventDefault();if(performance.now()>lockUntil){choose(cursor+Math.sign(e.deltaY||e.deltaX));lockUntil=performance.now()+140}};
window.addEventListener('resize',()=>{if(panel.open){sizeUI();layout(0,true)}});
let entering=false,pressedInPanel=false,openedByTouch=false;
async function showPanel(fromTouch=false){
 const g=game;
 if(entering||open.hidden||panel.open||!available())return;
 entering=true;
 try{
  await g.ready;
  if(g!==game||!shown||!available()||panel.open)return;
  document.body.classList.add('choosing-skin');
  closing=pressedInPanel=false;openedByTouch=fromTouch;retarget(false,performance.now());
  panel.showModal();populate();panel.focus();
 }finally{entering=false}
}
// HeadShopButtonRuntime handles the first press, before a release or drag.
// Keep native keyboard activation and old browsers' synthetic clicks.
open.onpointerdown=e=>{
 if(!e.isPrimary||e.button!==0||open.hidden||!hitsButton(e))return;
 e.preventDefault();e.stopPropagation();showPanel(e.pointerType==='touch'||e.pointerType==='pen');
};
open.onmousedown=e=>{
 if(e.button!==0||open.hidden||!hitsButton(e))return;
 e.preventDefault();showPanel();
};
open.addEventListener('touchstart',e=>{
 if(e.cancelable&&(entering||panel.open))e.preventDefault();
},{passive:false});
open.onclick=e=>{if(!e||!e.detail||hitsButton(e))showPanel()};
// A touch release may be retargeted to the newly visible tile directly
// under the opener. Only accept taps that actually began in the dialog.
panel.addEventListener('pointerdown',()=>{pressedInPanel=true},true);
panel.addEventListener('mousedown',()=>{if(!openedByTouch)pressedInPanel=true},true);
panel.addEventListener('click',e=>{
 if(e.detail&&!pressedInPanel){e.preventDefault();e.stopImmediatePropagation()}
},true);
function close(){
 if(closing)return;closing=true;
 const g=game;
 equip(g);
 panel.animate([{opacity:1},{opacity:0}],{duration:165,easing:'ease-in'}).onfinish=()=>{
  if(game===g&&closing)panel.close();
 };
}
tab.onclick=()=>{
 if(closing||!available())return;
 const {id,hat}=pendingSelection||game.view.skin,caps=[0,...Object.keys(hats).map(Number).filter(k=>fits(id,k))];
 queueSelection(id,caps[(Math.max(0,caps.indexOf(hat))+1)%caps.length]);
 refresh();
};
panel.onclick=e=>{if(e.target===panel||e.target.closest('#leave'))close()};
panel.oncancel=e=>{e.preventDefault();close()};
// A selected tile is hidden, so the focused tile can drop focus to the page.
window.addEventListener('keydown',e=>{
 if(panel.open&&['ArrowLeft','ArrowRight'].includes(e.code)){e.preventDefault();choose(cursor+(e.code==='ArrowLeft'?-1:1))}
});
panel.onclose=()=>{
 if(panel.open)return;
 if(owner===game)equip(game);
 pendingSelection=null;
 live.classList.remove('running');
 document.body.classList.remove('choosing-skin');
 clearTimeout(thumbTimer);clearTimeout(previewTimer);previewId++;
 demo?.dispose();demo=null;drag=null;open.blur()
};
open.onkeydown=e=>e.stopPropagation();
})();
