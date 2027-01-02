(function (w, d) {
 'use strict';
 var panel = d.getElementById('dl-start-settings');
 if (!panel) return;

 var guide = d.getElementById('dl-guide');
 var volume = d.getElementById('dl-volume');
 var quality = d.getElementById('dl-quality');
 var value = d.getElementById('dl-quality-value');
 var previous = d.getElementById('dl-quality-previous');
 var next = d.getElementById('dl-quality-next');
 var storageKey = 'dlmtp.guidance';
 var muteKey = 'dlmtp.muted';
 var labels = ['中', '高', '好高'];
 var game, ready = false, guideOn = true, scale = 1;
 var events = ['start', 'awake', 'revive', 'seek', 'over'];

 function readPreference(base, title) {
  try { return w.localStorage.getItem(w.DLMTP.levelStorageKey(base, title)); }
  catch (_) { return null; }
 }
 function savePreference(base, enabled) {
  try { w.localStorage.setItem(w.DLMTP.levelStorageKey(base, game.sim.c.title), enabled ? '1' : '0'); }
  catch (_) {}
 }

 function border(element, source) {
  element.style.borderImageSource = 'url(' + source + ')';
 }
 function resize() {
  scale = Math.min(1.2, Math.max(.64, w.innerHeight / 1080), (w.innerWidth - 20) / 360);
  guide.style.transform = quality.style.transform = 'scale(' + scale + ')';
  var bottom = w.innerWidth < w.innerHeight ? w.innerHeight * .29 : 335 * scale;
  if (w.innerHeight < 440) bottom = w.innerHeight * .29;
  guide.style.bottom = volume.style.bottom = bottom + 'px';
  volume.style.transform = 'translateY(' + (-100 * scale - 8) + 'px) scale(' + scale + ')';
  if (game) position();
 }
 function slide(element, visible, property, distance) {
  element.classList.toggle('dl-exit', !visible);
  element.setAttribute('aria-hidden', String(!visible));
  element.style[property] = distance + 'px';
 }
 function position() {
  var status = game.state.status;
  var opening = status === 'waiting' && !game.state.resume;
  var showVolume = opening || status === 'playing' && game.soundBlocked;
  guide.hidden = game.sim.guides.length === 0;
  guide.disabled = previous.disabled = next.disabled = !opening;
  volume.disabled = !showVolume;
  slide(guide, opening, 'left', (opening ? 30 : -120) * scale);
  slide(volume, showVolume, 'left', (showVolume ? 30 : -120) * scale);
  var qualityBottom = w.innerWidth < w.innerHeight ? 16 : 32 * scale;
  slide(quality, opening, 'bottom', opening ? qualityBottom : -250 * scale);
 }
 function update() {
  panel.hidden = !ready;
  position();
  updateVolume();
 }
 function updateVolume() {
  var blocked = game.soundBlocked;
  var quiet = blocked || game.muted || game.volume === 0;
  volume.title = blocked ? '开启声音' : quiet ? '取消静音' : '静音';
  volume.setAttribute('aria-label', blocked ? '开启声音' : '声音');
  volume.setAttribute('aria-pressed', String(!quiet));
  if (quiet) volume.setAttribute('data-quiet', '');
  else volume.removeAttribute('data-quiet');
 }
 function attach(current) {
  if (game) {
   events.forEach(function (name) { game.events.removeEventListener(name, update); });
   game.events.removeEventListener('audiochange', update);
  }
  game = current;
  ready = false;
  game.setMuted(readPreference(muteKey, game.sim.c.title) === '1');
  update();
  var art = w.DLMTP_UI;
  [guide, volume, previous, next].forEach(function (button) { border(button, art.Frame1); });
  border(d.getElementById('dl-quality-back'), art.Background1);
  previous.firstElementChild.src = next.firstElementChild.src = art.Switch;
  value.textContent = labels[game.view.quality];
  guideOn = game.sim.c.guideVisible !== false;
  guide.setAttribute('aria-pressed', String(guideOn));
  events.forEach(function (name) { game.events.addEventListener(name, update); });
  game.events.addEventListener('audiochange', update);
  current.ready.then(function () {
   if (game !== current) return;
   ready = true;
   update();
  }, function () {});
 }
 function changeQuality(change) {
  if (panel.hidden || previous.disabled) return;
  var level = (game.view.quality + change + labels.length) % labels.length;
  game.view.setQualityLevel(level);
  value.textContent = labels[game.view.quality];
 }
 previous.onclick = function () { changeQuality(-1); };
 next.onclick = function () { changeQuality(1); };
 guide.onclick = function () {
  if (panel.hidden || guide.hidden || guide.disabled) return;
  guideOn = !guideOn;
  guide.setAttribute('aria-pressed', String(guideOn));
  savePreference(storageKey, guideOn);
  game.view.setGuidanceVisible(guideOn);
 };
 volume.onclick = function () {
  if (panel.hidden || volume.disabled) return;
  var muted = game.muted;
  if (game.soundBlocked) muted = false;
  else if (!game.muted && game.volume === 0) game.setVolume(game.sim.c.volume || 1);
  else muted = !game.muted;
  game.setMuted(muted);
  savePreference(muteKey, muted);
  if (!muted && game.soundBlocked) game.enableAudio();
 };
 panel.addEventListener('keydown', function (event) {
  if (event.code === 'Space' || event.code === 'Enter' || event.code === 'NumpadEnter') event.stopPropagation();
 });
 w.addEventListener('resize', resize);
 resize();
 function guidanceVisible(title, defaultVisible) {
  var saved = readPreference(storageKey, title);
  return saved === null ? defaultVisible !== false : saved === '1';
 }
 w.DLMTP_START_SETTINGS = {attach: attach, guidanceVisible: guidanceVisible};
})(window, document);
