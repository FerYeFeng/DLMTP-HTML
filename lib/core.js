/* DLMTP · deterministic world simulator. Coordinates and Euler angles use Unity conventions. */
(function(root){
'use strict';
const copy=x=>JSON.parse(JSON.stringify(x)), rad=Math.PI/180;
const vec=h=>[Math.sin(rad*h),Math.cos(rad*h)], clamp=x=>Math.min(1,Math.max(0,x));
const approach=(a,b,u)=>a+(b-a)*u;
const ease=(u,k)=>k==='step'?+(u>=1):k==='sine'?(1-Math.cos(Math.PI*u))/2:k==='out'?1-(1-u)**2:k==='in'?u*u:u;
function mix(a,b,u){
 if(Array.isArray(a)&&typeof b==='string'&&/^#[0-9a-f]{6}$/i.test(b))b=[1,3,5].map(i=>parseInt(b.slice(i,i+2),16)/255);
 if(typeof a==='string'&&Array.isArray(b)&&/^#[0-9a-f]{6}$/i.test(a))a=[1,3,5].map(i=>parseInt(a.slice(i,i+2),16)/255);
 if(Array.isArray(b))return b.map((v,i)=>mix(a?.[i]??v,v,u));
 if(typeof b==='number')return approach(a??b,b,u);
 if(/^#[0-9a-f]{6}$/i.test(b)&&/^#[0-9a-f]{6}$/i.test(a))return '#'+[1,3,5].map(i=>Math.round(approach(parseInt(a.slice(i,i+2),16),parseInt(b.slice(i,i+2),16),u)).toString(16).padStart(2,'0')).join('');
 return u<1?a:b;
}
const defaults={
 title:'测试场景',author:'筱夕Sushi',music:'assets/LevelDefault.mp3',duration:133.905873,volume:1,delay:0,timeScale:1,
 speed:14,gravity:[0,-9.3,0],start:[0,0,0],head:[.3,1,.3],directions:[90,0],pool:100,
 width:3,height:1,ground:'platform',platform:[300,300],noDeath:false,allowTurn:true,guide:false,
 turns:[],gaps:[],objects:[],events:[],tracks:[],actors:[],nodes:[],
 camera:{pitch:54,yaw:45,roll:0,distance:25,fov:80,near:.1,far:800,offset:[0,0,0],follow:true,smooth:true,shake:0},
 env:{shadowStrength:1,fogMode:'Linear',skybox:null,ambientMode:'Color',sky:'#b4b4b4',equator:'#999999',ground:'#444444',background:'#bcbcbc',fog:[.735849,.735849,.735849],fogEnabled:true,near:15.57,far:74.51,density:.01,ambient:'#b4b4b4',light:'#ffffff',intensity:.8,angle:[45,135,0],line:'#fffa6c',road:'#c4c4c4',tint:'#ffffff',volume:1,door:0},
 post:{bloom:3,vignette:0,saturation:1,contrast:1,exposure:1,dof:0,focus:25,ao:0,motionBlur:0},
 quality:2,shadow:true,aa:true,postFX:true
};
const kinds='gem ttfGem checkpointGem crystal crown heart ttfCheckpoint obstacle kill jump speed gravity direction turn teleport camera shake fog background ambient light material image active sound fade particles animation event achievement henshin actor pyramid finish percentage post spriteBackground skybox water border environment timeScale guide'.split(' ');
const collect=['gem','ttfGem','checkpointGem','crystal','crown','heart','ttfCheckpoint'];
const positive=(v,what)=>{if(!Number.isFinite(v)||v<=0)throw Error(what+' 必须是正数')};
// Unity component names are accepted in addition to the compact world names.
const components={
 ACChanger:'ambient',AchievementTrigger:'achievement',ChangeDirection:'direction',Checkpoint:'heart',CheckpointTrigger:'heart',
 Crown:'crown',Crystal:'crystal',EventTrigger:'event',FadeOutMusic:'fade',FakePlayerTransport:'actor',FakePlayerTrigger:'actor',
 Gem:'gem',GravityTrigger:'gravity',Henshin:'henshin',Jump:'jump',KillPlayer:'kill',ParticleSystemPlay:'particles',
 PlayAnimator:'animation',PlayAudioClip:'sound',Pyramid:'pyramid',PyramidTrigger:'pyramid',SetActive:'active',
 SetAmbient:'ambient',SetFog:'fog',SetImageColor:'image',SetLight:'light',SetMaterialColor:'material',Speed:'speed',
 Teleport:'teleport',TTFCheckPoint:'ttfCheckpoint',TTFCheckPointGem:'checkpointGem',TTFCheckPointTrigger:'ttfCheckpoint',
 TTFGem:'ttfGem',CameraTrigger:'camera',OldCameraTrigger:'camera',CameraShakeTrigger:'shake',OldCameraShakeTrigger:'shake',
 CameraColorFromSprite:'spriteBackground',TimeScale:'timeScale',GuidanceEnabled:'guide',Percentage:'percentage',SetSkybox:'skybox',SetBackground:'background'
};
function prepare(c){
 c.hooks??={};
 const hookNames={onGameAwake:'awake',onPlayerStart:'start',onChangeDirection:'turn',onLeaveGround:'leave',
  onTouchGround:'land',onGameOver:'over',onGetGem:'gem',onPlayerJump:'jump',onRevive:'revive'};
 for(const [name,actions] of Object.entries(c.gameEvents||{})){
  const key=hookNames[name]||name;c.hooks[key]=[...c.hooks[key]||[],...actions];
 }
 if(c.camera.backgroundColor!=null)c.env.background=c.camera.backgroundColor;
 if(c.camera.background!=null)c.env.background=c.camera.background;
 if(c.skybox!=null)c.env.skybox=c.skybox;
 const yaw=a=>Array.isArray(a)?a[1]:a;

 function normalize(o){
  const component=o.type;
  if(component==='KillPlayer')o.reason??='Drowned';
  if(Object.hasOwn(components,o.type))o.type=components[o.type];
  if(o.type==='spriteBackground')o.src??=c.nodes.find(n=>n.id===o.target)?.src;
  if(o.type==='camera'&&!o.value&&!o.camera){
   const [pitch,yaw,roll]=o.rotation||[54,45,0];
   o.value={pitch,yaw,roll,offset:o.offset||[0,0,0],follow:o.follow??true,fov:o.fieldOfView??80};
   if(o.scale)o.value.distance=c.camera.distance*o.scale[2];
   o.duration??=2;
  }
  if(o.activeOnAwake)o.invokeOnAwake=true;
  if(o.type==='pyramid'){
   o.value=String(o.value??o.mode??'').toLowerCase();
   if(o.finalDirection!=null&&o.changeDirection!==false)o.heading=yaw(o.finalDirection);
  }
  if(component==='FakePlayerTrigger'){
   o.target??=o.targetPlayer;
   if(o.state!=null)o.moving=o.state==='Moving';
   else if(o.firstDirection!=null)o.directions=[yaw(o.firstDirection),yaw(o.secondDirection)];
   else o.turn=true;
  }
  if(component==='FakePlayerTransport'){
   o.target??=o.fakePlayer;o.toPlayer??=o.tpToPlayer;o.to??=o.position;
  }
  if(o.type==='direction'){
   if(o.mode==='Turn')o.type='turn';
   else o.value??=[yaw(o.firstDirection??90),yaw(o.secondDirection??0)];
  }
  if(o.type==='speed')o.value??=o.speed;
  if(o.type==='gravity')o.value??=o.gravity;
  if(o.type==='jump'&&o.changeDirection)o.turn=true;
  if(o.type==='achievement')o.key??=o.achievementKey;
  if(o.type==='teleport'){
   o.to??=o.position??c.nodes.find(n=>n.id===o.target)?.pos;
   if(o.turn&&o.targetDirection){o.heading=c.directions[o.targetDirection==='First'?0:1];o.turn=false}
  }
  if(o.type==='sound')o.src??=o.clip;
  if(o.type==='event')o.actions??=o.onTriggerEnter||[];
  if(o.type==='ambient')o.value??=o.ambient??o.newAmbientColor;
  if(o.type==='light')o.value??=o.light;
  if(o.type==='fog')o.value??=o.fog;
  if(o.type==='camera')o.value??=o.camera;
  const fields={
   fog:{useFog:'fogEnabled',fogColor:'fog',start:'near',end:'far',TargetFogMode:'fogMode',TargetFogColor:'fog',FogStartDistance:'near',FogEndDistance:'far',FogDensity:'density'},
   light:{rotation:'angle',color:'light'},
   ambient:{lightingType:'mode',ambientColor:'ambient',skyColor:'sky',equatorColor:'equator',groundColor:'ground',intensity:'ambientIntensity'},
   camera:{backgroundColor:'background',fieldOfView:'fov'}
  }[o.type];
  if(fields&&o.value&&typeof o.value==='object'&&!Array.isArray(o.value)){
   for(const [from,to] of Object.entries(fields))if(o.value[from]!=null){
    o.value[to]=o.value[from];delete o.value[from];
   }
   if(o.value.mode==='Gradient')o.value.mode='Trilight';
   if(o.type==='ambient'&&o.value.ambient!=null)o.value.mode??='Color';
  }
  if(o.type==='henshin'){
   o.target??=o.henshinObject;o.body??=o.showLineBody;o.offset??=o.objectOffset;
   if(o.enableHenshin===false)o.target=null;
  }
  if(o.type==='crown')o.revive??=o.revivePosition;
  if(o.type==='active'&&!o.actives)o.value??=o.active;
  if(o.type==='material'&&o.colors||o.type==='image'&&o.images){
   const type=o.type;o.type='event';
   o.actions=(o.colors||o.images).map(a=>({type,target:a.target,value:a.color,duration:o.duration??2,ease:o.ease}));
  }
  if(o.type==='active'&&o.actives){
   o.type='event';o.actions=o.actives.map(a=>({type:'active',target:a.target,value:a.active}));
  }
  for(const list of [o.actions,o.onRevive,o.onFinished])if(list)list.forEach(normalize);
 }
 for(const o of [...c.objects,...c.events])normalize(o);
 for(const list of Object.values(c.hooks))list.forEach(normalize);
 for(const n of c.nodes){
  if(n.tag==='Obstacle')n.collider='obstacle';
  if(n.activeByQuality!=null&&c.quality<n.activeByQuality)n.active=false;
 }
 const pattern=c.guide?.lengthPattern;
 if(pattern&&(!Array.isArray(pattern)||!pattern.length||pattern.length%2||!pattern.every(v=>Number.isFinite(v)&&v>=.01)))throw Error('lengthPattern 应为成对的正数');
 const pts=c.guide?.points;
 if(pts&&(!Array.isArray(pts)||pts.some(p=>!Array.isArray(p.pos)||p.pos.length!==3||!p.pos.every(Number.isFinite))))throw Error('引导框坐标无效');
}
function validate(c){
 const check=(b,m)=>{if(!b)throw Error(m)}, v=(p,l)=>Array.isArray(p)&&p.length===l&&p.every(Number.isFinite);
 for(const k of ['speed','width','height','duration','timeScale','pool'])positive(c[k],k);
 check(Number.isInteger(c.pool)&&c.pool<=100000,'pool 需要正整数，最大 100000');
 check([0,1,2].includes(c.quality),'quality 可选 0、1、2');
 check(c.camera.fov>0&&c.camera.fov<180&&v(c.camera.offset,3)&&c.camera.far>c.camera.near&&c.camera.near>0,'相机参数错误');
 check(c.env.far>c.env.near&&v(c.env.angle,3),'环境雾距或光照角度错误');
 check(v(c.platform,2)&&c.platform.every(x=>x>0),'platform 需要两个正数');
 for(const k of ['turns','objects','nodes','actors','tracks','events','gaps'])check(Array.isArray(c[k]),k+' 必须是数组');
 check(v(c.start,3)&&v(c.gravity,3)&&v(c.head,3)&&c.head.every(x=>x>0)&&v(c.directions,2),'起点、重力、碰撞箱或方向不合法');
 check(['road','platform','pave'].includes(c.ground),'ground 只能为 road、platform、pave');
 const validTime=t=>Number.isFinite(t)&&t>=0&&t<=c.duration;
 c.turns.forEach((t,i)=>check(validTime(t)&&t>(c.turns[i-1]||0)&&t<c.duration,'turns['+i+'] 必须严格递增且在关卡内'));
 for(const gap of c.gaps)check(v(gap,2)&&gap.every(validTime)&&gap[1]>gap[0],'gaps 区间错误');
 const ids=new Set(['env','camera','post']);
 for(const a of [...c.nodes,...c.actors]){
  check(typeof a.id==='string'&&/^[\w\u4e00-\u9fa5-]+$/.test(a.id)&&a.id!=='player'&&!(a.id in {})&&!ids.has(a.id),'无效或重复 id '+a.id);ids.add(a.id);
  for(const k of ['pos','rotation','size'])if(a[k])check(v(a[k],3),a.id+' 的 '+k+' 无效');
 }
 if(c.env.skybox&&Array.isArray(c.env.skybox.faces??c.env.skybox))check((c.env.skybox.faces??c.env.skybox).length===6,'天空盒需要六张图');
 if(c.bounds)check(v(c.bounds.min,3)&&v(c.bounds.max,3)&&c.bounds.min.every((x,i)=>x<c.bounds.max[i]),'bounds 需要 min 和 max');
 if(c.waterY!=null)check(Number.isFinite(c.waterY),'waterY 需要数字');
 const objectIds=new Set(ids);
 const all=[...c.objects,...c.events,...Object.values(c.hooks).flat()];
 for(const [i,o] of all.entries()){
  const nested=!c.objects.includes(o)&&!c.events.includes(o);
  for(const list of [o.actions,o.onRevive,o.onFinished])if(list){check(Array.isArray(list),'动作应为数组');all.push(...list)}
  if(o.reason)check(['Hit','Border','Drowned'].includes(o.reason),'未知死亡原因');
  if(o.type==='spriteBackground'||o.type==='sound')check(typeof o.src==='string'&&o.src.length,label+' 缺少 src');
  if(o.type==='timeScale')positive(o.value,'timeScale');
  const label='#'+i+' '+o.type;
  check(kinds.includes(o.type),'未知机关 '+label);
  if(o.id){check(!objectIds.has(o.id),'重复 id '+o.id);objectIds.add(o.id)}
  if(nested||c.events.includes(o))check(!collect.includes(o.type),label+' 应放在 objects');
  if(['lane','lift','power','duration','heading','rotationY'].some(k=>o[k]!=null&&!Number.isFinite(o[k])))throw Error(label+' 参数不是数字');
  check(nested||o.invokeOnAwake||validTime(o.t)||(o.pos&&c.objects.includes(o)&&o.t==null),label+' 时间越界');
  if(o.pos)check(v(o.pos,3),label+' 坐标错误');
  if(o.size)check(v(o.size,3)&&o.size.every(x=>x>0),label+' 尺寸错误');
  if(o.type==='speed')positive(o.value,label);
  if(o.type==='direction')check(v(o.value,2),label+' 需要两个角度');
  if(o.type==='teleport')check(v(o.to,3),label+' 需要 to');
  if(o.type==='gravity')check(v(o.value,3),label+' 需要三维重力');
  if(o.target)check(ids.has(o.target),label+' 找不到 '+o.target);
  if(['material','image','active','actor','animation'].includes(o.type))check(o.target,label+' 缺少 target');
  if(o.type==='animation')check(c.animations?.[o.clip]?.length,label+' 缺少动画 '+o.clip);
  if(o.type==='actor')check(c.actors.some(a=>a.id===o.target),label+' 找不到演员');
  if(['camera','material','image','post','fog','background','ambient','light'].includes(o.type))check(o.value!=null,label+' 缺少 value');
 }
 for(const tr of c.tracks){
  check(ids.has(tr.target)&&tr.keys?.length,'轨道目标或关键帧错误 '+tr.target);
  tr.keys.forEach(([t,p],i)=>check(validTime(t)&&(!i||t>tr.keys[i-1][0])&&p&&typeof p==='object','轨道关键帧错误 '+tr.target));
 }
}
function compile(raw){
 const c={...copy(defaults),...copy(raw)};
 for(const key of ['camera','env','post'])c[key]={...defaults[key],...raw[key]};
 prepare(c);validate(c);
 const sorted=a=>a.sort((a,b)=>a.t-b.t);
 if(c.pyramid===true){
  const end=c.events.find(o=>o.type==='finish')?.t??c.duration;
  const speed=c.events.filter(o=>o.type==='speed'&&!o.target&&o.t<=end).sort((a,b)=>a.t-b.t).at(-1)?.value??c.speed;
  c.playEnd=end;c.duration=end+70/speed;
  c.events=c.events.filter(o=>o.type!=='finish');
  for(const [value,d] of [['open',0],['final',15],['waiting',25],['stop',70]])
   c.events.push({type:'pyramid',value,t:end+d/speed,duration:value==='waiting'?4:undefined});
  c.objects.push({type:'pyramid',value:'stop',t:end+51.15/speed,fake:true,terminal:true});
 }
 c.events=sorted(c.events);
 const endAt=Math.min(c.playEnd??c.duration,...c.events.filter(o=>o.type==='pyramid'&&['open','final','waiting'].includes(o.value)).map(o=>o.t));
 c.turns=c.turns.filter(t=>t<endAt-1e-8);
 const changes=sorted([...c.events,...c.objects].filter(o=>o.t!=null&&['speed','turn','direction','teleport','jump'].includes(o.type)));
 let [x,y,z]=c.start, speed=c.speed, dirs=c.directions, h=dirs[0];
 const path=[],cuts=[...new Set([0,...c.turns,...changes.map(o=>o.t),...c.gaps.flat(),c.duration])].sort((a,b)=>a-b);
 const byTime=new Map();for(const o of changes){if(!byTime.has(o.t))byTime.set(o.t,[]);byTime.get(o.t).push(o)}
 const turns=new Set(c.turns);
 for(let i=0;i<cuts.length;i++){
  const a=cuts[i],b=cuts[i+1]??a;
  let force=false;
  for(const o of byTime.get(a)||[]){
   if(o.type==='speed'&&!o.target)speed=o.value;
   if(o.type==='direction')dirs=o.value;
   if(o.type==='teleport'){[x,y,z]=o.to;if(o.heading!=null)h=o.heading}
   force ||= a<endAt&&(o.type==='turn'||!!o.turn);
  }
  if(turns.has(a)||force)h=h===dirs[0]?dirs[1]:dirs[0];
  const [dx,dz]=vec(h),len=(b-a)*speed;
  path.push({a,b,x,y,z,dx,dz,h,speed,len,gap:c.gaps.some(([l,r])=>a>=l&&a<r),force});
  x+=dx*len;z+=dz*len;
 }
 function sample(time,lane=0,lift=0){
  let i=0,r=path.length;
  while(i+1<r){const m=(i+r)>>1;if(path[m].a<=time)i=m;else r=m}
  const p=path[i],d=(Math.min(c.duration,time)-p.a)*p.speed;
  return {x:p.x+p.dx*d+p.dz*lane,y:p.y+lift,z:p.z+p.dz*d-p.dx*lane,h:p.h,i,speed:p.speed};
 }
 const roads=path.slice(0,-1).filter(p=>!p.gap).map(p=>{
  const start=p.a===0||!c.gaps.some(g=>g[1]===p.a)?c.width/2:0,end=c.gaps.some(g=>g[0]===p.b)?0:c.width/2;
  const m=(p.len+end-start)/2;
  return {...p,x:p.x+p.dx*m,z:p.z+p.dz*m,length:p.len+start+end};
 });
 const objects=c.objects.map((o,i)=>{
  let p=sample(o.t??0,o.lane||0,o.lift??(o.type==='obstacle'?.5:0));
  if(o.type==='teleport'&&o.t>0&&!o.pos)p=sample(o.t-1e-9,o.lane||0,o.lift||0);
  const [x,y,z]=o.pos||[p.x,p.y,p.z];
  return {...o,x,y,z,h:o.heading??p.h,index:i};
 });
 // Authored timestamps are independent of input and the hit animation.
 // For spatial points project onto the next matching path segment.
 let lastTime=0;
 const guides=c.guide?(c.guide.points||[0,...c.turns].map(t=>{
  const p=sample(t);return {t,pos:[p.x,p.y-.45,p.z],canBeTriggered:t!==0};
 })).map(point=>{
  let t=point.t;
  if(t==null){
   let best=Infinity;
   for(const a of path){
    if(a.b<lastTime)continue;
    const x=point.pos[0]-a.x,z=point.pos[2]-a.z;
    const d=Math.max(0,(lastTime-a.a)*a.speed,Math.min(a.len,x*a.dx+z*a.dz));
    const error=Math.hypot(x-a.dx*d,z-a.dz*d,point.pos[1]+.45-a.y);
    if(error<best){best=error;t=a.a+d/a.speed}
   }
  }
  if(!Number.isFinite(t)||t<lastTime||t>c.duration)throw Error('引导点时间需要按路线递增');
  lastTime=t;return {...point,t};
 }).filter(p=>p.t<endAt):[];
 return {c,path,sample,roads,objects,guides};
}
function sampleKeys(keys,t,loop=false){
 const last=keys[keys.length-1][0];if(loop&&last>0)t%=last;
 const state={},seen={};
 for(const [at,values,k] of keys){
  for(const [prop,b] of Object.entries(values)){
   if(at<=t){state[prop]=b;seen[prop]=at}
   else if(seen[prop]!=null){const a=seen[prop];state[prop]=mix(state[prop],b,ease((t-a)/(at-a),k));delete seen[prop]}
  }
 }
 return state;
}
function sphereBox(x,y,z,h,size,pos,head){
 const [dx,dz]=vec(h),a=pos.x-x,b=pos.z-z;
 return Math.abs(a*dz-b*dx)<=(size[0]+head[0])/2&&Math.abs(pos.y-y)<=(size[1]+head[1])/2&&Math.abs(a*dx+b*dz)<=(size[2]+head[2])/2;
}
function parseOsu(text){
 const block=text.replace(/\r/g,'').split('[HitObjects]')[1];if(!block)throw Error('缺少 [HitObjects]');
 const times=block.split(/\n\[/)[0].split('\n').map(s=>s.trim()).filter(s=>s&&!s.startsWith('//')).map(row=>Number(row.split(',')[2])/1000);
 if(!times.length||times.some(t=>!Number.isFinite(t)||t<0))throw Error('无效音符');
 return [...new Set(times.filter(t=>t>0))].sort((a,b)=>a-b);
}
function predict(pos,h,speed,gravity,power=0,seconds=1,count=80){
 const [dx,dz]=vec(h);
 return Array.from({length:count+1},(_,i)=>{const t=i*seconds/count;return pos.map((p,k)=>p+[dx*speed,power/100,dz*speed][k]*t+gravity[k]*t*t/2)});
}
function seam(delta){const a=Math.abs(((delta%360)+540)%360-180);return .5*Math.tan(rad*(a<=90?a:a-180)/2)}
function levelStorageKey(base,title){return base+':'+JSON.stringify(String(title||defaults.title))}
const API={defaults,kinds,collect,compile,parseOsu,predict,seam,sampleKeys,vec,copy,mix,ease,sphereBox,clamp,levelStorageKey};
root.DLMTP=API;if(typeof module!=='undefined')module.exports=API;
})(globalThis);
