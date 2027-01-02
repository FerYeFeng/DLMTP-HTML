/* Player visual skins. Only the simulation owns movement and collisions. */
(function(D,T,data){
'use strict';
const {models,hats,textures}=data;
hats[2]={name:'新春元宝帽',exclude:hats[1].exclude,only:hats[1].only};
function newYearHat(group){
 const gold=0xffbe22,red=0xce1423;
 function add(geo,color,y,x=0,z=0){
  const m=solid(group,geo,color,.12);m.position.set(x,y,z);
  m.material.flatShading=true;return m;
 }
 add(new T.CylinderGeometry(.54,.56,.14,16),0x941125,.065);
 add(new T.CylinderGeometry(.56,.56,.04,16),gold,.025);
 add(new T.CylinderGeometry(.55,.55,.035,16),gold,.142);
 const dome=add(new T.SphereGeometry(.52,16,7,0,Math.PI*2,0,Math.PI/2),red,.14);
 dome.scale.y=.72;
 for(let i=0;i<8;i++){
  const a=i*Math.PI/4;
  const bead=add(new T.OctahedronGeometry(.075),gold,.235,.49*Math.cos(a),.49*Math.sin(a));
  bead.scale.y=1.38;
 }
 const bowl=add(new T.CylinderGeometry(.32,.18,.19,12),gold,.566);
 bowl.scale.z=.68;
 add(new T.SphereGeometry(.18,12,7),0xffdf61,.648).scale.y=.8;
 for(const side of [-1,1]){
  const wing=add(new T.SphereGeometry(.17,10,6),gold,.647,side*.25);
  wing.scale.set(1,.42,.89);wing.rotation.z=side*.62;
 }
}
const rolls=new Set([9,18]);
const segment=new Set([15,16]);
const tint={9:'#e4f4ff',12:'#ffffff',18:'#ff8032'};
const names={0:'普通',4:'太空舱',6:'混沌',7:'山脉',13:'光',14:'魔力女巫',15:'蛇',16:'小虫虫',18:'火焰之球',19:'多米诺骨牌',21:'魔法披风',22:'炸弹骷髅'};
for(const [id,name] of Object.entries(names)){models[id].alias=models[id].name;models[id].name=name}
const HAT_ATTACH={"0":{"p":[0.0,0.5,0.0],"s":[1,1,1],"q":[0.0,0.448,0.0,0.894]},"1":{"p":[0.0,0.474,0.0],"s":[1,1,1],"q":[0.0,0.546,0.0,0.837]},"3":{"p":[0.0,-0.1,-0.016],"s":[0.501,0.501,0.501],"q":[0.0,0.503,0.0,0.864]},"5":{"p":[-0.213,1.715,-0.002],"s":[0.51,0.652,0.51],"q":[-0.005,0.707,0.005,0.707]},"6":{"p":[0.0,0.247,0.0],"s":[1.045,1.045,1.045],"q":[0.0,0.886,0.0,0.463]},"7":{"p":[0.063,0.604,-0.004],"s":[0.789,0.789,0.789],"q":[0.0,0.462,0.0,0.887]},"8":{"p":[0.007,0.241,0.01],"s":[1.044,1.044,1.044],"q":[0.006,0.887,0.003,0.462]},"9":{"p":[0.0,0.817,0.0],"s":[1,1,1],"q":[0.0,0.887,0.0,0.462]},"10":{"p":[0.959,1.768,-0.005],"s":[0.3,0.4,0.3],"q":[0.141,0.693,-0.141,0.693]},"11":{"p":[-0.016,0.345,-0.002],"s":[0.314,0.314,0.314],"q":[0.0,0.678,0.0,0.735]},"14":{"p":[-0.088,1.689,-0.024],"s":[0.752,0.752,0.752],"q":[-0.144,0.87,0.066,0.467]},"15":{"p":[0.014,-0.175,0.006],"s":[0.746,0.746,0.746],"q":[0.0,0.885,0.0,0.465]},"17":{"p":[-0.324,-0.079,-0.01],"s":[0.45,0.45,0.45],"q":[0.0,0.48,0.0,0.877]},"21":{"p":[-0.244,1.547,0.012],"s":[1.0,1.0,1.0],"q":[0.0,0.822,0.0,0.569]},"23":{"p":[-0.132,2.097,-0.297],"s":[0.497,0.497,0.497],"q":[-0.1,0.505,-0.062,0.855]}}
HAT_ATTACH[12]={p:[-.3,.90,0],q:[0,.5,0,.866],s:[.68,.68,.68]};
HAT_ATTACH[22]={p:[0,2.17,0],q:[0,.5,0,.866],s:[.58,.58,.58]};
const storageBase='dlmtp.skin.v2',loader=new T.TextureLoader(),maps={},loaded=[];
for(const [id,url] of Object.entries(textures)){
 loaded.push(new Promise(resolve=>{
  const t=maps[id]=loader.load(url,resolve,undefined,resolve);
  t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;
 }));
}
function choose(value){
 const id=Object.keys(models).find(k=>k===String(value)||models[k].key===value||models[k].alias===value&&value!=null||models[k].name===value);
 return id===undefined?0:Number(id);
}
const colorOf=(id,line)=>tint[id]||line;
function solid(g,geometry,color,glow=0){
 const m=new T.Mesh(geometry,new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:glow,roughness:.7,side:T.DoubleSide}));
 g.add(m);m.castShadow=true;m.receiveShadow=true;return m;
}
function fits(id,hat){
 const a=hats[hat];return !!a&&!!HAT_ATTACH[id]&&!a.exclude.includes(id)&&(!a.only.length||a.only.includes(id));
}
function make(id,line,hat=0,runtime=false){
 const group=new T.Group(),body=new T.Group();group.add(body);
 const color=colorOf(id,line);
 function build(target,parts){for(const part of parts){
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(part.p,3));
  geo.setIndex(part.t);geo.computeVertexNormals();
  if(part.uv.length)geo.setAttribute('uv',new T.Float32BufferAttribute(part.uv,2));
  const m=solid(target,geo,part.tex?'#fff':part.color||color);
  if(part.tex){m.material.map=maps[part.tex];m.material.alphaTest=.18}
  m.userData.line=target===body&&((!part.tex&&!part.color)||id===4);
  if(m.userData.line)m.material.color.set(color);
  if(target===body&&id===12){m.material.color.set('#ffffff');m.material.emissive.set('#ffffff');m.material.emissiveIntensity=.32}
 }
 }
 const rig=runtime?D.rig(id,color,maps):null;
 if(rig)body.add(rig);else build(body,models[id].parts);
 group.rig=rig;
 if(id===13){
  const glow=new T.Mesh(new T.PlaneGeometry(.66,.66),new T.MeshBasicMaterial({map:maps.TrissesInside,color,transparent:true,side:T.DoubleSide,depthWrite:false,blending:T.NormalBlending}));
  glow.renderOrder=6;
  glow.material.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <map_fragment>','vec4 stamp=texture2D(map,vMapUv);diffuseColor.a*=stamp.a*sqrt(stamp.r);')};
  group.glow=glow;glow.userData.line=true;body.add(glow);
 }
 const pupils=[];
 if(id===16){
  const eyeParts=body.children.slice();for(const [index,z] of [[2,-.2774],[4,.2884]]){
   const pupil=eyeParts[index],pivot=new T.Group();
   pivot.position.set(.18325,.1658,z);pupil.position.sub(pivot.position);pivot.add(pupil);body.add(pivot);pupils.push(pivot);
  }
 }
 const sy=0;
 let ornament;
 const attach=HAT_ATTACH[id];
 if(fits(id,hat)&&hats[hat]){
  ornament=new T.Group();ornament.name=hats[hat].name;
  if(Number(hat)===2)newYearHat(ornament);else build(ornament,hats[hat].parts);
  if(attach){
   ornament.position.set(attach.p[0],attach.p[1],-attach.p[2]);
   ornament.quaternion.set(-attach.q[0],-attach.q[1],attach.q[2],attach.q[3]);
   ornament.scale.set(attach.s[0],attach.s[1],attach.s[2]);
  }
  if(id===9)ornament.position.y=1;
  if(id===1)ornament.position.y=.76;
  if(id===7)ornament.position.y=.94;
  if(id===5)ornament.position.y=1.91;
  if(id===15||id===17)ornament.position.y=0;
  if(id===23)ornament.position.set(-.132,2.097,.297);
  if(id===11)ornament.position.set(-.25,1.13,0);
  group.add(ornament);
 }
 group.animate=(s,time,dt)=>{
  if(rig)rig.animate(s,time,dt,group.quaternion);
  if(id===16){
   const gaze=s.status==='playing'&&s.lastTurn!=null?(s.turnSign||0)*Math.PI/3:0;
   for(const pivot of pupils)pivot.rotation.y+=(gaze-pivot.rotation.y)*(1-Math.pow(.95,60*dt));
  }
  const age=time-(s.lastTurn??-20),kick=Math.sin(Math.min(Math.PI,age*12))*Math.exp(-age*3)*(s.turnSign||1);
  if(id===14)body.rotation.z=s.status==='dead'&&s.contact?-.9*D.clamp((time-s.t)*3):0;
  if(id===9||id===18){
   const y=id===9?.25:0;
   body.rotation.z=-s.travel/(id===9?.75:.67);
   body.position.set(Math.sin(body.rotation.z)*y,y*(1-Math.cos(body.rotation.z)),0);
  }
  if(id===12)body.position.y=sy+.12*Math.sin(time*5);
  if(id===1)body.scale.setScalar(1+.1*Math.abs(kick));
  if(id===2||id===17||id===12)body.rotation.x=kick*.56;
  if(id===12&&ornament)ornament.position.y=.90+body.position.y;
  if(ornament&&rig){
   ornament.position.y=({10:1.768,11:1.12,14:1.689,21:1.547,23:2.097}[id]??attach.p[1])+rig.position.y;
   if(id===23){
    rig.userData.mount(ornament);
    ornament.scale.setScalar(.497);
   }
   if(id===11){
    const k=rig.userData.inflate??1;
    rig.userData.top(ornament.position);ornament.position.y-=.03;
    ornament.scale.setScalar(.49*k);
   }
   if(id===10){ornament.position.set(.959,1.768,0).applyQuaternion(rig.quaternion).add(rig.position);ornament.quaternion.set(-attach.q[0],-attach.q[1],attach.q[2],attach.q[3]).premultiply(rig.quaternion)}
  }
  if(ornament)ornament.visible=!(s.status==="dead"&&[11,23].includes(id))&&body.visible&&!(rig&&!rig.visible);
 };
 group.skinBody=body;
 return group;
}
function remove(g){
 if(!g)return;
 g.removeFromParent();
 g.traverse(m=>{m.userData.dispose?.();if(m.isMesh){m.geometry.dispose();m.material.dispose()}});
}
const SEG_COLORS=['#e73838','#36ce29','#466ece'];
D.skinView=function(scene,sim){
 const {title,preview}=sim.c;
 const skinKey=D.levelStorageKey(storageBase,title),hatKey=D.levelStorageKey(storageBase+'.hat',title);
 let active=sim.c.skin??0,preferredHat=sim.c.hat??0;
 if(!preview)try{
  active=localStorage.getItem(skinKey)??active;
  preferredHat=localStorage.getItem(hatKey)??preferredHat;
 }catch{}
 preferredHat=hats[preferredHat]?Number(preferredHat):0;
 function remember(value,accessory){
  if(!preview)try{
   localStorage.setItem(skinKey,String(choose(value)));
   localStorage.setItem(hatKey,String(hats[accessory]?Number(accessory):0));
  }catch{}
 }
 let id=-1,head,lastColor,hat=0,effects,previousTime=-1,previousState,idleStart=0,wasWaiting=false;
 let cubeOn=true,snowOn=true,sn=null;
 const trail=new T.InstancedMesh(new T.SphereGeometry(.5,12,8),new T.MeshStandardMaterial(),200);
 trail.instanceColor=new T.InstancedBufferAttribute(new Float32Array(200*3),3);
 trail.frustumCulled=false;trail.castShadow=true;trail.receiveShadow=true;scene.add(trail);
 const cubes=new T.InstancedMesh(new T.BoxGeometry(1,1,1),new T.MeshStandardMaterial({roughness:.7}),24);
 cubes.frustumCulled=false;cubes.castShadow=true;cubes.receiveShadow=true;cubes.count=0;scene.add(cubes);
 function snakeInit(){sn={parts:[],vel:[],inited:false,extra:10,blocks:0,split:.07,dead:false,deadAge:0,glowT:-99,headHidden:false}}
 function setSnakeHead(on){if(head?.skinBody)head.skinBody.visible=on}
 function snakeAction(obj,method,arg){
  if(id!==16)return;
  if(!sn)snakeInit();
  if(obj==='HeadLow'){
   if(method==='ResetBodyOnStart'){sn.dead=false;sn.deadAge=0;sn.npart=0;sn.headHidden=false;sn.inited=false;sn.split=.07;setSnakeHead(true)}
   if(method==='ResetExtraTails'){sn.extra=10;sn.blocks=0}
   if(method==='HeroRestartedEvent'){sn.split=.07}
   if(method==='PlayDeathAnimation'){
    sn.dead=true;sn.deadAge=0;sn.npart=0;sn.headHidden=true;setSnakeHead(false);
    sn.released=0;
   }
  }
 }
 function onAction(obj,method,arg){
  if(head?.rig)head.rig.userData.onAction?.(obj,method,arg);
  if(id===6&&obj==='Cube'&&method==='set_enabled')cubeOn=!!arg;
  if(id===9&&obj==='SnowBall_v2'&&method==='set_enabled')snowOn=!!arg;
  if(id===16)snakeAction(obj,method,arg);
 }
 function fromMesh(part){
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(part.v,3));geo.setIndex(part.t);geo.computeVertexNormals();
  return geo;
 }
 const narrow=fromMesh(data.bolt.line),cap=fromMesh(data.bolt.ending);
 const ends=new T.InstancedMesh(cap,new T.MeshStandardMaterial({emissiveIntensity:0,roughness:.7}),sim.c.pool+1);
 ends.frustumCulled=false;scene.add(ends);
 let normal;
 const ribbon=D.skinRibbon(scene);
 const temp=new T.Object3D(),snPos=new T.Vector3(),rgb=new T.Color();
 function prepare(value,accessory,save=true){
  const nextId=choose(value);
  const nextPreferred=accessory==null?preferredHat:hats[accessory]?Number(accessory):0;
  const nextHat=fits(nextId,nextPreferred)?nextPreferred:0;
  const objects=new T.Group(),nextEffects=D.skinEffects(objects,nextId,maps,onAction);
  // A particle needs instanceColor as soon as it emits. Allocate it now
  // so the first live draw uses the program compiled for this mesh.
  for(const mesh of objects.children){
   mesh.instanceColor=new T.InstancedBufferAttribute(new Float32Array(mesh.instanceMatrix.count*3),3);
  }
  const nextHead=make(nextId,sim.s.state.env.line,nextHat,true);
  nextHead.name='Skin '+models[nextId].key;objects.add(nextHead);
  let pending=true;
  return {objects,fx:nextEffects,id:nextId,hat:nextHat,apply(){
   if(!pending)return;
   pending=false;remove(head);effects?.dispose();
   id=nextId;preferredHat=nextPreferred;hat=nextHat;head=nextHead;effects=nextEffects;
   scene.add(...objects.children);previousTime=-1;lastColor=null;
   cubeOn=true;snowOn=true;sn=null;if(id===16)snakeInit();
   if(save)remember(id,preferredHat);
  },dispose(){
   if(!pending)return;
   pending=false;nextEffects.dispose();remove(nextHead);
  }};
 }
 function select(value,accessory){prepare(value,accessory).apply()}
 prepare(active,undefined,false).apply();
 // A shared distance clock samples the visual path at 60 ticks per ten units.
 // Rendering never writes back to the player's time, input, or transform.
 const rate=10,spacing=rate/60,ghost=new T.Object3D();
 let source,proxy,lastTravel=-1,clockState,priorSample;
 function paint(real,player,tail,time,dt,camera){
  const waiting=real.status==='waiting',d=real.travel;
  const fresh=source!==real||previousTime<0||d<lastTravel||d-lastTravel>rate*2;
  if(fresh){
   source=real;proxy=Object.create(real);lastTravel=d;priorSample=null;clockState={};
   previousTime=-1;
  }
  player.visible=false;
  if(waiting){
   lastTravel=d;priorSample=null;
   return drawFrame(real,playerPosition(player),tail,time,dt,camera);
  }
  const s=proxy,path=real.visualPath;
  const atEvent=(name)=>{
   const t=real[name];if(t==null)return t;
   if(clockState[name]?.source===t)return clockState[name].mapped;
   let j=path.length-1;
   while(j>=0&&path[j].t>t)j--;
   const a=path[j],b=path[j+1]||real;
   const mapped=a?(a.travel+(b.travel-a.travel)*D.clamp((t-a.t)/(b.t-a.t||1)))/rate:d/rate-(real.t-t);
   clockState[name]={source:t,mapped};return mapped;
  };
  for(const name of ['lastTurn','lastPickup','leftAt','landAt'])s[name]=atEvent(name);
  if([12,19,20,21,22].includes(id))s.visualPath=path.map(a=>({...a,t:a.travel/rate}));
  const moving=real.status==='playing',extra=moving?0:Math.max(0,time-real.t);
  const span=d-lastTravel;
  const count=moving&&priorSample&&span>0?Math.min(120,Math.max(1,Math.round(span/spacing))):1;
  let j=0,result;
  for(let n=1;n<=count;n++){
   const dist=lastTravel+span*n/count;
   s.t=dist/rate;s.travel=dist;
   let a=real;
   if(n<count){
    while(j<path.length&&path[j].travel<=dist)j++;
    const from=j?path[j-1]:priorSample,to=path[j]||real;
    const u=D.clamp((dist-from.travel)/(to.travel-from.travel||1));
    a={x:from.x+(to.x-from.x)*u,y:from.y+(to.y-from.y)*u,z:from.z+(to.z-from.z)*u,h:from.h,ground:from.ground};
   }
   s.x=a.x;s.y=a.y;s.z=a.z;s.h=a.h;s.ground=a.ground;
   s.lastTurn=clockState.lastTurn?.mapped<=s.t+1e-7?clockState.lastTurn.mapped:priorSample?.lastTurn;
   if(n===count)playerPosition(player);
   else{ghost.position.set(a.x,a.y,-a.z);ghost.rotation.set(0,-a.h*Math.PI/180,0)}
   result=drawFrame(s,ghost,tail,s.t+extra,moving?span/count/rate:dt,camera,n===count);
  }
  priorSample={x:s.x,y:s.y,z:s.z,h:s.h,ground:s.ground,travel:d,lastTurn:s.lastTurn};lastTravel=d;
  return result;
 }
 function playerPosition(player){ghost.position.copy(player.position);ghost.quaternion.copy(player.quaternion);return ghost}
 function drawFrame(s,player,tail,time,dt,camera,draw=true){
  const waiting=s.status==='waiting';
  if(waiting){
   if(previousTime<0||previousState!==s||!wasWaiting)idleStart=time;
   time=Math.max(0,time-idleStart);
  }
  const starting=wasWaiting&&s.status==='playing';
  wasWaiting=waiting;
  const color=colorOf(id,s.state.env.line);
  if(lastColor!==color){
   lastColor=color;head.traverse(m=>{if(m.userData.line)m.material.color.set(color)});
  }
  
  player.visible=false;
  head.visible=s.body;
  const hit=s.contact&&s.status==='dead',age=Math.max(0,time-s.t);
  if(hit&&[0,1,22].includes(id))head.visible=false;
  const vanish=hit&&[2,3,4,5,7,9,12,13,15,17,18,19].includes(id);
  head.scale.setScalar(vanish?Math.max(.0001,1-age*6):1);head.position.copy(player.position);const reset=previousTime<0||previousTime>time||previousState!==s;
  if(reset&&head.rig&&!starting)head.rig.userData.reset?.();
  const target=player.quaternion.clone().multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),Math.PI/2));
  if(reset||dt===0||[0,1,4,5,7,15,16,19].includes(id))head.quaternion.copy(target);
  else head.quaternion.slerp(target,1-Math.exp(-dt*(id===10?2*.70:id===14?10:24)));
  previousTime=time;previousState=s;
  head.animate(s,time,starting?Math.max(dt,.001):reset?0:dt);
  if(head.glow)head.glow.quaternion.copy(head.quaternion).invert().multiply(camera.quaternion);
  ribbon.update(s,time,id,head,reset,draw);
  if(id===6)head.skinBody.visible=cubeOn;
  if(id===9)head.skinBody.visible=snowOn;
  if(id===16&&sn&&s.body)head.skinBody.visible=!sn.headHidden;
  effects.update(s,head,time,camera,reset,color);
  if(id===16&&sn)snakeUpdate(s,player,time,dt);
  tail.material.color.set(color);tail.material.emissive.set(color);
  const style=models[id].trail;
  normal??=tail.geometry;
  tail.geometry=style==='bolt'?narrow:normal;
  tail.visible=s.trail&&(style==='classic'||style==='bolt');
  trail.count=ends.count=0;cubes.count=0;
  if(style==='bolt'&&s.trail){
   ends.material.color.set(color);
   for(const a of s.tail.slice(0,1)){
    const [dx,dz]=D.vec(a.h);temp.position.set(a.x+.3*dx,a.y,-a.z-.3*dz);temp.rotation.set(0,-a.h*Math.PI/180,0);
    temp.scale.setScalar(1);temp.updateMatrix();ends.setMatrixAt(ends.count++,temp.matrix);
   }
   ends.instanceMatrix.needsUpdate=true;
  }
  if(id===15&&s.trail&&(s.status==='playing'||s.status==='dead'))drawSnake32(s,color,dt,reset);
  if(id===16&&s.trail&&sn){
   const active=Math.max(0,25-sn.extra);
   const hidden=sn.dead?Math.min(active,Math.floor(sn.deadAge*60)+1):0;
   const gd=time-sn.glowT;
   for(let k=0;k<active&&k<25;k++){
    if(k<hidden)continue;
    const p=sn.parts[k];if(!p)continue;
    temp.position.set(p.x,p.y,p.z);temp.rotation.set(0,0,0);
    let sc=1.2;
    temp.scale.setScalar(sc);temp.updateMatrix();
    trail.setMatrixAt(trail.count,temp.matrix);
    const g=k>=active?1:(gd-k*0.011>=0&&gd-k*0.011<0.06?1:0);
    if(g>0)rgb.set('#ffffff');else rgb.set(SEG_COLORS[k%3]);
    trail.setColorAt(trail.count,rgb);trail.count++;
   }
   trail.instanceMatrix.needsUpdate=true;if(trail.instanceColor)trail.instanceColor.needsUpdate=true;
  }
  return tail.visible?1:0;
 }
 function snakeUpdate(s,player,time,dt){
  const hx=player.position.x,hy=player.position.y-.25,hz=player.position.z;
  if(!sn.parts.length){
   for(let i=0;i<25;i++){sn.parts.push({x:hx,y:hy,z:hz});sn.vel.push({x:0,y:0,z:0})}
  }
  if(s.status==='playing'){sn.split=.07;sn.dead=false;sn.deadAge=0}
  else if(s.status==='completed'&&!sn.dead)sn.split=Math.max(0,sn.split-dt*.1);
  if(sn.dead)sn.deadAge+=dt;
  else if(dt>0){
   for(let i=0;i<25;i++){
    const p=sn.parts[i],v=sn.vel[i];
    if(!sn.inited){p.x=hx;p.y=hy;p.z=hz;v.x=v.y=v.z=0;continue}
    const tx=i===0?hx:sn.parts[i-1].x,ty=i===0?hy:sn.parts[i-1].y,tz=i===0?hz:sn.parts[i-1].z;
    const st=i===0?sn.split*.8:sn.split;
    if(st<=.001){p.x=tx;p.y=ty;p.z=tz;v.x=v.y=v.z=0;continue}
    const omega=2/st,x=omega*dt,ex=1/(1+x+.48*x*x+.235*x*x*x);
    const cx=p.x-tx,cy=p.y-ty,cz=p.z-tz;
    const mx=(v.x+omega*cx)*dt,my=(v.y+omega*cy)*dt,mz=(v.z+omega*cz)*dt;
    v.x=(v.x-omega*mx)*ex;v.y=(v.y-omega*my)*ex;v.z=(v.z-omega*mz)*ex;
    p.x=tx+(cx+mx)*ex;p.y=ty+(cy+my)*ex;p.z=tz+(cz+mz)*ex;
   }
   sn.inited=true;
  }
  if(s.status==='playing'&&s.blocks>sn.blocks&&!sn.dead&&sn.blocks>=0){
   const add=Math.min(s.blocks-sn.blocks,25-sn.extra);
   for(let k=0;k<add;k++){if(sn.extra>0)sn.extra--}
   sn.glowT=time;
  }
  if(s.status==='playing')sn.blocks=s.blocks;
  if(sn.dead){
   const active=Math.max(1,25-sn.extra);
   const k=Math.min(active-1,Math.floor(sn.deadAge*60));
   sn.npart=k;
   while(sn.released<=k){
    const j=sn.released++;
    effects.scatter(sn.parts[j],SEG_COLORS[j%3]);
   }
   const p=sn.parts[k];
   if(k>=active-1&&sn.deadAge*60>=active){effects.stop('SnakeDeathParticle',false)}
   else if(p)effects.setPos('SnakeDeathParticle',snPos.set(p.x,p.y,p.z));
  }else{
   effects.setPos('SnakeDeathParticle',null);
   if(s.status==='waiting'||s.status==='ready')sn.inited=false;
  }
 }
 let links=[],snakePrev=new T.Vector3(),snakeTime=0;
 function drawSnake32(s,color,dt,reset){
  cubes.material.color.set(color);
  const start=new T.Vector3(s.x,s.y-.25,-s.z);
  if(reset||!links.length||s.t<snakeTime){
   snakePrev.copy(start);snakeTime=s.t;
   links=Array.from({length:20},()=>({p:start.clone(),q:[]}));
  }
  const span=s.t-snakeTime,steps=Math.max(1,Math.round(span*60));
  for(let n=0;n<steps&&span>0;n++){
   let leader=snakePrev.clone().lerp(start,(n+1)/steps);
   for(const link of links){
    const {p,q}=link;
    if(!q.length||q.at(-1).distanceTo(leader)>.04)q.push(leader.clone());
    const dist=p.distanceTo(leader);
    if(dist>.62&&s.status==='playing'){
     let move=Math.min(dist-.62,span/steps*90*dist);
     while(move>0&&q.length){
      const d=p.distanceTo(q[0]);
      if(d<=move||d<.04){p.copy(q[0]);move-=d;q.shift()}
      else{p.lerp(q[0],move/d);move=0}
     }
    }
    if(q.length>48)q.shift();
    leader=p;
   }
  }
  snakeTime=s.t;snakePrev.copy(start);
  for(const {p} of links){
   temp.position.copy(p);temp.rotation.set(0,0,0);temp.scale.setScalar(.5);temp.updateMatrix();
   cubes.setMatrixAt(cubes.count++,temp.matrix);
  }
  cubes.instanceMatrix.needsUpdate=true;
 }
 return {get id(){return id},get hat(){return hat},get preferredHat(){return preferredHat},get fx(){return effects},prepare,remember,select,
 reset(){previousTime=-1;effects.clear()},paint,ready:Promise.all(loaded).then(()=>D.skinEffectsReady?D.skinEffectsReady():0),dispose(){ribbon.dispose();effects.dispose();remove(head);ends.dispose();normal?.dispose();narrow.dispose();trail.dispose();cubes.geometry.dispose();cubes.material.dispose();cubes.dispose()}};
};
D.skinCatalog={models,hats,fits,make,remove,rolls,segment};
})(globalThis.DLMTP,globalThis.THREE,globalThis.DL_SKINS);



