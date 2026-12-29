// Unity-compatible particle playback for player skins.
// Particle systems are simulated from parameters exported out of Unity
// (main settings, emission, bursts, lifetime modules, renderer material) and
// drawn with instanced meshes, so motion follows the live path and turns.
(function(D,T){
'use strict';
const rad=Math.PI/180,lib=globalThis.DL_SKINFX||{models:{},tex:{},ev:{}},texData=lib.tex||{};
const textures={},pending=[],loader=new T.TextureLoader();
function texture(key){
 if(key==='bat'&&!textures.bat){
  const c=document.createElement('canvas');c.width=128;c.height=72;
  const ctx=c.getContext('2d');ctx.fillStyle='white';
  for(let i=0;i<2;i++){
   ctx.fill(new Path2D('M64 64 Q58 45 47 55 Q46 37 26 45 Q23 24 0 16 Q24 6 42 4 Q44 23 58 26 L57 13 L64 20 Z'));
   ctx.translate(128,0);ctx.scale(-1,1);
  }
  textures.bat=new T.CanvasTexture(c);
 }
 if(!key)return null;
 if(textures[key])return textures[key];
 let t;
 pending.push(new Promise(res=>{t=loader.load(texData[key]||'',()=>res(),undefined,()=>res())}));
 t.colorSpace=T.SRGBColorSpace;
 t.wrapS=t.wrapT=T.ClampToEdgeWrapping;
 return textures[key]=t;
}
D.skinEffectsReady=function(){return Promise.all(pending)};
function rng(seed){let a=(seed||1)>>>0;return function(){a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function hash(seed,salt){let h=(seed^Math.imul(salt+1,0x9E3779B1))>>>0;h=Math.imul(h^h>>>15,0x85EBCA6B);h=Math.imul(h^h>>>13,0xC2B2AE35);return((h^h>>>16)>>>0)/4294967296}
const clamp=(x,a,b)=>x<a?a:x>b?b:x;

// ---- curves & gradients ----
function ev(c,t,max){
 const ts=(max?c.t2:c.t)||[],vs=(max?c.v2:c.v)||[],n=ts.length;
 if(!n)return 0;
 if(t<=ts[0])return vs[0]*c.a;
 if(t>=ts[n-1])return vs[n-1]*c.a;
 let i=0;while(i<n-2&&ts[i+1]<=t)i++;
 const dt=ts[i+1]-ts[i]||1,u=(t-ts[i])/dt,u2=u*u,u3=u2*u;
 const its=max?c.it2:c.it,ots=max?c.ot2:c.ot;
 const m0=ots[i]*dt,m1=its[i+1]*dt;
 return ((2*u3-3*u2+1)*vs[i]+(u3-2*u2+u)*m0+(-2*u3+3*u2)*vs[i+1]+(u3-u2)*m1)*c.a;
}
function birth(c,r){
 if(!c)return 0;
 switch(c.m){
  case 0:return c.a;
  case 1:return ev(c,r,false);
  case 2:{const lo=ev(c,r,false),hi=ev(c,r,true);return lo+(hi-lo)*r}
  case 3:return c.a+(c.b-c.a)*r;
 }
 return 0;
}
function over(c,t,r){
 if(!c)return 0;
 switch(c.m){
  case 0:return c.a;
  case 1:return ev(c,t,false);
  case 2:{const lo=ev(c,t,false),hi=ev(c,t,true);return lo+(hi-lo)*r}
  case 3:return c.a+(c.b-c.a)*r;
 }
 return 0;
}
function gradEval(g,t,out){
 const ct=g.ct,n=ct?ct.length:0;
 if(n){
  if(t<=ct[0]){out[0]=g.cr[0];out[1]=g.cg[0];out[2]=g.cb[0]}
  else if(t>=ct[n-1]){out[0]=g.cr[n-1];out[1]=g.cg[n-1];out[2]=g.cb[n-1]}
  else{let i=0;while(i<n-2&&ct[i+1]<=t)i++;const u=(t-ct[i])/(ct[i+1]-ct[i]||1);out[0]=g.cr[i]+(g.cr[i+1]-g.cr[i])*u;out[1]=g.cg[i]+(g.cg[i+1]-g.cg[i])*u;out[2]=g.cb[i]+(g.cb[i+1]-g.cb[i])*u}
 }else{out[0]=out[1]=out[2]=1}
 const at=g.at,m=at?at.length:0;
 if(m){
  if(t<=at[0])out[3]=g.av[0];else if(t>=at[m-1])out[3]=g.av[m-1];else{let i=0;while(i<m-2&&at[i+1]<=t)i++;const u=(t-at[i])/(at[i+1]-at[i]||1);out[3]=g.av[i]+(g.av[i+1]-g.av[i])*u}
 }else out[3]=1;
}
const g0=[0,0,0,1],g1=[0,0,0,1];
function startColor(mg,r,out){
 switch(mg.m){
  case 0:for(let i=0;i<4;i++)out[i]=mg.c0[i];break;
  case 1:gradEval(mg.g0,r,out);break;
  case 2:for(let i=0;i<4;i++)out[i]=mg.c0[i]+(mg.c1[i]-mg.c0[i])*r;break;
  case 3:gradEval(mg.g0,r,g0);gradEval(mg.g1,r,g1);for(let i=0;i<4;i++)out[i]=g0[i]+(g1[i]-g0[i])*r;break;
  default:for(let i=0;i<4;i++)out[i]=mg.c0[i]+((mg.c1||mg.c0)[i]-mg.c0[i])*r;
 }
}
function lifeColor(mg,t,r,out){
 switch(mg.m){
  case 0:for(let i=0;i<4;i++)out[i]=mg.c0[i];break;
  case 1:gradEval(mg.g0,t,out);break;
  case 2:for(let i=0;i<4;i++)out[i]=mg.c0[i]+(mg.c1[i]-mg.c0[i])*r;break;
  case 3:gradEval(mg.g0,t,g0);gradEval(mg.g1,t,g1);for(let i=0;i<4;i++)out[i]=g0[i]+(g1[i]-g0[i])*r;break;
  default:for(let i=0;i<4;i++)out[i]=mg.c0[i]+((mg.c1||mg.c0)[i]-mg.c0[i])*r;
 }
}

// ---- material classification ----
function blendOf(sh){
 if(/Additive \(Soft\)/i.test(sh))return 'soft';
 if(/Additive/i.test(sh))return 'add';
 if(/Premultiply/i.test(sh))return 'premul';
 if(/Multiply/i.test(sh))return 'mul';
 if(/Alpha Blended/i.test(sh))return 'alpha';
 return 'add';
}
function isLit(sh){return /Mobile\/Diffuse|Bumped|Cutout|Standard/i.test(sh)||!sh}
function applyBlend(mat,kind){
 if(kind==='add')mat.blending=T.AdditiveBlending;
 else if(kind==='alpha')mat.blending=T.NormalBlending;
 else if(kind==='soft'){mat.blending=T.CustomBlending;mat.blendSrc=T.OneFactor;mat.blendDst=T.OneMinusSrcColorFactor}
 else if(kind==='premul'){mat.blending=T.CustomBlending;mat.blendSrc=T.OneFactor;mat.blendDst=T.OneMinusSrcAlphaFactor}
 else if(kind==='mul'){mat.blending=T.CustomBlending;mat.blendSrc=T.ZeroFactor;mat.blendDst=T.SrcColorFactor}
}
function fadeHook(mat,sprite,atlas){
 mat.customProgramCacheKey=()=>['dlfx',sprite,atlas].join('/');
 mat.onBeforeCompile=sh=>{
  const varying='varying float vFade;varying vec2 quadUV;\n';
  sh.vertexShader='attribute float fade;'+varying+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvFade=fade;quadUV=uv;');
  sh.fragmentShader=varying+sh.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\ndiffuseColor.a*=vFade;'+(sprite?[
   'vec2 edge=abs(quadUV-.5)*2.;',
   'diffuseColor.a*=1.-smoothstep(.76,1.,max(edge.x,edge.y));',
   atlas?'diffuseColor.a*=1.-smoothstep(.66,1.,length(edge));':'',
   'if(diffuseColor.a<.004)discard;'
  ].join('\n'):''));
 };
}
function srgb(v){return v<=0.04045?v/12.92:Math.pow((v+0.055)/1.055,2.4)}
function meshGeometry(f){
 if(!f.verts||!f.idx||!f.idx.length)return null;
 const g=new T.BufferGeometry(),n=f.verts.length,pos=new Float32Array(n);
 for(let i=0;i<n;i+=3){pos[i]=f.verts[i];pos[i+1]=f.verts[i+1];pos[i+2]=-f.verts[i+2]}
 g.setAttribute('position',new T.BufferAttribute(pos,3));
 if(f.uv&&f.uv.length)g.setAttribute('uv',new T.BufferAttribute(new Float32Array(f.uv),2));
 const idx=f.idx.slice();
 for(let i=0;i<idx.length;i+=3){const s=idx[i+1];idx[i+1]=idx[i+2];idx[i+2]=s}
 g.setIndex(idx);g.computeVertexNormals();return g;
}

D.skinEffects=function(scene,id,maps,onAction){
 const src=(lib.models||{})[id]||[],events=(lib.ev||{})[id]||{};
 const systems=[],unit=new T.Object3D(),temp=new T.Vector3(),q1=new T.Quaternion(),q2=new T.Quaternion(),q3=new T.Quaternion(),col=new T.Color();
 const euler=new T.Euler(),qRotX=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),-Math.PI/2),zAxis=new T.Vector3(0,0,1),yAxis=new T.Vector3(0,1,0),xAxis=new T.Vector3(1,0,0);
 const emPos=new T.Vector3(),emQuat=new T.Quaternion(),emScale=new T.Vector3(),worldMat=new T.Matrix4();
 const camDir=new T.Vector3();
 // Textures referenced by a few prefab materials were missing from the exported project;
 // fall back to matching particle sprites from the shared library so additive quads keep their shape.
 const TEX_FALLBACK={14:{BatsVFX:'bat',StarsParticles:'star00'},18:{fire:'Fire_01'},22:{spark:'Sparkle_01',Explode:'Glow_01',Ray1:'Ray_03',Ring:'Ring_03',Ray2:'Glow_01',Sparkles:'Sparkle_01'}};
 let pendingNotes=0,pendingSplash=false,started=false,prevStatus='',prevTurn=-1,prevGround=true,prevDead=false,prevPick=false,lastTime=0,seedC=7,idCol=[1,1,1],airRise=-1;
 const off=new Set();
 function sysRand(){seedC=(seedC*1664525+1013904223)>>>0;return seedC/4294967296}
 // build systems
 for(const f of src){
  const meshMode=f.renderMode==='Mesh';
  let geo;
  if(meshMode){
   geo=meshGeometry(f);
   if(!geo&&id===8)geo=f.name==='WaterWave'?new T.RingGeometry(.32,.5,24):new T.SphereGeometry(.012,9,6);
   if(!geo)continue;
  }
  else geo=new T.PlaneGeometry(1,1);
  const max=Math.min(f.maxParticles||200,meshMode?220:420);
  geo.setAttribute('fade',new T.InstancedBufferAttribute(new Float32Array(max),1));
  const sh=id===22&&!f.shader?'Particles/Additive':f.shader||'',lit=isLit(sh),mc=f.matColor||[1,1,1,1];
  const tk=f.tex||((TEX_FALLBACK[id]||{})[f.name]);
  let mat;
  if(id===3){
   mat=new T.MeshBasicMaterial({side:T.DoubleSide});
  }else if(lit){
   mat=new T.MeshStandardMaterial({color:new T.Color(srgb(mc[0]),srgb(mc[1]),srgb(mc[2])),roughness:.9,metalness:0,side:T.DoubleSide});
   if(tk){mat.map=texture(tk);mat.alphaTest=f.cutoff||.01}else if(/Cutout/.test(sh))mat.alphaTest=f.cutoff||.5;
  }else{
   mat=new T.MeshBasicMaterial({map:tk?texture(tk):null,color:0xffffff,side:T.DoubleSide,transparent:true,depthWrite:false});
   const kind=blendOf(sh);
   // These PNGs use straight alpha. Fogging an additive black background creates luminous rectangles.
   mat.fog=false;mat.forceSinglePass=true;
   applyBlend(mat,kind==='premul'?'alpha':kind);
   if(tk==='fireTex2'){
    mat.map=mat.map.clone();mat.map.repeat.set(.476,.476);mat.map.offset.set(.012,.512);mat.map.needsUpdate=true;
   }
  }
  if(tk==='1(9)'&&mat.map){
   mat.map=mat.map.clone();mat.map.repeat.set(.247,.247);mat.map.needsUpdate=true;
  }
  if(id===12){mat.color.set('#ffffff');if(mat.emissive){mat.emissive.set('#ffffff');mat.emissiveIntensity=.32}}
  if(id===1){mat.color.set(0);mat.fog=false}
  if(id===14&&f.name==='BatsVFX')mat.color.set('#211431');
  mat.name='FX '+f.name;fadeHook(mat,!meshMode&&!lit,!!tk&&['fireTex2','fire_ball','Default-Particle','Smoke','Fire_01'].includes(tk));
  const mesh=new T.InstancedMesh(geo,mat,max);
  mesh.castShadow=mesh.receiveShadow=meshMode&&lit&&id!==3&&!tk;
  mesh.name='FX '+f.name;mesh.frustumCulled=false;mesh.count=0;mesh.visible=false;
  scene.add(mesh);
  const lp=f.lpos||[0,0,0],lr=f.lrot||[0,0,0,1],ls=f.lscale||[1,1,1];
  const trackStar=id===20&&f.name.startsWith('wheel_trail');
  const localMat=new T.Matrix4().compose(new T.Vector3(lp[0],trackStar?-.05:lp[1],-lp[2]),new T.Quaternion(lr[0],lr[1],-lr[2],lr[3]),new T.Vector3(ls[0],ls[1],ls[2]));
  const path=(f.path||f.name||'').split('/');
  systems.push({f,mesh,mat,geo,lit,meshMode,max,localMat,segs:path,
   active:!!f.active,playing:false,age:0,loopT:0,emitAcc:0,distAcc:0,lastEmit:null,posOverride:null,
   bursts:(f.bursts||[]).map(b=>({...b,done:false})),ps:[]});
 }
 // event targets
 function targets(name){return systems.filter(sys=>sys.segs.includes(name))}
 function leaf(name){return systems.filter(sys=>sys.f.name===name)}
 function blocked(sys){for(const n of sys.segs)if(off.has(n))return true;return false}
 function playSys(sys){if(blocked(sys))return;if(!sys.playing){sys.playing=true;sys.age=0;sys.loopT=0;sys.emitAcc=0;sys.distAcc=sys.extraDist=sys.extraCount=sys.fraction=0;sys.lastEmit=null;for(const b of sys.bursts)b.done=false}}
 function stopSys(sys,clear){sys.playing=false;sys.lastEmit=null;if(clear)sys.ps.length=0}
 function clearSys(sys){sys.ps.length=0}
 function refresh(){
  for(const sys of systems){
   const act=!blocked(sys);
   if(act===sys.active)continue;
   sys.active=act;
   if(!act){stopSys(sys,true);sys.ps.length=0;sys.mesh.count=0;sys.mesh.visible=false}
   else if(started&&sys.f.play&&!sys.playing)playSys(sys);
  }
 }
 function setObjectActive(obj,on){
  if(on)off.delete(obj);else off.add(obj);
  if(id===20&&obj==='trail_modle')for(const n of ['star_particle','trail_particle']){if(on)off.delete(n);else off.add(n)}
  if(id===20&&obj==='item'&&on){for(const n of ['Drink','Frenchfries','icecream'])off.add(n);off.delete('balloon_ani')}
  refresh();
 }
 const triggers={};
 for(const [evName,calls] of Object.entries(events))triggers[evName]=calls.map(c=>Array.isArray(c)?c:[c.obj,c.method,c.arg]);
 const notes=systems.find(x=>/NotesParticles/.test(x.f.name))||null;
 function emitNotes(count){
  if(!notes)return;pendingNotes=count;}
 function releaseNotes(count){playSys(notes);
  for(let i=0;i<count;i++)spawn(notes,{life:notes.f.life.a+.1,size:1.1,col:[0,0,0,1],vel:[0,1+i,0]});
 }
 function resetAll(){
  off.clear();pendingNotes=0;pendingSplash=false;airRise=-1;seedC=Math.random()*4294967296>>>0;
  for(const sys of systems){
   sys.ps.length=0;sys.mesh.count=0;sys.mesh.visible=false;
   sys.active=!!sys.f.active;sys.playing=false;sys.age=0;sys.loopT=0;sys.emitAcc=0;sys.distAcc=sys.extraDist=sys.extraCount=sys.fraction=0;sys.lastEmit=null;sys.posOverride=null;
   for(const b of sys.bursts)b.done=false;
  }
  started=false;prevStatus='';prevTurn=-1;prevGround=true;prevDead=false;prevPick=false;
 }
 function spawn(sys,opt){
  if(sys.ps.length>=(sys.cap||sys.max))return null;
  const f=sys.f,rnd=sys.rand||Math.random;
  const P={seed:(rnd()*4294967296)>>>0,age:0};
  P.life=Math.max(.005,opt&&opt.life!=null?opt.life:birth(f.life,rnd()));
  let sx,sy,sz;
  if(f.startSize3D){sx=birth(f.sizeX,rnd());sy=birth(f.sizeY,rnd());sz=birth(f.sizeZ,rnd())}
  else sx=sy=sz=birth(f.size,rnd());
  if(opt&&opt.size!=null)sx=sy=sz=opt.size;
  P.sx=sx;P.sy=sy;P.sz=sz;
  if(f.startRot3D){P.rx=birth(f.rotX,rnd());P.ry=birth(f.rotY,rnd());P.rz=birth(f.rotZ,rnd())}
  else{P.rx=0;P.ry=0;P.rz=birth(f.rotZ,rnd())}
  P.c=[0,0,0,1];
  if(opt&&opt.col)for(let i=0;i<4;i++)P.c[i]=opt.col[i];else startColor(f.startColor,rnd(),P.c);
  if(f.colorOverride){P.c[0]=idCol[0];P.c[1]=idCol[1];P.c[2]=idCol[2]}
  P.r=rnd();
  if(opt&&opt.vel){P.vx=opt.vel[0];P.vy=opt.vel[1];P.vz=opt.vel[2]}
  else{
   const sp=f.speed?birth(f.speed,rnd()):0;
   if(f.simSpace===1){temp.set(0,0,sp).applyQuaternion(emQuat);P.vx=temp.x;P.vy=temp.y;P.vz=temp.z}
   else{P.vx=0;P.vy=0;P.vz=sp}
  }
  if(f.simSpace===1){P.x=emPos.x;P.y=emPos.y;P.z=emPos.z}else{P.x=0;P.y=0;P.z=0}
  // World-space particles retain the orientation of their emitter at birth.
  if(f.simSpace===1&&(sys.meshMode||f.velMod))P.basis=emQuat.clone();
  const toss=()=>rnd()*2-1;
  if(id===1){P.noteIndex=P.vy-1;P.rz=0;temp.set(toss()*.5,toss()*.5,toss()*.5).applyQuaternion(emQuat);P.x+=temp.x;P.y+=temp.y;P.z+=temp.z}
  if(id===6){
   const a=rnd()*Math.PI*2,r=.4*Math.sqrt(rnd());P.x+=r*Math.cos(a);P.z+=r*Math.sin(a);
  }
  if(id===8){
   P.basis=new T.Quaternion();
   if(f.name==='WaterDrop'){
    P.x+=toss()*.38;P.z+=toss()*.38;P.y+=.16;
    P.vx=toss()*2.4;P.vz=toss()*2.4;P.vy=3+rnd()*4.4;P.life=.52+rnd()*.35;
   }else{P.y+=.38;P.life=.56;P.rx=-Math.PI/2}
  }
  if(id===9){
   const a=rnd()*Math.PI*2,r=(f.renderMode==='Mesh'?.52:.32)*Math.sqrt(rnd());
   P.x+=r*Math.cos(a);P.z+=r*Math.sin(a);
   if(f.speed.a){P.vx=toss()*3;P.vy=1+rnd()*3;P.vz=toss()*3}
  }
  if(id===14&&f.name==='StarsParticles'){
   // Each world-space star leaves the broom with an independent radial velocity.
   const angle=rnd()*2*Math.PI,r=1.2+2.5*rnd();
   temp.set(r*Math.cos(angle),.3+Math.abs(Math.sin(angle))*r*.66,-rnd()*.7).applyQuaternion(emQuat);
   P.vx=temp.x;P.vy=temp.y;P.vz=temp.z;
   P.rz=toss()*Math.PI;P.sx=P.sy=.26+rnd()*.42;
   P.c[3]=.32+rnd()*.4;
  }
  if(id===14&&f.name==='BatsVFX'){
   // Sphere emission, radius .4, scaled by the prefab transform.
   const y=toss(),angle=rnd()*Math.PI*2,r=Math.sqrt(1-y*y);
   temp.set(r*Math.cos(angle),y,r*Math.sin(angle)).applyQuaternion(emQuat);
   const d=.4*Math.cbrt(rnd())*emScale.x,speed=5+2*rnd();
   P.x+=d*temp.x;P.y+=d*temp.y;P.z+=d*temp.z;
   P.vx=temp.x*speed;P.vy=temp.y*speed;P.vz=temp.z*speed;
  }
  if(id===16){
   const a=rnd()*Math.PI*2,r=1+rnd()*3;
   P.vx=r*Math.cos(a);P.vz=r*Math.sin(a);P.vy=1+rnd()*4;
   P.life=.55+rnd()*.75;P.sx=P.sy=.17+rnd()*.38;
  }
  sys.ps.push(P);return P;
 }
 function applyEvent(name){
  const list=triggers[name];if(!list)return;
  for(const [obj,method,arg] of list){
   if(method==='EmmitParticle'){emitNotes(2+Math.floor(sysRand()*4));continue}
   if(method==='PlayParticles'){for(const sys of targets(obj))playSys(sys);continue}
   if(method==='StopParticles'){for(const sys of targets(obj))stopSys(sys,!!arg);continue}
   if(method==='ClearParticles'){for(const sys of targets(obj))clearSys(sys);continue}
   if(method==='SetActive'){setObjectActive(obj,!!arg);onAction?.(obj,method,arg);continue}
   if(id===11&&obj==='BaloonAllinOne_v5'&&(method==='PlayRise'||method==='StartAnimations'))airRise=lastTime;
   const L=leaf(obj);
   if(method==='Emit'&&L.length){const n=Math.max(1,arg||1);for(const sys of L)sys.queued=(sys.queued||0)+n;continue}
   if(L.length){
    if(method==='Play'){for(const sys of L)playSys(sys);continue}
    if(method==='Stop'){for(const sys of L)stopSys(sys,!!arg);continue}
    if(method==='Clear'){for(const sys of L)clearSys(sys);continue}
   }
   onAction?.(obj,method,arg);
  }
 }
