/* Original mesh data and effect samples from the provided ZIP, no Unity runtime. */
(function(D,T,A){
'use strict';
const rad=Math.PI/180;
function buffer(layer){
 if(!layer.buffer){
  const raw=atob(layer.data),bytes=new Uint8Array(raw.length);
  for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
  layer.buffer=new Float32Array(bytes.buffer);
 }
 return layer.buffer;
}
D.prefabs=function(scene,sim,geometry){
 const maps={},textures=new T.TextureLoader(),live=new Map(),spares=new Map(),unit=new T.Object3D(),loading=[];
 const texture=name=>{
  const source=A.textures[name]||A.textures['Particle.png'];
  if(!maps[name]){
   let tex;
   loading.push(new Promise((resolve,reject)=>{tex=maps[name]=textures.load(source,resolve,undefined,reject)}));
   tex.colorSpace=T.SRGBColorSpace;
  }
  return maps[name];
 };
 for(const [id,m] of Object.entries(A.models)){
  const g=geometry[id]=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(m.p,3));
  g.setIndex(m.tri);
  if(m.n.length===m.p.length)g.setAttribute('normal',new T.Float32BufferAttribute(m.n,3));
  else g.computeVertexNormals();
  g.computeBoundingSphere();
 }
 function color(id){
  return new T.Color().fromArray(A.models[id].rgb).convertSRGBToLinear();
 }
 function model(id,parent){
  const mat=new T.MeshStandardMaterial({color:color(id),roughness:1});
  const m=new T.Mesh(geometry[id],mat);
  m.name=id;m.castShadow=m.receiveShadow=true;parent.add(m);
  return m;
 }
 function decal(parent,name,w,h,tint,order){
  const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({
   color:tint,map:texture(name+'.png'),transparent:true,depthWrite:false,side:T.DoubleSide}));
  m.name=name;m.renderOrder=order;m.position.set(3,0,3);
  m.quaternion.set(-.27059805,-.65328148,.65328148,-.27059805);
  parent.add(m);return m;
 }
 function setup(g,o){
  g.name=o.id||o.type+'_'+o.index;
  g.rotation.y=-(o.rotationY||0)*rad;
  if(['gem','ttfGem','checkpointGem','crystal'].includes(o.type)){
   g.pickup=model(o.type==='crystal'?'Crystal':'Gem',g);
   if(o.type==='crystal'){
    const m=g.pickup,verts=m.geometry.attributes.position,colors=[];
    for(let i=0;i<verts.count;i++){
     const c=new T.Color('#44a0c5').lerp(new T.Color('#295478'),D.clamp(verts.getY(i)/2.4+.5));colors.push(c.r,c.g,c.b);
    }
    m.geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));m.material.vertexColors=true;
   }
  }
  if(o.type==='crown'){
   g.name='CrownCheckpoint';g.pickup=model('Crown',g);
   decal(g,'CrownOutline',2.55,2.36,0x000000,2);
   g.inside=decal(g,'CrownInside',2.49,2.30,0xffce00,3);
   g.inside.material.opacity=0;
  }
  if(o.type==='heart'||o.type==='ttfCheckpoint'){
   g.frame=model('Frame',g);g.core=model('Core',g);
   g.frame.position.y=g.core.position.y=5;g.core.material.color.set('#ff2000');
  }
  if(o.type==='pyramid'&&o.value==='stop'){
   if(o.terminal)g.rotation.y=(90-o.h)*rad;g.left=model('Left',g);g.right=model('Right',g);
   for(const [m,dir] of [[g.left,1],[g.right,-1]]){m.scale.setScalar(.6);m.rotation.y=dir*Math.PI/2}
  }
  if(o.type==='obstacle'){
   const m=model('Obstacle',g);m.scale.fromArray(o.size||[2,2,2]);
   g.rotation.y=-(o.rotationY??o.h)*rad;
  }
 }
 // Use the first two capture frames for launch only. Integrate in 60 Hz steps
 // so slow frames still test each segment against the current world geometry.
 function shards(batch,l,a,frame,pos){
  if(!batch.flight||batch.tick>frame){
   batch.tick=0;batch.flight=[];
   for(let i=0;i<l.ends[1];i+=13){
    const point=k=>new T.Vector3(a[k],a[k+1],-a[k+2]);
    const p=point(i),v=point(i+l.ends[1]).sub(p);
    batch.flight.push({p,v});
   }
  }
  while(batch.tick<frame){
   for(const {p,v} of batch.flight){
    const old=p.y;
    p.add(v);
    if(v.y<=0){
     const y=sim.shardFloor(pos[0]+p.x,pos[1]+old,-pos[2]+p.z,-v.y);
     if(Number.isFinite(y)){
      p.y=y-pos[1]+.07;
      v.y=v.y<-.025?-v.y*.32:0;
      v.x*=.61;v.z*=.61;
     }
    }
    v.y-=.00388;
   }
   // Unity compacts its particle buffer on expiry. Match surviving slots
   // in capture space, keeping each live trajectory with its own mesh.
   const n=batch.tick,prev=l.ends[n],start=l.ends[n+1],end=l.ends[n+2];
   if(end-start<start-prev){
    const remaining=new Set(batch.flight.keys()),next=[];
    for(let k=start;k<end;k+=13){
     let best=Infinity,id;
     for(const slot of remaining){
      const j=prev+13*slot;
      const d=(a[j]-a[k])**2+(a[j+1]-a[k+1])**2+(a[j+2]-a[k+2])**2;
      if(d<best){id=slot;best=d}
     }
     remaining.delete(id);next.push(batch.flight[id]);
    }
    batch.flight=next;
   }
   batch.tick++;
  }
  return batch.flight;
 }
 function emitterGroup(name,layers){
  const group=new T.Group();group.name=name==='Crown'||name==='CrownUp'?'FX_CrownAura':name+'(Clone)';
  group.effectName=name;
  group.emitters=layers.map(l=>{
    const particles=[];
    const mat=l.model?new T.MeshStandardMaterial({color:color(l.model),roughness:1,side:T.DoubleSide}):null;
    if(l.model&&l.max>1){
     const batch=new T.InstancedMesh(geometry[l.model],mat,l.max);
     batch.frustumCulled=false;batch.name=l.name;group.add(batch);return batch;
    }
    for(let i=0;i<l.max;i++){
     const obj=l.model?new T.Mesh(geometry[l.model],mat):new T.Sprite(new T.SpriteMaterial({
      map:texture(l.map),blending:l.add?T.AdditiveBlending:T.NormalBlending,transparent:true,depthWrite:false
     }));
     obj.name=l.name;obj.visible=false;group.add(obj);particles.push(obj);
    }
    return particles;
  });
  return group;
 }
 function release(group){
  for(const material of new Set(group.children.map(child=>child.material)))material.dispose();
  for(const child of group.children)if(child.isInstancedMesh)child.dispose();
 }
 function recycle(group){
  const key=group.effectName;
  if(spares.has(key)){release(group);return}
  group.activeFrame=false;group.particleCount=0;
  for(const child of group.children){
   if(child.isInstancedMesh){child.count=0;child.flight=null;child.tick=0}
   else child.visible=false;
  }
  spares.set(key,group);
 }
 // Reserve one inactive set per effect used by this level before the first pickup.
 function reserve(name){
  const layers=A.effects[name];
  if(!layers)return;
  for(const layer of layers)buffer(layer);
  spares.set(name,emitterGroup(name,layers));
 }
 if(sim.c.quality>0){
  reserve('Dust');
  if(sim.objects.some(o=>['gem','ttfGem','checkpointGem'].includes(o.type)))reserve('GetGem');
  if(sim.objects.some(o=>o.type==='crystal'))reserve('FX_GetCrystal');
 }
 if(sim.objects.some(o=>o.type==='crown')){reserve('Crown');reserve('CrownUp')}
 function effect(name,key,age,pos,yaw=0){
  const layers=A.effects[name],frame=Math.floor(age*60+1e-6);
  if(!layers||frame<0||!layers.some(l=>frame+1<l.ends.length))return;
  let group=live.get(key);
  if(!group){
   group=spares.get(name)||emitterGroup(name,layers);spares.delete(name);
   scene.add(group);live.set(key,group);
  }
  group.activeFrame=true;
  group.position.set(pos[0],pos[1],-pos[2]);group.rotation.y=-yaw*rad;
  group.particleCount=0;
  layers.forEach((l,j)=>{
   const a=buffer(l),from=l.ends[frame]??0,to=l.ends[frame+1]??0;
   const batch=group.emitters[j];if(batch.isInstancedMesh){const flight=to>from&&l.name.startsWith('GetGem')?shards(batch,l,a,frame,pos):null;
    batch.count=0;for(let k=from;k<to;k+=13){if(flight)unit.position.copy(flight[batch.count].p);else unit.position.set(a[k],a[k+1],-a[k+2]);unit.scale.set(a[k+3],a[k+4],a[k+5]);unit.rotation.set(-a[k+6]*rad,-a[k+7]*rad,a[k+8]*rad,"YXZ");unit.updateMatrix();batch.setMatrixAt(batch.count++,unit.matrix)}batch.instanceMatrix.needsUpdate=true;group.particleCount+=batch.count;return}
   batch.forEach((m,i)=>{
    const k=from+i*13;
    m.visible=k<to;
    if(!m.visible)return;
    group.particleCount++;
    m.position.set(a[k],a[k+1],-a[k+2]);m.scale.set(a[k+3],a[k+4],a[k+5]);
    if(l.model){
     if(name==='FX_GetCrystal'&&j===0){
      m.material.transparent=true;m.material.depthWrite=false;m.material.opacity=a[k+12]/255*.18;
      m.material.color.setRGB(a[k+9]/255,a[k+10]/255,a[k+11]/255);
     }
     unit.rotation.set(-a[k+6]*rad,-a[k+7]*rad,a[k+8]*rad,'YXZ');
     m.quaternion.copy(unit.quaternion);
    }else{
     m.material.rotation=-a[k+8]*rad;
     m.material.color.setRGB(a[k+9]/255,a[k+10]/255,a[k+11]/255,T.SRGBColorSpace);
     m.material.opacity=a[k+12]/255;
    }
   });
  });
 }
 function update(g,o,s,spin,clock){
  const got=s.used[o.index],when=s.hitTimes[o.index],age=clock-when;
  g.visible=true;
  if(g.pickup){
   g.pickup.visible=!got;
   g.pickup.rotation.y=-(o.type==='ttfGem'?60:40)*rad*spin;
   if(o.type==='crown'){
    const up=s.rising[o.index],rise=up!==undefined;
    const u=D.clamp((rise?clock-up:age-.625)/.3125);
    const fade=Math.sin(u*Math.PI/2);
    g.inside.material.opacity=got?(rise?1-fade:fade):0;
    if(got)effect(rise?'CrownUp':'Crown','crown-'+o.index,rise?clock-up:age,[o.x,o.y,o.z],o.rotationY);
   }else if(got&&sim.c.quality>0){
    effect(o.type==='crystal'?'FX_GetCrystal':'GetGem','gem-'+o.index,age,[o.x,o.y,o.z]);
   }
  }else if(g.frame){
   g.frame.rotation.y=18*rad*spin;g.core.rotation.y=-60*rad*spin;
  }else if(g.left){
   const d=1.8*(s.state.env.door||0);g.left.position.z=-d;g.right.position.z=d;
  }else if(got&&o.type==='percentage')g.visible=false;
 }
 function prune(force=false){
  for(const [key,g] of live){
   if(!force&&g.activeFrame){g.activeFrame=false;continue}
   scene.remove(g);live.delete(key);recycle(g);
  }
 }
 Object.keys(A.textures).forEach(texture);
 return {setup,update,live,effect,prune,ready:Promise.all(loading),dispose(){
  prune(true);
  for(const group of spares.values())release(group);
  spares.clear();Object.values(maps).forEach(t=>t.dispose());
 }};
};
})(globalThis.DLMTP,globalThis.THREE,globalThis.DLMTP_ASSETS);


