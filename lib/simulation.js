(function(D){
'use strict';
const {copy,vec,clamp,mix,ease,seam,sampleKeys,sphereBox}=D;
const EPS=1e-8;
class Simulation {
 constructor(input,listener=()=>{}){
  Object.assign(this,D.compile(input));this.listener=listener;this.reset();
 }
 emit(name,detail={}){
  if(name==='gem'||name==='checkpoint')this.s.lastPickup=this.s.t;
  if(name==='leave')this.s.leftAt=this.s.t;
  if(name==='land')this.s.landAt=this.s.t;
  if(!this.silent)this.listener(name,detail,this);
  const list=this.c.hooks[name];
  if(!list||this.running?.has(name))return;
  this.running??=new Set();this.running.add(name);
  try{for(const action of list)this.fire(action)}finally{this.running.delete(name)}
 }
 // A missed marker must never disable subsequent markers.
 hitGuide(){
  const s=this.s,g=s.guide;
  if(!g.enabled||s.ending||!s.allowTurn)return;
  for(const [i,p] of this.guides.entries()){
   if(p.canBeTriggered===false||g.hits[i]!=null||Math.abs(s.t-p.t)>=(p.triggerTimeOffset??this.c.guide.triggerTimeOffset??.25))continue;
   const [x,y,z]=p.pos,r=p.triggerDistance??this.c.guide.triggerDistance??1;
   if((x-s.x)**2+(y-s.y)**2+(z-s.z)**2<=r*r+EPS)g.hits[i]=s.t;
  }
 }
 clickTriggers(){
  const s=this.s;
  for(const o of this.objects)if(o.invokeOnClick&&!o.fake&&!s.used[o.index]&&s.status==='playing'&&
   sphereBox(o.x,o.y,o.z,o.rotationY??o.h,o.size||[this.c.width,3,.18],s,this.c.head)){
   s.used[o.index]=true;s.hitTimes[o.index]=s.t;this.fire(o);
  }
 }
 reset(){
  const c=this.c,[x,y,z]=c.start;
  const state={env:copy(c.env),post:copy(c.post),camera:copy(c.camera)};
  for(const a of [...c.nodes,...c.actors])state[a.id]={pos:[0,0,0],rotation:[0,0,0],size:[1,1,1],active:true,color:'#ffffff',...copy(a)};
  for(const actor of c.actors){
   const a=state[actor.id];a.h=a.heading??c.directions[0];a.speed??=c.speed;a.dirs=a.directions||c.directions;a.moving??=true;a.tail=[a.pos.slice()];
  }
  this.s={t:0,status:'waiting',auto:false,x,y,z,h:c.directions[0],dir:c.directions,speed:c.speed,v:[0,0,0],gravity:c.gravity,ground:true,
   blocks:0,crowns:0,crystals:0,count:0,turnIndex:0,eventIndex:0,used:{},hitTimes:{},rising:{},awards:[],state,tw:[],anims:[],tail:[],body:true,trail:true,allowTurn:c.allowTurn,vars:{},
   visualPath:[],travel:0,ending:false,guide:{hits:{},enabled:!!c.guide},timeScale:c.timeScale,pending:[],physics:0,anchor:[x,y,z],dust:[]};
  this.cp=null;this.cpUsed=false;this.markTail();this.updateTracks();
  for(const o of this.objects)if(o.invokeOnAwake){this.s.used[o.index]=true;this.fire(o)}
  this.emit('awake');return this;
 }
 start(auto=false){
  const s=this.s;if(s.status!=='waiting')return;
  s.auto=auto;s.status='playing';
  if(s.resume){
   if(s.lastCrown!=null)s.rising[s.lastCrown]=s.t;
   s.resume=false;this.emit('continue');return;
  }
  this.emit('start');this.tickEvents();this.updateTracks();this.detect();
 }
 markTail(angle=0,who=this.s){
  const s=who,[dx,dz]=vec(s.h),offset=s.tail.at(-1)&&!s.tail.at(-1).closed?seam(angle):.5;
  const last=s.tail.at(-1);
  if(last&&!last.closed){last.x2+=vec(last.h)[0]*offset;last.z2+=vec(last.h)[1]*offset;last.endOverlap=offset;last.closed=true}
  if(!s.ground||!s.trail)return;
  s.tail.push({startOverlap:Math.abs(offset),x:s.x-Math.abs(offset)*dx,y:s.y,z:s.z-Math.abs(offset)*dz,x2:s.x,z2:s.z,h:s.h});
  if(s.tail.length>this.c.pool)s.tail.shift();
 }
 turnTo(h){
  if(this.s.ending||this.s.status!=='playing')return;
  const s=this.s,old=s.h;s.h=h;this.markTail(h-old);s.count++;s.lastTurn=s.t;s.turnSign=Math.sign(Math.sin((h-old)*Math.PI/180))||1;
  for(const a of this.c.actors)if(a.sync)this.actor({target:a.id,turn:true});
  this.hitGuide();this.clickTriggers();this.emit('turn',{heading:h});
 }
 tap(){
  const s=this.s,c=this.c;
  if(s.status==='waiting'){this.start(false);return}
  if(s.status!=='playing'||s.auto||!s.ground||!s.allowTurn)return;
  // Manual turns only change heading. Never resample the authored path.
  this.turnTo(s.h===s.dir[0]?s.dir[1]:s.dir[0]);
 }
 actor(o){
  const a=this.s.state[o.target];if(!a)return;
  if(o.speed!=null)a.speed=o.speed;
  if(o.moving!=null)a.moving=o.moving;
  if(o.directions)a.dirs=o.directions;
  if(o.to||o.toPlayer){a.pos=o.toPlayer?[this.s.x,this.s.y,this.s.z].map((v,i)=>v+(o.offset?.[i]||0)):o.to.slice();a.tail=[a.pos.slice()]}
  if(o.turn||o.heading!=null){a.h=o.heading??(a.h===a.dirs[0]?a.dirs[1]:a.dirs[0]);a.tail.push(a.pos.slice());if(a.tail.length>this.c.pool)a.tail.shift()}
 }
 tween(target,values,duration=0,curve='sine'){
  const s=this.s,a=s.state[target];if(!a)throw Error('缺少目标 '+target);
  for(const [k,b] of Object.entries(values)){
   s.tw=s.tw.filter(q=>q.target!==target||q.k!==k);
   if(!duration||a[k]===undefined||typeof b==='boolean'||['fogMode','ambientMode','skybox'].includes(k))a[k]=copy(b);
   else s.tw.push({target,k,a:copy(a[k]),b,t:s.t,duration,curve});
  }
 }
 updateTracks(){
  const s=this.s;
  for(const tr of this.c.tracks){const t=s.t-(tr.start||0);if(t>=0&&(tr.end==null||s.t<tr.end))Object.assign(s.state[tr.target],sampleKeys(tr.keys,t,tr.loop))}
  for(const a of s.anims)Object.assign(s.state[a.target],sampleKeys(this.c.animations[a.clip],(s.t-a.t)*a.speed,a.loop));
  s.tw=s.tw.filter(q=>{const u=clamp((s.t-q.t)/q.duration);s.state[q.target][q.k]=mix(q.a,q.b,ease(u,q.curve));return u<1});
  if(s.state.camera.shakeEnd<=s.t)s.state.camera.shake=0;
  if(!this.c.pyramid&&s.finishAt!=null&&s.t>=s.finishAt)this.end(true);
 }
 fire(o){
  const s=this.s,st=s.state,v=o.value,d=o.duration??0,target=o.target;
  const tw=(id,b)=>this.tween(id,b,d,o.ease);
  switch(o.type){
   case 'gem':case 'ttfGem':case 'checkpointGem':if(o.fake)return;s.blocks=o.type==='gem'?Math.min(10,s.blocks+1):s.blocks+1;this.emit('gem',o);break;
   case 'crystal':s.crystals++;this.emit('gem',o);break;
   case 'crown':case 'heart':case 'ttfCheckpoint':
    if(o.type==='crown'){s.crowns++;s.lastCrown=o.index}
    this.cp={state:copy(s),data:o};this.cpUsed=false;this.emit('checkpoint',o);break;
   case 'water':case 'border':if(!this.c.noDeath)this.end(false,o.type==='water'?'Drowned':'Border',o.noRevive);break;
   case 'timeScale':s.timeScale=v;break;
   case 'guide':s.guide.enabled=!!v;break;
   case 'skybox':st.env.skybox=v??null;break;
   case 'environment':tw('env',v);break;
   case 'kill':case 'obstacle':
    if(!this.c.noDeath)this.end(false,o.reason||'Hit',o.noRevive,o.type==='obstacle');
    break;
   case 'jump':s.v[1]+=(o.power??500)/100;if(s.ground)this.emit('leave');s.ground=false;this.markTail();this.emit('jump',o);break;
   case 'speed':if(target)this.actor({...o,speed:v});else s.speed=v;break;
   case 'gravity':s.gravity=v;break;
   case 'direction':if(!s.ending)s.dir=v;break;
   case 'teleport':[s.x,s.y,s.z]=o.to;s.anchor=o.to.slice();s.v=[0,0,0];if(!s.ending)s.h=o.heading??s.h;this.markTail();break;
   case 'turn':break;
   case 'shake':st.camera.shake=o.power??.4;st.camera.shakeEnd=s.t+(o.duration??.35);break;
   case 'camera':
    if(v.follow===false)st.camera.anchor=[s.x,s.y,s.z];
    if(v.background!=null){delete st.env.spriteBackground;tw('env',{background:v.background})}
    tw('camera',v);break;
   case 'fog':{
    const f=typeof v==='string'||Array.isArray(v)?{fog:v}:{...v};
    if(f.mode){f.fogMode=f.mode;delete f.mode}
    if(f.color!=null){f.fog=f.color;delete f.color}
    if(f.enabled!=null){f.fogEnabled=f.enabled;delete f.enabled}
    if(f.fog!==undefined&&f.background===undefined&&(o.syncBackground??this.c.syncFogBackground??true))f.background=f.fog;
    if(f.background!=null)delete st.env.spriteBackground;
    this.tween('env',f,d,o.ease||'linear');break;
   }
   case 'spriteBackground':st.env.spriteBackground=o.src;break;
   case 'background':delete st.env.spriteBackground;tw('env',{background:v});break;
   case 'light':tw('env',typeof v==='string'?{light:v}:v);break;
   case 'ambient':{
    if(typeof v==='object'&&!Array.isArray(v)){
     const {mode='Trilight',...rest}=v;tw('env',{ambientMode:mode,...rest});
    }else tw('env',{ambientMode:'Color',ambient:v});
    break;
   }
   case 'material':case 'image':tw(target,typeof v==='string'?{color:v}:v);break;
   case 'active':st[target].active=!!v;break;
   case 'post':tw('post',v);break;
   case 'fade':this.tween('env',{volume:v??0},o.duration??4,'linear');break;
   case 'animation':s.anims=s.anims.filter(a=>a.target!==target);s.anims.push({target,t:s.t,clip:o.clip,speed:o.speed??1,loop:!!o.loop});break;
   case 'actor':this.actor(o);break;
   case 'achievement':if(!s.awards.includes(o.key))s.awards.push(o.key);break;
   case 'henshin':
    if(s.form)st[s.form].active=false;
    s.form=target||null;s.body=o.body??!target;s.trail=o.tail??true;s.offset=o.offset||[0,0,0];
    if(target)st[target].active=true;
    this.markTail();break;
   case 'pyramid':
    if(['open','final','waiting','stop'].includes(v)){
     s.ending=true;s.allowTurn=false;
    }
    if(v==='open'&&this.c.pyramid){const p=this.sample(s.t);if(!s.ground||Math.hypot(p.x-s.x,p.z-s.z)>5){this.end(false,'Border');break}s.h=p.h;s.allowTurn=false}if(v==='open'){this.tween('env',{door:1},o.duration??2,'linear');if(this.c.pyramid)this.tween('camera',{pitch:32,distance:37,yaw:s.h-20,offset:[0,9,0]},1.75,'sine')}
    if(v==='final'){s.allowTurn=false;st.camera.anchor=s.anchor.slice();st.camera.follow=false;if(o.heading!=null&&s.h!==o.heading){const old=s.h;s.h=o.heading;this.markTail(s.h-old)}}
    if(v==='waiting')s.finishAt=s.t+(o.duration??4);
    if(v==='stop')this.end(true);break;
   case 'finish':this.end(true);break;
   case 'event':Object.assign(s.vars,o.set||{});break;
  }
  if(o.type==='turn'||o.turn&&o.type!=='actor')this.turnTo(s.h===s.dir[0]?s.dir[1]:s.dir[0]);
  if(o.onFinished){
   if(d>0)s.pending.push({at:s.t+d,actions:o.onFinished});
   else for(const action of o.onFinished)this.fire(action);
  }
  for(const action of o.actions||[])this.fire(action);
  this.emit('trigger',o);
 }
 tickEvents(){
  const s=this.s;
  const due=s.pending.filter(q=>q.at<=s.t+EPS);
  if(due.length){
   s.pending=s.pending.filter(q=>q.at>s.t+EPS);
   for(const q of due)for(const action of q.actions)this.fire(action);
  }
  while(s.eventIndex<this.c.events.length&&this.c.events[s.eventIndex].t<=s.t+EPS&&s.status==='playing')this.fire(this.c.events[s.eventIndex++]);
 }
 detect(){
  const s=this.s,c=this.c;
  for(const o of this.objects){
   if(s.status!=='playing'||o.invokeOnClick||s.used[o.index]||o.fake)continue;
   const dx=o.x-s.x,dz=o.z-s.z,dy=o.y-s.y;
   const checkpoint=['crown','heart','ttfCheckpoint'].includes(o.type);
   const gem=['gem','ttfGem','checkpointGem','crystal'].includes(o.type);
   if(gem){
    if(Math.hypot(Math.max(0,Math.abs(dx)-c.head[0]/2),Math.max(0,Math.abs(dy)-c.head[1]/2),Math.max(0,Math.abs(dz)-c.head[2]/2))>(o.radius??(o.type==='crystal'?.7:.75)))continue;
   }else if(checkpoint){
    if(!sphereBox(o.x,o.y,o.z,(o.rotationY||0)-45,o.size||[1,5,10],s,c.head))continue;
   }else{
    if(!sphereBox(o.x,o.y,o.z,o.rotationY??o.h,o.size||(o.type==='obstacle'?[2,2,2]:[c.width,3,.18]),s,c.head))continue;
    if(o.t!=null&&!o.pos&&o.type!=='obstacle'&&s.t<o.t-EPS)continue;
   }
   s.used[o.index]=true;s.hitTimes[o.index]=s.t;this.fire(o);
  }
  for(const n of [...c.nodes,...c.actors]){
   const a=s.state[n.id],kind=a.wall?'obstacle':a.collider;
   if(!a.active||c.noDeath||!['kill','water','border','obstacle'].includes(kind))continue;
   if(sphereBox(...a.pos,a.h??a.rotation[1],a.size,s,c.head))
    this.end(false,a.reason??(kind==='obstacle'?'Hit':kind==='border'?'Border':'Drowned'),a.noRevive,kind==='obstacle');
  }
  if(!c.noDeath){
   const b=c.bounds;
   if(c.waterY!=null&&s.y-c.head[1]/2<=c.waterY)this.end(false,'Drowned',c.waterNoRevive);
   if(b&&[s.x,s.y,s.z].some((x,i)=>x<b.min[i]||x>b.max[i]))this.end(false,'Border',b.noRevive);
  }
 }
 floor(){
  const s=this.s,c=this.c;
  if(c.ground==='pave')return c.start[1];
  if(c.ground==='platform'&&Math.abs(s.x-c.start[0])<=c.platform[0]/2+.5&&Math.abs(s.z-c.start[2])<=c.platform[1]/2+.5)return c.start[1];
  let best=-Infinity;
  const [dx,dz]=vec(s.h);
  if(c.ground==='road')for(const p of this.roads){
   if(p.y>s.y+.125||Math.abs(s.x-p.x)+Math.abs(s.z-p.z)>p.length+c.width+2)continue;
   for(const u of [-.5,.5])for(const v of [-.5,.5]){
    const x=s.x-p.x+u*dx+v*dz,z=s.z-p.z+u*dz-v*dx;
    if(Math.abs(x*p.dx+z*p.dz)<=p.length/2+EPS&&Math.abs(x*p.dz-z*p.dx)<=c.width/2+EPS)best=Math.max(best,p.y);
   }
  }
  for(const n of c.nodes)if(n.collider==='ground'){
   const a=s.state[n.id],y=a.pos[1]+a.size[1]/2+.5;
   if(a.active&&y<=s.y+.125&&sphereBox(...a.pos,a.rotation[1],a.size,{...s,y:a.pos[1]},[1,1,1]))best=Math.max(best,y);
  }
  return best;
 }
 advance(seconds){
  const s=this.s,c=this.c;
  if(!Number.isFinite(seconds)||seconds<0)throw Error('无效时间');
  const goal=Math.min(s.t+seconds,c.duration);
  while(s.status==='playing'&&s.t<goal-EPS){
   let t=Math.min(goal,s.t+1/120/(Math.max(1,s.speed/25)));
   const p=this.sample(s.t+EPS);
   for(const cut of [this.path[p.i].b,c.events[s.eventIndex]?.t])if(cut>s.t+EPS&&cut<t)t=cut;
   const dt=t-s.t,[dx,dz]=vec(s.h);s.t=t;s.travel+=s.speed*dt;
   s.x+=dx*s.speed*dt;s.z+=dz*s.speed*dt;
   // Semi-implicit integration at the ZIP's fixed 20 ms physics interval.
   s.physics+=dt;
   while(s.physics>=.02-EPS){
    for(let i=0;i<3;i++){
     const k=['x','y','z'][i];s.v[i]+=s.gravity[i]*.02;s[k]+=s.v[i]*.02;
    }
    s.physics-=.02;
   }
   const floor=this.floor(),ground=s.y<=floor+EPS&&s.v[1]<=0;
   if(ground){s.y=floor;s.lastFloor=floor;s.v[1]=0}
   const tail=s.tail.at(-1);
   if(s.ground&&tail&&!tail.closed){tail.x2=s.x;tail.z2=s.z}
   if(ground!==s.ground){
    s.ground=ground;this.markTail();this.emit(ground?'land':'leave');
    if(ground){s.dust.push({t:s.t,pos:[s.x,s.y-.3,s.z]});if(s.dust.length>10)s.dust.shift()}
   }
   const k=s.state.camera;
   if(k.follow&&(ground||s.y>=s.lastFloor-.05||s.y>=c.start[1]&&s.lastFloor==null)){
    const cx=s.x-s.anchor[0],cz=s.z-s.anchor[2];
    if(k.smooth===true){
     const right=(cx-cz)*.5*1.2*dt,forward=(cx+cz)*.5*6*dt;
     s.anchor[0]+=right+forward;s.anchor[1]+=(s.y-s.anchor[1])*3*dt;s.anchor[2]+=forward-right;
    }else{
     const u=typeof k.smooth==='number'&&k.smooth>0?1-Math.exp(-dt/k.smooth):1;
     s.anchor[0]+=cx*u;s.anchor[1]+=(s.y-s.anchor[1])*u;s.anchor[2]+=cz*u;
    }
   }
   if(!s.ending&&s.auto&&s.turnIndex<c.turns.length&&t+EPS>=c.turns[s.turnIndex]){
    const q=this.sample(c.turns[s.turnIndex++]);if(!this.path[q.i].force)this.turnTo(q.h);
   }
   for(const a of c.actors){
    const f=s.state[a.id];if(!f.moving||!f.active)continue;
    const [vx,vz]=vec(f.h);f.pos[0]+=vx*f.speed*dt;f.pos[2]+=vz*f.speed*dt;
   }
   this.tickEvents();this.updateTracks();
   for(const n of c.nodes)if(n.followPlayer){
    const a=s.state[n.id],off=n.offset||[0,0,0];
    a.pos=[s.x+off[0],n.keepOriginY?a.pos[1]:s.y+off[1],s.z+off[2]];
   }
   this.detect();
   // Read-only motion samples for particle origins and articulated bodies.
   const prev=s.visualPath.at(-1);
   if(!prev||t-prev.t>=1/60-EPS||s.h!==prev.h||prev.ground!==s.ground){
    s.visualPath.push({t,x:s.x,y:s.y,z:s.z,h:s.h,travel:s.travel,ground:s.ground});
    if(s.visualPath.length>360)s.visualPath.shift();
   }
   if(c.waterY==null&&c.fallDepth!==false&&s.y<(s.lastFloor??c.start[1])-(c.fallDepth??4)&&!c.noDeath)this.end(false,'Drowned');
   if(t>=c.duration-EPS)this.end(true);
  }
  return s;
 }
 end(win=false,reason='Hit',noRevive=false,contact=false){
  const s=this.s;if(s.status!=='playing')return;
  s.contact=contact&&reason==='Hit';s.allowTurn=false;
  s.status=win?'completed':'dead';s.reason=win?'Completed':reason;if(noRevive)this.cp=null;
  this.emit('over',{win,reason:s.reason});
 }
 revive(){
  if(!this.cp||this.s.status!=='dead')return false;
  const {state,data}=this.cp,s=this.s=copy(state);
  if(data.type==='crown')s.crowns=Math.max(0,s.crowns-1);
  this.cpUsed=true;s.blocks=0;s.visualPath=[];s.tail=[];s.dust=[];s.v=[0,0,0];s.ground=true;
  [s.x,s.y,s.z]=data.revive??[data.x,data.y,data.z];
  s.anchor=[s.x,s.y,s.z];s.h=data.reviveHeading??data.h;
  s.state.camera.shake=0;
  for(const o of this.objects)if(['gem','crystal','ttfGem','checkpointGem'].includes(o.type)){
   if(!this.objects.some(q=>q.type==='heart'&&s.hitTimes[q.index]>s.hitTimes[o.index])){
    delete s.used[o.index];delete s.hitTimes[o.index];
   }
  }
  if(s.lastCrown!=null)s.hitTimes[s.lastCrown]=s.t-2;
  s.status='waiting';s.resume=true;this.markTail();
  if(data.restore)for(const [k,v] of Object.entries(data.restore))Object.assign(s.state[k],v);
  for(const action of data.onRevive||[])this.fire(action);
  this.emit('revive',data);return true;
 }
 seek(t){
  this.silent=true;
  try{this.reset();this.start(true);this.advance(Math.max(0,t))}finally{this.silent=false}
  this.emit('seek');return this.s;
 }
}
D.Simulation=Simulation;
})(typeof module!=='undefined'?require('./core.js'):globalThis.DLMTP);


