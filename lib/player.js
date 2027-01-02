/* Browser player and LevelUI */
(function(D){
'use strict';
D.run=function(canvas,world={},options=new URLSearchParams()){
 const events=new EventTarget(),fx=new Set(),abort=new AbortController(),{signal}=abort;
 let view,game,paused=false,fast=false,last=performance.now(),raf,disposed=false,elapsed=0,dirty=true;
 const sim=new D.Simulation(world),{c}=sim;
 const offset=Number(options.get('delay')??c.delay*1000)/1000||0;
 let volume=D.clamp(Number(options.get('volume')??c.volume));

 const panel=document.createElement('div');
 panel.style.cssText='position:fixed;inset:0;background:rgba(0,0,0,.64);color:white;display:none;flex-direction:column;align-items:center;justify-content:center;gap:20px;font:18px system-ui;text-align:center';
 canvas.after(panel);
 let popup;
 function hide(){panel.onresizeUI=null;clearTimeout(popup);panel.style.display='none';panel.replaceChildren()}
 function result(){
  hide();
  const s=sim.s,win=s.status==='completed',offer=!win&&!!sim.cp;
  const progress=win?100:Math.min(99,Math.floor(100*s.t/(c.playEnd??c.duration)));
  panel.setAttribute('role','dialog');
  panel.style.display='flex';
  const art=DLMTP_UI;
  const style=document.createElement('style');
  style.textContent='@font-face{font-family:DLNumbers;src:url('+art.Caviar+')}@font-face{font-family:DLText;src:url('+art.MiSans+')}';
  panel.append(style);
  // RectTransform coordinates relative to the canvas center, Y positive up.
  const stage=document.createElement('div');
  stage.style.cssText='position:absolute;left:50%;top:50%;width:0;height:0;font-family:DLNumbers,DLText,"Microsoft YaHei",sans-serif';
  panel.append(stage);
  function fit(){stage.style.transform='scale('+Math.min(innerWidth/(innerWidth<innerHeight?920:1920),innerHeight/1080)+')'}
  function rect(parent,x,y,w,h,tag='div'){
   const el=document.createElement(tag);
   el.style.cssText='position:absolute;box-sizing:border-box;display:grid;place-items:center;left:'+(x-w/2)+'px;top:'+(-y-h/2)+'px;width:'+w+'px;height:'+h+'px';
   parent.append(el);return el;
  }
  function label(parent,x,y,w,h,size,text){
   const el=rect(parent,x,y,w,h);
   el.style.cssText+=';white-space:pre;font-size:'+size+'px;line-height:1.25';
   el.textContent=text;return el;
  }
  function frame(el,fill=false){
   const img=fill?art.Background1:art.Frame1;
   const slice=fill?'17 18 17 18':'16 19 24 15';
   el.style.border='solid transparent';
   el.style.borderWidth=el.style.height==='30px'?'12px 14px 18px 11px':slice.split(' ').map(x=>x+'px').join(' ');
   el.style.borderImage='url('+img+') '+slice+' fill stretch';
  }
  function icon(parent,src,x,y,w,h){
   const img=rect(parent,x,y,w,h,'img');img.src=src;img.alt='';img.style.pointerEvents='none';
  }
  const upper=rect(stage,0,0,0,0),lower=rect(stage,0,0,0,0);
  label(upper,0,510,820,52,34,offer?'E : 复活    Q : 取消复活':'R : 重新开始');
  const by=offer?310:205;
  label(upper,0,by+60,800,70,64,progress+'%');
  frame(rect(upper,0,by,500,30));
  const width=10+4.8*progress;
  const fill=rect(upper,-245+width/2,by,width,18);
  fill.style.background='white';fill.style.borderRadius='9px';
  function button(x,w,src,iw,ih,name,action){
   const b=rect(lower,x,-360,w,120,'button');
   b.style.cssText+=';background:transparent;cursor:pointer;padding:0';
   b.setAttribute('aria-label',name);b.title=name;b.onclick=action;
   frame(b);icon(lower,src,x,-360,iw,ih);
  }
  if(offer){
   const band=rect(stage,0,0,1920,360);
   band.style.background='rgba(0,0,0,.518)';
   const msg=label(stage,0,0,480,300,32,'是否从上一个检查点复活？\n您将会失去所有已获得的收集物');
   msg.style.fontFamily='DLText,"Microsoft YaHei",sans-serif';
   button(-175,120,art.Switch,39,60,'取消复活 Q',cancel);
   button(68,335,art.Continue,64,74,'复活 E',revive);
  }else{
   label(upper,0,380,1880,80,Math.min(74,1800/Math.max(1,Array.from(c.title).length)),c.title);

   button(0,470,art.Restart,86,72,'重新开始 R',reset);
  }
  const row=offer?240:133;
  const count=(type)=>sim.objects.filter(o=>!o.fake&&type.includes(o.type)).length;
  const gems=count(['gem','ttfGem','checkpointGem']),crowns=count(['crown']);
  const crown=DLMTP_ASSETS.textures;
  icon(upper,art.Gem,-193,row,42,45);
  label(upper,-100,row,138,52,43,s.blocks+'/'+gems);
  for(const [file,tint] of [['CrownInside.png','#ffce00'],['CrownOutline.png','#ffdf47']]){
   const layer=rect(upper,52,row,56,52);
   layer.style.background=tint;
   layer.style.mask='url('+crown[file]+') center/contain no-repeat';
  }
  label(upper,147,row,138,52,43,s.crowns+'/'+crowns);
  panel.setAttribute('aria-label','钻石 '+s.blocks+'/'+gems+'，皇冠 '+s.crowns+'/'+crowns);
  fit();panel.onresizeUI=fit;
  panel.animate([{opacity:0},{opacity:1}],400);
  for(const [el,y] of [[upper,offer?-260:-430],[lower,250]])
   el.animate([{transform:'translateY('+y+'px)'},{transform:'none'}],{duration:400,easing:'cubic-bezier(.39,.575,.565,1)'});
 }
 function cancel(){sim.cp=null;notify('cancelRevive',{});result()}
 function schedule(){
  const s=sim.s;
  if(s.status!=='dead'&&s.status!=='completed')return;
  popup=setTimeout(result,1000*(s.status==='dead'?(s.reason==='Hit'?0:.52):Math.max(0,(s.finishAt??s.t)-s.t)));
 }
 const song=new Audio();song.preload='auto';song.loop=false;
 const media=key=>globalThis.DLMTP_MEDIA?.[key]??key;
 if(c.music)song.src=media(Array.isArray(c.music)?c.music[Number(options.get('track')||0)]||c.music[0]:c.music);
 let nativeVolume=false;
 try{song.volume=.5;nativeVolume=song.volume===.5;song.volume=1}catch{}
 let audioContext,trackGain,trackVolume=1;
 function setTrackVolume(value){
  if(value===trackVolume)return;
  trackVolume=value;
  if(trackGain)trackGain.gain.setValueAtTime(value,audioContext.currentTime);
  else if(nativeVolume)song.volume=value;
 }
 // Some browsers let the user set device volume but ignore media element volume.
 // Preserve the media element's playback position when applying gain in Web Audio.
 function enableTrackGain(){
  const Context=globalThis.AudioContext||globalThis.webkitAudioContext;
  if(nativeVolume||!Context||disposed||!c.music||options.has('silent')||
     sim.s.status!=='playing'||paused||!song.src)return;
  if(navigator.userActivation&&!navigator.userActivation.hasBeenActive)return;
  try{
   // MediaElementAudioSourceNode cannot read an opaque or cross-origin asset.
   if(location.origin==='null'||new URL(song.src,location.href).origin!==location.origin)return;
   if(!audioContext)audioContext=new Context();
   const connect=()=>{
    if(trackGain||disposed||audioContext.state!=='running')return;
    const gain=audioContext.createGain();
    gain.gain.value=trackVolume;
    audioContext.createMediaElementSource(song).connect(gain);
    gain.connect(audioContext.destination);
    trackGain=gain;
   };
   if(audioContext.state==='running')connect();
   else audioContext.resume().then(connect).catch(()=>{});
  }catch{}
 }
 const rate=()=>Math.max(.25,Math.min(4,sim.s.timeScale*(fast?1.3:1)));
 const clock=()=>Math.max(0,elapsed-Math.max(0,-offset));
 const audioTime=()=>Math.max(0,elapsed-Math.max(0,offset));
 function play(a){const p=a.play();if(p&&p.catch)p.catch(err=>{if(err.name!=='AbortError')console.warn('Audio:',err.message)})}
 function sound(url,gain=1){
  if(!url||options.has('silent'))return;
  const a=new Audio(media(url));a.volume=D.clamp(gain*volume);a.muted=song.muted;a.playbackRate=rate();fx.add(a);
  a.onended=a.onerror=()=>fx.delete(a);play(a);
 }
 let releasePending=false,touchPress=false,attempt=0,enableSound=null;
 function audioChange(){events.dispatchEvent(new Event('audiochange'))}
 function clearSoundPrompt(){
  if(enableSound){enableSound.remove();enableSound=null;audioChange()}
 }
 function cancelUnlock(){attempt++;releasePending=false;clearSoundPrompt()}
 function canRetry(){
  return !disposed&&!paused&&sim.s.status==='playing'&&!!c.music&&!options.has('silent')&&
   !!song.dataset.tried&&song.paused&&!song.ended&&!song.error;
 }
 function retrySound(){
  releasePending=false;
  if(canRetry())sync(true);
 }
 function offerSound(){
  if(releasePending||enableSound||!canRetry())return;
  const button=enableSound=document.createElement('button');
  button.id='sound-resume';button.type='button';button.textContent='点此开启音乐';
  button.style.cssText='position:fixed;z-index:8;bottom:10%;left:50%;transform:translateX(-50%);background:#0b293ce8;color:white;font:15px system-ui,sans-serif;border:1px solid #eaf8ff;border-radius:7px;padding:12px 20px;white-space:nowrap;touch-action:manipulation';
  button.onclick=retrySound;document.body.append(button);audioChange();
 }
 function playSong(){
  const current=++attempt;
  song.dataset.tried='1';
  // A touchscreen press goes to the simulation immediately. Playback waits
  // for the trusted release on browsers that activate media at that point.
  if(touchPress&&navigator.userActivation&&!navigator.userActivation.isActive){releasePending=true;return}
  releasePending=false;
  enableTrackGain();
  function failed(err){
   if(current!==attempt||disposed||err.name==='AbortError')return;
   if(err.name==='NotAllowedError'){offerSound();return}
   console.warn('Audio:',err.message);
  }
  try{const playing=song.play();if(playing&&playing.catch)playing.catch(failed)}catch(err){failed(err)}
 }
 function releaseMusic(){
  if(releasePending||canRetry())retrySound();
  else if(!song.paused)enableTrackGain();
 }
 song.addEventListener('playing',()=>{releasePending=false;clearSoundPrompt()},{signal});
 song.addEventListener('error',cancelUnlock,{signal});
 for(const event of ['pointerup','touchend','click'])canvas.addEventListener(event,releaseMusic,{signal});
 canvas.addEventListener('pointercancel',()=>{
  if(releasePending){releasePending=false;offerSound()}
 },{signal});
 let fadeTimer,fadeActive=false;
 function cancelFade(){
  clearTimeout(fadeTimer);
  if(trackGain&&fadeActive){
   const time=audioContext.currentTime;
   trackGain.gain.cancelScheduledValues(time);
   trackGain.gain.setValueAtTime(trackVolume,time);
  }
  fadeActive=false;
 }
 function fadeMusic(duration=10000){
  if(song.paused||song.ended||fadeActive)return;
  fadeActive=true;
  const begin=performance.now(),initial=trackVolume;
  function finish(){setTrackVolume(0);song.pause()}
  if(duration<=0){finish();return}
  function step(){
   const remaining=Math.max(0,1-(performance.now()-begin)/duration);
   if(!remaining||song.ended){finish();return}
   setTrackVolume(initial*remaining);
   fadeTimer=setTimeout(step,32);
  }
  if(trackGain){
   const time=audioContext.currentTime,gain=trackGain.gain;
   gain.cancelScheduledValues(time);
   gain.setValueAtTime(initial,time);
   gain.linearRampToValueAtTime(0,time+duration/1000);
   fadeTimer=setTimeout(finish,duration);
  }else step();
 }
 function stop(){cancelUnlock();cancelFade();song.pause();for(const a of fx)a.pause();fx.clear()}
 function sync(force=false){
  if(!fadeActive)setTrackVolume(D.clamp(volume*sim.s.state.env.volume));
  if(!c.music||options.has('silent')||sim.s.status!=='playing'||paused)return;
  song.playbackRate=rate();
  if(elapsed<offset)return;
  const t=audioTime();
  if(t>=song.duration)return;
  if(force||Math.abs(song.currentTime-t)>.12)song.currentTime=t;
  if(song.paused&&!song.ended&&(!song.error)&&(!song.dataset.tried||force))playSong();
 }
 let voice=0;
 function notify(name,data){
  const s=sim.s,p=[s.x,s.y,s.z];
  if(['awake','revive','seek'].includes(name)){hide();view.clear(name);stop();delete song.dataset.tried}

  if(name==='awake'||name==='revive')voice=0;
  if((name==='gem'||name==='checkpoint')&&view.skin.id===14)sound('assets/Witch'+(voice++%3+1)+'.wav',.5);
  if(name==='trigger'){
   if(data.type==='sound')sound(data.src,data.volume);
   if(data.type==='particles')view.burst(data.pos||p,data.color||'#ffcc44',data.count);
  }
  if(name==='over'||name==='seek')schedule();
  if(name==='over'){
   cancelUnlock();
   const tail=(song.duration-song.currentTime)/song.playbackRate*1000;
   fadeMusic(data.win&&Number.isFinite(tail)?Math.min(10000,tail):10000);
   if(view.skin.id===14)sound('assets/Witch'+(data.win?5:4)+'.wav',.5);
   if(!data.win&&data.reason!=='Border')sound('assets/'+(data.reason==='Drowned'?'Drowned':'Hit')+'.wav');
   if(!s.auto)try{const k='dlmtp:'+c.title;localStorage.setItem(k,Math.max(+localStorage.getItem(k)||0,data.win?1:s.t/c.duration))}catch{}
  }
  world.onEvent?.(name,data,game);
  events.dispatchEvent(new CustomEvent(name,{detail:data}));
 }
 view=D.renderer(canvas,sim,world);
 function start(auto=false){
  if(sim.s.status!=='waiting')reset();
  elapsed=sim.s.resume?sim.s.t+Math.max(0,-offset):0;
  paused=false;last=performance.now();sim.start(auto);sync(true);dirty=true;
 }
 function reset(){paused=false;fast=false;elapsed=0;sim.reset();song.currentTime=0;dirty=true}
 function pause(on=!paused){
  if(sim.s.status!=='playing'||paused===on)return;
  paused=on;last=performance.now();
  if(on){cancelUnlock();song.pause();for(const a of fx)a.pause()}else{sync(true);for(const a of fx)play(a)}
  notify(on?'pause':'resume',{});
 }
 function jumpTo(t,hold=true){
  if(!Number.isFinite(t))throw Error('seek 需要秒数');
  paused=hold;sim.seek(t);elapsed=sim.s.t+Math.max(0,-offset);song.currentTime=audioTime();
  last=performance.now();sync(true);view.paint();dirty=false;return sim.s;
 }
 function revive(){
  if(!sim.revive())return false;
  paused=false;elapsed=sim.s.t+Math.max(0,-offset);last=performance.now();sync(true);dirty=true;return true;
 }
 function tap(){
  const s=sim.s;
  if(paused&&s.status==='playing'){pause(false);return}
  if(s.status==='waiting')start(s.resume?s.auto:options.has('auto')||!!world.autoplay);
  else if(s.status==='playing'){
   if(s.ending||s.auto)return;
   // Integrate to the input instant instead of testing the previous video frame.
   const now=performance.now();
   elapsed+=Math.max(0,now-last)*.001*rate();last=now;
   sim.advance(Math.max(0,clock()-s.t));
   if(clock()>0&&s.status==='playing'&&!s.ending)sim.tap();
  }
  else if(s.status==='completed'&&s.ending&&panel.style.display==='none')return;
  else if(!revive())start(s.auto);
  dirty=true;
 }
 function update(now){
  if(disposed)return;
  
  const dt=Math.max(0,(now-last)/1000);last=Math.max(now,last);
  if(!paused&&sim.s.status==='playing'){
   elapsed+=dt*rate();
   sim.advance(Math.max(0,clock()-sim.s.t));sync();
  }
  if(dirty||!paused)view.paint(paused?0:Math.min(dt,.1));
  dirty=false;raf=requestAnimationFrame(update);
 }
 game={sim,view,song,events,start,reset,pause,seek:jumpTo,revive,tap,
  get state(){return sim.s},get paused(){return paused},sample:sim.sample,
  get volume(){return volume},get muted(){return song.muted},get soundBlocked(){return !!enableSound},
  setVolume(value){volume=D.clamp(value);sync();audioChange()},
  setMuted(on){song.muted=!!on;for(const a of fx)a.muted=song.muted;audioChange()},
  enableAudio:retrySound,
  screenshot(){view.paint(0);return canvas.toDataURL('image/png')},
  destroy(){hide();panel.remove();disposed=true;abort.abort();cancelAnimationFrame(raf);stop();audioContext?.close().catch(()=>{});view.dispose()}
 };
 sim.listener=notify;
 canvas.addEventListener('pointerdown',e=>{
  if(e.button!==0||!e.isPrimary)return;
  e.preventDefault();
  touchPress=e.pointerType==='touch'||e.pointerType==='pen';
  try{tap()}finally{touchPress=false}
 },{signal});
 addEventListener('keydown',e=>{
  if(document.querySelector('#wardrobe[open]')||e.target===enableSound)return;
  if(panel.contains(e.target)&&['Space','Enter'].includes(e.code))return;
  if(e.repeat||e.ctrlKey||e.metaKey||e.altKey)return;
  const s=sim.s;
  switch(e.code){
   case 'Space':case 'Enter':case 'NumpadEnter':tap();break;
   case 'KeyA':start(true);break;
   case 'KeyR':reset();break;
   case 'KeyK':sim.end(false);break;
   case 'KeyE':revive();break;
   case 'KeyQ':if(s.status==='dead')cancel();break;
   case 'KeyT':fast=!fast;sync();break;
   case 'KeyP':for(const a of c.actors)if(!a.sync)sim.actor({target:a.id,turn:true});break;
   case 'Escape':pause();break;
   default:return;
  }
  dirty=true;e.preventDefault();
 },{signal});
 addEventListener('resize',()=>{dirty=true;panel.onresizeUI?.()},{signal});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause(true)},{signal});
 notify('awake',{});view.paint();
 game.ready=view.ready.then(()=>{if(!disposed)view.paint(0);return game});
 if(options.has('at'))jumpTo(Number(options.get('at')));
 else if(options.has('auto')||world.autoplay)start(true);
 raf=requestAnimationFrame(update);return game;
};
})(globalThis.DLMTP);