function stepSystem(sys,dt,emitPos){
  const f=sys.f;
  if(sys.playing){
   const prevAge=sys.age;sys.age+=dt;
   const dur=Math.max(.05,f.duration||1);
   let t0=sys.loopT,t1=t0+dt,wrapped=false;
   if(f.loop){if(t1>=dur){t1-=dur*Math.floor(t1/dur);wrapped=true}}
   else if(sys.age>=dur){t1=dur;sys.playing=false}
   if(f.emission){
    const rt=f.rateOverTime?over(f.rateOverTime,0,.5)*.63:0;
    if(rt>0){sys.emitAcc+=rt*dt;while(sys.emitAcc>=1){sys.emitAcc-=1;spawn(sys)}}
   }
   if(f.loop&&wrapped)for(const b of sys.bursts)b.done=false;
   for(const b of sys.bursts){
    if(b.done)continue;
    if(b.probability<1&&sysRand()>b.probability){b.done=true;continue}
    if(t0<=b.time&&b.time<t1||(prevAge===0&&b.time===0)){
     b.done=true;
     const n=Math.max(0,Math.round(birth(b.count,sysRand())));
     for(let i=0;i<n;i++)spawn(sys);
    }
   }
   sys.loopT=t1;
  }
  if(f.emission&&f.rateOverDistance&&sys.playing&&emitPos){
   const rd=over(f.rateOverDistance,0,.5)*.63;
   if(rd>0){
    if(sys.lastEmit){const dx=emitPos.x-sys.lastEmit.x,dy=emitPos.y-sys.lastEmit.y,dz=emitPos.z-sys.lastEmit.z;const distance=Math.hypot(dx,dy,dz);
     // The prefab has a second emitter that accumulates the running distance each Update.
     if([6,7,9].includes(id)||id===8&&f.name==='WaterDrop'||id===17&&f.name==='RoundParticle'){
      sys.fraction+=distance;
      // Accumulate in equal travel intervals, independent of frame rate and slow motion.
      while(sys.fraction>=1/6-1e-8){
       sys.fraction-=1/6;sys.extraDist+=1/6;
       sys.extraCount+=rd*sys.extraDist;
       if(sys.extraCount>=(id===17?7:1)){
        const count=Math.min(sys.max,Math.round(sys.extraCount));
        for(let j=0;j<count;j++)spawn(sys);
        sys.extraDist=sys.extraCount=0;
       }
      }
     }
     sys.distAcc+=rd*distance;while(sys.distAcc>=1){sys.distAcc-=1;spawn(sys)}}
   }
  }
  if(emitPos&&sys.playing)sys.lastEmit={x:emitPos.x,y:emitPos.y,z:emitPos.z};
  const ps=sys.ps,grav=f.gravity?f.gravity*-9.81:0,local=f.simSpace!==1;
  for(let i=ps.length-1;i>=0;i--){
   const P=ps[i];P.age+=dt;
   if(P.age>=P.life){ps.splice(i,1);continue}
   const t=P.age/P.life,rnd=s=>hash(P.seed,s);
   if(id===1){P.vy=1+P.noteIndex+over(f.velY,t,.5)}
   if(id===14&&f.name==='StarsParticles'){
    const rate=Math.cos(t*Math.PI);
    temp.set(P.vx,P.vy,P.vz).multiplyScalar(rate-1);
    P.x+=temp.x*dt;P.y+=temp.y*dt;P.z+=temp.z*dt;
   }
   if(f.velMod&&id!==8&&id!==16&&id!==1&&f.name!=='StarsParticles'){
    const ax=over(f.velX,t,rnd(1)),ay=over(f.velY,t,rnd(2)),az=over(f.velZ,t,rnd(3));
    temp.set(ax,ay,-az);
    if(f.velSpace===1&&local)temp.applyQuaternion(q2.copy(emQuat).invert());
    else if(f.velSpace!==1&&!local)temp.applyQuaternion(P.basis||emQuat);
    P.vx+=temp.x*dt;P.vy+=temp.y*dt;P.vz+=temp.z*dt;
   }
   if(f.forceMod){
    const ax=over(f.forceX,t,rnd(4)),ay=over(f.forceY,t,rnd(5)),az=over(f.forceZ,t,rnd(6));
    temp.set(ax,ay,-az);
    if(f.forceWorld&&local)temp.applyQuaternion(q2.copy(emQuat).invert());
    else if(!f.forceWorld&&!local)temp.applyQuaternion(emQuat);
    P.vx+=temp.x*dt;P.vy+=temp.y*dt;P.vz+=temp.z*dt;
   }
   if(id===16)P.vy-=7*dt;
   if(grav){if(local){temp.set(0,grav,0).applyQuaternion(q2.copy(emQuat).invert());P.vx+=temp.x*dt;P.vy+=temp.y*dt;P.vz+=temp.z*dt}else P.vy+=grav*dt}
   if(f.noiseMod){
    const st=over(f.nStrength,t,rnd(7)),fr=f.nFreq||1;
    if(st>0){const x=P.x*fr,y=P.y*fr,z=P.z*fr,tt=P.age;
     P.vx+=Math.sin(y*1.7+tt*1.3+z*.9)*st*dt*3;P.vy+=Math.sin(z*1.9+tt*1.1+x*1.3)*st*dt*3;P.vz+=Math.sin(x*2.1+tt*1.7+y*.7)*st*dt*3}
   }
   if(f.limitMod){
    const lim=over(f.limit,t,rnd(8)),sp=Math.sqrt(P.vx*P.vx+P.vy*P.vy+P.vz*P.vz);
    if(sp>lim&&sp>1e-5){const k=Math.max(0,1-(f.dampen||0)*dt*4);if(k<1){P.vx*=k;P.vy*=k;P.vz*=k}}
   }
   P.x+=P.vx*dt;P.y+=P.vy*dt;P.z+=P.vz*dt;
   if(id!==8&&f.collisionMod&&f.planes&&f.planes.length){
    let wx=P.x,wy=P.y,wz=P.z;
    if(local){temp.set(P.x,P.y,P.z).applyMatrix4(worldMat);wx=temp.x;wy=temp.y;wz=temp.z}
    for(const pl of f.planes){
     temp.set(pl.pos[0],pl.pos[1],-pl.pos[2]).applyMatrix4(worldMat);
     q1.set(pl.nrm[0],pl.nrm[1],-pl.nrm[2]).applyQuaternion(emQuat);
     const d=(wx-temp.x)*q1.x+(wy-temp.y)*q1.y+(wz-temp.z)*q1.z;
     if(d<0){
      const bounce=over(f.cBounce,0,rnd(9)),damp=over(f.cDampen,0,rnd(10));
      const vn=P.vx*q1.x+P.vy*q1.y+P.vz*q1.z;
      if(vn<0){const j=-(1+bounce)*vn;P.vx+=q1.x*j;P.vy+=q1.y*j;P.vz+=q1.z*j;P.vx*=(1-damp);P.vy*=(1-damp);P.vz*=(1-damp)}
      const corr=-d;
      if(local){temp.set(q1.x*corr,q1.y*corr,q1.z*corr).applyQuaternion(q2.copy(emQuat).invert());P.x+=temp.x;P.y+=temp.y;P.z+=temp.z}
      else{P.x+=q1.x*corr;P.y+=q1.y*corr;P.z+=q1.z*corr}
      wx+=q1.x*corr;wy+=q1.y*corr;wz+=q1.z*corr;
     }
    }
   }
  }
 }
 function drawSystem(sys,camera){
  const f=sys.f,ps=sys.ps,mesh=sys.mesh;
  if(!ps.length){mesh.count=0;mesh.visible=false;return}
  const fattr=mesh.geometry.attributes.fade,alpha=fattr.array,unlit=!sys.lit;
  let n=0;const maxN=sys.cap||sys.max;
  for(let i=0;i<ps.length&&n<maxN;i++){
   const P=ps[i],t=P.age/P.life,rnd=s=>hash(P.seed,s);
   let sx=P.sx,sy=P.sy,sz=P.sz;
   if(f.sizeMod){
    if(f.sizeSeparate){sx*=over(f.solX,t,rnd(11));sy*=over(f.solY,t,rnd(12));sz*=over(f.solZ,t,rnd(13))}
    else{const k=over(f.solSize,t,rnd(11));sx*=k;sy*=k;sz*=k}
   }
   let rx=P.rx,ry=P.ry,rz=P.rz;
   if(f.rotMod){
    if(f.rotSeparate){rx+=over(f.rolX,t,rnd(14))*rad*P.age;ry+=over(f.rolY,t,rnd(15))*rad*P.age;rz+=over(f.rolZ,t,rnd(16))*rad*P.age}
    else rz+=over(f.rolZ,t,rnd(16))*rad*P.age;
   }
   if(f.rotSpeedMod){
    const sp=Math.sqrt(P.vx*P.vx+P.vy*P.vy+P.vz*P.vz),rg=f.rbsRange||[0,1],u=clamp((sp-rg[0])/(rg[1]-rg[0]||1),0,1);
    if(f.rotSpeedSeparate){rx+=over(f.rbsX,u,rnd(17))*rad*P.age;ry+=over(f.rbsY,u,rnd(18))*rad*P.age;rz+=over(f.rbsZ,u,rnd(19))*rad*P.age}
    else rz+=over(f.rbsZ,u,rnd(19))*rad*P.age;
   }
   let wx,wy,wz;
   if(f.simSpace===1){wx=P.x;wy=P.y;wz=P.z}
   else{temp.set(P.x,P.y,P.z).applyMatrix4(worldMat);wx=temp.x;wy=temp.y;wz=temp.z}
   let cr=P.c[0],cg=P.c[1],cb=P.c[2],ca=P.c[3];
   if(f.colorMod&&id!==16){lifeColor(f.col,t,P.r,g0);cr*=g0[0];cg*=g0[1];cb*=g0[2];ca*=g0[3]}
   const es=emScale;
   if(id===8&&f.name==='WaterDrop'&&wy<emPos.y&&P.vy<0){wy=emPos.y+.018;sy*=.18}
   if(id===7)rx=-rx;
   if(id===14&&f.name==='BatsVFX')sy*=.55+.4*Math.cos(P.age*24+P.r*6);
   if(sys.meshMode){
    if(f.align==='World'){euler.set(rx,ry,rz,'YXZ');q1.setFromEuler(euler);unit.scale.set(sx,sy,sz)}
    else{euler.set(rx,ry,rz,'YXZ');q1.setFromEuler(euler);q1.premultiply(P.basis||emQuat);unit.scale.set(sx*es.x,sy*es.y,sz*es.z)}
    unit.position.set(wx,wy,wz);unit.quaternion.copy(q1);
   }else{
    const mode=f.renderMode,mx=f.maxSize||0,mn=f.minSize||0;
    let bsx=sx,bsy=sy;if(id===20&&f.name.startsWith('wheel_trail')){bsx*=.43;bsy*=.43}if(id===13){bsx*=.66;bsy*=.66}
    // Unity's min/maxParticleSize clamp the on-screen size as a fraction of the viewport height,
    // not the world-space size, so convert the limits using the viewport height at this particle's depth.
    if(mx>0||mn>0){
     camera.getWorldDirection(camDir);
     const depth=-((wx-camera.position.x)*camDir.x+(wy-camera.position.y)*camDir.y+(wz-camera.position.z)*camDir.z);
     const vh=2*Math.tan((camera.fov||50)*Math.PI/360)*Math.max(.01,Math.abs(depth));
     const hi=mx>0?mx*vh:Infinity,lo=mn>0?mn*vh:0;
     if(hi<Infinity){bsx=Math.min(bsx,hi);bsy=Math.min(bsy,hi)}
     if(lo>0){bsx=Math.max(bsx,lo);bsy=Math.max(bsy,lo)}
    }
    if(mode==='Stretch'){
     let vx=P.vx,vy=P.vy,vz=P.vz;
     if(f.simSpace!==1){temp.set(vx,vy,vz).applyQuaternion(emQuat);vx=temp.x;vy=temp.y;vz=temp.z}
     const sp=Math.sqrt(vx*vx+vy*vy+vz*vz);
     // Unity Stretch mode: length = size * lengthScale + speed * velocityScale (Length Scale is relative to size).
     const ls=f.lengthScale!=null?f.lengthScale:2,vs=f.velocityScale||0;
     let len=bsy*ls+sp*vs;
     if(len<0)len=-len;
     if(mx>0||mn>0){camera.getWorldDirection(camDir);const depth=-((wx-camera.position.x)*camDir.x+(wy-camera.position.y)*camDir.y+(wz-camera.position.z)*camDir.z);const vh=2*Math.tan((camera.fov||50)*Math.PI/360)*Math.max(.01,Math.abs(depth));if(mx>0)len=Math.min(len,mx*vh);if(mn>0)len=Math.max(len,mn*vh)}
     temp.set(vx,vy,vz).applyQuaternion(q2.copy(camera.quaternion).invert());
     const ang=Math.atan2(-temp.x,temp.y||1e-5);
     q1.copy(camera.quaternion).multiply(q2.setFromAxisAngle(zAxis,rz)).multiply(q3.setFromAxisAngle(zAxis,ang));
     unit.position.set(wx,wy,wz);unit.quaternion.copy(q1);
     unit.scale.set(bsx*es.x,len*es.y,1);
    }else if(mode==='HorizontalBillboard'){
     q1.copy(qRotX).multiply(q2.setFromAxisAngle(yAxis,-rz));
     unit.position.set(wx,wy,wz);unit.quaternion.copy(q1);
     unit.scale.set(bsx*es.x,bsy*es.z,1);
    }else{
     q1.copy(camera.quaternion).multiply(q2.setFromAxisAngle(zAxis,rz));
     unit.position.set(wx,wy,wz);unit.quaternion.copy(q1);
     unit.scale.set(bsx*es.x,bsy*es.y,1);
    }
   }
   unit.updateMatrix();mesh.setMatrixAt(n,unit.matrix);
   if(unlit)col.setRGB(srgb(clamp(cr,0,1)),srgb(clamp(cg,0,1)),srgb(clamp(cb,0,1)));else col.setRGB(1,1,1);
   if(id===16)ca=1-t;
   if(id===14&&f.name==='StarsParticles')ca*=1-t;
   if(id===13)col.setRGB(srgb(idCol[0]),srgb(idCol[1]),srgb(idCol[2]));
   if(id===12)col.setRGB(1,1,1);
   mesh.setColorAt(n,col);alpha[n]=clamp(ca,0,1);n++;
  }
  mesh.count=n;mesh.visible=n>0;
  fattr.needsUpdate=true;mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
 }
 function update(s,head,time,camera,reset,color){
 if(!systems.length)return;
 // Both prefab emitters share a mesh. Use the recorded heading at birth,
 // so a change of level axes cannot rotate already placed dominoes.
 if(id===19){
  const a=s.visualPath,sys=systems[0],{mesh,f}=sys;
  systems[1].mesh.visible=false;
  let n=0,j=0;
  const hz=f.rateOverTime.a,step=1/hz;
  for(let k=Math.ceil(Math.max(0,time-f.life.a,a[0]?.t||0)*hz);k*step<s.t-step*.45&&n<sys.max;k++){
   const t=k*step;
   while(j+1<a.length&&a[j+1].t<=t)j++;
   const p=a[j],b=a[j+1]||s;
   if(!p||!p.ground||!b.ground||!s.trail)continue;
   const u=clamp((t-p.t)/(b.t-p.t||1),0,1);
   if(Math.hypot(b.x-p.x,b.z-p.z)>Math.max(1,2*(b.travel-p.travel)))continue;
   unit.position.set(p.x+u*(b.x-p.x),p.y+u*(b.y-p.y),-p.z-u*(b.z-p.z));
   unit.rotation.set(0,(90-p.h)*rad,0);
   unit.scale.set(f.sizeX.a,f.sizeY.a,f.sizeZ.a);
   unit.updateMatrix();mesh.setMatrixAt(n,unit.matrix);mesh.geometry.attributes.fade.setX(n++,1);
  }
  mesh.material.color.set(color);mesh.count=n;mesh.visible=n>0;mesh.instanceMatrix.needsUpdate=true;
  mesh.geometry.attributes.fade.needsUpdate=true;return;
 }
 if(reset){resetAll();lastTime=time}
 head.updateMatrixWorld();
 const status=s.status||'waiting',dead=status==='dead';
 if(!started&&status==='playing'){
  started=true;airRise=lastTime;applyEvent('OnLevelInit');applyEvent('OnHeroStarted');
  if(id===21)for(const sys of systems)if(sys.segs.includes('Ice')||sys.segs.includes('Fire'))playSys(sys);
  for(const sys of systems)if(sys.active&&sys.f.play&&!sys.playing)playSys(sys);
 }
 if(status!==prevStatus){
  if(prevStatus==='playing'&&status!=='playing')applyEvent('OnHeroStopped');
  if(dead&&!prevDead){
   for(const sys of systems)if(sys.playing)stopSys(sys,false);
   applyEvent('OnKilled');
  }
  prevStatus=status;
 }
 prevDead=dead;
 const lt=s.lastTurn??-1;
 if(lt!==prevTurn){
  const fresh=lt>=0&&time-lt<.2&&started;
  prevTurn=lt;
  if(fresh){if(id===8)pendingSplash=true;
   applyEvent('OnDirectionChanged');
   const right=(s.turnSign||1)>0;
   applyEvent(right?'OnTurnRightChanged':'OnTurnLeftChanged');
   applyEvent('OnTurnSingularChanged');
  }
 }
 const lp=s.lastPickup??-1;
 if(lp!==prevPick&&lp>=0){prevPick=lp;applyEvent('OnGetGem')}
 const g=!!s.ground;
 if(g!==prevGround&&started){
  prevGround=g;
  if(g){applyEvent('OnBackgroundTouched')}
  else{applyEvent('OnBackgroundLeaved');applyEvent('OnBackgroundLeavedUp');applyEvent('OnBackgroundLeavedDown')}
 }
 if(color!=null){
  for(const sys of systems){
   if(sys.meshMode&&[2,3,4,5,6,7,8,17,19].includes(id))sys.mat.color.set(color);
   if(sys.f.tex==='fireTex2'&&sys.mat.map){
    const tile=Math.floor(time*12)%4;
    sys.mat.map.offset.set(.012+(tile%2)*.5,.012+(1-(tile>>1))*.5);
   }
   if(sys.f.tex==='1(9)'&&sys.mat.map){
    const k=Math.floor(time*24)%16;sys.mat.map.offset.set((k%4)*.25+.0015,(3-(k>>2))*.25+.0015);
   }
  }
 }
 if(id===13&&color!=null){
  const c=new T.Color(color);c.convertLinearToSRGB();idCol=[c.r,c.g,c.b];
  for(const sys of systems)if(/LineVFX/.test(sys.f.name))sys.f.colorOverride=true;
 }
 const dt=Math.max(0,Math.min(time-lastTime,.1));lastTime=time;
 if(id===11)for(const sys of systems){
  if(sys.f.name!=='AirParticles')continue;
  sys.cap=Math.max(5,Math.min(100,Math.round(100*Math.max(0,1-(time-Math.max(0,airRise))/1))));
 }
 for(const sys of systems){
  worldMat.multiplyMatrices(head.matrixWorld,sys.localMat);
  worldMat.decompose(emPos,emQuat,emScale);
  if(sys.posOverride)emPos.copy(sys.posOverride);
  while(sys.queued>0){spawn(sys);sys.queued--}
  if(sys===notes&&pendingNotes){releaseNotes(pendingNotes);pendingNotes=0}
  if(id===8&&pendingSplash&&sys.f.name==='WaterDrop'){for(let n=0;n<9;n++)spawn(sys);pendingSplash=false}
  if(dt>0&&sys.active)stepSystem(sys,dt,emPos);
  drawSystem(sys,camera);
 }
}
function clear(){resetAll();for(const sys of systems){sys.mesh.count=0;sys.mesh.visible=false}}
function byName(name){return systems.filter(sys=>sys.f.name===name)}
return {update,clear,byName,sys:()=>systems,
 scatter(point,color){
  for(const sys of byName('SnakeDeathParticle')){
   emPos.set(point.x,point.y,point.z);emQuat.identity();
   const tint=new T.Color(color).convertLinearToSRGB();
   for(let n=0;n<7;n++)spawn(sys,{col:[tint.r,tint.g,tint.b,1]});
  }
 },
 play(name){for(const sys of byName(name))playSys(sys)},
 stop(name,clearAll){for(const sys of byName(name))stopSys(sys,clearAll)},
 setRate(name,rd){for(const sys of byName(name))sys.f.rateOverDistance={m:0,a:rd,b:rd,t:[],v:[],it:[],ot:[],t2:[],v2:[],it2:[],ot2:[]}},
 setPos(name,p){for(const sys of byName(name))sys.posOverride=p?sys.posOverride||new T.Vector3():null;if(p)for(const sys of byName(name))sys.posOverride.copy(p)},
 dispose(){
  for(const sys of systems){sys.mesh.removeFromParent();sys.mesh.dispose();if(['1(9)','fireTex2'].includes(sys.f.tex))sys.mat.map?.dispose();sys.mat.dispose();sys.geo.dispose()}
 }};
};
// Trails consume sampled positions only. Keep each strip independent across gaps.
const styles={
 10:['trail_paint',8.0,.36,1,0x141217,-.483,1],
 12:[null,1,.5,0,0xffffff,.04,1],
 20:['trail_jester',1,.3,.49,0xf5ff40,-.46,1],
 21:['trail_mage',1,4,.56,0xffffff,.15,.251],
 22:['Smoke',1,2.24,.48,0xe0d6cb,.05,.251]
};
D.skinRibbon=function(scene){
 let cap=362*12;
 const maxInk=960;
 const geo=new T.BufferGeometry();
 let pos=new T.Float32BufferAttribute(new Float32Array(cap*3),3);
 let uv=new T.Float32BufferAttribute(new Float32Array(cap*2),2);
 let rgba=new T.Float32BufferAttribute(new Float32Array(cap*4),4);
 geo.setAttribute('position',pos);geo.setAttribute('uv',uv);geo.setAttribute('color',rgba);
 function ensure(need){
  if(need<=cap)return;
  while(cap<need)cap*=2;
  const p2=new Float32Array(cap*3);p2.set(pos.array);
  const u2=new Float32Array(cap*2);u2.set(uv.array);
  const c2=new Float32Array(cap*4);c2.set(rgba.array);
  pos=new T.Float32BufferAttribute(p2,3);uv=new T.Float32BufferAttribute(u2,2);rgba=new T.Float32BufferAttribute(c2,4);
  geo.setAttribute('position',pos);geo.setAttribute('uv',uv);geo.setAttribute('color',rgba);
 }
 const mat=new T.MeshBasicMaterial({transparent:true,vertexColors:true,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2});
 const mesh=new T.Mesh(geo,mat);mesh.frustumCulled=false;mesh.visible=false;scene.add(mesh);
 const maps={};for(const [k] of Object.values(styles))if(k)maps[k]=texture(k);
 let prior,wasGround=false;
 const inkStrokes=[],tip=new T.Vector3();
 function update(s,time,id,head,reset,draw=true){
  if(reset||id!==10||s.status==='waiting'){inkStrokes.length=0;wasGround=false}
  if(id===10&&s.status==='playing'){
   const dur=styles[10][1];
   if(s.ground){
    if(!wasGround||!inkStrokes.length)inkStrokes.push({pts:[],open:true,endT:s.t});
    const st=inkStrokes[inkStrokes.length-1],pts=st.pts;
    tip.set(0,-.5,0).applyQuaternion(head.rig.quaternion).add(head.rig.position).applyQuaternion(head.quaternion).add(head.position);
    const sample={t:s.t,x:tip.x,y:s.y,z:-tip.z,travel:s.travel};
    if(pts.length&&pts.at(-1).t===s.t)pts.pop();
    pts.push(sample);st.endT=s.t;
    while(pts.length>maxInk||pts[0].t<s.t-dur)pts.shift();
   }else if(inkStrokes.length){
    inkStrokes[inkStrokes.length-1].open=false;
   }
   wasGround=!!s.ground;
   for(let k=inkStrokes.length-1;k>=0;k--){
    const st=inkStrokes[k];
    if(!st.open&&s.t-st.endT>dur||!st.pts.length)inkStrokes.splice(k,1);
   }
  }
  if(!draw)return;
  mesh.visible=false;if(!styles[id]||!s.trail)return;
  const [map,duration,width,end,color,y,alpha]=styles[id];
  if(prior!==id){
   prior=id;mesh.name=id===10?'Ink':'Ribbon '+id;mat.color.set(color);mat.map=maps[map]||null;
   mat.blending=id===20?T.AdditiveBlending:T.NormalBlending;mat.needsUpdate=true;
  }
  const paths=id===10?inkStrokes:[{pts:s.visualPath.concat([s]),open:true,endT:time}];let n=0;
  const strips=id===20?2:1;
  for(const st of paths){
   const path=st.pts;
   if(path.length<2)continue;
   const anchorT=id===10?(st.open?s.t:st.endT):time;
   const span=id===10?Math.max(1e-4,anchorT-path[0].t):duration;
   const strokeFade=id===10&&!st.open?Math.max(0,1-Math.max(0,s.t-st.endT)/duration):1;
   if(strokeFade<=0)continue;
   if(id===10){
    const m=path.length,verts=[];
    for(let i=0;i<m;i++){
     const p=path[i],p0=i>0?path[i-1]:p,p1=i<m-1?path[i+1]:p;
     let tx=p1.x-p0.x,tz=p1.z-p0.z,tl=Math.hypot(tx,tz);
     if(tl<.0001){const q=i>0?path[i-1]:path[1];tx=p.x-q.x;tz=p.z-q.z;tl=Math.hypot(tx,tz)||1}
     const u=Math.max(0,Math.min(1,(anchorT-p.t)/span));
     const hw=width*.5*(1+(end-1)*u);
     verts.push({p,u,nx:-tz/tl*hw,nz:-tx/tl*hw});
    }
    for(let i=1;i<m;i++){
     const a=verts[i-1],b=verts[i];
     if(anchorT-a.p.t>duration)continue;
     const segLen=Math.hypot(b.p.x-a.p.x,b.p.z-a.p.z);
     if(segLen<.0001||segLen>Math.max(1,2*(b.p.travel-a.p.travel)))continue;
     ensure(n+6);
     for(const [v,r] of [[a,-1],[a,1],[b,1],[a,-1],[b,1],[b,-1]]){
      pos.setXYZ(n,v.p.x+v.nx*r,v.p.y+y,-v.p.z+v.nz*r);
      uv.setXY(n,v.u,(1+r)/2);rgba.setXYZW(n++,1,1,1,alpha*strokeFade);
     }
    }
    continue;
   }
   for(let i=1;i<path.length;i++){
    const a=path[i-1],b=path[i],dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz);
    if(id===20&&(!a.ground||!b.ground))continue;
    if(anchorT-a.t>duration||len<.0001||len>Math.max(1,2*(b.travel-a.travel)))continue;
    ensure(n+strips*6);
    for(const offset of id===20?[-.36,.36]:[0]){
     for(const [v,r] of [[a,-1],[a,1],[b,1],[a,-1],[b,1],[b,-1]]){
      const u=Math.max(0,Math.min(1,(anchorT-v.t)/span));
      const w=(offset+r*width*.5*(1+(end-1)*u))/len;
      pos.setXYZ(n,v.x-dz*w,v.y+y,-v.z-dx*w);
      uv.setXY(n,id===22?.27+.46*u:u,(1+r)/2);rgba.setXYZW(n++,1,1,1,alpha*(1-u));
     }
    }
   }
  }
  geo.setDrawRange(0,n);pos.needsUpdate=uv.needsUpdate=rgba.needsUpdate=true;mesh.visible=n>0;
 }
 return {update,dispose(){mesh.removeFromParent();mat.dispose();geo.dispose()}};
};
})(DLMTP,THREE);
