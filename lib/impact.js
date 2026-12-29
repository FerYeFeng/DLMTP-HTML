// Remain.prefab / PlayerCubes.Play. Keep physics in Unity coordinates.
(function(D,T,C){
'use strict';
D.impact=function(scene,sim,geometry){
 const {c,roads,objects}=sim,rad=Math.PI/180;
 let world,material,acc=0;
 const pieces=[];
 function body(pos,size,rotation=[0,0,0],mass=0){
  const b=new C.Body({mass,position:new C.Vec3(...pos)});
  b.addShape(new C.Box(new C.Vec3(...size.map(n=>n*.5))));
  b.quaternion.setFromEuler(...rotation.map(n=>n*rad),'YXZ');
  world.addBody(b);return b;
 }
 function create(s){
  world=new C.World();world.gravity.set(...s.gravity);
  world.solver.iterations=6;world.allowSleep=true;
  world.defaultContactMaterial.friction=.6;
  world.defaultContactMaterial.restitution=0;
  if(c.ground==='platform')body([c.start[0],c.start[1]-1,c.start[2]],[c.platform[0],1,c.platform[1]]);
  if(c.ground==='road')for(const r of roads)
   body([r.x,r.y-.5-c.height/2,r.z],[c.width,c.height,r.length],[0,r.h,0]);
  if(c.ground==='pave')for(const a of s.tail)
   body([(a.x+a.x2)/2,a.y-.5-c.height/2,(a.z+a.z2)/2],[c.width,c.height,Math.hypot(a.x-a.x2,a.z-a.z2)+c.width],[0,a.h,0]);
  for(const n of [...c.nodes,...c.actors]){
   const a=s.state[n.id];
   if(a.active&&(a.wall||['ground','obstacle'].includes(a.collider)))
    body(a.pos,a.size,a.h==null?a.rotation:[0,a.h,0]);
  }
  for(const o of objects)if(o.type==='obstacle'&&!o.fake)
   body([o.x,o.y,o.z],o.size||[2,2,2],[0,o.rotationY??o.h,0]);
  material=new T.MeshStandardMaterial({color:s.state.env.line,roughness:1});
  for(let i=0;i<5;i++){
   const size=.5+Math.random()*.5;
   const b=body([s.x,s.y,s.z],[size,size,size],undefined,1);
   b.angularDamping=.05;b.linearDamping=0;
   const q=new T.Quaternion().random();
   b.quaternion.set(q.x,q.y,q.z,q.w);
   const e=new T.Euler().setFromQuaternion(q,'YXZ');
   const impulse=new T.Vector3(...[e.x,e.y,e.z].map(v=>(v+2*Math.PI)%(2*Math.PI))).normalize();
   b.applyImpulse(new C.Vec3(impulse.x,impulse.y,impulse.z),b.position);
   const m=new T.Mesh(geometry,material);
   m.name='Remain';m.scale.setScalar(size);m.castShadow=m.receiveShadow=true;
   scene.add(m);pieces.push({b,m});
  }
 }
 function update(dt){
  const s=sim.s;
  if(!s.contact||!s.body||s.status!=='dead')return;
  if(!world)create(s);
  acc+=Math.min(dt,.1);
  while(acc>=.02){
   world.step(.02);acc-=.02;
   // Unity Rigidbody.AddForce(Impulse) with unit mass: keep the scatter close to the hit.
   for(const {b} of pieces){
    const speed=b.velocity.length();
    if(speed>4)b.velocity.scale(4/speed,b.velocity);
   }
  }
  for(const {b,m} of pieces){
   const p=b.position,q=b.quaternion;
   m.position.set(p.x,p.y,-p.z);m.quaternion.set(-q.x,-q.y,q.z,q.w);
  }
 }
 function clear(){
  for(const {m} of pieces)scene.remove(m);
  pieces.length=0;material?.dispose();material=world=null;acc=0;
 }
 return {update,clear};
};
})(globalThis.DLMTP,globalThis.THREE,globalThis.CANNON);
