(()=>{
const T=THREE,{models,hats,fits,make,remove}=DLMTP.skinCatalog;
const open=document.createElement('button'),panel=document.createElement('dialog');
open.id='skins-open';open.setAttribute('aria-label','切换皮肤');open.title='切换皮肤';open.hidden=true;
panel.id='wardrobe';panel.setAttribute('aria-label','皮肤');
panel.innerHTML='<section></section><article><div class="live"></div><strong></strong><span>已装备</span><button id="switch-tab" aria-label="切换头饰"></button></article><button id="leave" aria-label="关闭">×</button>';
document.body.append(open,panel);
const grid=panel.firstChild,tab=panel.querySelector('#switch-tab'),cache=new Map();
let renderer,items=[],owner,marker,prevFrame=0;
function attach(g){
 owner=g;marker=new T.Group();marker.name='SkinSelector';g.view.scene.add(marker);
 const frame=new T.Group();marker.add(frame);frame.rotation.set(.41,.61,.03);
 const box=new T.BoxGeometry(),white=new T.MeshBasicMaterial({color:0xffffff}),blue=new T.MeshStandardMaterial({color:0x0da7ae,emissive:0x084854,roughness:.48});
 for(let i=0;i<3;i++)for(const x of [-.5,.5])for(const y of [-.5,.5]){
  const bar=new T.Mesh(box,white);bar.scale.setScalar(.052);bar.scale.setComponent(i,1.06);
  bar.position.setComponent((i+1)%3,x);bar.position.setComponent((i+2)%3,y);frame.add(bar);
 }
 const cube=new T.Mesh(box,blue);cube.scale.setScalar(.58);frame.add(cube);marker.userData.cube=cube;
 const gleam=new T.Mesh(new T.OctahedronGeometry(.135),new T.MeshBasicMaterial({color:0xffdf71}));
 gleam.position.set(.62,.58,0);gleam.scale.y=1.55;marker.add(gleam);marker.userData.gleam=gleam;
}
function available(){return game.state.status==='waiting'&&!game.state.resume}
function position(now){
 if(owner!==game){if(panel.open)panel.close();attach(game)}
 const camera=game.view.camera,elapsed=Math.min(.08,(now-prevFrame)*.001);prevFrame=now;
 const goal=panel.open&&!closing&&available()?1.3:1;
 const zoom=available()?camera.zoom+(goal-camera.zoom)*(1-Math.exp(-elapsed*15)):1;
 camera.zoom=Math.abs(goal-zoom)<.001?goal:zoom;
 camera.updateProjectionMatrix();
 const visible=available()&&!panel.open;
 marker.visible=visible;open.hidden=!visible;
 if(!available()&&panel.open)panel.close();
 if(panel.open){
  const cam=game.view.camera,st=game.state;
  cam.updateMatrixWorld();
  const pos=new T.Vector3(st.x,st.y,-st.z).project(cam);
  panel.style.setProperty('--cx',((1+pos.x)*50)+'%');
  panel.style.setProperty('--cy',((1-pos.y)*50)+'%');
  const y=innerHeight*(1-pos.y)/2;
  panel.style.setProperty('--cardY',Math.min(innerHeight*.83,y+Math.min(innerHeight*.32,Math.max(110,innerWidth*.245)))+'px');
 }
 if(visible){
  const {camera}=game.view,s=game.state,w=innerWidth,h=innerHeight;
  camera.updateMatrixWorld();const pt=new T.Vector3(s.x,s.y,-s.z).project(camera);
  const size=Math.max(22,Math.min(34,Math.min(w,h)*.047));
  const worldPerPixel=2*new T.Vector3(s.x,s.y,-s.z).applyMatrix4(camera.matrixWorldInverse).z*-Math.tan(camera.fov*Math.PI/360)/(h*camera.zoom);
  const side=new T.Vector3().setFromMatrixColumn(camera.matrixWorld,0);side.y=0;side.normalize();
  const offset=Math.min(w*.30,Math.max(65,Math.min(w,h)*.155));
  marker.position.set(s.x,s.y,-s.z).addScaledVector(side,-worldPerPixel*offset);
  marker.quaternion.copy(camera.quaternion);marker.scale.setScalar(worldPerPixel*size*.76);
  pt.copy(marker.position).project(camera);
  const x=(pt.x+1)*w/2,y=(1-pt.y)*h/2;
  marker.userData.cube.rotation.y=now*.0012;marker.userData.gleam.scale.setScalar(.9+.19*Math.sin(now*.004)).y*=1.5;
  open.style.left=x+'px';open.style.top=y+'px';open.style.width=Math.max(52,size*1.6)+'px';
 }
 if(panel.open&&demo)demo.tick(elapsed);
 requestAnimationFrame(position);
}
requestAnimationFrame(position);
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

const card=panel.querySelector('article');
let cursor=0,drag=null,closing=false,lockUntil=0;
function width(){return grid.firstChild.offsetWidth*1.415}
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
let demo;
function createPreview(id,hat){
 const scene=new T.Scene(),cam=new T.OrthographicCamera(-3,3,3,-3,.05,80);
 const s={state:{env:{line:game.state.state.env.line}},status:'playing',speed:10,travel:0,t:0,x:0,y:0,z:0,h:90,body:true,trail:true,ground:true,blocks:0,gravity:[0,-9.81,0],tail:[{x:0,y:0,z:0,h:90}],visualPath:[]};
 const skin=DLMTP.skinView(scene,{s,c:{preview:true,skin:id,hat,pool:8}});
 const floor=new T.Mesh(new T.PlaneGeometry(48,48),new T.MeshStandardMaterial({color:0xc4d6de,roughness:1}));
 floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;
 const key=new T.DirectionalLight(0xfff6df,2.5);key.castShadow=true;key.shadow.mapSize.set(512,512);
 key.shadow.normalBias=.025;key.shadow.bias=-.0005;
 scene.add(new T.HemisphereLight(0xffffff,0xc2d3ee,.85),key,key.target,floor);
 const src=DLMTP_ASSETS.models.Tail,tailGeo=new T.BufferGeometry();
 tailGeo.setAttribute('position',new T.Float32BufferAttribute(src.p,3));tailGeo.setIndex(src.tri);tailGeo.setAttribute('normal',new T.Float32BufferAttribute(src.n,3));
 const tail=new T.InstancedMesh(tailGeo,new T.MeshStandardMaterial({emissiveIntensity:0,roughness:.7}),8),tmp=new T.Object3D(),player=new T.Object3D();
 tail.frustumCulled=false;tail.castShadow=tail.receiveShadow=true;tail.count=0;scene.add(tail);
 renderer.setSize(232,232,false);renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 card.querySelector('.live').append(renderer.domElement);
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
  tail.instanceMatrix.needsUpdate=true;renderer.render(scene,cam);
 }
 tick(0);return {tick,dispose(){skin.dispose();floor.geometry.dispose();floor.material.dispose();tail.geometry.dispose();tail.material.dispose();tail.dispose();key.shadow.dispose()}};
}
function refresh(){
 const {id,hat}=game.view.skin;
 panel.querySelector('strong').textContent=models[id].name;
 tab.disabled=!Object.keys(hats).some(k=>fits(id,k));
 tab.textContent=tab.disabled?'不支持头饰':(hats[hat]?.name||'无头饰')+'  ›';
 demo?.dispose();demo=createPreview(id,hat);
 if(!drag)card.animate([{opacity:.7,transform:'translate(-50%,-45%)'},{opacity:1,transform:'translate(-50%,-50%)'}],{duration:150});
}
function choose(k){
 if(!panel.open||closing||!available())return;
 const n=items.length;k=(k%n+n)%n;
 if(k!==cursor){
  cursor=k;game.view.skin.select(items[k]);game.view.paint(0);refresh();
 }
 if(!drag)layout();
}
function populate(){
 const {id}=game.view.skin;
 items=Object.keys(models).map(Number);
 cursor=items.indexOf(id);
 grid.replaceChildren();
 for(const [k,i] of items.entries()){
  const b=document.createElement('button'),img=new Image();b.dataset.id=i;
  img.src=thumbnail(i,0);img.draggable=false;
  img.alt=models[i].name;
  b.title=img.alt;b.append(img);b.onclick=()=>{if(performance.now()>lockUntil)choose(k)};grid.append(b);
 }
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
 layout();
};
grid.onpointercancel=()=>{drag=null;layout()};
grid.onwheel=e=>{e.preventDefault();if(performance.now()>lockUntil){choose(cursor+Math.sign(e.deltaY||e.deltaX));lockUntil=performance.now()+140}};
window.addEventListener('resize',()=>{if(panel.open)layout(0,true)});
open.onclick=async()=>{
 await game.ready;if(!available()||panel.open)return;
 renderer??=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});
 closing=false;marker.visible=false;panel.showModal();populate();
};
function close(){
 if(closing)return;closing=true;
 panel.animate([{opacity:1},{opacity:0}],{duration:165,easing:'ease-in'}).onfinish=()=>panel.close();
}
tab.onclick=()=>{
 const {id,hat}=game.view.skin,caps=[0,...Object.keys(hats).map(Number).filter(k=>fits(id,k))];
 game.view.skin.select(id,caps[(caps.indexOf(hat)+1)%caps.length]);game.view.paint(0);refresh();
};
panel.onclick=e=>{if(e.target===panel||e.target.closest('#leave'))close()};
panel.oncancel=e=>{e.preventDefault();close()};
panel.onkeydown=e=>{if(['ArrowLeft','ArrowRight'].includes(e.code)){e.preventDefault();choose(cursor+(e.code==='ArrowLeft'?-1:1))}};
panel.onclose=()=>{demo?.dispose();demo=null;drag=null;open.blur()};
open.onkeydown=e=>e.stopPropagation();
})();
