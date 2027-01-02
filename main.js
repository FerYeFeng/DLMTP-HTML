const options = new URLSearchParams(location.search);
const stage = document.getElementById('stage');
function loadWorld(level, custom=hooks) {
  const config = {...level,...custom};
  config.guideVisible = DLMTP_START_SETTINGS.guidanceVisible(config.title, config.guideVisible);
  document.querySelector('#test').hidden=!level.testScene;
  DLMTP.compile(config);
  window.game?.destroy();
  document.title = level.title || 'DLMTP';
  window.game = DLMTP.run(stage, config, options);
  const current=window.game;
  DLMTP_START_SETTINGS.attach(current);
  return current.ready.then(()=>{
   if(current!==window.game)return current;
   const icon=document.querySelector('#levelIcon');
   if(level.cover){icon.href=level.cover;return current}
   const image=document.createElement('canvas');image.width=image.height=96;
   const edge=Math.min(stage.width,stage.height);
   image.getContext('2d').drawImage(stage,(stage.width-edge)/2,(stage.height-edge)/2,edge,edge,0,0,96,96);
   icon.href=image.toDataURL('image/png');
   return current;
  });
}
window.loadWorld=loadWorld;
loadWorld(world);
if(world.testScene)document.querySelectorAll('#test button').forEach(b=>b.onclick=()=>{
 const mode=b.dataset.mode;
 if((mode==='jump')!==!!game.sim.c.jumpTest){
  loadWorld(mode==='jump'?{...world,jumpTest:true,events:[...world.events,{type:'jump',t:3.8,power:500}]}:world);
 }else game.reset();
 const st=game.state.state;
 st.bridge.active=!['fall','water'].includes(mode);
 st.wall.active=mode==='wall';
 st.water.active=mode==='water';
 document.querySelectorAll('#test button').forEach(el=>el.setAttribute('aria-pressed',String(el===b&&mode!=='reset')));
 b.blur();
 if(mode!=='reset')game.start(mode!=="guide");
});

