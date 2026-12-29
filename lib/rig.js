// The exported pose palette is root-relative bone transform × inverse bindpose.
// Bind to identity here because the inverse bind is already in each matrix.
(function(D,T,library){
const I=new T.Matrix4(),v=new T.Vector3(),scale=new T.Vector3(),q=new T.Quaternion();
const clamp=x=>Math.max(0,Math.min(1,x));
function outBounce(t){const n=7.5625,d=2.75;if(t<1/d)return n*t*t;if(t<2/d){t-=1.5/d;return n*t*t+.75}if(t<2.5/d){t-=2.25/d;return n*t*t+.9375}t-=2.625/d;return n*t*t+.984375}
const ANIM={20:{1:'start',2:'run',5:'fall',6:'jump',7:'death',0:'start'},21:{1:'idle',2:'run',5:'fall',6:'jump',7:'death',0:'idle'},22:{0:'rest',1:'run'},23:{0:'idle',1:'move1',2:'death',3:'diamondpick',4:'afkidle',5:'falldown',6:'falldown'}};
D.rig=function(id,line,maps){
 const src=library[id];if(!src.parts)return null;
 const root=new T.Group();root.scale.z=-1;
 const bones=src.bones.map(name=>{
  const b=new T.Bone();b.name=name;b.matrixAutoUpdate=false;root.add(b);return b;
 });
 const skeleton=new T.Skeleton(bones,bones.map(()=>new T.Matrix4()));
 const skins=[];
 for(const part of src.parts){
  const g=new T.BufferGeometry(),count=part.pos.length/3;
  g.setAttribute('position',new T.Float32BufferAttribute(part.pos,3));
  g.setIndex(part.index);g.computeVertexNormals();
  if(part.uv.length)g.setAttribute('uv',new T.Float32BufferAttribute(part.uv,2));
  const rigid=part.bone.length===1;
  const idx=rigid?new Uint16Array(count*4):new Uint16Array(part.bone);
  const weights=rigid?new Float32Array(count*4):new Float32Array(part.w);
  if(rigid)for(let i=0;i<count*4;i+=4){idx[i]=part.bone[0];weights[i]=1}
  g.setAttribute('skinIndex',new T.BufferAttribute(idx,4));
  g.setAttribute('skinWeight',new T.BufferAttribute(weights,4));
  const mat=new T.MeshStandardMaterial({color:part.tex?'#ffffff':part.color||line,map:maps[part.tex]||null,
   side:T.DoubleSide,alphaTest:.1,roughness:.76});
  if(mat.map&&[20,21,22,23].includes(id)){
   mat.map=mat.map.clone();mat.map.generateMipmaps=false;mat.map.minFilter=T.LinearFilter;
   mat.map.magFilter=T.LinearFilter;mat.map.needsUpdate=true;
   if(id===21||id===22)mat.map.wrapS=mat.map.wrapT=T.ClampToEdgeWrapping;
   if(id===22&&part.name==='Skeletonl_base')mat.alphaTest=0;
   if(id===23&&part.name==='Fan'){mat.map=null;mat.color.set(0x414953)}
  }
  if(id===20&&part.name==='Jester'){
   // Each original wheel is assigned a single red swatch. Give the sidewall
   // and hub their own UVs without altering the jester's painted face.
   const wheelUV=new Float32Array(count*2);
   for(let k=1;k<=4;k++){
    const bounds=new T.Box3(),pt=new T.Vector3(),center=new T.Vector3();
    for(let j=0;j<count;j++)if(idx[4*j]===k)bounds.expandByPoint(pt.fromBufferAttribute(g.attributes.position,j));
    bounds.getCenter(center);
    for(let j=0;j<count;j++)if(idx[4*j]===k){
     pt.fromBufferAttribute(g.attributes.position,j).sub(center);
     wheelUV[2*j]=2+pt.y/.21;wheelUV[2*j+1]=pt.z/.21;
    }
   }
   g.setAttribute('wheelUV',new T.BufferAttribute(wheelUV,2));
   mat.onBeforeCompile=shader=>{
    shader.vertexShader='attribute vec2 wheelUV;varying vec2 hub;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nhub=wheelUV;');
    shader.fragmentShader='varying vec2 hub;\n'+shader.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\nif(hub.x>.5){float r=length(hub-vec2(2.,0.)); diffuseColor.rgb=mix(vec3(.96,.016,.022),vec3(.22,.009,.022),smoothstep(.72,.81,r));diffuseColor.rgb=mix(vec3(1.,.67,.045),diffuseColor.rgb,smoothstep(.28,.36,r));}');
   };
  }
  if(id===21&&part.name.endsWith('Sphere')){
   const ice=part.name==='IceSphere';
   mat.emissive.set(ice?0x72caff:0xff7120);mat.emissiveIntensity=.48;
   mat.emissiveMap=maps[ice?'frost_snowflake':'fire_ring'];
   mat.roughness=.27;
  }
  if(id===8&&skins.length===1){mat.transparent=true;mat.opacity=.38;mat.depthWrite=false}
  const mesh=new T.SkinnedMesh(g,mat);
  mesh.userData.ownMap=!!mat.map&&mat.map!==maps[part.tex];mesh.userData.line=!part.tex&&(!part.color||id===8);if(mesh.userData.line)mat.color.set(line);
  mesh.bind(skeleton,I);mesh.normalizeSkinWeights();mesh.frustumCulled=false;
  mesh.castShadow=mesh.receiveShadow=true;mesh.name=part.name;root.add(mesh);skins.push(mesh);
 }
 // Retarget the exported Christmas attachment from bind pose to Bone.011.
 if(id===23){
  const rest=new T.Matrix4().set(...src.rest.slice(108,120),0,0,0,1).invert();
  const change=new T.Matrix4(),r=new T.Quaternion(),p=new T.Vector3(),sc=new T.Vector3();
  const base=new T.Quaternion(.10,-.505,-.062,.855).normalize();
  root.userData.mount=hat=>{
   change.multiplyMatrices(bones[9].matrix,rest);
   hat.position.set(-.132,2.097,-.297).applyMatrix4(change);hat.position.z*=-1;
   change.decompose(p,r,sc);r.x*=-1;r.y*=-1;
   hat.quaternion.copy(r).multiply(base);
   // Keep the brim above the display when the robot reclines during movement.
   const lean=clamp((1-Math.abs(change.elements[5]))*1.45);
   if(lean){
    p.set(0,3.85,.05).applyMatrix4(bones[9].matrix);p.z*=-1;p.y+=.13;
    hat.position.lerp(p,lean);hat.quaternion.slerp(base,lean);
   }
  };
 }
 if(id===11){
  const part=src.parts[0],v=new T.Vector3(),tmp=new T.Vector3();
  root.userData.top=target=>{
   let max=-Infinity;
   for(let j=0;j<part.pos.length/3;j++){
    v.set(0,0,0);
    for(let k=4*j;k<4*j+4&&part.w[k]>0;k++)v.addScaledVector(tmp.fromArray(part.pos,3*j).applyMatrix4(bones[part.bone[k]].matrix),part.w[k]);
    if(v.y>max){max=v.y;target.set(v.x,v.y,-v.z)}
   }
   target.add(root.position);
  };
 }
 const face=skins.find(m=>m.name==='Face');
 if(face&&face.material.map&&!face.userData.ownMap){const t=face.material.map.clone();t.needsUpdate=true;face.material.map=t;face.userData.ownMap=true}
 const stride=bones.length*12,pose=new Float32Array(src.rest),last=new Float32Array(stride);
 let state='',change=-1,heading=null;
 const act={trackTime:0,tracks:true,fan:false,ice:true,fire:true,face:0,anim:id===20||id===21?1:0,inGame:false,
  baloon:'idle',baloonT:0,pending:null};
 root.userData.reset=()=>{if(spring)spring.time=-1;act.trackTime=0;act.tracks=true;act.fan=false;act.ice=true;act.fire=true;act.face=0;
  act.anim=id===20||id===21?1:0;act.inGame=false;act.baloon='idle';act.baloonT=0;act.pending=null;state=''};
 root.userData.onAction=(obj,method,arg)=>{
  if(id===23){
   if(method==='PlayTrackAnim')act.tracks=!!arg;
   if(method==='CheckIfInGame')act.inGame=!!arg;
   if(method==='ShowFan')act.fan=!!arg;
   if(method==='SwitchFace')act.face=({1:0,2:.75,3:.25,4:.5})[arg]||0;
   if(method==='SwitchAnimation'){act.anim=arg|0;act.face=({0:0,1:0,2:.5,3:.75,4:.75,5:.25})[act.anim]??0;if(act.anim>=5)act.fan=true;if(act.anim===2)act.fan=false}
  }
  if(id===21){
   if(obj==='IceSphere'&&method==='set_enabled')act.ice=!!arg;
   if(obj==='FireSphere'&&method==='set_enabled')act.fire=!!arg;
   if(method==='PlayAnimation')act.anim=arg|0;
   if(method==='CheckIfInGame')act.inGame=!!arg;
  }
  if(id===20){
   if(method==='PlayAnimation')act.anim=arg|0;
   if(method==='CheckIfInGame')act.inGame=!!arg;
  }
  if(id===22){
   if(method==='PlayAnimation')act.anim=arg|0;
   if(method==='CheckIfInGame')act.inGame=!!arg;
  }
  if(id===11&&obj==='BaloonAllinOne_v5'){
   if(method==='StartAnimations')act.pending='shrink';
   else if(method==='PlayRise')act.pending='grow';else if(method==='StopAnimations')act.pending='idle';
   else if(method==='PlayKill')act.pending='kill';
  }
 };
 // SpringJoint follows the moving base in world space. Carry momentum between turns.
 const spring=id===8?{pos:new T.Vector3(),velocity:new T.Vector3(),last:new T.Vector3(),bone:new T.Vector3(),offset:new T.Vector3(),time:-1}:null;
 function followJelly(s,q){
  const j=spring,base=new T.Vector3(s.x||0,s.y||0,-(s.z||0)),span=s.t-j.time;
  if(j.time<0||span<0||span>.25||s.status==='waiting'||j.last.distanceTo(base)>4){
   j.pos.copy(base);j.velocity.setScalar(0);j.bone.copy(base);
  }else if(span>0){
   const count=Math.ceil(span*120),step=span/count,target=new T.Vector3(),acc=new T.Vector3();
   for(let i=1;i<=count;i++){
    target.lerpVectors(j.last,base,i/count);
    acc.subVectors(target,j.pos).multiplyScalar(50/.1).addScaledVector(j.velocity,-.2/.1);
    acc.y+=s.gravity?.[1]??-9.81;
    j.velocity.addScaledVector(acc,step).multiplyScalar(1/(1+step));
    j.pos.addScaledVector(j.velocity,step);
    j.bone.lerp(j.pos,1-Math.exp(-15*step));
   }
  }
  j.time=s.t;j.last.copy(base);
  j.offset.subVectors(j.bone,base).clampLength(0,1.35).applyQuaternion(q.clone().invert());
  root.userData.spring=j;
 }
 function play(s,time,dt,orientation=new T.Quaternion()){
  if(spring)followJelly(s,orientation);
  const dead=s.status==='dead',live=s.status==='playing',air=live&&!s.ground;
  const deathAge=time-s.t,afterTurn=time-(s.lastTurn??-100);
  if(id===11&&act.pending){
   act.baloon=act.pending;act.baloonT=time;act.pending=null;
   if(act.baloon==='grow')act.fromSize=root.userData.inflate??1;
  }
  if(id===23&&act.anim===3&&live&&time-s.lastPickup>=1.9){act.anim=1;act.face=0}
  let clip=live?'run':'idle',phase=time,loop=true;
  if(id===23){
   clip=ANIM[23][act.anim]||'idle';
   if(act.anim===3){phase=time-s.lastPickup;loop=false}
   act.fan=air||(dead&&s.reason==='Border');
   if(air){clip='falldown';phase=time-(s.leftAt??0);loop=true}
   if(!live&&!dead&&time%8>5&&(act.anim===0||act.anim===4)){clip=time%8>6.5?'lookright':'lookleft';phase=time%1.5;loop=false}
  }
  if(id===20||id===21){
   clip=ANIM[id][act.anim]||(id===20?'start':'idle');
   if(air){phase=time-s.leftAt;loop=false}
   if(id===20&&clip==='start'){phase=time;loop=false}
   if(!live&&!dead&&!air){
    if(id===20&&time<src.clips.start.d){clip='start';phase=time;loop=false}
    else{clip='idle';phase=id===20?time-src.clips.start.d:time;loop=true}
   }
   if(live&&!air&&clip==='start')clip='run';
  }
  if(id===22){clip=ANIM[22][act.anim]||'rest';loop=true}
  if(id===11){
   const elapsed=Math.max(0,time-act.baloonT),duration=src.clips.shrink.d;
   if(act.baloon==='grow'&&elapsed<.5){
    clip='grow';phase=src.clips.grow.d*clamp(((act.fromSize-.2)/.8)+(1-act.fromSize)/.8*elapsed/.5);
    root.userData.inflate=act.fromSize+(1-act.fromSize)*elapsed/.5;
   }else if(live){
    clip='shrink';phase=Math.max(0,elapsed-(act.baloon==='grow'?.5:0));
    root.userData.inflate=1-.8*clamp(phase/duration);
   }else{clip='idle';phase=time;root.userData.inflate=1}
   loop=clip==='idle';
  }
  if(id===18)clip='rest';
  if(dead){clip=({11:'kill',20:'death',21:'death',23:'death',22:ANIM[22][act.anim]||'rest',18:'rest'})[id]||'death';phase=deathAge;loop=false}
  if(id===23&&act.fan){clip='falldown';phase=time-(s.leftAt??0);loop=true}
  const c0=src.clips[clip],c=(c0&&c0.p&&c0.p.length)?c0:null;
  const a=c?c.p:src.rest;
  if(state!==clip){
   last.set(pose);change=state&&dt>0?time:-10;state=clip;
  }
  const uBlend=clamp((time-change)/(id===20?.18:.1));
  const blend=uBlend*uBlend*(3-2*uBlend);
  const f=c?(loop?(Math.max(0,phase)/c.d)%1:clamp(phase/c.d))*(c.n-1):0;
  const l=Math.floor(f)*stride,r=Math.ceil(f)*stride,u=f%1;
  for(let k=0;k<stride;k++)pose[k]=last[k]+(a[l+k]*(1-u)+a[r+k]*u-last[k])*blend;
  const turn=Math.sin(Math.min(Math.PI,afterTurn*11))*Math.exp(-3*afterTurn)*(s.turnSign||1);
  for(let i=0;i<bones.length;i++){
   const b=bones[i],k=i*12;
   b.matrix.set(...pose.subarray(k,k+12),0,0,0,1);
   if(id===8&&b.name==='Up'){
    b.matrix.elements[12]+=spring.offset.x;
    b.matrix.elements[13]+=spring.offset.y-(dead?.55*clamp(deathAge*5):0);
    b.matrix.elements[14]-=spring.offset.z;
   }
   if(id===14&&i===0){
    const pivot=new T.Vector3().setFromMatrixPosition(b.matrix);
    b.matrix.premultiply(I.makeRotationX(-.44*turn)).setPosition(pivot);
   }
   b.matrixWorldNeedsUpdate=true;
  }
  I.identity();
  if(id===21)for(const mesh of skins){
   if(mesh.name==='IceSphere')mesh.visible=live?act.ice:true;
   if(mesh.name==='FireSphere')mesh.visible=live?act.fire:true;
  }
  if(id===23)for(const mesh of skins){
   if(mesh.name==='Fan')mesh.visible=act.fan;
   if(mesh.name==='Tracks'&&mesh.material.map){
    if(!mesh.userData.ownMap){mesh.material.map=mesh.material.map.clone();mesh.material.map.needsUpdate=true;mesh.userData.ownMap=true}
    // The left strip of Robot_Tex contains the tread. tracksAnim changes ST.w only.
    if(live&&act.tracks)act.trackTime=dt>0?act.trackTime+dt:s.t;
    mesh.material.map.offset.set(0,-.66*((act.trackTime*1.4)%1));
   }
   if(mesh.name==='Face'&&mesh.material.map)mesh.material.map.offset.y=dead?.5:(act.face||0);
  }
  root.userData.clip=clip;
  let px=0,py=0;
  if(id===11)py=.34+.17*Math.sin(time*4);
  if(id===14)py=.22+.13*Math.sin(time*4);
  if(id===10){
   const th=dead?111*Math.PI/180*outBounce(clamp(deathAge)):0;
   root.rotation.z=-th;px=.5*Math.sin(th);py=-.5+.5*Math.cos(th);
  }else root.rotation.z=0;
  root.position.set(px,py,0);
  if(id===10){
   // Brush swing runs at 70% of the original rate. Keep the exported rest tilt.
   const wave=live?Math.sin(s.t*Math.PI*2*.70/.8):0;
   root.rotation.x=wave*5*Math.PI/180;
   root.position.z=-wave*.215;
  }
 }
 root.userData.act=act;root.name='Rig';root.userData.dispose=()=>{skeleton.dispose();for(const mesh of skins)if(mesh.userData.ownMap)mesh.material.map.dispose()};
 root.animate=play;play({status:'waiting',travel:0,t:0},0,0);
 return root;
};
})(DLMTP,THREE,LINE_MOTION);

