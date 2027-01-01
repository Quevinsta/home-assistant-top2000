function panelHistoryMarkup(a, esc, year = a.list_year) {
  if (!Array.isArray(a.history) || !Array.isArray(a.history_years) || a.history_years.length < 2) return "";
  const prior = Number.isInteger(a.previous_position);
  const change = a.position_change;
  const previousYear = Number.isInteger(year) ? String(year - 1) : "Vorige editie";
  const movement = prior && Number.isInteger(change) ? (change > 0 ? "↑ " + change + " gestegen" : change < 0 ? "↓ " + Math.abs(change) + " gedaald" : "Ongewijzigd") : "";
  const status = previousYear + ": " + (prior ? "#" + a.previous_position : a.new_since_previous === true ? "Niet genoteerd" : "Onbekend");
  const bestYears = [...new Set(a.history.filter(r => Number.isInteger(r.year) && r.position === a.best_position).map(r => r.year))].sort((x, y) => x - y);
  const best = Number.isInteger(a.best_position) ? "Beste bekende notering: #" + a.best_position + (bestYears.length ? " (" + bestYears.join(", ") + ")" : "") : "";
  const rows = a.history.filter(r=>Number.isInteger(r.year)&&Number.isInteger(r.position)).map(r=>esc(r.year)+": #"+esc(r.position)).join(" · ");
  const cls = prior && change > 0 ? "rise" : prior && change < 0 ? "fall" : "";
  return '<div class="history-info"><div class="history-summary"><span>'+esc(status)+'</span>'+(movement?'<span class="'+cls+'">'+esc(movement)+'</span>':"")+'</div>'+(best?'<div class="history-best">'+esc(best)+'</div>':"")+'</div>';
}
// Only confirmed comparisons get arrows; an absent previous edition is not a new entry.
function fullscreenMovement(track, esc, long=false) {
  const prior=track.previous_position, change=track.position_change;
  if(Number.isInteger(prior)&&prior>=1&&prior<=2000&&Number.isInteger(change)){
    const cls=change>0?"rise":change<0?"fall":"same";
    const label=change>0?"↑ "+change+(long?" gestegen":""):change<0?"↓ "+Math.abs(change)+(long?" gedaald":""):"—"+(long?" Ongewijzigd":"");
    return '<span class="tv-movement '+cls+'" title="Vorige editie: #'+esc(prior)+'">'+esc(label)+'</span>';
  }
  return track.new_since_previous===true?'<span class="tv-movement new">Nieuw t.o.v. vorige editie</span>':"";
}
// Calendar and countdown use Amsterdam time regardless of the browser timezone.
function festiveState(config = {}, now = new Date()) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Amsterdam", year: "numeric", month: "numeric", day: "numeric"
  }).formatToParts(now).map(p => [p.type, Number(p.value)]));
  const auto = parts.month === 12 && [25,26].includes(parts.day) ? "christmas" :
    parts.month === 12 && parts.day === 31 ? "newyear" :
    parts.month === 1 && parts.day === 1 ? "newyear_day" : "";
  const theme = config.festive_theme === false ? "" :
    ["christmas","newyear","newyear_day"].includes(config.festive_preview) ? config.festive_preview : auto;
  const preview = theme && config.festive_preview === theme && auto !== theme;
  const seconds = Math.max(0, Math.floor((Date.UTC(parts.year+1,0,1)-3600000-now.getTime())/1000));
  return {theme, preview, seconds, animations: config.festive_animations !== false};
}
function festiveClock(seconds) {
  return [Math.floor(seconds/3600),Math.floor(seconds/60)%60,seconds%60].map(n=>String(n).padStart(2,"0")).join(":");
}
// Retain animation progress when Home Assistant refreshes the panel HTML.
function festiveAnimationTimes(root) {
  return Array.from(root.querySelectorAll(".festive-decoration i"), node =>
    (node.getAnimations?.() || []).map(animation => animation.currentTime));
}
function restoreFestiveAnimationTimes(root, times) {
  Array.from(root.querySelectorAll(".festive-decoration i")).forEach((node, index) =>
    (node.getAnimations?.() || []).forEach((animation, i) => {
      const time = times[index]?.[i];
      if (typeof time === "number" && Number.isFinite(time)) animation.currentTime = time;
    }));
}
// Home Assistant may scroll a parent inside its own shadow tree, not window.
const PANEL_SCROLL_ANCHORS = ["header",".music-card",".program-card",".countdown-card",
  ".tracks-card",".recent-panel",".current-history-card",".artist-stats-card",".lyrics-card",".progress-card",".monitor-card",".companion-card",
  "#votes-panel","#timeline-panel","#day-planning-panel","#favorites-panel",
  "#ranking-panel","#insights-panel","footer"];
function capturePanelScroll(panel) {
  if (!panel || panel._tvMode || panel.screenProfile?.() !== "mobile" || !globalThis.document) return null;
  const root = panel.shadowRoot, page = document.scrollingElement;
  let scroller = null;
  for (let node = panel; node; node = node.parentElement || node.getRootNode?.().host) {
    if (node.scrollHeight > node.clientHeight + 1 &&
        /^(auto|scroll|overlay)$/.test(globalThis.getComputedStyle?.(node)?.overflowY || "")) {
      scroller = node; break;
    }
  }
  scroller ||= page;
  if (!scroller || !Number.isFinite(scroller.scrollTop)) return null;
  const top = scroller === page ? 0 : (scroller.getBoundingClientRect?.().top || 0) + (scroller.clientTop || 0);
  const baseline = scroller.scrollTop;
  const anchors = PANEL_SCROLL_ANCHORS.map(selector => {
    const node = root?.querySelector?.(selector);
    const rect = !node?.hidden && node?.getBoundingClientRect?.();
    return rect && rect.height > 0 && rect.bottom > top ? {selector, offset:rect.top-top} : null;
  }).filter(Boolean).sort((a,b)=>a.offset-b.offset);
  return {scroller, page, baseline, anchor:baseline>0?anchors[0]:null};
}
function restorePanelScroll(panel, snapshot) {
  if (!snapshot) return;
  const {scroller,page,baseline,anchor} = snapshot;
  const node = anchor && panel.shadowRoot?.querySelector?.(anchor.selector);
  const rect = !node?.hidden && node?.getBoundingClientRect?.();
  const top = scroller === page ? 0 : (scroller.getBoundingClientRect?.().top || 0) + (scroller.clientTop || 0);
  const target = rect && rect.height > 0 ? scroller.scrollTop + rect.top-top-anchor.offset : baseline;
  if (Number.isFinite(target) && Math.abs(scroller.scrollTop-target)>0.5) scroller.scrollTop = Math.max(0,target);
}
// Shared, local-only support links; no external widgets or network calls until clicked.
const KOFI_STYLES = `
a.kofi-icon,a.kofi-button{display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;text-decoration:none;border:1px solid #ff9a9366;border-radius:9px;line-height:1.2}
a.kofi-icon{width:34px;height:34px;padding:0;color:#ff9a93;background:#132a35}
a.kofi-icon:hover{background:#ff655e22;border-color:#ff9a93}
a.kofi-button{gap:7px;min-height:38px;padding:8px 14px;background:#ff655e;color:#171c22;font-size:13px;font-weight:750}
a.kofi-button:hover{background:#ff8984}
a.kofi-icon:focus-visible,a.kofi-button:focus-visible{outline:2px solid #fff;outline-offset:3px}
a.kofi-icon svg,a.kofi-button svg{width:18px;height:18px;flex-shrink:0}
.header-controls a.kofi-icon{width:38px;height:38px}
footer.support-footer{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
.tv-mode a.kofi-icon,.tv-mode a.kofi-button,:host(:fullscreen) a.kofi-icon,:host(:fullscreen) a.kofi-button{display:none}
@media(max-width:650px){.header-actions a.kofi-icon{width:38px;height:38px}footer.support-footer{justify-content:center;text-align:center}}
`;
class Top2000Panel extends HTMLElement {
  set panel(value) { this._panel = value; this.render(); }
  set hass(value) { this._hass = value; this.render(); }
  connectedCallback() {
    this._screenQuery=globalThis.matchMedia?.("(max-width: 1000px)");
    this._phoneQuery=globalThis.matchMedia?.("(max-width: 650px), (max-height: 500px) and (pointer: coarse)");
    this._screenChange=()=>{if(!this._layoutEditing||this._fullscreenEditor){this._html=null;this.render();}};
    this._phoneQuery?.addEventListener?.("change",this._screenChange);
    this._screenQuery?.addEventListener?.("change",this._screenChange);
    this._fullscreenChange=()=>{
      if(this._tvNative&&!this.ownsFullscreen()){
        this.closeMonitor();this.closeFullscreenHistory();this.dismissFullscreenEditor(false);this._tvNative=false;this._tvMode=false;this._html=null;this.render();
      }
    };
    document.addEventListener?.("fullscreenchange",this._fullscreenChange);
    document.addEventListener?.("webkitfullscreenchange",this._fullscreenChange);
    this._tvEscape=e=>{if(e.key==="Escape"&&this._tvMode){e.preventDefault?.();if(this._monitorDialog)this.closeMonitor();else if(this._historyDialog)this.closeFullscreenHistory();else if(this._fullscreenEditor)this.dismissFullscreenEditor();else this.closeTV();}};
    document.addEventListener?.("keydown",this._tvEscape);
    this._tvResize=()=>{if(this._tvMode){this.resizeFullscreenPreview(this.shadowRoot);this.fitFullscreenTiles(this.shadowRoot);this.fitFullscreenTracks(this.shadowRoot);}};
    globalThis.addEventListener?.("resize",this._tvResize);
    this.render(); this._timer = setInterval(() => this.tick(), 1000);
  }
  disconnectedCallback() {
    clearInterval(this._timer);
    this._discoverRequest=null;this._discoverTrackKey=null;this._discoverRendered=false;this._discoverDraft=null;this._discoverQuiz=null;
    this.stopBrowserRadio(false);
    this.closeFullscreenHistory();
    this.closeMonitor();
    this._personalKey=null;this._personalStatus=null;this._personalRequest=null;
    globalThis.removeEventListener?.("resize",this._tvResize);
    this._tvObserver?.disconnect();
    this._screenQuery?.removeEventListener?.("change",this._screenChange);
    this._phoneQuery?.removeEventListener?.("change",this._screenChange);
    document.removeEventListener?.("fullscreenchange",this._fullscreenChange);
    document.removeEventListener?.("webkitfullscreenchange",this._fullscreenChange);
    if(this._tvMode||this._tvNative)this.closeTV(false);
    document.removeEventListener?.("keydown",this._tvEscape);
  }
  screenProfile(){return (this._screenQuery||globalThis.matchMedia?.("(max-width: 1000px)"))?.matches?"mobile":"desktop";}
  isPhone(){return !!(this._phoneQuery||globalThis.matchMedia?.("(max-width: 650px), (max-height: 500px) and (pointer: coarse)"))?.matches;}
  ownsFullscreen(){
    // Fullscreen elements are retargeted to the enclosing shadow host at
    // document level. Check the panel's own tree before the document.
    const tree=this.getRootNode?.();
    return tree?.fullscreenElement===this||tree?.webkitFullscreenElement===this||
      document.fullscreenElement===this||document.webkitFullscreenElement===this;
  }
  async closeTV(redraw=true){
    const owned=this.ownsFullscreen()||this._tvNative;
    this.closeMonitor();
    this.closeFullscreenHistory();
    this.dismissFullscreenEditor(false);
    this._tvMode=false;this._tvNative=false;this._html=null;
    this._tvObserver?.disconnect();
    if(redraw)this.render();
    if(owned){
      const exit=document.exitFullscreen||document.webkitExitFullscreen;
      try{if(exit)await exit.call(document);}catch{}
    }
  }
  async navigateFullscreenHome(event, path){
    // Leave native or CSS fullscreen before navigating; regular links retain
    // their standard behavior, including opening a new tab with modifiers.
    if(!this._tvMode||event.defaultPrevented||event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
    if(typeof path!=="string"||!/^\/[A-Za-z0-9_-]+(?:\/[A-Za-z0-9_-]+)*\/?$/.test(path))return;
    event.preventDefault();
    await this.closeTV(false);
    window.location.assign(path);
  }
  async toggleTV(){
    if(this._tvMode)return this.closeTV();
    if(this._tvOpening||this.isPhone())return;
    this.closeMonitor();this._tvOpening=true;
    this._tvMode=true;
    this._html=null;this.render();
    const enter=this.requestFullscreen||this.webkitRequestFullscreen;
    const priorFullscreen=document.fullscreenElement||document.webkitFullscreenElement;
    try{
      if(enter){
        await enter.call(this);
        this._tvNative=this.ownsFullscreen()||(!priorFullscreen&&!!(document.fullscreenElement||document.webkitFullscreenElement));
        // An Escape/close while the request was pending must still exit.
        if(!this._tvMode)await this.closeTV(false);
      }
    }catch{}finally{this._tvOpening=false;}
  }
  tick() {
    const festive = festiveState(this._panel?.config);
    if (festive.theme !== this._festiveTheme) this.render();
    const festiveTimer = this.shadowRoot?.getElementById("festive-clock");
    if (festiveTimer) festiveTimer.textContent = festive.preview ? "23:59:59" : festiveClock(festive.seconds);
    const d = this._hass?.states[this._panel?.config?.entities?.countdown]?.attributes;
    if(this._discoverRendered){this.discoverCountdown(this.shadowRoot,d||{});return;}
    const revealNode=this.shadowRoot?.getElementById("reveal-clock");
    if(revealNode&&d?.reveal?.status==="countdown"&&d.reveal.start){
      const seconds=Math.max(0,Math.floor((Date.parse(d.reveal.start)-Date.now())/1000));
      if(Number.isFinite(seconds))revealNode.textContent=seconds?Math.floor(seconds/86400)+"d "+festiveClock(seconds%86400):"Wachten op de officiële lijst";
    }
    if (d?.phase !== "countdown" || !d.start) return;
    const t = Math.max(0, Math.floor((Date.parse(d.start)-Date.now())/1000));
    if (!Number.isFinite(t)) return;
    const values = [Math.floor(t/86400),Math.floor(t/3600)%24,Math.floor(t/60)%60,t%60];
    this.shadowRoot?.querySelectorAll(".countdown-card .clock strong").forEach((el,i)=>{const value=String(values[i]).padStart(2,"0");el.textContent=value;el.toggleAttribute("data-wide",value.length>2);});
  }
  radioPref(key, value) {
    try {
      if (value !== undefined) localStorage.setItem("top2000.radio."+key, value);
      return localStorage.getItem("top2000.radio."+key);
    } catch { return null; }
  }
  // Local playback is owned by this panel, not by a Home Assistant player entity.
  // Keep the audio object outside the rendered DOM so metadata updates do not restart it.
  browserRadioVolumeSupported(audio) {
    // iOS/iPadOS keeps media volume under hardware control, including iPad desktop UA.
    const nav=typeof navigator==="undefined"?null:navigator;
    if(/iPad|iPhone|iPod/i.test(nav?.userAgent||"")||
      (/Mac/i.test(nav?.platform||nav?.userAgent||"")&&Number(nav?.maxTouchPoints)>1))return false;
    if(!audio&&typeof this._browserRadioVolumeSupported==="boolean")return this._browserRadioVolumeSupported;
    try{
      // A detached element with no source is sufficient; do not load or play audio.
      const probe=audio||(typeof document!=="undefined"&&document.createElement?.("audio"))||new Audio();
      const original=probe.volume;
      if(!Number.isFinite(original))return this._browserRadioVolumeSupported=false;
      const test=original===0.37?0.63:0.37;
      probe.volume=test;
      const supported=Math.abs(probe.volume-test)<0.001;
      probe.volume=original;
      return this._browserRadioVolumeSupported=supported;
    }catch{return this._browserRadioVolumeSupported=false;}
  }
  browserRadioVolume(value) {
    if (Number.isFinite(value)) {
      this._browserRadioVolume=Math.max(0,Math.min(1,value));
      this.radioPref("browserVolume",String(this._browserRadioVolume));
      if(this._browserAudio&&this.browserRadioVolumeSupported())try{this._browserAudio.volume=this._browserRadioVolume;}catch{}
    }
    const saved=this.radioPref("browserVolume");
    return this._browserRadioVolume??(saved!==null&&saved!==""&&Number.isFinite(Number(saved))?Math.max(0,Math.min(1,Number(saved))):0.5);
  }
  async startBrowserRadio(url) {
    this.stopBrowserRadio(false);
    this._radioError="";
    const generation=(this._browserRadioGeneration||0)+1;
    this._browserRadioGeneration=generation;
    this._browserRadioUser=this._hass?.user?.id;
    let audio;
    const valid=()=>this._browserRadioGeneration===generation&&this._browserAudio===audio;
    const update=state=>{if(valid()){this._browserRadioState=state;this.render();}};
    try{
      audio=new Audio();
      this._browserAudio=audio;
      audio.preload="none";audio.src=url;
      if(this.browserRadioVolumeSupported(audio))try{audio.volume=this.browserRadioVolume();}catch{}
      try{audio.muted=this._browserRadioMuted===true;}catch{}
      audio.onplaying=()=>update("playing");
      audio.onwaiting=()=>update("buffering");
      audio.onstalled=()=>update("buffering");
      audio.onpause=()=>{if(valid())this.stopBrowserRadio();};
      audio.onended=()=>{if(valid())this.stopBrowserRadio();};
      audio.onerror=()=>{if(valid()){this.stopBrowserRadio(false);this._radioError=this.layoutText("Radiostream kon niet worden afgespeeld.","Unable to play the radio stream.");this.render();}};
      this._browserRadioState="buffering";
      // Invoke play synchronously in the click handler before awaiting.
      const playback=audio.play();
      this.render();
      await playback;
    }catch{
      if(valid()||(!audio&&this._browserRadioGeneration===generation)){
        this.stopBrowserRadio(false);
        this._radioError=this.layoutText("Afspelen mislukt. Controleer de verbinding en probeer opnieuw.","Playback failed. Check your connection and try again.");
        this.render();
      }
    }
  }
  stopBrowserRadio(redraw=true) {
    this._browserRadioGeneration=(this._browserRadioGeneration||0)+1;
    const audio=this._browserAudio;
    this._browserAudio=null;this._browserRadioState="idle";
    if(audio){
      audio.onplaying=audio.onwaiting=audio.onstalled=audio.onpause=audio.onended=audio.onerror=null;
      try{audio.pause();audio.removeAttribute("src");audio.load();}catch{}
    }
    if(redraw)this.render();
  }
  radioVisibleSpeakers() {
    if (this._radioVisible !== undefined) return this._radioVisible;
    try {
      const saved = JSON.parse(this.radioPref("visible") || "null");
      return this._radioVisible = Array.isArray(saved) ? saved.filter(id => typeof id === "string") : null;
    } catch { return this._radioVisible = null; }
  }
  setRadioVisible(ids) {
    this._radioVisible = ids;
    this.radioPref("visible", JSON.stringify(ids));
    this.render();
  }
  isRadio(e) {
    const a = e?.attributes || {};
    const station = value => typeof value === "string" &&
      /^(?:npo\s+)?radio\s*2$/i.test(value.trim());
    const stream = value => {
      if (typeof value !== "string") return false;
      let url = value.trim().replace(/^(?:x-rincon-mp3radio:\/\/|builtin:\/\/radio\/)/i, "");
      if (/^icecast\.omroep\.nl\//i.test(url)) url = "https://" + url;
      try {
        const parsed = new URL(url);
        return ["http:", "https:"].includes(parsed.protocol) &&
          parsed.hostname === "icecast.omroep.nl" &&
          parsed.pathname === "/radio2-bb-mp3" && !parsed.username && !parsed.password;
      } catch { return false; }
    };
    if (stream(a.media_content_id)) return true;
    // Music Assistant and other players can expose a station instead of its URL.
    if (station(a.media_channel)) return true;
    if (String(a.media_content_type || "").toLowerCase() === "radio") {
      return station(a.media_title) || station(a.source) || station(a.media_album_name);
    }
    return false;
  }
  isBrowserMod(e) { return ((hass, e) => {
    const platform = hass.entities?.[e?.entity_id]?.platform;
    return !!e && (platform ? platform === "browser_mod" : typeof e.attributes?.audio_interaction_required === "boolean");
  })(this._hass, e); }
  radioWheelEnabled(value) {
    // Opt in per Home Assistant user and browser; older installations default off.
    const key = "top2000.radio.volumeWheel." + (this._hass?.user?.id || "anonymous");
    if (typeof value === "boolean") {
      this._radioWheelFallback = {key,value};
      try { localStorage.setItem(key,String(value)); } catch {}
      return value;
    }
    try {
      const saved=localStorage.getItem(key);
      if (saved != null) return saved === "true";
    } catch {}
    return this._radioWheelFallback?.key === key && this._radioWheelFallback.value === true;
  }
  radioVolumeMode(value) {
    const key="top2000.radio.volumeControl."+(this._hass?.user?.id||"anonymous");
    if(value==="slider"||value==="buttons"){
      this._radioVolumeModeFallback={key,value};
      try{localStorage.setItem(key,value);}catch{}
      return value;
    }
    try{const saved=localStorage.getItem(key);if(saved!=null)return saved==="buttons"?"buttons":"slider";}catch{}
    return this._radioVolumeModeFallback?.key===key?this._radioVolumeModeFallback.value:"slider";
  }
  radioVolumeKey(player) {return JSON.stringify([this._hass?.user?.id||"anonymous",player?.entity_id]);}
  radioVolumeLevel(player) {
    const reported=player?.attributes?.volume_level;
    if(!Number.isFinite(reported))return null;
    const key=this.radioVolumeKey(player),pending=this._radioVolumePending?.get(key);
    const percent=Math.max(0,Math.min(100,Math.round(reported*100)));
    if(pending){
      if((pending.settled&&pending.percent===percent)||pending.until<=Date.now())this._radioVolumePending.delete(key);
      else return pending.percent;
    }
    return percent;
  }
  setRadioVolumeLevel(player,percent) {
    const key=this.radioVolumeKey(player),user=this._hass?.user?.id;
    const pending=this._radioVolumePending??=new Map();
    if(pending.size>=32&&!pending.has(key))pending.delete(pending.keys().next().value);
    const entry={percent,settled:false,until:Date.now()+15000};pending.set(key,entry);
    // Serialize service calls and skip superseded queued values, so rapid taps
    // cannot cause a late older command to overwrite a newer volume.
    const job=(this._radioVolumeQueue||Promise.resolve()).catch(()=>{}).then(async()=>{
      if(this._hass?.user?.id!==user||pending.get(key)!==entry)return;
      const result=await this.radioAction("volume_set",{entity_id:player.entity_id,volume_level:percent/100});
      if(pending.get(key)!==entry)return;
      if(result===false){pending.delete(key);this.render();}
      else {entry.settled=true;entry.until=Date.now()+4000;}
    });
    this._radioVolumeQueue=job;return job;
  }
  radioVolumeMarkup(prefix,percent) {
    const buttons=this.radioVolumeMode()==="buttons";
    return '<div class="volume-control" id="'+prefix+'-control">'+
      (buttons?'<div class="volume-stepper"><button type="button" id="'+prefix+'-down" aria-label="Volume omlaag" '+(percent<=0?"disabled":"")+'>−</button><output id="'+prefix+'-label" aria-live="polite">Volume '+percent+'%</output><button type="button" id="'+prefix+'-up" aria-label="Volume omhoog" '+(percent>=100?"disabled":"")+'>+</button></div>':
      '<label id="'+prefix+'-label" for="'+prefix+'">Volume '+percent+'%</label><input id="'+prefix+'" title="Sleep om het volume te wijzigen" type="range" min="0" max="100" step="1" value="'+percent+'">')+'</div>';
  }
  radioVolumePreferences(prefix) {
    const buttons=this.radioVolumeMode()==="buttons";
    return '<div class="volume-preferences"><label for="'+prefix+'-mode">Volumeregeling</label><select id="'+prefix+'-mode"><option value="slider" '+(!buttons?"selected":"")+'>Schuifregelaar</option><option value="buttons" '+(buttons?"selected":"")+'>Knoppen + en −</option></select><label class="volume-wheel" for="'+prefix+'-wheel"><input id="'+prefix+'-wheel" type="checkbox" '+(this.radioWheelEnabled()?"checked":"")+'> Volume aanpassen met muiswiel</label></div>';
  }
  bindRadioVolumePreferences(root,prefix) {
    const mode=root.getElementById(prefix+"-mode"),wheel=root.getElementById(prefix+"-wheel");
    if(mode)mode.onchange=()=>{this.radioVolumeMode(mode.value);this.render();root.getElementById(prefix+"-mode")?.focus?.();};
    if(wheel){wheel.checked=this.radioWheelEnabled();wheel.onchange=()=>this.radioWheelEnabled(wheel.checked===true);}
  }
  bindRadioVolume(volume, player, label, wheelToggle, options={}) {
    if(wheelToggle){wheelToggle.checked=this.radioWheelEnabled();wheelToggle.onchange=()=>this.radioWheelEnabled(wheelToggle.checked===true);}
    if ((!volume&&!options.down&&!options.up)||(!player&&!options.local))return;
    let percent=volume?Number(volume.value):Number(options.initial);
    const update=value=>{
      if(!Number.isFinite(value)||value<0||value>100)return;
      percent=value;
      if(volume)volume.value=String(percent);
      if(label)label.textContent="Volume "+percent+"%";
      if(options.down)options.down.disabled=percent<=0;
      if(options.up)options.up.disabled=percent>=100;
      return options.local?options.local(percent):this.setRadioVolumeLevel(player,percent);
    };
    if(volume)volume[options.local?"oninput":"onchange"]=()=>update(Number(volume.value));
    const step=delta=>{
      const current=volume?Number(volume.value):percent;
      if(!Number.isFinite(current))return;
      const next=Math.max(0,Math.min(100,current+delta));
      if(next!==current)return update(next);
    };
    if(options.down)options.down.onclick=()=>step(-1);
    if(options.up)options.up.onclick=()=>step(1);
    const wheelTarget=volume||options.container;
    wheelTarget?.addEventListener?.("wheel",event=>{
      if(!this.radioWheelEnabled()){
        if(volume?.matches?.(":focus"))volume.blur?.();
        return;
      }
      if(volume?.disabled||event.defaultPrevented||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey||
         !Number.isFinite(event.deltaY)||!event.deltaY||Math.abs(event.deltaX||0)>Math.abs(event.deltaY))return;
      event.preventDefault();
      return step(event.deltaY<0?1:-1);
    },{passive:false});
  }
  bindRadioVolumeControls(root,prefix,player,initial,local) {
    this.bindRadioVolume(root.getElementById(prefix),player,root.getElementById(prefix+"-label"),null,{
      initial,local,down:root.getElementById(prefix+"-down"),up:root.getElementById(prefix+"-up"),container:root.getElementById(prefix+"-control")
    });
  }
  async radioAction(service, data) {
    let success = false;
    try {
      await this._hass.callService("media_player", service, data);
      this._radioError = "";
      success = true;
    } catch {
      this._radioError = "Opdracht mislukt. Controleer de mediaspeler.";
    }
    if(service!=="volume_set"||!success)this.render();
    return success;
  }
  layoutText(nl,en) { return String(this._hass?.language||'nl').startsWith('en')?en:nl; }
  lyricsEntity(value){return typeof value==="string"&&/^sensor\.[a-z0-9_]+$/.test(value)?value:"";}
  layoutSegments(includeLyrics=false) {
    return [["music-card",this.layoutText("Nu op de radio","Now playing")],["program-card",this.layoutText("Radioprogramma","Radio programme")],["countdown-card","Countdown"],["tracks-card",this.layoutText("Volgende nummers","Next tracks")],["recent-panel",this.layoutText("Recent afgespeeld","Recently played")],["monitor-card",this.layoutText("Servermonitoring","Server monitoring")],["progress-card",this.layoutText("Ranglijstvoortgang","Ranking progress")],["companion-card","Top 2000 Companion"],["current-history-card",this.layoutText("Nummerinformatie & historie","Track information & history")],["artist-stats-card",this.layoutText("Artiestenstatistieken","Artist statistics")],...(includeLyrics?[["lyrics-card",this.layoutText("Songtekst","Lyrics")]]:[]),["votes-panel",this.layoutText("Mijn stemlijst","My voting list")],["timeline-panel",this.layoutText("Live tijdlijn","Live timeline")],["day-planning-panel",this.layoutText("Dagplanning","Daily schedule")],["favorites-panel",this.layoutText("Favorieten","Favorites")],["ranking-panel",this.layoutText("Ranglijst zoeken","Search ranking")],["insights-panel","Top 2000 Insights"]];
  }
  lyricsContent(layout,live,states,test=false){
    if(test||!layout.lyricsEntity||layout.hidden.includes("lyrics-card")||live.playing_music!==true||live.connected!==true||["news","advertisement","program","transition"].includes(live.metadata_status))return "";
    const sensor=states[layout.lyricsEntity],attrs=sensor?.attributes||{};
    const normalize=value=>typeof value==="string"?value.normalize("NFKC").toLowerCase().replace(/\s+/g," ").trim():"";
    if(sensor?.state!=="on"||!normalize(live.artist)||!normalize(live.title)||normalize(live.artist)!==normalize(attrs.media_artist)||normalize(live.title)!==normalize(attrs.media_title))return "";
    return typeof attrs.media_lyrics==="string"?attrs.media_lyrics.trim():"";
  }
  spoilerKey() { return "top2000.spoiler.v1."+ (this._hass?.user?.id || "default"); }
  spoilerEnabled() {
    const key=this.spoilerKey();
    if(this._spoilerKey===key)return this._spoilerEnabled;
    this._spoilerKey=key;
    try { this._spoilerEnabled=localStorage.getItem(key)==="true"; }
    catch { this._spoilerEnabled=false; }
    return this._spoilerEnabled;
  }
  toggleSpoilers() {
    this.closeFullscreenHistory();
    this._spoilerEnabled=!this.spoilerEnabled();
    try { localStorage.setItem(this.spoilerKey(),String(this._spoilerEnabled)); } catch {}
    this._html=null;
    this.render();
  }
  layoutKey(profile) { return "top2000.layout.v1."+ (this._hass.user?.id || "default")+(profile?"."+profile:""); }
  trackCount(value,fallback) { return Number.isInteger(Number(value))&&Number(value)>=1?Math.min(50,Number(value)):fallback; }
  monitorMode(saved,fullscreen=false) {
    return ["status","tile","hidden"].includes(saved.monitorMode)?saved.monitorMode:
      !fullscreen&&Array.isArray(saved.hidden)&&saved.hidden.includes("monitor-card")?"hidden":"status";
  }
  detailTiles(){return ["current-history-card","artist-stats-card"];}
  nowPlayingDetailsLayout(saved){
    // Separate panels are strictly opt-in: older saved ordering, visibility
    // and list preferences must never select the new presentation.
    return saved.nowPlayingDetailsLayout==="panels"?"panels":"inline";
  }
  setNowPlayingDetailsLayout(draft,value){
    if(!["inline","panels"].includes(value))return;
    if(draft.nowPlayingDetailsLayout!==value&&value==="panels")draft.hidden=draft.hidden.filter(id=>!this.detailTiles().includes(id));
    draft.nowPlayingDetailsLayout=value;
  }
  fullscreenSegments(includeMonitor=false,includeLyrics=false) {
    return ["music-card","countdown-card","program-card","tracks-card","recent-panel","progress-card","companion-card",...this.detailTiles(),...(includeLyrics?["lyrics-card"]:[]),...(includeMonitor?["monitor-card"]:[])];
  }
  fullscreenPreset(preset="standard") {
    const defaults={lyricsEntity:"",sizeMode:"original",tileSizes:{},preset:"standard",cover:"large",coverStyle:"standard",font:"auto",programSize:"normal",monitorMode:"status",header:true,nextCount:5,recentCount:3,currentStats:false,queueStats:false,trackDetails:false,trackInfoMode:"classic",nowPlayingDetailsLayout:"inline",nextHero:"off",heroCover:"normal",factsMode:"off",liveStats:"off",hidden:["recent-panel","companion-card",...this.detailTiles()]};
    const variants={
      standard:{},
      queue:{nextCount:"auto",cover:"large"},
      artwork:{cover:"xl",hidden:["recent-panel","tracks-card","program-card","companion-card",...this.detailTiles()]},
      compact:{cover:"normal",font:"normal",hidden:["companion-card",...this.detailTiles()],nextCount:"auto"},
      lyrics:{cover:"normal",font:"normal",hidden:["recent-panel","companion-card","countdown-card",...this.detailTiles()],nextCount:5}
    };
    const selected=typeof preset==="string"&&Object.hasOwn(variants,preset)?preset:"standard";
    // Match the actual reading order of each existing preset.
    const order=selected==="queue"
      ?["music-card","program-card","recent-panel","progress-card","countdown-card","companion-card",...this.detailTiles(),"tracks-card"]
      :selected==="artwork"
        ?["music-card","program-card","tracks-card","recent-panel","progress-card","countdown-card","companion-card",...this.detailTiles()]
        :this.fullscreenSegments();
    return {...defaults,...variants[selected],preset:selected,order,customOrder:false};
  }
  changeFullscreenPreset(layout,preset) {
    // A visual preset must not disconnect an already configured source.
    const lyricsEntity=this.lyricsEntity(layout.lyricsEntity);
    const next=this.fullscreenPreset(preset);
    if(lyricsEntity&&preset!=="lyrics"&&layout.hidden?.includes("lyrics-card"))next.hidden.push("lyrics-card");
    return this.validateFullscreen({...next,lyricsEntity});
  }
  validateFullscreenSizes(value) {
    const sizes={};
    if(!value||typeof value!=="object"||Array.isArray(value))return sizes;
    for(const id of this.fullscreenSegments(true,true)){
      const size=Object.hasOwn(value,id)?value[id]:null;
      if(!size||typeof size!=="object"||Array.isArray(size))continue;
      const width=["3","4","6","8","12"].includes(size.width)?size.width:"auto";
      const height=["1","2","3"].includes(size.height)?size.height:"auto";
      if(width!=="auto"||height!=="auto")sizes[id]={width,height};
    }
    return sizes;
  }
  fullscreenTileSize(layout,id,count) {
    // Relative sizes, not pixel dimensions: the same choices scale with the
    // display. Information-heavy cards get more space in automatic mode.
    const suggested={
      "music-card":[6,layout.factsMode==="expanded"?3:2],
      "tracks-card":[4,layout.nextCount==="auto"||layout.nextCount>6||layout.nextHero==="on"?3:2],
      "recent-panel":[4,layout.recentCount>5?3:layout.recentCount<=3?1:2],
      "current-history-card":[6,2],"artist-stats-card":[6,2],"lyrics-card":[6,3],
      "companion-card":[4,2],"program-card":[3,layout.programSize==="compact"?1:2],
      "progress-card":[3,layout.liveStats==="expanded"?2:1],
      "countdown-card":[3,1],"monitor-card":[4,1]
    };
    const [width,height]=suggested[id]||[4,1],size=layout.tileSizes?.[id]||{};
    const autoWidth=count===1?12:count===2?6:width;
    return {width:["3","4","6","8","12"].includes(size.width)?Number(size.width):autoWidth,
      height:["1","2","3"].includes(size.height)?Number(size.height):height};
  }
  flexibleFullscreenPlacement(layout,visible) {
    const placement={},occupied=[],ordered=[...new Set([...layout.order,...visible])].filter(id=>visible.includes(id));
    // Pack in reading order in a 12-column grid. A manual size is never
    // reduced to fit beside another tile; advance to the next free position.
    let cursor=0,lastRow=0;
    for(const id of ordered){
      const {width,height}=this.fullscreenTileSize(layout,id,ordered.length);
      let row,col;
      for(let pos=cursor;;pos++){
        row=Math.floor(pos/12);col=pos%12;
        if(col+width>12)continue;
        let free=true;
        for(let y=row;y<row+height&&free;y++)for(let x=col;x<col+width;x++)if(occupied[y]?.[x]){free=false;break;}
        if(free){cursor=pos+1;break;}
      }
      for(let y=row;y<row+height;y++){occupied[y]??=Array(12).fill(false);for(let x=col;x<col+width;x++)occupied[y][x]=true;}
      placement[id]={column:[col+1,col+width+1],row:[row+1,row+height+1]};
      lastRow=Math.max(lastRow,row+height);
    }
    // Expand only automatic widths into empty cells on their right. Manual
    // widths remain exact, and no existing tile can be covered.
    for(const id of ordered){
      const pos=placement[id],size=layout.tileSizes?.[id];
      if(["3","4","6","8","12"].includes(size?.width))continue;
      let end=pos.column[1]-1;
      while(end<12&&Array.from({length:pos.row[1]-pos.row[0]},(_,i)=>pos.row[0]-1+i).every(y=>!occupied[y]?.[end])){
        for(let y=pos.row[0]-1;y<pos.row[1]-1;y++)occupied[y][end]=true;
        end++;
      }
      pos.column[1]=end+1;
    }
    return {placement,rows:Math.max(1,lastRow)};
  }
  validateFullscreen(saved) {
    if(!saved||typeof saved!=="object"||Array.isArray(saved))throw new Error("Invalid fullscreen layout");
    const defaults=this.fullscreenPreset(saved.preset);
    const lyricsEntity=this.lyricsEntity(saved.lyricsEntity);
    if(lyricsEntity)defaults.order.splice(defaults.preset==="queue"?defaults.order.length-1:defaults.order.length,0,"lyrics-card");
    const monitorMode=this.monitorMode(saved,true);
    if(monitorMode==="tile")defaults.order.splice(defaults.preset==="queue"?defaults.order.length-1:defaults.order.length,0,"monitor-card");
    const order=Array.isArray(saved.order)?[...new Set(saved.order.filter(id=>defaults.order.includes(id)))]:[];
    const hadCompanion=order.includes("companion-card");
    const hadDetails=this.detailTiles().filter(id=>order.includes(id));
    // Migrate old layouts without shifting the tall queue slot or enabling new tiles.
    for(const id of defaults.order)if(id!=="companion-card"&&id!=="monitor-card"&&id!=="lyrics-card"&&!this.detailTiles().includes(id)&&!order.includes(id))order.push(id);
    // Migrate old profiles without making a new optional tile visible or
    // changing the last (tall) slot in a custom queue layout.
    if(!hadCompanion)order.splice(defaults.preset==="queue"?Math.max(0,order.length-1):order.length,0,"companion-card");
    for(const id of this.detailTiles())if(!order.includes(id))order.splice(defaults.preset==="queue"?Math.max(0,order.length-1):order.length,0,id);
    if(lyricsEntity&&!order.includes("lyrics-card"))order.splice(defaults.preset==="queue"?Math.max(0,order.length-1):order.length,0,"lyrics-card");
    if(monitorMode==="tile"&&!order.includes("monitor-card"))order.splice(defaults.preset==="queue"?Math.max(0,order.length-1):order.length,0,"monitor-card");
    const hidden=Array.isArray(saved.hidden)?[...new Set(saved.hidden.filter(id=>id!=="music-card"&&this.fullscreenSegments(false,!!lyricsEntity).includes(id)))]:[...defaults.hidden];
    if(!hadCompanion&&!hidden.includes("companion-card"))hidden.push("companion-card");
    for(const id of this.detailTiles())if(!hadDetails.includes(id)&&!hidden.includes(id))hidden.push(id);
    return {...defaults,lyricsEntity,sizeMode:saved.sizeMode==="flexible"?"flexible":"original",tileSizes:this.validateFullscreenSizes(saved.tileSizes),monitorMode,order,customOrder:order.some((id,i)=>id!==defaults.order[i]),
      cover:["normal","large","xl"].includes(saved.cover)?saved.cover:defaults.cover,
      coverStyle:saved.coverStyle==="vinyl"?"vinyl":"standard",
      font:["auto","normal","large"].includes(saved.font)?saved.font:defaults.font,
      programSize:saved.programSize==="compact"?"compact":"normal",
      nextHero:saved.nextHero==="on"?"on":"off",heroCover:["off","small","normal","large"].includes(saved.heroCover)?saved.heroCover:"normal",factsMode:["compact","expanded"].includes(saved.factsMode)?saved.factsMode:"off",liveStats:["compact","expanded"].includes(saved.liveStats)?saved.liveStats:"off",
      currentStats:saved.currentStats===true,queueStats:saved.queueStats===true,trackDetails:saved.trackDetails===true,trackInfoMode:saved.trackInfoMode==="unified"?"unified":"classic",nowPlayingDetailsLayout:this.nowPlayingDetailsLayout(saved),
      header:typeof saved.header==="boolean"?saved.header:defaults.header,
      nextCount:saved.nextCount==="auto"?"auto":this.trackCount(saved.nextCount,defaults.nextCount),
      recentCount:this.trackCount(saved.recentCount,defaults.recentCount),
      hidden
    };
  }
  activeLayoutProfile(){return this._tvMode?"fullscreen":this.screenProfile();}
  readLayout(profile=this.activeLayoutProfile()) {
    if(profile==="fullscreen"&&this._tvMode&&this._fullscreenDraft)return this.validateFullscreen(this._fullscreenDraft);
    let saved={};
    try { saved=JSON.parse(localStorage.getItem(this.layoutKey(profile))||(profile!=="fullscreen"?localStorage.getItem(this.layoutKey()):null)||"{}")||{}; } catch {}
    const validate=profile==="fullscreen"?this.validateFullscreen.bind(this):saved=>this.validateLayout(saved,profile);
    try{return validate(saved);}catch{return validate({});}
  }
  defaultDesktopColumns(includeLyrics=false) {
    return {"music-card":0,"program-card":0,"countdown-card":1,"tracks-card":1,"recent-panel":1,"monitor-card":2,"progress-card":2,"companion-card":2,"current-history-card":0,"artist-stats-card":0,...(includeLyrics?{"lyrics-card":0}:{})};
  }
  desktopGroups(layout) {
    const groups=[[],[],[],[]];
    for(const id of layout.order)groups[layout.columns[id]??3].push(id);
    return groups;
  }
  validateLayout(saved,profile="desktop") {
    if(!saved || typeof saved!=="object" || Array.isArray(saved)) throw new Error("Invalid layout");
    const lyricsEntity=this.lyricsEntity(saved.lyricsEntity);
    const ids=this.layoutSegments(!!lyricsEntity).map(([id])=>id);
    const order=Array.isArray(saved.order)?[...new Set(saved.order.filter(id=>ids.includes(id)))]:[];
    for(const id of ids){
      if(order.includes(id))continue;
      const previous=ids.slice(0,ids.indexOf(id)).reverse().find(candidate=>order.includes(candidate));
      if(previous)order.splice(order.indexOf(previous)+1,0,id);
      else order.unshift(id);
    }
    const layout={lyricsEntity,order,hidden:Array.isArray(saved.hidden)?saved.hidden.filter(id=>ids.includes(id)):[],custom:saved.custom===true,compact:saved.compact===true,trackInfoMode:saved.trackInfoMode==="unified"?"unified":"classic",nowPlayingDetailsLayout:this.nowPlayingDetailsLayout(saved),coverStyle:saved.coverStyle==="vinyl"?"vinyl":"standard",nextHero:saved.nextHero==="on"?"on":"off",heroCover:["off","small","normal","large"].includes(saved.heroCover)?saved.heroCover:"normal",factsMode:["compact","expanded"].includes(saved.factsMode)?saved.factsMode:"off",liveStats:["compact","expanded"].includes(saved.liveStats)?saved.liveStats:"off",monitorMode:this.monitorMode(saved),programSize:saved.programSize==="compact"?"compact":"normal",nextCount:this.trackCount(saved.nextCount,5),recentCount:this.trackCount(saved.recentCount,3)};
    if(layout.hidden.includes("music-card"))for(const id of this.detailTiles())if(!saved.order?.includes?.(id)&&!layout.hidden.includes(id))layout.hidden.push(id);
    if(profile==="desktop"){
      const columns=this.defaultDesktopColumns(!!lyricsEntity),main=order.filter(id=>Object.hasOwn(columns,id));
      // Older custom profiles used a row-major grid. Retain the former
      // left/middle/right positions, but prevent cards from sharing row heights.
      if(saved.columns&&typeof saved.columns==="object"&&!Array.isArray(saved.columns)){
        for(const id of Object.keys(columns))if([0,1,2].includes(saved.columns[id]))columns[id]=saved.columns[id];
      }else if(layout.custom){
        const legacy=main.filter(id=>!this.detailTiles().includes(id)&&id!=="lyrics-card");
        if(legacy.some((id,i)=>id!==Object.keys(columns)[i]))legacy.forEach((id,i)=>{columns[id]=i%3;});
      }
      for(const id of this.detailTiles())if(!saved.order?.includes?.(id)&&!(id in (saved.columns||{})))columns[id]=columns["music-card"];
      if(lyricsEntity&&!saved.order?.includes?.("lyrics-card")&&!(saved.columns&&Object.hasOwn(saved.columns,"lyrics-card")))columns["lyrics-card"]=columns["music-card"];
      layout.columns=columns;
      layout.order=this.desktopGroups(layout).flat();
      layout.cover=["normal","large","xl"].includes(saved.cover)?saved.cover:"normal";
    }
    return layout;
  }
  fullscreenPlacement(layout, visible) {
    if(layout.sizeMode==="flexible")return this.flexibleFullscreenPlacement(layout,visible);
    const placement={};
    const placeLower=(lower,width)=>{
      // Only expand to a third row when Companion would otherwise squeeze
      // the lower tiles into unusually narrow columns.
      const limit=width===6?2:width===8?3:4;
      const count=Math.ceil(lower.length/limit);
      const groups=Array.from({length:count},(_,i)=>lower.slice(Math.floor(i*lower.length/count),Math.floor((i+1)*lower.length/count)));
      groups.forEach((group,row)=>group.forEach((id,i)=>placement[id]={
        column:[1+Math.floor(i*width/group.length),1+Math.floor((i+1)*width/group.length)],row:[row+2,row+3]
      }));
      return groups.length+1;
    };
    if(layout.preset==="lyrics"&&visible.includes("lyrics-card")){
      // Keep the lyrics in a dedicated full-height half of the screen.
      const ordered=[...new Set([...layout.order,...visible])].filter(id=>visible.includes(id)&&id!=="lyrics-card");
      const upper=ordered.shift();
      if(upper)placement[upper]={column:[1,7],row:[1,2]};
      const rows=upper?placeLower(ordered,6):1;
      placement["lyrics-card"]={column:[upper?7:1,13],row:[1,rows+1]};
      return {placement,rows};
    }
    if(layout.customOrder){
      const ordered=layout.order.filter(id=>visible.includes(id));
      // Reassign the preset's large and small slots in the selected order.
      // For the queue preset the last visible card occupies the tall right column.
      const tall=layout.preset==="queue"&&ordered.length>1?ordered.pop():null;
      const width=tall?8:12;
      const topCount=!tall&&layout.preset!=="artwork"&&ordered.length>1?2:1;
      const upper=ordered.slice(0,topCount),lower=ordered.slice(topCount);
      if(upper.length===2){
        placement[upper[0]]={column:[1,9],row:[1,2]};
        placement[upper[1]]={column:[9,13],row:[1,2]};
      }else if(upper.length)placement[upper[0]]={column:[1,width+1],row:[1,2]};
      const rows=placeLower(lower,width);
      if(tall)placement[tall]={column:[9,13],row:[1,rows+1]};
      return {placement,rows};
    }
    const has=id=>visible.includes(id);
    const queue=layout.preset==="queue"&&has("tracks-card");
    const right=queue?8:12;
    const countdown=!queue&&layout.preset!=="artwork"&&has("countdown-card");
    const lower=["program-card","tracks-card","recent-panel","progress-card","countdown-card","companion-card",...this.detailTiles(),"lyrics-card","monitor-card"].filter(id=>has(id)&&!(queue&&id==="tracks-card")&&!(countdown&&id==="countdown-card"));
    const musicEnd=countdown?8:right;
    placement["music-card"]={column:[1,musicEnd+1],row:[1,2]};
    if(countdown)placement["countdown-card"]={column:[9,13],row:[1,2]};
    const rows=placeLower(lower,right);
    if(queue)placement["tracks-card"]={column:[9,13],row:[1,rows+1]};
    return {placement,rows};
  }
  placeFullscreen(root, layout) {
    const grid=root.querySelector(".grid"),main=root.querySelector("main");
    if(!grid||!main)return;
    main.dataset.tvPreset=layout.preset;main.dataset.tvCover=layout.cover;main.dataset.tvFont=layout.font;
    const visible=this.fullscreenSegments(layout.monitorMode==="tile",!!layout.lyricsEntity).filter(id=>{const node=root.querySelector("."+id);return node&&!node.hidden;});
    const {placement,rows}=this.fullscreenPlacement(layout,visible);
    grid.dataset.tvRows=String(rows);
    main.dataset.tvSizeMode=layout.sizeMode;
    if(layout.sizeMode==="flexible")grid.style.gridTemplateRows="repeat("+rows+",minmax(76px,1fr))";
    else grid.style.gridTemplateRows="";
    for(const [id,pos] of Object.entries(placement)){
      const node=root.querySelector("."+id);
      node.style.gridColumn=pos.column.join(" / ");node.style.gridRow=pos.row.join(" / ");
    }
    const header=root.querySelector("header"),actions=root.querySelector(".header-actions");
    if(!layout.header&&header&&actions){
      const toolbar=document.createElement("div");toolbar.className="fullscreen-toolbar";
      toolbar.append(actions);header.after(toolbar);header.hidden=true;
    }
    this._tvObserver?.disconnect();
    this.resizeFullscreenPreview(root);
    // Give fixed-content tiles a measurable inner box. Grid dimensions stay
    // unchanged, even when the Companion loads its data asynchronously.
    for(const id of ["program-card","companion-card","countdown-card","progress-card","monitor-card"]){
      const card=root.querySelector("."+id);
      if(!card||card.hidden||card.querySelector(".tv-fit-content"))continue;
      const content=document.createElement("div");content.className="tv-fit-content";
      content.append(...card.childNodes);card.append(content);
    }
    this.fitFullscreenTiles(root);
    this.fitFullscreenTracks(root);
    if(globalThis.ResizeObserver){
      this._tvObserver=new ResizeObserver(()=>{
        this.fitFullscreenTiles(root);this.fitFullscreenTracks(root);
      });
      this._tvObserver.observe(grid);
      for(const content of root.querySelectorAll(".tv-fit-content")){
        this._tvObserver.observe(content);
        this._tvObserver.observe(content.parentElement);
      }
    }
  }
  resizeFullscreenPreview(root) {
    const main=root?.querySelector("main"),editor=this._fullscreenEditor;
    if(!main||!editor)return;
    main.inert=true;
    const width=main.offsetWidth,height=main.offsetHeight;
    if(!width||!height)return;
    const narrow=width<760;
    editor.classList.toggle("preview-bottom",narrow);
    const availableWidth=narrow?width:width-editor.offsetWidth-12;
    const availableHeight=narrow?height-editor.offsetHeight-12:height;
    const scale=Math.max(.01,Math.min(1,availableWidth/width,availableHeight/height));
    this._fullscreenPreviewScale=scale;
    main.style.transformOrigin="top left";
    main.style.transform="translate("+Math.max(0,(availableWidth-width*scale)/2)+"px,"+Math.max(0,(availableHeight-height*scale)/2)+"px) scale("+scale+")";
  }
  dismissFullscreenEditor(redraw=true) {
    if(!this._fullscreenEditor)return;
    this._fullscreenEditor.remove();
    this._fullscreenEditor=null;this._fullscreenDraft=null;this._fullscreenEditorUser=null;this._fullscreenPreviewScale=1;
    this._layoutEditing=false;this._html=null;
    if(redraw){this.render();this.shadowRoot?.querySelector(".dashboard-edit")?.focus?.();}
  }
  fitFullscreenTiles(root) {
    if(!root||!this._tvMode)return;
    const portrait=globalThis.matchMedia?.("(max-width:850px) and (orientation:portrait)")?.matches;
    for(const content of root.querySelectorAll(".tv-fit-content")){
      const card=content.parentElement;
      if(!card||card.hidden||!card.clientHeight||!card.clientWidth)continue;
      const expanded=content.querySelector("top2000-companion")?.shadowRoot?.getElementById("companion-more")?.open;
      // Expanded settings are intentionally scrollable. Keep controls readable
      // rather than shrinking an arbitrary number of personal tracks.
      const scroll=card.scrollTop;
      content.style.zoom="1";
      if(!portrait&&!expanded){
        const fits=()=>card.scrollHeight<=card.clientHeight+1&&card.scrollWidth<=card.clientWidth+1;
        if(!fits()){
          let low=.72,high=1;
          content.style.zoom=String(low);
          if(fits()){
            for(let step=0;step<7;step++){
              const mid=(low+high)/2;content.style.zoom=String(mid);
              if(fits())low=mid;else high=mid;
            }
          }
          content.style.zoom=String(low);
        }
      }
      card.scrollTop=expanded?scroll:0;
    }
  }
  fitFullscreenTracks(root) {
    if(!root||!this._tvMode||this.readLayout("fullscreen").nextCount!=="auto")return;
    const card=root.querySelector(".tracks-card");
    if(!card||card.hidden||!card.clientHeight)return;
    const rows=Array.from(card.querySelectorAll(".tv-track-row, details.track-history"));
    if(!rows.length)return;
    card.scrollTop=0;
    rows.forEach(row=>{row.hidden=false;});
    const footer=card.querySelector("p.muted");
    // Reserve room for the label and explanatory footer, then fit complete rows.
    const bottom=card.getBoundingClientRect().bottom;
    const scale=this._fullscreenPreviewScale||1;
    const padding=(parseFloat(globalThis.getComputedStyle?.(card).paddingBottom)||0)*scale;
    const footerHeight=footer?footer.getBoundingClientRect().height+(parseFloat(globalThis.getComputedStyle?.(footer).marginTop)||0)*scale:0;
    let count=0;
    for(const row of rows){
      if(count===0||row.getBoundingClientRect().bottom<=bottom-padding-footerHeight+scale)count++;
      else break;
    }
    rows.forEach((row,i)=>{row.hidden=i>=count;});
  }
  fullscreenHistoryAllowed(layout=this.readLayout("fullscreen")) {
    return !!this._tvMode&&!this.spoilerEnabled()&&(layout.trackInfoMode==="unified"||layout.trackDetails===true);
  }
  trackMovement(track,layout,spoiler,esc) {
    return !spoiler&&(!this._tvMode||layout.trackInfoMode==="unified"||layout.queueStats===true)?fullscreenMovement(track,esc):"";
  }
  optionalData(key, request, valid, ttl=3600000, retry=15000) {
    if(typeof this._hass?.callWS!=="function")return null;
    const cache=this._optionalData??=new Map();
    key=JSON.stringify([this._hass.user?.id,request.entity_id,key]);
    const old=cache.get(key);
    if(old&&(old.pending||old.until>Date.now()))return old.value??null;
    const entry={pending:true,value:old?.value??null,until:0};
    cache.set(key,entry);
    if(cache.size>32)for(const [id,value] of cache){if(!value.pending&&id!==key){cache.delete(id);break;}}
    Promise.resolve().then(()=>this._hass.callWS(request)).then(result=>{
      if(cache.get(key)!==entry)return;
      entry.value=valid(result)?result:null;
      entry.until=Date.now()+(entry.value?ttl:retry);
    }).catch(()=>{entry.until=Date.now()+retry;}).finally(()=>{
      entry.pending=false;
      if(this.isConnected)this.render();
    });
    return entry.value;
  }
  nextHeroMarkup(track,year,layout,entity,esc,enabled) {
    if(!enabled||layout.nextHero!=="on"||!track||this.spoilerEnabled())return "";
    let url="/top2000-artwork-fallback.png";
    if(layout.heroCover!=="off"&&Number.isInteger(year)&&Number.isInteger(track.position)){
      const result=this.optionalData(["cover",year,track.position,track.artist,track.title],
        {type:"top2000/companion",entity_id:entity,year,position:track.position},
        r=>r?.year===year&&r.position===track.position&&typeof r.cover_url==="string"&&/^https:\/\//.test(r.cover_url));
      if(result)url=result.cover_url;
    }
    const cover=layout.heroCover==="off"?"":'<img class="next-hero-cover" alt="" referrerpolicy="no-referrer" src="'+esc(url)+'">';
    return '<div class="next-hero hero-'+layout.heroCover+'">'+cover+'<div class="next-hero-copy"><small>'+this.layoutText("Hierna op NPO Radio 2","Next on NPO Radio 2")+'</small><b>#'+esc(track.position)+'</b> <strong>'+esc(track.artist)+'</strong><span>'+esc(track.title)+'</span>'+this.trackMovement(track,layout,false,esc)+'</div></div>';
  }
  factsMarkup(a,layout,entity,esc) {
    if(layout.factsMode==="off"||!a.matched||!a.title||!a.artist)return "";
    const history=Array.isArray(a.history)?a.history.filter(r=>Number.isInteger(r.year)&&Number.isInteger(r.position)):[];
    const facts=[];
    if(Number.isInteger(a.release_year)&&a.release_year>=1900&&a.release_year<=a.list_year)facts.push(this.layoutText("Uitgebracht in ","Released in ")+a.release_year);
    if(history.length){
      facts.push((a.history_complete?this.layoutText("Eerste notering: ","First entry: "):this.layoutText("Eerste bekende notering: ","First known entry: "))+Math.min(...history.map(r=>r.year)));
      facts.push(history.length+" "+this.layoutText(a.history_complete?"noteringen":"bekende noteringen","known entries"));
      if(Number.isInteger(a.best_position))facts.push(this.layoutText("Beste bekende positie: #","Best known position: #")+a.best_position);
    }
    if(Number.isInteger(a.artist_edition_count)&&a.artist_edition_count>0)facts.push(a.artist_edition_count+" "+this.layoutText("nummers van deze artiest in de editie","tracks by this artist in the edition"));
    let article="";
    const position=a.position??a.historical_position;
    if(layout.factsMode==="expanded"&&Number.isInteger(position)&&Number.isInteger(a.list_year)){
      const result=this.optionalData(["facts",a.list_year,position,a.artist,a.title],{type:"top2000/ranking",entity_id:entity,year:a.list_year,facts_position:position},r=>r?.year===a.list_year&&r.position===position&&!!r.article,86400000,60000);
      const item=result?.article;
      if(item&&/^https:\/\/(nl|en)\.wikipedia\.org\/wiki\//.test(item.url))article='<p class="facts-excerpt">'+esc(item.text)+'</p><div class="facts-links"><a class="facts-read-more" target="_blank" rel="noopener noreferrer" href="'+esc(item.url)+'">'+this.layoutText("Lees verder op Wikipedia","Read more on Wikipedia")+'</a><small>'+esc(item.source)+' · <a target="_blank" rel="noopener noreferrer" href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA</a></small></div>';
      else article='<small>'+this.layoutText("Geen achtergrondinformatie beschikbaar of nog bezig met ophalen.","Background information unavailable or loading.")+'</small>';
    }
    if(!facts.length&&!article)return "";
    return '<div class="music-facts"><div class="eyebrow">'+this.layoutText("OVER DIT NUMMER","ABOUT THIS TRACK")+'</div><div class="fact-lines">'+facts.map(f=>'<span>'+esc(f)+'</span>').join("")+'</div>'+article+'</div>';
  }
  liveStatsMarkup(live,layout,entity,esc) {
    if(layout.liveStats==="off")return "";
    const t=this.layoutText.bind(this);
    if(!live.ranking_active||!Number.isInteger(live.ranking_played))return '<div class="live-stats"><div class="eyebrow">'+t("LIVE STATISTIEKEN","LIVE STATISTICS")+'</div><small>'+t("Beschikbaar bij bevestigde live notering.","Available with a confirmed live ranking.")+'</small></div>';
    const played=live.ranking_played,year=live.list_year;
    const result=this.optionalData(["live-stats",year,played],{type:"top2000/ranking",entity_id:entity,live_insights:true},r=>r?.year===year&&r.played===played&&Array.isArray(r.decades));
    const metrics=result?[[result.artist_count,t("Artiesten","Artists")],...(Number.isInteger(result.incoming)?[[result.incoming,t("Niet in vorige editie","Not in previous edition")]]:[])]:[];
    const rows=result&&layout.liveStats==="expanded"?result.decades.map(r=>'<div class="fact-decade"><span>'+esc(r.decade)+'</span><div class="bar"><i style="width:'+Math.max(0,Math.min(100,r.count/Math.max(1,played)*100))+'%"></i></div><b>'+esc(r.count)+'</b></div>').join(""):'';
    const movers=result&&layout.liveStats==="expanded"?[["biggest_rise",t("Grootste stijger","Biggest rise")],["biggest_fall",t("Grootste daler","Biggest fall")]].filter(([k])=>result[k]).map(([k,label])=>'<small>'+esc(label)+': '+esc(result[k].artist)+' – '+esc(result[k].title)+' ('+(result[k].change>0?"+":"")+esc(result[k].change)+')</small>').join(""):'';
    return '<div class="live-stats"><div class="eyebrow">'+t("LIVE STATISTIEKEN","LIVE STATISTICS")+'</div>'+ (result?'<div class="fact-lines">'+metrics.map(([n,label])=>'<span><strong>'+esc(n)+'</strong> '+esc(label)+'</span>').join("")+'</div>'+rows+movers+(rows?'<small>'+t("Onbekend uitgavejaar: ","Unknown release year: ")+esc(result.unknown_release_year)+'</small>':''):'<small>'+t("Statistieken ophalen…","Loading statistics…")+'</small>')+'<small>'+t("Op basis van gepasseerde ranglijstposities, niet gemeten luistertijd.","Based on passed ranking positions, not measured listening.")+'</small></div>';
  }
  trackRowContent(track,layout,esc,spoiler=this.spoilerEnabled()) {
    const inferred=track.inferred===true?'<small>'+esc(this.layoutText("Volgens ranglijst","According to ranking"))+'</small>':"";
    return '<b>#'+esc(track.position)+'</b><span>'+esc(track.artist)+'<small>'+esc(track.title)+'</small>'+inferred+'</span>'+this.trackMovement(track,layout,spoiler,esc);
  }
  trackHistoryKey(track,year,list) {
    return JSON.stringify([list,year,track.position,track.artist,track.title]);
  }
  fullscreenTrackMarkup(track,index,year,layout,esc,list="upcoming",hero="") {
    const content=hero||this.trackRowContent(track,layout,esc);
    const cls=hero?"tv-track-row next-hero-row":"track tv-track-row";
    const attr=list==="recent"?"data-tv-recent":"data-tv-track";
    return this.fullscreenHistoryAllowed(layout)
      ?'<button type="button" class="'+cls+' tv-track-button" '+attr+'="'+index+'" data-focus-key="'+esc(year)+'-'+esc(track.position)+'">'+content+'</button>'
      :'<div class="'+cls+'">'+content+'</div>';
  }
  inlineTrackMarkup(track,index,year,layout,esc,list="upcoming",hero="") {
    const content=hero||this.trackRowContent(track,layout,esc);
    const cls=hero?"next-hero-row":"track";
    if(this.spoilerEnabled())return '<div class="'+cls+'">'+content+'</div>';
    const key=this.trackHistoryKey(track,year,list);
    const supplied=Array.isArray(track.history)&&track.history.length;
    return '<details class="track-history" data-history-list="'+list+'" data-history-index="'+index+'" data-history-key="'+esc(key)+'"><summary class="'+cls+'">'+content+'</summary><div class="track-history-content" data-ready="'+(supplied?"true":"false")+'">'+(supplied?(window.top2000TrackHistoryDetail?.(track,year,esc)||'<p class="muted">Geen eenduidige nummerhistorie beschikbaar.</p>'):"")+'</div></details>';
  }
  legacyRecentMarkup(track,index,year,layout,esc) {
    const content=this.trackRowContent(track,layout,esc);
    return this.spoilerEnabled()?'<div class="track">'+content+'</div>'
      :'<button type="button" class="track recent-history-button" data-legacy-recent="'+index+'" data-focus-key="'+esc(year)+'-'+esc(track.position)+'">'+content+'</button>';
  }
  async fetchTrackHistory(track,year,entity,verifiedRecent=false) {
    if(!track||!Number.isInteger(year)||year<1999||year>2100||!Number.isInteger(track.position)||track.position<1||track.position>2000)return null;
    if(Array.isArray(track.history)&&track.history.length)return track;
    const cache=this._trackHistoryRequests??=new Map();
    const key=JSON.stringify([this._hass.user?.id,entity,year,track.position,track.artist,track.title,verifiedRecent]);
    const old=cache.get(key);
    if(old&&old.until>Date.now())return old.promise;
    if(cache.size>=100)cache.delete(cache.keys().next().value);
    const entry={until:Date.now()+3600000};
    entry.promise=Promise.resolve(this._hass.callWS({type:"top2000/ranking",entity_id:entity,query:"#"+track.position,offset:0})).then(data=>{
      // Recent rows are recorded from the confirmed live ranking or the official
      // preceding rankings. Their edition and rank are authoritative; the
      // broadcast may use different spelling or a radio-edit title.
      const match=data?.year===year&&data.tracks?.find(t=>t.position===track.position&&(verifiedRecent||(t.artist===track.artist&&t.title===track.title)));
      if(!match&&cache.get(key)===entry)cache.delete(key);
      return match||null;
    }).catch(error=>{if(cache.get(key)===entry)cache.delete(key);throw error;});
    cache.set(key,entry);
    return entry.promise;
  }
  bindInlineTrackHistory(root,upcoming,recent,year,entity,esc,opened) {
    if(this._tvMode||this.spoilerEnabled())return;
    const user=this._hass.user?.id;
    for(const row of root.querySelectorAll?.("details[data-history-key]")||[]){
      const list=row.dataset.historyList,index=Number(row.dataset.historyIndex);
      const track=(list==="recent"?recent:upcoming)[index],edition=list==="recent"?track?.year:year;
      if(!track)continue;
      const body=row.querySelector(".track-history-content");
      if(!body)continue;
      const state=opened.get(row.dataset.historyKey);
      const restoreNested=()=>{const nested=body.querySelector("details.history-all");if(nested&&state?.all)nested.open=true;};
      const load=async()=>{
        if(!row.open||body.dataset.ready==="true"||body.dataset.loading==="true"||this.spoilerEnabled())return;
        body.dataset.loading="true";
        body.textContent=this.layoutText("Nummerhistorie ophalen…","Loading track history…");
        const valid=()=>row.isConnected&&row.open&&!this._tvMode&&!this.spoilerEnabled()&&this._hass.user?.id===user;
        try{
          const match=await this.fetchTrackHistory(track,edition,entity,list==="recent");
          if(!valid())return;
          body.innerHTML=match?(window.top2000TrackHistoryDetail?.(match,edition,esc)||'<p class="muted">Geen eenduidige nummerhistorie beschikbaar.</p>'):'<p class="muted">Nummerhistorie niet beschikbaar voor deze editie.</p>';
          body.dataset.ready=match?"true":"false";
          restoreNested();
        }catch{if(valid())body.textContent=this.layoutText("Nummerhistorie kon niet worden opgehaald. Open opnieuw om het nog eens te proberen.","Unable to retrieve history. Open again to retry.");}
        finally{body.dataset.loading="false";}
      };
      row.ontoggle=()=>{if(row.open)load();};
      if(state?.open){row.open=true;restoreNested();load();}
    }
  }
  playlistHealth(live) {
    const t=this.layoutText.bind(this);
    if(live.playlist_state==="outage")return {level:"metadata-outage",label:t("Vermoedelijk uitgevallen","Likely unavailable")};
    if(live.playlist_state==="unknown")return {level:"unknown",label:t("Onbekend","Unknown")};
    if(live.playlist_state==="delayed"||live.playlist_delayed===true)return {level:"warning",label:t("Vertraagd","Delayed")};
    if(live.playlist_state==="program")return {level:"ok",label:t("Radioprogramma","Radio programme")};
    if(live.playlist_delayed!==false&&live.playlist_state!=="current")return {level:"unknown",label:t("Onbekend","Unknown")};
    if(live.playlist_active===false||live.playing_music!==true){
      if(["program","news","advertisement"].includes(live.metadata_status))return {level:"ok",label:t("Radioprogramma","Radio programme")};
      return {level:"unknown",label:t("Onbekend","Unknown")};
    }
    return {level:"ok",label:t("Actueel","Current")};
  }
  serverHealth(live,program) {
    if(live.connected===false)return {level:"offline",label:this.layoutText("Radiostream offline","Radio stream offline")};
    const playlist=this.playlistHealth(live);
    if(playlist.level!=="ok")return {level:playlist.level==="metadata-outage"?"metadata-outage":"warning",label:this.layoutText("NPO-metadata","NPO metadata")+": "+playlist.label};
    const ready=live.connected===true&&Number(live.list_year)>0&&Number(live.total)===2000&&program.program_available===true&&!program.program_stale;
    return ready?{level:"ok",label:this.layoutText("Serverstatus: actief","Server status: active")}:
      {level:"warning",label:this.layoutText("Serverstatus: controle nodig","Server status: check required")};
  }
  closeMonitor() {
    const dialog=this._monitorDialog;
    if(!dialog)return;
    this._monitorDialog=null;this._monitorDialogUser=null;
    dialog.close?.();dialog.remove();
    this.shadowRoot?.getElementById("monitor-toggle")?.focus?.();
  }
  openMonitor() {
    if(this._monitorDialog||this._layoutEditing||this.readLayout().monitorMode!=="status")return;
    this.closeFullscreenHistory();
    const root=this.shadowRoot,dialog=document.createElement("dialog");
    dialog.id="monitor-dialog";dialog.setAttribute("aria-labelledby","monitor-title");
    dialog.innerHTML='<div class="tv-history-heading"><h2 id="monitor-title">'+this.layoutText("Servermonitoring","Server monitoring")+'</h2><button type="button" class="tv-history-close" autofocus aria-label="'+this.layoutText("Sluiten","Close")+'">✕</button></div><div class="monitor-dialog-body">'+(this._monitorRows||"")+'</div>';
    const close=()=>{if(this._monitorDialog===dialog)this.closeMonitor();};
    dialog.querySelector(".tv-history-close").onclick=close;
    dialog.addEventListener("cancel",e=>{e.preventDefault();close();});
    dialog.addEventListener("close",close);
    this._monitorDialog=dialog;this._monitorDialogUser=this._hass.user?.id;root.append(dialog);
    try{dialog.showModal();}catch{close();}
  }
  closeFullscreenHistory() {
    const dialog=this._historyDialog;
    if(!dialog)return;
    this._historyDialog=null;
    dialog.close?.();
    dialog.remove();
    const root=this.shadowRoot;
    (root?.querySelector?.(dialog._returnSelector||"#tv-current-history")||root?.querySelector?.(".dashboard-edit"))?.focus?.();
  }
  currentFullscreenHistoryAllowed(layout=this.readLayout("fullscreen")){
    return this.fullscreenHistoryAllowed(layout)&&layout.nowPlayingDetailsLayout==="inline"&&(layout.trackInfoMode==="unified"?layout.currentStats:layout.trackDetails);
  }
  async openFullscreenHistory(track,year,entity,returnSelector,esc,legacyRecent=false,verifiedRecent=legacyRecent) {
    const current=returnSelector==="#tv-current-history";
    const allowed=()=>!this.spoilerEnabled()&&(current?this.currentFullscreenHistoryAllowed():legacyRecent?this.readLayout().trackInfoMode!=="unified":this.fullscreenHistoryAllowed());
    if(this._layoutEditing||!allowed()||!track||!Number.isInteger(year)||year<1999||year>2100)return;
    this.closeFullscreenHistory();
    const root=this.shadowRoot, dialog=document.createElement("dialog");
    dialog.id="fullscreen-history-dialog";dialog._returnSelector=returnSelector;dialog._legacyRecent=legacyRecent;dialog._current=current;dialog._user=this._hass.user?.id;
    dialog.setAttribute("aria-labelledby","tv-history-title");
    dialog.innerHTML='<div class="tv-history-heading"><div><div class="eyebrow">'+esc(year)+' · Nummerinformatie</div><h2 id="tv-history-title">'+esc(track.artist)+' – '+esc(track.title)+'</h2></div><button type="button" class="tv-history-close" autofocus aria-label="Sluiten">✕</button></div><div class="tv-history-body" aria-live="polite"></div>';
    const body=dialog.querySelector(".tv-history-body");
    const close=()=>{if(this._historyDialog===dialog)this.closeFullscreenHistory();};
    dialog.querySelector(".tv-history-close").onclick=close;
    dialog.addEventListener("cancel",e=>{e.preventDefault();close();});
    dialog.addEventListener("close",close);
    this._historyDialog=dialog;root.append(dialog);
    try{dialog.showModal();}catch{close();return;}
    const valid=()=>this._historyDialog===dialog&&allowed()&&dialog._user===this._hass.user?.id;
    const display=detail=>{
      if(!valid())return;
      body.innerHTML=window.top2000TrackHistoryDetail?.(detail,year,esc)||'<p class="muted">Geen eenduidige nummerhistorie beschikbaar.</p>';
      const rows=Array.isArray(detail.history)?detail.history.filter(r=>Number.isInteger(r.year)&&r.year>=1999&&r.year<=year&&Number.isInteger(r.position)&&r.position>=1&&r.position<=2000):[];
      if(rows.length){
        // Keyboard-friendly year explorer complements the existing graph's hover labels.
        const explorer=document.createElement("label");explorer.className="tv-history-explorer";explorer.textContent="Bekijk editie ";
        const select=document.createElement("select"),output=document.createElement("output");
        for(const row of rows.sort((a,b)=>a.year-b.year)){const option=document.createElement("option");option.value=String(row.year);option.textContent=String(row.year);select.append(option);}
        select.value=String(rows.at(-1).year);
        const update=()=>{const row=rows.find(r=>String(r.year)===select.value);output.textContent=row?"#"+row.position:"–";};
        select.onchange=update;update();explorer.append(select,output);body.prepend(explorer);
      }
    };
    if(Array.isArray(track.history)&&track.history.length){display(track);return;}
    if(!Number.isInteger(track.position)||track.position<1||track.position>2000){display(track);return;}
    body.textContent="Nummerhistorie ophalen…";
    try{
      const match=await this.fetchTrackHistory(track,year,entity,verifiedRecent);
      if(!valid())return;
      if(!match){body.textContent="Nummerhistorie niet beschikbaar voor deze editie.";return;}
      display(match);
    }catch{if(valid())body.textContent="Nummerhistorie kon niet worden opgehaald. Probeer het later opnieuw.";}
  }
  applyLayout(root) {
    const layout=this.readLayout(), grid=root.querySelector(".grid");
    if(!grid)return;
    root.querySelector("main")?.classList.toggle("compact-layout",layout.compact&&!this._tvMode);
    const nodes=new Map(this.layoutSegments(!!layout.lyricsEntity).map(([id])=>[id,root.getElementById(id)||root.querySelector("."+id)]));
    const order=layout.order;
    if(this.activeLayoutProfile()==="desktop"){
      const columns=Array.from(grid.querySelectorAll(".column"));
      const utility=root.querySelector(".utility-grid");
      this.desktopGroups(layout).forEach((group,i)=>{
        const target=i===3?utility:columns[i];
        if(target)for(const id of group){const node=nodes.get(id);if(node)target.append(node);}
      });
    }else if(layout.custom||this._tvMode){
      for(const id of order){const node=nodes.get(id);if(node)grid.append(node);}
      grid.querySelectorAll(".column").forEach(node=>{if(!node.children.length)node.remove();});
    }
    // Use the same order as the editor, including when mobile flattens columns.
    for(const [id,node] of nodes)if(node){
      node.style.order=String(order.indexOf(id));
      node.hidden=id==="monitor-card"?layout.monitorMode!=="tile":this._tvMode?(!order.includes(id)||layout.hidden.includes(id)):layout.hidden.includes(id);
    }
    const button=document.createElement("button");
    button.type="button";button.className="home-link dashboard-edit";button.setAttribute("aria-label",this.layoutText("Dashboard bewerken","Edit dashboard"));button.title=this.layoutText("Dashboard bewerken","Edit dashboard");button.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L9 17l-4 1 1-4Z"/></svg>';
    const actions=root.querySelector(".header-actions");if(actions)actions.insertBefore(button,actions.querySelector("a.home-link"));
    button.onclick=()=>this.editLayout(root);
    if(actions&&(!this.isPhone()||this._tvMode)){
      const tv=document.createElement("button");tv.type="button";tv.className="home-link tv-toggle";
      const label=this._tvMode?this.layoutText("Fullscreen verlaten","Exit fullscreen"):this.layoutText("Fullscreen","Fullscreen");
      tv.setAttribute("aria-label",label);tv.title=label;
      tv.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+(this._tvMode?'<path d="M8 3v5H3m13-5v5h5M3 16h5v5m13-5h-5v5"/>':'<path d="M8 3H3v5m13-5h5v5M3 16v5h5m8 0h5v-5"/>')+'</svg>';
      tv.onclick=()=>this.toggleTV();actions.insertBefore(tv,button);
    }
  }
  editLayout(root) {
    if(this._layoutEditing)return;
    this._layoutEditing=true;
    const spoilerToggle=root.getElementById("spoiler-toggle");if(spoilerToggle)spoilerToggle.disabled=true;
    const monitorToggle=root.getElementById("monitor-toggle");if(monitorToggle)monitorToggle.disabled=true;
    const livePreview=!!this._tvMode;
    let activeCategory="layout", selectedSizeTile="music-card";
    let profile=livePreview?"fullscreen":this.screenProfile(), draft=this.readLayout(profile);const drafts=new Map([[profile,draft]]);const labels=new Map(this.layoutSegments(true));
    const editor=document.createElement("section");
    editor.className="layout-editor";
    if(livePreview){
      this.closeFullscreenHistory();
      editor.className+=" fullscreen-editor";
      editor.setAttribute("aria-label",this.layoutText("Fullscreen bewerken","Edit fullscreen"));
      this._fullscreenEditor=editor;this._fullscreenDraft=draft;this._fullscreenEditorUser=this._hass?.user?.id;root.append(editor);
    }else root.querySelector("header").after(editor);
    const preview=()=>{if(livePreview){this._fullscreenDraft=draft;this._html=null;this.render();}};
    const close=()=>{if(livePreview){this.dismissFullscreenEditor();return;}this._layoutEditing=false;editor.remove();this._html=null;this.render();};
    const draw=()=>{
      const scroll=editor.scrollTop, rowsScroll=editor.querySelector?.(".layout-rows")?.scrollTop||0;
      const focusedSetting=editor.getRootNode?.()?.activeElement?.dataset?.setting;
      editor.replaceChildren();
      const heading=document.createElement("h2");heading.textContent=livePreview?this.layoutText("Fullscreen bewerken","Edit fullscreen"):this.layoutText("Dashboard bewerken","Edit dashboard");editor.append(heading);
      if(this._panel?.config?.version){const version=document.createElement("small");version.className="layout-version";version.textContent="Top 2000 · v"+this._panel.config.version;editor.append(version);}
      if(!livePreview){
      const selector=document.createElement("select");selector.className="profile-picker";selector.setAttribute("aria-label",this.layoutText("Schermindeling","Screen layout"));
      for(const [value,label] of [["mobile",this.layoutText("Mobiel / tablet","Mobile / tablet")],["desktop","Desktop"],["fullscreen","Fullscreen"]]){const opt=document.createElement("option");opt.value=value;opt.textContent=label;selector.append(opt);}
      selector.value=profile;selector.onchange=()=>{profile=selector.value;draft=drafts.get(profile)||this.readLayout(profile);drafts.set(profile,draft);draw();};const profileLabel=document.createElement("label");profileLabel.className="layout-profile-label";profileLabel.textContent=this.layoutText("Schermindeling","Screen layout");profileLabel.append(selector);editor.append(profileLabel);
      }
      const addButton=(parent,label,fn,disabled=false)=>{const b=document.createElement("button");b.type="button";b.textContent=label;b.disabled=disabled;b.onclick=fn;parent.append(b);return b;};
      const categories=[
        ["layout",this.layoutText("Indeling","Layout")],
        ["now",this.layoutText("Nu op de radio","Now playing")],
        ["tracks",this.layoutText("Nummers","Tracks")],
        ["other",this.layoutText("Overige","Other")]
      ];
      const nav=document.createElement("nav");nav.className="layout-editor-nav";nav.setAttribute("aria-label",this.layoutText("Instellingen","Settings"));editor.append(nav);
      const pages=new Map(),tabs=new Map();
      const showCategory=key=>{
        activeCategory=key;
        for(const [id,panel] of pages)panel.hidden=id!==key;
        for(const [id,button] of tabs)button.setAttribute("aria-pressed",String(id===key));
      };
      for(const [key,name] of categories){
        const tab=addButton(nav,name,()=>showCategory(key));tab.dataset.category=key;tabs.set(key,tab);
        const page=document.createElement("div");page.className="layout-editor-page";page.dataset.category=key;
        page.setAttribute("role","region");page.setAttribute("aria-label",this.layoutText("Instellingen: ","Settings: ")+name);pages.set(key,page);editor.append(page);
      }
      showCategory(activeCategory);
      const group=(parent,title,description="")=>{
        const block=document.createElement("div");block.className="layout-editor-group";
        const heading=document.createElement("h3");heading.textContent=title;block.append(heading);
        if(description){const hint=document.createElement("p");hint.className="layout-hint";hint.textContent=description;block.append(hint);}
        parent.append(block);return block;
      };
      const fields=parent=>{const el=document.createElement("div");el.className="fullscreen-fields";parent.append(el);return el;};
      const select=(parent,key,label,options,change=value=>{draft[key]=value;},selected=draft[key])=>{
        const wrapper=document.createElement("label");wrapper.textContent=label;
        const field=document.createElement("select");field.className="profile-picker";field.setAttribute("aria-label",label);field.dataset.setting=key;
        for(const [value,name] of options){const option=document.createElement("option");option.value=String(value);option.textContent=name;field.append(option);}
        field.value=String(selected);field.onchange=()=>{change(field.value);preview();};wrapper.append(field);parent.append(wrapper);return wrapper;
      };
      const checkbox=(parent,name,checked,change)=>{
        const label=document.createElement("label"),check=document.createElement("input");check.type="checkbox";check.checked=checked;
        check.onchange=()=>{change(check.checked);preview();};label.append(check,document.createTextNode(" "+name));parent.append(label);
      };
      const toggles=parent=>{const el=document.createElement("div");el.className="fullscreen-toggles";parent.append(el);return el;};
      const modes=[["off",this.layoutText("Uit","Off")],["compact",this.layoutText("Compact","Compact")],["expanded",this.layoutText("Uitgebreid","Expanded")]];
      const layoutPage=pages.get("layout"), nowPage=pages.get("now"), tracksPage=pages.get("tracks"), otherPage=pages.get("other");
      const appearance=group(layoutPage,this.layoutText("Schermweergave","Screen appearance"));
      const layoutFields=fields(appearance),layoutToggles=toggles(appearance);
      if(profile==="fullscreen"){
        select(layoutFields,"preset",this.layoutText("Indeling","Layout"),[["standard",this.layoutText("Standaard","Standard")],["queue",this.layoutText("Lange speellijst","Long playlist")],["artwork",this.layoutText("Albumhoes centraal","Artwork focus")],["compact",this.layoutText("Compact overzicht","Compact overview")],["lyrics",this.layoutText("Lange songtekst","Long lyrics")]],value=>{Object.assign(draft,this.changeFullscreenPreset(draft,value));draw();});
        if(draft.preset==="lyrics"&&!draft.lyricsEntity){const hint=document.createElement("p");hint.className="layout-hint";hint.textContent=this.layoutText("Selecteer een songtekstsensor bij Nu op de radio om de lange songtekstweergave te activeren.","Select a lyrics sensor under Now playing to activate the long lyrics layout.");appearance.append(hint);}
        select(layoutFields,"font",this.layoutText("Tekstgrootte","Text size"),[["auto",this.layoutText("Automatisch","Automatic")],["normal",this.layoutText("Normaal","Normal")],["large",this.layoutText("Groot","Large")]]);
        checkbox(layoutToggles,this.layoutText("Bovenste balk tonen","Show header"),draft.header,checked=>{draft.header=checked;});
      }else{
        checkbox(layoutToggles,this.layoutText("Compacte weergave","Compact layout"),draft.compact===true,checked=>{draft.compact=checked;});
      }
      const nowInfo=group(nowPage,this.layoutText("Nummerinformatie en historie","Track information and history"));
      select(fields(nowInfo),"nowPlayingDetailsLayout",this.layoutText("Nummerinformatie bij Nu op de radio","Track information in Now playing"),[["inline",this.layoutText("Originele weergave (in Nu op de radio)","Original display (in Now playing)")],["panels",this.layoutText("Losse panelen","Separate panels")]],value=>{this.setNowPlayingDetailsLayout(draft,value);draw();});
      if(profile==="fullscreen"&&draft.nowPlayingDetailsLayout==="inline"){
        checkbox(toggles(nowInfo),draft.trackInfoMode==="unified"?this.layoutText("Extra nummerinformatie tonen","Show additional track information"):this.layoutText("Statistieken huidig nummer","Current track statistics"),draft.currentStats,checked=>{draft.currentStats=checked;});
      }
      if(draft.nowPlayingDetailsLayout==="panels"){
        const note=document.createElement("p");note.className="layout-hint";note.textContent=this.layoutText("De losse panelen kun je bij Indeling verplaatsen of verbergen.","Move or hide the separate panels under Layout.");nowInfo.append(note);
      }
      const lyricsSettings=group(nowPage,this.layoutText("Songtekst (optioneel)","Lyrics (optional)"),this.layoutText("Koppel een bestaande HA-sensor met media_lyrics. Kies daarna de tegelpositie bij Indeling. Geen eigen songtekstservice.","Connect an existing HA sensor with media_lyrics. Arrange the tile under Layout. No built-in lyrics service."));
      const lyricsChoices=Object.entries(this._hass?.states||{}).filter(([id,state])=>this.lyricsEntity(id)&&(Object.hasOwn(state.attributes||{},"media_lyrics")||/lyrics/i.test(id))).map(([id,state])=>[id,(state.attributes?.friendly_name||id)+" ("+id+")"]).sort((a,b)=>a[1].localeCompare(b[1]));
      if(draft.lyricsEntity&&!lyricsChoices.some(([id])=>id===draft.lyricsEntity))lyricsChoices.push([draft.lyricsEntity,draft.lyricsEntity]);
      select(fields(lyricsSettings),"lyricsEntity",this.layoutText("Songtekstsensor","Lyrics sensor"),[["",this.layoutText("Uit / geen sensor","Off / no sensor")],...lyricsChoices],value=>{
        draft.lyricsEntity=this.lyricsEntity(value);
        draft.hidden=draft.hidden.filter(id=>id!=="lyrics-card");
        Object.assign(draft,profile==="fullscreen"?this.validateFullscreen(draft):this.validateLayout(draft,profile));draw();
      },draft.lyricsEntity||"");
      const artwork=fields(group(nowPage,this.layoutText("Albumhoes","Artwork")));
      if(profile==="fullscreen")select(artwork,"cover",this.layoutText("Albumhoes","Artwork"),[["normal",this.layoutText("Normaal","Normal")],["large",this.layoutText("Groot","Large")],["xl",this.layoutText("Extra groot","Extra large")]]);
      if(profile==="desktop")select(artwork,"cover",this.layoutText("Albumhoes","Artwork"),[["normal",this.layoutText("Normaal","Normal")],["large",this.layoutText("Groot","Large")],["xl",this.layoutText("Extra groot","Extra large")]]);
      select(artwork,"coverStyle",this.layoutText("Albumhoesstijl","Artwork style"),[["standard",this.layoutText("Gewone albumhoes","Standard artwork")],["vinyl",this.layoutText("Albumhoes met LP","Artwork with vinyl")]]);
      select(fields(group(nowPage,this.layoutText("Extra informatie","Additional information"))),"factsMode",this.layoutText("Music Facts (uitgebreid: Wikipedia)","Music Facts (expanded: Wikipedia)"),modes);
      const trackList=group(tracksPage,this.layoutText("Recente en volgende nummers","Recent and upcoming tracks"));
      const trackFields=fields(trackList);trackFields.className+=" track-list-fields";
      select(trackFields,"trackInfoMode",this.layoutText("Nummerinformatie in de lijsten","Track information in lists"),[["classic",this.layoutText("Originele weergave","Original display")],["unified",this.layoutText("Recent en volgende gelijk","Match recent and upcoming")]],value=>{draft.trackInfoMode=value;draw();}).className="track-info-field";
      const counts=Array.from({length:50},(_,i)=>[i+1,String(i+1)]);
      select(trackFields,"nextCount",this.layoutText("Aantal volgende nummers","Upcoming track count"),profile==="fullscreen"?[["auto",this.layoutText("Automatisch passend","Fit automatically")],...counts]:counts,value=>{draft.nextCount=value==="auto"?value:Number(value);});
      select(trackFields,"recentCount",this.layoutText("Aantal recent afgespeeld","Recently played count"),counts,value=>{draft.recentCount=Number(value);});
      if(profile==="fullscreen"&&draft.trackInfoMode!=="unified"){
        const trackToggles=toggles(trackList);
        checkbox(trackToggles,this.layoutText("Stijgers en dalers bij volgende en recente nummers","Upcoming and recent ranking changes"),draft.queueStats,checked=>{draft.queueStats=checked;});
        checkbox(trackToggles,this.layoutText("Klikbare nummerinformatie","Clickable track information"),draft.trackDetails,checked=>{draft.trackDetails=checked;});
      }
      const heroFields=fields(group(tracksPage,this.layoutText("Eerstvolgende nummer uitlichten","Highlight next track")));heroFields.className+=" track-hero-fields";
      select(heroFields,"nextHero",this.layoutText("Uitlichten","Highlight"),[["off",this.layoutText("Uit","Off")],["on",this.layoutText("Aan","On")]],value=>{draft.nextHero=value;draw();});
      select(heroFields,"heroCover",this.layoutText("Albumhoes hierna","Next track artwork"),[["off",this.layoutText("Geen","None")],["small",this.layoutText("Klein","Small")],["normal",this.layoutText("Normaal","Normal")],["large",this.layoutText("Groot","Large")]]).hidden=draft.nextHero!=="on";
      const otherFields=fields(group(otherPage,this.layoutText("Radioprogramma en statistieken","Radio programme and statistics")));
      select(otherFields,"programSize",this.layoutText("Formaat radioprogramma","Radio programme size"),[["normal",this.layoutText("Normaal (origineel)","Normal (original)")],["compact",this.layoutText("Compact","Compact")]]);
      select(otherFields,"liveStats",this.layoutText("Live statistieken","Live statistics"),modes);
      select(fields(group(otherPage,this.layoutText("Servermonitoring","Server monitoring"))),"monitorMode",this.layoutText("Servermonitoring","Server monitoring"),[["status",this.layoutText("Statusknop","Status button")],["tile",this.layoutText("Dashboardtegel","Dashboard tile")],["hidden",this.layoutText("Verbergen","Hide")]],value=>{
        draft.monitorMode=value;draft.hidden=draft.hidden.filter(id=>id!=="monitor-card");
        if(profile==="fullscreen")Object.assign(draft,this.validateFullscreen(draft));
        draw();
      });
      if(profile==="fullscreen"){
        const sizing=group(layoutPage,this.layoutText("Tegelformaat","Tile sizes"));sizing.className+=" layout-sizing-group";
        select(fields(sizing),"sizeMode",this.layoutText("Formaatmodus","Sizing mode"),[
          ["original",this.layoutText("Bestaande indeling","Original layout")],
          ["flexible",this.layoutText("Flexibele tegels","Flexible tiles")]
        ],value=>{draft.sizeMode=value;draw();});
        if(draft.sizeMode==="flexible"){
          const eligible=draft.order.filter(id=>(draft.nowPlayingDetailsLayout==="panels"||!this.detailTiles().includes(id))&&(id!=="monitor-card"||draft.monitorMode==="tile"));
          if(!eligible.includes(selectedSizeTile))selectedSizeTile=eligible[0]||"music-card";
          select(fields(sizing),"sizingTile",this.layoutText("Tegel","Tile"),eligible.map(id=>[id,labels.get(id)]),value=>{selectedSizeTile=value;draw();},selectedSizeTile);
          const sizes=fields(sizing),size=draft.tileSizes[selectedSizeTile]||{width:"auto",height:"auto"};
          const updateSize=(dimension,value)=>{
            const next={...(draft.tileSizes[selectedSizeTile]||{width:"auto",height:"auto"}),[dimension]:value};
            draft.tileSizes={...draft.tileSizes,[selectedSizeTile]:next};
            draft.tileSizes=this.validateFullscreenSizes(draft.tileSizes);
          };
          select(sizes,"tileWidth",this.layoutText("Breedte","Width"),[
            ["auto",this.layoutText("Automatisch passend","Fit automatically")],
            ["3","25%"],["4","33%"],["6","50%"],["8","67%"],["12","100%"]
          ],value=>updateSize("width",value),size.width);
          select(sizes,"tileHeight",this.layoutText("Hoogte","Height"),[
            ["auto",this.layoutText("Automatisch passend","Fit automatically")],
            ["1",this.layoutText("Compact","Compact")],["2",this.layoutText("Normaal","Normal")],["3",this.layoutText("Hoog","Tall")]
          ],value=>updateSize("height",value),size.height);
          const hint=document.createElement("p");hint.className="layout-hint";hint.textContent=this.layoutText("Automatisch verdeelt de ruimte naar tegeltype en gekozen informatie. Op een smal scherm staan de tegels onder elkaar; bij veel grote tegels kan scrollen nodig zijn.","Automatic distributes space by tile type and selected information. On narrow screens tiles stack; many large tiles may require scrolling.");sizing.append(hint);
        }
      }
      const tileHint=profile==="fullscreen"?(draft.sizeMode==="flexible"?this.layoutText("Vink tegels aan en wijzig de volgorde met de pijlen. Pas het formaat hierboven per tegel aan.","Select tiles and use arrows to reorder. Adjust each tile size above."):draft.preset==="lyrics"?this.layoutText("De songtekst krijgt de volledige rechterhelft. De overige tegels staan links; wijzig hun volgorde met de pijlen.","Lyrics occupy the full right half. Other tiles sit on the left; use the arrows to reorder them."):draft.preset==="queue"?this.layoutText("De laatste zichtbare tegel krijgt de hoge rechterkolom. Zet Volgende nummers onderaan voor de lange speellijst.","The last visible tile occupies the tall right column. Place Next tracks last for the long playlist."):this.layoutText("De eerste tegel krijgt de grote bovenste plek. Vink tegels aan en wijzig de volgorde met de pijlen.","The first tile occupies the large top slot. Select tiles and use the arrows to reorder.")):profile==="desktop"?this.layoutText("Vink aan wat je wilt zien. Kies per tegel een kolom en gebruik de pijlen om de volgorde te wijzigen.","Select what to show. Choose a column and use the arrows to reorder."):this.layoutText("Vink aan wat je wilt zien en gebruik de pijlen om tegels te verplaatsen.","Select what to show and use the arrows to reorder.");
      const tileGroup=group(layoutPage,this.layoutText("Tegels tonen en verplaatsen","Show and arrange tiles"),tileHint);
      const rows=document.createElement("div");rows.className="layout-rows";tileGroup.append(rows);


      const desktop=profile==="desktop";
      const groupOf=id=>desktop?(draft.columns[id]??3):0;
      const columnLabels=[this.layoutText("Links","Left"),this.layoutText("Midden","Middle"),this.layoutText("Rechts","Right")];
      const sameGroup=(a,b)=>a!==undefined&&b!==undefined&&groupOf(a)===groupOf(b);
      const move=(from,to)=>{
        if(from<0||to<0||to>=draft.order.length||from===to||!sameGroup(draft.order[from],draft.order[to]))return;
        draft.order.splice(to,0,draft.order.splice(from,1)[0]);if(profile!=="fullscreen")draft.custom=true;draw();
      };
      const visibleOrder=draft.order.filter(id=>draft.nowPlayingDetailsLayout!=="inline"||!this.detailTiles().includes(id));
      visibleOrder.forEach((id,visibleIndex)=>{
        const i=draft.order.indexOf(id);
        const previous=visibleOrder[visibleIndex-1],next=visibleOrder[visibleIndex+1];
        if(desktop&&!sameGroup(id,previous)){
          const groupHeading=document.createElement("h3");groupHeading.className="layout-group-title";
          groupHeading.textContent=columnLabels[groupOf(id)]??this.layoutText("Uitklapbare onderdelen","Expandable sections");rows.append(groupHeading);
        }
        const row=document.createElement("div");row.className="layout-row";
        const handle=document.createElement("span");handle.textContent="⠿";handle.draggable=true;handle.className="layout-handle";handle.style.cursor="grab";
        handle.style.touchAction="none";
        handle.onpointerdown=e=>{if(e.pointerType==="mouse")return;e.preventDefault();handle.setPointerCapture(e.pointerId);};
        handle.onpointerup=e=>{if(e.pointerType==="mouse")return;const target=root.elementFromPoint(e.clientX,e.clientY);const dest=target?.closest("[data-layout-id]");if(dest)move(i,draft.order.indexOf(dest.dataset.layoutId));};
        row.dataset.layoutId=id;
        handle.ondragstart=e=>{e.dataTransfer.setData("text/plain",id);e.dataTransfer.effectAllowed="move";};
        row.ondragover=e=>{e.preventDefault();};
        row.ondrop=e=>{e.preventDefault();move(draft.order.indexOf(e.dataTransfer.getData("text/plain")),i);};
        const label=document.createElement("label"), check=document.createElement("input");check.type="checkbox";check.checked=!draft.hidden.includes(id);
        check.disabled=(profile==="fullscreen"&&id==="music-card")||id==="monitor-card";
        if(id==="monitor-card")check.checked=draft.monitorMode==="tile";
        check.onchange=()=>{if(check.disabled)return;draft.hidden=draft.hidden.filter(x=>x!==id);if(!check.checked)draft.hidden.push(id);preview();};
        label.append(check,document.createTextNode(" "+labels.get(id)));label.style.flex="1";
        row.append(handle,label);
        if(desktop&&groupOf(id)<3){
          const column=document.createElement("select");column.className="layout-column-picker";column.setAttribute("aria-label",this.layoutText("Kolom: ","Column: ")+labels.get(id));
          columnLabels.forEach((name,index)=>{const option=document.createElement("option");option.value=String(index);option.textContent=name;column.append(option);});
          column.value=String(groupOf(id));column.onchange=()=>{
            const destination=Number(column.value);
            if(![0,1,2].includes(destination)||destination===groupOf(id))return;
            draft.columns[id]=destination;draft.order=draft.order.filter(x=>x!==id);draft.order.push(id);
            draft.order=this.desktopGroups(draft).flat();draft.custom=true;draw();
          };row.append(column);
        }
        addButton(row,"↑",()=>move(i,draft.order.indexOf(previous)),!sameGroup(id,previous)).setAttribute("aria-label",this.layoutText("Omhoog","Move up"));addButton(row,"↓",()=>move(i,draft.order.indexOf(next)),!sameGroup(id,next)).setAttribute("aria-label",this.layoutText("Omlaag","Move down"));rows.append(row);
      });
      const footer=document.createElement("div");footer.className="layout-footer";editor.append(footer);
      addButton(footer,this.layoutText("Opslaan","Save"),()=>{try{for(const [screen,value] of drafts)localStorage.setItem(this.layoutKey(screen),JSON.stringify(value));}catch{const p=document.createElement("p");p.textContent=this.layoutText("Opslaan mislukt: browseropslag niet beschikbaar.","Unable to save: browser storage unavailable.");p.setAttribute("role","alert");footer.append(p);return;}close();});
      addButton(footer,this.layoutText("Annuleren","Cancel"),close);
      const management=group(otherPage,this.layoutText("Instellingen beheren","Manage settings"),this.layoutText("Herstellen geldt alleen voor de geselecteerde schermindeling. Sla op om wijzigingen toe te passen.","Restore affects only the selected screen profile. Save to apply changes."));
      const managementActions=document.createElement("div");managementActions.className="layout-footer layout-management-actions";management.append(managementActions);
      addButton(managementActions,this.layoutText("Standaard herstellen","Restore defaults"),()=>{Object.assign(draft,profile==="fullscreen"?this.fullscreenPreset():this.validateLayout({},profile));draw();});
      if(!livePreview){
      addButton(managementActions,this.layoutText("Exporteren","Export"),()=>{
        const profiles=Object.fromEntries(["mobile","desktop","fullscreen"].map(p=>[p,drafts.get(p)||this.readLayout(p)]));
        const url=URL.createObjectURL(new Blob([JSON.stringify({version:1,profiles},null,2)],{type:"application/json"}));
        const a=document.createElement("a");a.href=url;a.download="top2000-layout.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
      });
      const file=document.createElement("input");file.type="file";file.accept=".json,application/json";file.hidden=true;management.append(file);
      addButton(managementActions,this.layoutText("Importeren","Import"),()=>file.click());
      file.onchange=async()=>{try{
        const f=file.files?.[0];if(!f||f.size>32768)throw new Error("Invalid file");
        const data=JSON.parse(await f.text());if(data.version!==1||!data.profiles?.mobile||!data.profiles?.desktop)throw new Error("Invalid profiles");
        const values=["mobile","desktop"].map(p=>[p,this.validateLayout(data.profiles[p],p)]);
        if(data.profiles.fullscreen!==undefined)values.push(["fullscreen",this.validateFullscreen(data.profiles.fullscreen)]);
        if(!this._layoutEditing||!editor.isConnected)return;
        for(const [p,v] of values)drafts.set(p,v);draft=drafts.get(profile)||draft;draw();
      }catch{const p=document.createElement("p");p.textContent=this.layoutText("Ongeldig indelingsbestand. Instellingen niet gewijzigd.","Invalid layout file. Settings unchanged.");management.append(p);}};
      }
      editor.scrollTop=scroll||0;rows.scrollTop=rowsScroll;
      if(focusedSetting)pages.get(activeCategory)?.querySelector?.('[data-setting="'+focusedSetting+'"]')?.focus?.({preventScroll:true});
      preview();
    };
    draw();
  }
  personalLiveMarkup(live,ids,enabled,esc) {
    const valid=enabled&&live.phase==="live"&&live.mode==="live"&&live.year===live.list_year&&
      Number.isInteger(live.position)&&live.position>=1&&live.position<=2000&&
      ["connected","matched","playing_music","ranking_active"].every(k=>live[k]===true)&&
      !["transition","unknown","program","news","advertisement"].includes(live.metadata_status);
    if(!valid||!ids.nowplaying||typeof this._hass.callWS!=="function"){
      this._personalKey=null;this._personalRequest=null;this._personalStatus=null;return "";
    }
    const identity=[live.year,live.position,live.artist,live.title];
    const votes=this._hass.states?.[ids.votes]?.attributes;
    const key=JSON.stringify([this._hass.user?.id,ids.nowplaying,identity,votes?.ready,votes?.year,
      votes?.lists?.map(v=>[v.id,v.tracks?.map(t=>[t.position,t.ambiguous])])]);
    if(key!==this._personalKey){
      this._personalKey=key;this._personalRequest=null;this._personalStatus=null;this._personalAt=0;
    }
    if(!this._personalRequest&&Date.now()-this._personalAt>=30000){
      const request={};this._personalRequest=request;this._personalAt=Date.now();
      const hass=this._hass;
      Promise.resolve().then(()=>this._personalRequest===request?hass.callWS({type:"top2000/companion",entity_id:ids.nowplaying,status_only:true}):null).then(data=>{
        if(this._personalRequest!==request||this._personalKey!==key)return;
        this._personalRequest=null;
        const matching=data&&JSON.stringify([data.year,data.position,data.artist,data.title])===JSON.stringify(identity);
        this._personalStatus=matching?data:null;this.render();
      }).catch(()=>{if(this._personalRequest===request){this._personalRequest=null;this._personalStatus=null;this.render();}});
    }
    const status=this._personalStatus;
    if(!status)return "";
    const marks=(status.voted===true?'<span class="personal-marker vote">✓ '+this.layoutText("Jouw stemlijst","Your voting list")+'</span>':"")+
      (status.favorite===true?'<span class="personal-marker favorite">★ '+this.layoutText("Favoriet","Favorite")+'</span>':"");
    const next=status.next_favorite;
    const alert=next&&Number.isInteger(next.distance)&&next.distance>=1&&next.distance<=5&&next.position===live.position-next.distance
      ?'<div class="personal-alert">★ '+this.layoutText("Favoriet over","Favorite in")+' '+esc(next.distance)+' '+(next.distance===1?this.layoutText("notering","position"):this.layoutText("noteringen","positions"))+': '+esc(next.artist)+' – '+esc(next.title)+'</div>':"";
    return (marks?'<div class="personal-markers">'+marks+'</div>':"")+alert;
  }
  dashboardView(value) {
    const key="top2000.dashboard.v1."+(this._hass?.user?.id||"default");
    const allowed=["auto","control","discover"];
    if(allowed.includes(value)){
      this._dashboardPreference={key,value};
      try{localStorage.setItem(key,value);}catch{}
      return value;
    }
    if(this._dashboardPreference?.key===key)return this._dashboardPreference.value;
    let saved;try{saved=localStorage.getItem(key);}catch{}
    return allowed.includes(saved)?saved:"auto";
  }
  useDiscover(phase,locked,test,spoiler) {
    if(this._tvMode||this._fullscreenEditor||test||spoiler)return false;
    const mode=this.dashboardView();
    if(mode==="control")return false;
    if(mode==="discover")return true;
    return !locked&&["countdown","finished"].includes(phase);
  }
  discoverDate(now=new Date()) {
    const parts=Object.fromEntries(new Intl.DateTimeFormat("en-GB",{timeZone:"Europe/Amsterdam",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(now).map(p=>[p.type,p.value]));
    return parts.year+"-"+parts.month+"-"+parts.day;
  }
  discoverRank(date) {
    const day=Math.floor(Date.parse(date+"T00:00:00Z")/86400000);
    return 1+((day*137+821)%2000+2000)%2000;
  }
  dashboardSelector() {
    const options=[["auto",this.layoutText("Automatisch","Automatic")],["control","Control Center"],["discover","Discover"]];
    return '<label class="dashboard-view"><span>'+this.layoutText("Weergave","View")+'</span><select id="dashboard-view" aria-label="'+this.layoutText("Dashboardweergave","Dashboard view")+'">'+options.map(([id,label])=>'<option value="'+id+'"'+(this.dashboardView()===id?' selected':'')+'>'+label+'</option>').join("")+'</select></label>';
  }
  bindDashboardSelector(root) {
    const select=root.getElementById("dashboard-view");
    if(select)select.onchange=()=>{
      this.dashboardView(select.value);
      this._html=null;
      this._discoverSignature=null;
      this.render();
    };
  }
  discoverCountdown(root,d) {
    const node=root?.getElementById("discover-countdown");
    if(!node)return;
    const start=Date.parse(d.start),remaining=Math.max(0,Math.floor((start-Date.now())/1000));
    if(d.phase==="live"){node.textContent=this.layoutText("Nu live","Live now");return;}
    if(!Number.isFinite(start)||d.phase!=="countdown"){node.textContent=this.layoutText("Volgende editie nog niet ingesteld","Next edition not configured");return;}
    const days=Math.floor(remaining/86400),hours=Math.floor(remaining/3600)%24,minutes=Math.floor(remaining/60)%60;
    node.textContent=days+this.layoutText(" dagen · "," days · ")+String(hours).padStart(2,"0")+":"+String(minutes).padStart(2,"0");
  }
  discoverEscape(value) {
    return String(value??"").replace(/[&<>"']/g,x=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[x]));
  }
  discoverPlayers() {
    if(!this._hass?.services?.music_assistant?.play_media)return [];
    return Object.entries(this._hass.states||{}).filter(([id,s])=>id.startsWith("media_player.")&&
      !["unavailable","unknown"].includes(s.state)&&(this._hass.entities?.[id]?.platform==="music_assistant"||
        typeof s.attributes?.mass_player_id==="string")).map(([id,s])=>({id,label:s.attributes?.friendly_name||id}))
      .sort((a,b)=>a.label.localeCompare(b.label));
  }
  discoverPlayerPicker(root) {
    const select=root.getElementById("discover-player"),note=root.getElementById("discover-player-note");
    if(!select)return;
    const players=this.discoverPlayers(),key="top2000.discover.player."+(this._hass.user?.id||"default");
    let stored="";try{stored=localStorage.getItem(key)||"";}catch{}
    const selected=players.some(p=>p.id===(select.value||stored))?(select.value||stored):"";
    const signature=JSON.stringify([players,key]);
    if(select._signature!==signature){
      select._signature=signature;
      select.innerHTML='<option value="">'+this.layoutText("Kies een Music Assistant-speler","Select a Music Assistant player")+'</option>'+players.map(p=>'<option value="'+this.discoverEscape(p.id)+'">'+this.discoverEscape(p.label)+'</option>').join("");
      select.value=selected;
    }
    select.disabled=!players.length;
    select.onchange=()=>{try{localStorage.setItem(key,select.value);}catch{}};
    if(note)note.textContent=players.length?"":this.layoutText("Music Assistant is optioneel. Geen geschikte speler gevonden.","Music Assistant is optional. No suitable player found.");
  }
  async discoverPlay(root,track) {
    const status=root.getElementById("discover-player-status"),player=root.getElementById("discover-player")?.value;
    if(!player||!this.discoverPlayers().some(p=>p.id===player)){
      if(status)status.textContent=this.layoutText("Kies eerst een beschikbare Music Assistant-speler.","Select an available Music Assistant player first.");
      return false;
    }
    if(!this._discoverRendered||this.spoilerEnabled()||!track?.artist||!track?.title)return false;
    if(status)status.textContent=this.layoutText("Afspelen aanvragen…","Requesting playback…");
    try{
      await this._hass.callService("music_assistant","play_media",{media_id:track.title,artist:track.artist,media_type:"track",enqueue:"play"},{entity_id:player});
      if(status)status.textContent=this.layoutText("Afspeelopdracht verzonden.","Playback requested.");
      return true;
    }catch{
      if(status)status.textContent=this.layoutText("Afspelen niet gelukt. Controleer Music Assistant en de muziekbibliotheek.","Playback failed. Check Music Assistant and your music library.");
      return false;
    }
  }
  draftContext(ids,d) {
    if(!ids.nowplaying||!Number.isInteger(d.year))return null;
    return {entity_id:ids.nowplaying,year:d.year};
  }
  draftTrackKey(t) {
    return [t.artist,t.title].map(v=>String(v||"").normalize("NFKC").toLowerCase().trim().replace(/\s+/g," ")).join("\u0000");
  }
  renderDiscoverDraft(root) {
    const node=root.getElementById("discover-draft-list"),label=root.getElementById("discover-draft-count");
    if(!node)return;
    const draft=this._discoverDraft,tracks=draft?.data?.tracks||[];
    if(label)label.textContent=(draft?.context?.year??"")+" · "+tracks.length+"/35";
    if(!draft?.data){
      node.innerHTML='<p class="muted">'+(draft?.error?this.layoutText("Stemlijst niet beschikbaar.","Draft unavailable."):this.layoutText("Stemlijst ophalen…","Loading draft…"))+'</p>';
      return;
    }
    node.innerHTML=tracks.length?'<div class="draft-rows">'+tracks.map((t,i)=>'<div class="draft-row"><div><strong>'+this.discoverEscape(t.artist)+'</strong><p class="muted">'+this.discoverEscape(t.title)+'</p></div><div class="draft-actions"><button data-draft-play="'+i+'" title="'+this.layoutText("Afspelen","Play")+'" aria-label="'+this.layoutText("Afspelen","Play")+'">▶</button><button data-draft-remove="'+i+'" title="'+this.layoutText("Verwijderen","Remove")+'" aria-label="'+this.layoutText("Verwijderen","Remove")+'"'+(draft.busy?' disabled':'')+'>×</button></div></div>').join("")+'</div>':'<p class="muted">'+this.layoutText("Je lijst is nog leeg. Voeg nummers toe wanneer je ze ontdekt.","Your list is empty. Add tracks as you discover them.")+'</p>';
    for(const button of node.querySelectorAll?.("[data-draft-remove]")||[])button.onclick=()=>this.saveDiscoverDraft(root,tracks.filter((_,i)=>i!==Number(button.dataset.draftRemove)));
    for(const button of node.querySelectorAll?.("[data-draft-play]")||[])button.onclick=()=>this.discoverPlay(root,tracks[Number(button.dataset.draftPlay)]);
  }
  async loadDiscoverDraft(root,context) {
    if(!context){this._discoverDraft={error:true};this.renderDiscoverDraft(root);return;}
    const draft={context,busy:true};this._discoverDraft=draft;
    this.renderDiscoverDraft(root);
    try{
      const data=await this._hass.callWS({type:"top2000/draft",...context});
      if(this._discoverDraft!==draft||!this._discoverRendered)return;
      if(data?.year!==context.year||!Array.isArray(data.tracks)||!Number.isInteger(data.revision))throw Error("Invalid draft");
      draft.data=data;
    }catch{draft.error=true;}
    finally{if(this._discoverDraft===draft&&this._discoverRendered){draft.busy=false;this.renderDiscoverDraft(root);}}
  }
  draftNotice(root,message) {
    const node=root.getElementById("discover-draft-status");if(node)node.textContent=message;
  }
  async saveDiscoverDraft(root,tracks) {
    const draft=this._discoverDraft;
    if(!draft?.data||draft.busy||!this._discoverRendered||this.spoilerEnabled())return false;
    if(tracks.length>35){this.draftNotice(root,this.layoutText("Maximaal 35 nummers.","Maximum 35 tracks."));return false;}
    draft.busy=true;this.renderDiscoverDraft(root);
    try{
      const result=await this._hass.callWS({type:"top2000/draft",...draft.context,revision:draft.data.revision,tracks});
      if(this._discoverDraft!==draft||!this._discoverRendered)return false;
      if(result?.year!==draft.context.year||!Array.isArray(result.tracks)||!Number.isInteger(result.revision))throw Error("Invalid draft");
      draft.data=result;this.draftNotice(root,this.layoutText("Stemlijst opgeslagen.","Draft saved."));return true;
    }catch(error){
      if(this._discoverDraft===draft&&this._discoverRendered){
        this.draftNotice(root,error?.code==="conflict"?this.layoutText("Lijst elders gewijzigd. Vernieuw eerst.","List changed elsewhere. Refresh first."):this.layoutText("Stemlijst niet opgeslagen.","Draft not saved."));
      }
      return false;
    }finally{if(this._discoverDraft===draft&&this._discoverRendered){draft.busy=false;this.renderDiscoverDraft(root);}}
  }
  async addDiscoverDraft(root,track) {
    const tracks=this._discoverDraft?.data?.tracks;
    if(!tracks){this.draftNotice(root,this.layoutText("Stemlijst nog niet beschikbaar.","Draft not available yet."));return false;}
    const artist=String(track?.artist||"").trim(),title=String(track?.title||"").trim();
    if(!artist||!title||artist.length>300||title.length>300)return false;
    const item={artist,title};
    if(tracks.some(t=>this.draftTrackKey(t)===this.draftTrackKey(item))){
      this.draftNotice(root,this.layoutText("Dit nummer staat al in je lijst.","This track is already in your list."));return false;
    }
    return this.saveDiscoverDraft(root,[...tracks,item]);
  }
  bindDiscoverDraft(root,context) {
    const form=root.getElementById("discover-draft-form"),refresh=root.getElementById("discover-draft-refresh"),copy=root.getElementById("discover-draft-copy");
    for(const id of ["discover-draft-artist","discover-draft-title","discover-draft-export"]){const input=root.getElementById(id);if(input)for(const event of ["keydown","keyup","keypress"])input.addEventListener?.(event,e=>e.stopPropagation());}
    if(form)form.onsubmit=async event=>{
      event.preventDefault();
      const artist=root.getElementById("discover-draft-artist"),title=root.getElementById("discover-draft-title");
      if(await this.addDiscoverDraft(root,{artist:artist.value,title:title.value})){artist.value="";title.value="";}
    };
    if(refresh)refresh.onclick=()=>{if(!this._discoverDraft?.busy)this.loadDiscoverDraft(root,context);};
    if(copy)copy.onclick=async()=>{
      const tracks=this._discoverDraft?.data?.tracks;if(!tracks?.length)return;
      try{await navigator.clipboard.writeText(tracks.map(t=>t.artist+" | "+t.title).join("\n"));this.draftNotice(root,this.layoutText("Stemlijst gekopieerd.","Draft copied."));}
      catch{const text=root.getElementById("discover-draft-export");if(text){text.hidden=false;text.value=tracks.map(t=>t.artist+" | "+t.title).join("\n");text.focus();text.select();}}
    };
    this.loadDiscoverDraft(root,context);
  }
  discoverQuizQuestion(data,seed) {
    const choices=[];
    for(const track of data?.tracks||[]){
      if(!Number.isInteger(track.position)||typeof track.artist!=="string"||!track.artist.trim()||typeof track.title!=="string"||!track.title.trim())continue;
      if(!choices.some(t=>t.artist.trim().toLowerCase()===track.artist.trim().toLowerCase()))choices.push(track);
    }
    if(choices.length<4||!Number.isInteger(data.year))return null;
    const selected=Array.from({length:4},(_,i)=>choices[(seed+i)%choices.length]);
    const answer=selected[seed%4],shift=Math.floor(seed/4)%4;
    return {year:data.year,position:answer.position,title:answer.title,answer:answer.artist,
      options:[...selected.slice(shift),...selected.slice(0,shift)].map(t=>t.artist)};
  }
  renderDiscoverQuiz(root) {
    const node=root.getElementById("discover-quiz-content");if(!node)return;
    const quiz=this._discoverQuiz,esc=v=>this.discoverEscape(v);
    if(!quiz||quiz.loading){node.innerHTML='<p class="muted">'+this.layoutText("Vraag ophalen…","Loading question…")+'</p>';return;}
    if(quiz.error){node.innerHTML='<p class="muted">'+this.layoutText("Quiz niet beschikbaar. Importeer een ranglijst of probeer opnieuw.","Quiz unavailable. Import a ranking or try again.")+'</p><button id="discover-quiz-next">'+this.layoutText("Opnieuw proberen","Retry")+'</button>';}
    else if(quiz.step>=5){node.innerHTML='<h2>'+esc(quiz.score)+'/5</h2><p class="muted">'+this.layoutText("Quiz afgerond!","Quiz complete!")+'</p><button id="discover-quiz-next">'+this.layoutText("Opnieuw spelen","Play again")+'</button>';}
    else if(quiz.question){
      const q=quiz.question;
      node.innerHTML='<p class="muted">'+this.layoutText("Vraag ","Question ")+(quiz.step+1)+'/5 · '+this.layoutText("Score ","Score ")+quiz.score+'</p><h3>'+this.layoutText("Welke artiest stond met dit nummer op","Which artist charted with this track at")+' #'+esc(q.position)+' ('+esc(q.year)+')?</h3><p class="quiz-title">'+esc(q.title)+'</p><div class="quiz-options">'+q.options.map((artist,i)=>'<button data-quiz-answer="'+i+'"'+(quiz.answered?' disabled':'')+' class="'+(quiz.answered?(artist===q.answer?"correct":artist===quiz.selected?"incorrect":""):"")+'">'+esc(artist)+'</button>').join("")+'</div>'+(quiz.answered?'<p role="status">'+(quiz.selected===q.answer?this.layoutText("Goed!","Correct!"):this.layoutText("Het juiste antwoord is: ","The correct answer is: ")+esc(q.answer))+'</p><button id="discover-quiz-next">'+this.layoutText("Volgende","Next")+'</button>':"");
      for(const button of node.querySelectorAll?.("[data-quiz-answer]")||[])button.onclick=()=>{
        if(this._discoverQuiz!==quiz||quiz.answered||!this._discoverRendered||this.spoilerEnabled())return;
        quiz.selected=q.options[Number(button.dataset.quizAnswer)];quiz.answered=true;
        if(quiz.selected===q.answer)quiz.score++;
        this.renderDiscoverQuiz(root);
      };
    }else node.innerHTML='<button id="discover-quiz-next">'+this.layoutText("Start muziekquiz","Start music quiz")+'</button>';
    const next=node.querySelector?.("#discover-quiz-next");
    if(next)next.onclick=()=>{
      if(this._discoverQuiz!==quiz||!this._discoverRendered)return;
      if(quiz.step>=5){quiz.step=0;quiz.score=0;quiz.round++;}
      else if(quiz.answered)quiz.step++;
      this.loadDiscoverQuiz(root,quiz);
    };
  }
  async loadDiscoverQuiz(root,quiz) {
    if(this._discoverQuiz!==quiz||quiz.loading)return;
    if(quiz.step>=5){quiz.question=null;this.renderDiscoverQuiz(root);return;}
    quiz.loading=true;quiz.answered=false;quiz.selected=null;quiz.error=false;
    this.renderDiscoverQuiz(root);
    try{
      const seed=this.discoverRank(this.discoverDate())+quiz.step*317+quiz.round*71;
      const data=await this._hass.callWS({type:"top2000/ranking",entity_id:quiz.entity,query:"",offset:seed%1951});
      if(this._discoverQuiz!==quiz||!this._discoverRendered||this.spoilerEnabled())return;
      quiz.question=this.discoverQuizQuestion(data,seed);
      if(!quiz.question||(Number.isInteger(quiz.year)&&quiz.question.year!==quiz.year))quiz.error=true;
    }catch{quiz.error=true;}
    finally{if(this._discoverQuiz===quiz&&this._discoverRendered){quiz.loading=false;this.renderDiscoverQuiz(root);}}
  }
  discoverRadioPreference(value) {
    const key="top2000.discover.nlradio.v1."+(this._hass?.user?.id||"default");
    if(typeof value==="string"){
      this._discoverRadioPreference={key,value};
      try{localStorage.setItem(key,value);}catch{}
      return value;
    }
    if(this._discoverRadioPreference?.key===key)return this._discoverRadioPreference.value;
    try{return localStorage.getItem(key)||"";}catch{return "";}
  }
  discoverRadioStations() {
    return Object.entries(this._hass?.states||{}).filter(([id,state])=>id.startsWith("sensor.")&&
      state.attributes?.nl_radio_kind==="now_playing"&&typeof state.attributes.station==="string")
      .map(([id,state])=>({id,state,label:state.attributes.station})).sort((a,b)=>a.label.localeCompare(b.label));
  }
  discoverHistoryStats(history,years=[],ambiguous=[]) {
    const rows=(Array.isArray(history)?history:[]).filter(r=>Number.isInteger(r?.year)&&Number.isInteger(r?.position)&&r.position>=1&&r.position<=2000).sort((a,b)=>a.year-b.year);
    if(!rows.length)return "";
    const best=rows.reduce((a,b)=>b.position<a.position?b:a);
    const first=rows[0],last=rows[rows.length-1],esc=v=>this.discoverEscape(v);
    const stats=[[this.layoutText("Beste notering","Best ranking"),"#"+best.position+" · "+best.year],[this.layoutText("Eerste bekend","First known"),first.year],[this.layoutText("Laatste bekend","Last known"),"#"+last.position+" · "+last.year],[this.layoutText("Bekende noteringen","Known rankings"),rows.length]];
    return '<div class="discover-stats">'+stats.map(([label,value])=>'<div><span class="muted">'+label+'</span><strong>'+esc(value)+'</strong></div>').join("")+'</div>'+
      (years.length?'<p class="muted">'+this.layoutText("Gebaseerd op beschikbare edities: ","Based on available editions: ")+esc(years.length)+(ambiguous.length?" · "+this.layoutText("Onduidelijke matches: ","Ambiguous matches: ")+esc(ambiguous.length):"")+'</p>':"");
  }
  async updateDiscoverRadio(root,ids,live) {
    const section=root.getElementById("discover-nl-radio"),select=root.getElementById("discover-nl-station"),content=root.getElementById("discover-nl-content");
    if(!section||!select||!content)return;
    const stations=this.discoverRadioStations(),pref=this.discoverRadioPreference();
    section.hidden=!stations.length&&!pref;
    const options=JSON.stringify(stations.map(s=>[s.id,s.label]));
    if(select._options!==options||select._selected!==pref){
      select._options=options;select._selected=pref;
      select.innerHTML='<option value="">'+this.layoutText("Uit","Off")+'</option>'+stations.map(s=>'<option value="'+this.discoverEscape(s.id)+'">'+this.discoverEscape(s.label)+'</option>').join("")+
        (pref&&!stations.some(s=>s.id===pref)?'<option value="'+this.discoverEscape(pref)+'">'+this.layoutText("Zender niet beschikbaar","Station unavailable")+'</option>':"");
      select.value=pref;
    }
    select.onchange=()=>{this.discoverRadioPreference(select.value);this._discoverRadioRequest=null;this.updateDiscoverRadio(root,ids,live);};
    const station=stations.find(s=>s.id===pref),a=station?.state.attributes;
    const track=station&&!["unavailable","unknown"].includes(station.state.state)&&!a.broadcast_kind&&
      typeof a.artist==="string"&&typeof a.title==="string"&&a.artist.trim()&&a.title.trim()&&a.artist.length<=300&&a.title.length<=300?{artist:a.artist,title:a.title}:null;
    const key=JSON.stringify([this._hass.user?.id,ids.nowplaying,live.list_year,pref,track?.artist,track?.title]);
    if(this._discoverRadioRequest?.key===key&&this._discoverRadioRequest?.content===content)return;
    const request={key,content};this._discoverRadioRequest=request;
    const valid=()=>this._discoverRadioRequest===request&&this._discoverRendered&&!this.spoilerEnabled();
    if(!pref){content.textContent=this.layoutText("Kies een zender om de Top 2000-historie van actuele nummers te bekijken.","Select a station to see the Top 2000 history of current songs.");return;}
    if(!track){content.textContent=this.layoutText("Geen actuele nummerinformatie beschikbaar.","No current track information available.");return;}
    const esc=v=>this.discoverEscape(v);
    const heading='<h3>'+esc(track.artist)+'</h3><p>'+esc(track.title)+'</p>';
    content.innerHTML=heading+'<p class="muted">'+this.layoutText("Historie ophalen…","Loading history…")+'</p>';
    try{
      const data=await this._hass.callWS({type:"top2000/ranking",entity_id:ids.nowplaying,track_artist:track.artist,track_title:track.title});
      if(!valid())return;
      const stats=this.discoverHistoryStats(data.history,data.years,data.ambiguous_years);
      content.innerHTML=heading+(stats||'<p class="muted">'+(data.ambiguous_years?.length?this.layoutText("Geen eenduidige match in de beschikbare edities.","No unambiguous match in available editions."):this.layoutText("Geen notering gevonden in de beschikbare edities.","No ranking found in available editions."))+'</p>');
    }catch{
      if(!valid())return;
      content.innerHTML=heading+'<p class="muted">'+this.layoutText("Historie niet beschikbaar.","History unavailable.")+'</p><button id="discover-nl-retry">'+this.layoutText("Opnieuw proberen","Retry")+'</button>';
      const retry=content.querySelector?.("#discover-nl-retry");if(retry)retry.onclick=()=>{this._discoverRadioRequest=null;this.updateDiscoverRadio(root,ids,live);};
    }
  }
  supportLink(compact=false) {
    if(this._tvMode)return "";
    const label=this.layoutText("Steun Quevinsta via Ko-fi","Support Quevinsta on Ko-fi");
    const icon='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 5h14v8a6 6 0 0 1-6 6H9a6 6 0 0 1-6-6zM17 7h2a3 3 0 0 1 0 6h-2M3 22h15"/><path d="M10 15l-3.1-3a1.8 1.8 0 0 1 3.1-1.6 1.8 1.8 0 0 1 3.1 1.6z" fill="currentColor" stroke="none"/></svg>';
    return '<a class="'+(compact?'kofi-icon':'kofi-button')+'" href="https://ko-fi.com/quevinsta" target="_blank" rel="noopener noreferrer" aria-label="'+label+'" title="'+label+'">'+icon+(compact?'':this.layoutText("Steun Quevinsta","Support Quevinsta")+' · Ko-fi')+'</a>';
  }
  async loadDiscoverTrack(root,ids,live,date) {
    const entity=ids.nowplaying,position=this.discoverRank(date);
    const key=JSON.stringify([this._hass.user?.id,entity,live.list_year??null,date]);
    if(this._discoverTrackKey===key)return;
    this._discoverTrackKey=key;
    const request={root,key};this._discoverRequest=request;
    const valid=()=>this._discoverRequest===request&&this._discoverRendered&&this._discoverTrackKey===key&&!this.spoilerEnabled();
    const card=root.getElementById("discover-track");
    if(!card)return;
    const esc=v=>String(v??"").replace(/[&<>"']/g,x=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[x]));
    const fallback="/top2000-artwork-fallback.png";
    card.innerHTML='<p class="muted">'+this.layoutText("Nummer ophalen…","Loading track…")+'</p>';
    try{
      if(!entity)throw new Error("Missing entity");
      const data=await this._hass.callWS({type:"top2000/ranking",entity_id:entity,query:"#"+position,offset:0});
      if(!valid())return;
      const t=data?.tracks?.find(row=>row.position===position);
      if(!t||!Number.isInteger(data.year)||(Number.isInteger(live.list_year)&&data.year!==live.list_year)){
        card.innerHTML='<p class="muted">'+this.layoutText("Importeer eerst een officiële ranglijst via de Top 2000-app.","Import an official ranking via the Top 2000 app first.")+'</p>';
        return;
      }
      card.innerHTML='<div class="daily-track"><img id="discover-cover" src="'+fallback+'" alt="" referrerpolicy="no-referrer"><div><div class="rank">#'+esc(t.position)+' <span class="muted">· '+esc(data.year)+'</span></div><h2>'+esc(t.artist)+'</h2><p>'+esc(t.title)+'</p>'+(Number.isInteger(t.best_position)?'<span class="muted">'+this.layoutText("Beste bekende notering","Best known ranking")+' #'+esc(t.best_position)+'</span>':"")+'</div></div><details><summary>'+this.layoutText("Nummerinformatie &amp; historie","Track information &amp; history")+'</summary>'+(window.top2000TrackHistoryDetail?.(t,data.year,esc)||'<p class="muted">'+this.layoutText("Geen nummerhistorie beschikbaar.","No track history available.")+'</p>')+'</details><details id="discover-artist-panel"><summary>'+this.layoutText("Artiestenstatistieken","Artist statistics")+'</summary><top2000-artist-insights id="discover-artist"></top2000-artist-insights></details>';
      card.innerHTML+=this.discoverHistoryStats(t.history,t.history_years,t.history_ambiguous_years);
      card.innerHTML+='<div class="daily-actions"><button id="discover-daily-play">'+this.layoutText("▶ Afspelen","▶ Play")+'</button><button id="discover-daily-add">'+this.layoutText("+ Mijn stemlijst","+ My voting list")+'</button></div><p class="muted" id="discover-daily-status" role="status"></p>';
      const play=card.querySelector?.("#discover-daily-play"),add=card.querySelector?.("#discover-daily-add");
      if(play)play.onclick=()=>{if(valid())this.discoverPlay(root,t);};
      if(add)add.onclick=async()=>{if(!valid())return;const ok=await this.addDiscoverDraft(root,t);const status=card.querySelector?.("#discover-daily-status");if(valid()&&status)status.textContent=ok?this.layoutText("Toegevoegd aan je stemlijst.","Added to your draft."):this.layoutText("Niet toegevoegd; controleer je stemlijst.","Not added; check your draft.");};
      const artistPanel=card.querySelector?.("#discover-artist-panel"),artist=card.querySelector?.("#discover-artist");
      if(artistPanel&&artist)artistPanel.ontoggle=()=>{if(artistPanel.open&&valid()){artist.configure(this._hass,entity,t.artist);artist.ensureLoaded();}};
      try{
        const cover=await this._hass.callWS({type:"top2000/companion",entity_id:entity,year:data.year,position});
        const img=card.querySelector?.("#discover-cover");
        if(valid()&&img&&cover?.year===data.year&&cover.position===position&&typeof cover.cover_url==="string"&&cover.cover_url.startsWith("https://")){
          img.onerror=()=>{img.onerror=null;img.src=fallback;};img.src=cover.cover_url;
        }
      }catch{}
    }catch{
      if(!valid())return;
      card.innerHTML='<p class="muted">'+this.layoutText("Nummer niet beschikbaar.","Track unavailable.")+'</p><button id="discover-retry">'+this.layoutText("Opnieuw proberen","Retry")+'</button>';
      const retry=card.querySelector?.("#discover-retry");if(retry)retry.onclick=()=>{this._discoverTrackKey=null;this.loadDiscoverTrack(root,ids,live,date);};
    }
  }
  renderDiscover(ids,live,d) {
    const root=this.shadowRoot||this.attachShadow({mode:"open"});
    const signature=JSON.stringify([this._hass.user?.id,this._hass.language,ids.nowplaying,ids.votes,this.dashboardView(),d.year,live.list_year,this._panel.config.home_dashboard_path]);
    const esc=v=>String(v??"").replace(/[&<>"']/g,x=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[x]));
    const fresh=!this._discoverRendered||signature!==this._discoverSignature;
    if(fresh){
      this.closeFullscreenHistory();this.closeMonitor();this._html=null;
      this._discoverRendered=true;this._discoverSignature=signature;this._discoverTrackKey=null;this._discoverRequest=null;this._discoverDraft=null;this._discoverQuiz=null;this._discoverRadioRequest=null;
      const homePath=this._panel.config.home_dashboard_path;
      const homeLink=typeof homePath==="string"&&/^\/[A-Za-z0-9_-]+(?:\/[A-Za-z0-9_-]+)*\/?$/.test(homePath)?'<a class="home-link" href="'+esc(homePath)+'" aria-label="'+this.layoutText("Naar eigen dashboard","Go to home dashboard")+'" title="Home"><svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M3 10 12 3l9 7v11h-7v-7h-4v7H3z"/></svg></a>':"";
      root.innerHTML=`<style>
:host{display:block;color:#f1f8f8;background:#04131f;min-height:100vh;font:15px system-ui}
*{box-sizing:border-box}main{max-width:1280px;margin:auto;padding:20px;display:grid;gap:16px}
header{display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap;padding:16px 22px;border-radius:20px;background:linear-gradient(125deg,#901c20,#e50914 43%,#06434b 44%,#04131f)}
.brand{display:flex;align-items:center;gap:15px}.brand-mark{position:relative;display:block;width:240px;aspect-ratio:5/2;flex-shrink:0}.brand-logo{position:absolute;inset:0;width:100%;height:100%;object-fit:contain}.brand-title{font-size:22px;font-weight:800}.brand-logo[hidden],.brand-mark[hidden],.brand-fallback[hidden]{display:none}
h1,h2,h3,p{margin:0;overflow-wrap:anywhere}h1{font-size:clamp(23px,3vw,34px);line-height:1.15}h2{font-size:clamp(20px,3vw,32px)}h3{font-size:18px}
section{padding:20px;background:linear-gradient(145deg,#132e39,#0c212a);border:1px solid #ffffff16;border-radius:17px;min-width:0}
.grid{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:16px}.daily{grid-column:span 8}.side{grid-column:span 4;display:grid;gap:16px;align-content:start}.tools{grid-column:span 6}.full{grid-column:1/-1}
.eyebrow{font-size:11px;font-weight:700;letter-spacing:1.6px;color:#b1c7ce;margin-bottom:12px}.muted{color:#b4cad1;font-size:13px;line-height:1.5}.daily-track{display:grid;grid-template-columns:minmax(90px,180px) minmax(0,1fr);align-items:center;gap:20px}.daily-track img{width:100%;aspect-ratio:1;object-fit:cover;border-radius:12px;background:#10252e}.daily-track p{font-size:18px;margin:6px 0}.rank{color:#ff6273;font-size:24px;font-weight:800;margin-bottom:7px}.rank .muted{font-size:14px}details{margin-top:16px;border-top:1px solid #ffffff15;padding-top:12px}summary{cursor:pointer;font-weight:650}summary:focus-visible,select:focus-visible,button:focus-visible{outline:2px solid #9ed5ff;outline-offset:3px}
.dashboard-view{display:flex;align-items:center;justify-content:flex-end;gap:8px;font-size:13px;color:#b4cad1}.mode{font-size:11px;font-weight:700;letter-spacing:1px;border:1px solid #ffffff26;border-radius:20px;padding:7px 10px;background:#08222a}.dashboard-view select,button{background:#16333f;color:#fff;border:1px solid #ffffff38;border-radius:9px;padding:9px 12px;font:inherit;cursor:pointer}button{margin-top:8px}.header-controls{display:flex;gap:10px;align-items:center;flex-wrap:wrap}.header-controls button{margin:0}.home-link{display:inline-flex;align-items:center;justify-content:center;width:38px;height:38px;flex-shrink:0;padding:0!important;margin:0;color:#fff;text-decoration:none;border:1px solid #ffffff38;border-radius:9px;background:#132a35}
#discover-countdown{font-size:clamp(22px,3vw,32px);font-weight:800;color:#ff6273;margin:10px 0}.radio-copy{margin:8px 0;line-height:1.4}.tools h3{margin-bottom:10px}footer{color:#9cb7bf;font-size:12px;text-align:right}
.daily-actions,.draft-actions{display:flex;gap:8px;flex-wrap:wrap;align-items:center}.daily-actions button:first-child{background:#d30b24;border-color:#d30b24}.discover-playback{margin-top:16px;padding-top:12px;border-top:1px solid #ffffff16}.discover-playback label,.draft-form label{display:grid;gap:5px;font-size:13px;color:#b4cad1}.discover-playback select,.draft-form input,textarea{width:100%;background:#14343e;color:#fff;border:1px solid #ffffff38;border-radius:8px;padding:10px;font:inherit;min-width:0}.draft-form{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin:12px 0}.draft-form button{grid-column:1/-1;margin:0}.draft-rows{max-height:300px;overflow:auto}.draft-row{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:8px 0;border-bottom:1px solid #ffffff16}.draft-row strong{overflow-wrap:anywhere}.draft-actions{flex-wrap:nowrap;flex-shrink:0}.draft-actions button{margin:0;padding:6px 10px}.quiz-title{font-weight:750;font-size:19px;margin:10px 0}.quiz-options{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.quiz-options button{margin:0;white-space:normal;overflow-wrap:anywhere}.quiz-options .correct{background:#13623b}.quiz-options .incorrect{background:#932636}.quiz-options button:disabled{cursor:default}#discover-quiz-content h3{margin:8px 0}
.discover-stats{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:12px 0}.discover-stats>div{display:grid;gap:4px;padding:10px;background:#ffffff0a;border-radius:8px}.discover-stats strong{font-size:17px}#discover-nl-radio[hidden]{display:none}#discover-nl-radio select{width:100%;margin:8px 0;background:#14343e;color:#fff;border:1px solid #ffffff38;border-radius:8px;padding:10px;font:inherit}
@media(max-width:850px){main{padding:12px}.daily,.side,.tools{grid-column:1/-1}.side{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:650px){.brand-mark{width:130px}.brand-title{font-size:18px}header{padding:10px 12px}}
@media(max-width:480px){section{padding:14px}.side{grid-template-columns:1fr}.daily-track{grid-template-columns:100px minmax(0,1fr);gap:12px}.brand-mark{width:clamp(90px,31vw,130px)}.brand-title{font-size:16px}.header-controls{width:100%}}
${KOFI_STYLES}
</style><main><header><div class="brand"><span class="brand-mark"><img class="brand-logo" id="discover-logo" referrerpolicy="no-referrer" src="https://cms-assets.nporadio.nl/npoRadio2/NPO-Radio-2-Top-2000-Logo-RGB.png" alt="NPO Radio 2 Top 2000"></span><div><h1 class="brand-fallback" id="discover-logo-fallback" hidden>TOP 2000</h1><p class="brand-title">Discover</p><p class="muted">${this.layoutText("De lijst der lijsten, het hele jaar door.","The chart of charts, all year round.")}</p></div></div><div class="header-controls"><span class="mode">DISCOVER</span><button class="home-link" id="discover-spoiler" aria-label="${this.layoutText("Spoilervrij","Spoiler-free")}" title="${this.layoutText("Spoilervrij","Spoiler-free")}"><svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg></button>${homeLink}${this.supportLink(true)}</div></header>${this.dashboardSelector()}
<div class="grid"><section class="daily"><div class="eyebrow">${this.layoutText("NUMMER VAN DE DAG","TRACK OF THE DAY")}</div><div id="discover-track"></div><div class="discover-playback"><label>${this.layoutText("Afspelen via Music Assistant","Play using Music Assistant")}<select id="discover-player"></select></label><p class="muted" id="discover-player-note"></p><p class="muted" id="discover-player-status" role="status"></p></div></section>
<div class="side"><section><div class="eyebrow">${this.layoutText("VOLGENDE TOP 2000","NEXT TOP 2000")}</div><div id="discover-countdown">–</div><p id="discover-start" class="muted"></p><p id="discover-reveal" class="muted"></p></section><section><div class="eyebrow">${this.layoutText("NU OP NPO RADIO 2","NOW ON NPO RADIO 2")}</div><p class="radio-copy" id="discover-radio"></p><button id="discover-live">${this.layoutText("Kies Control Center","Choose Control Center")}</button></section></div>
<section class="tools"><div class="eyebrow">${this.layoutText("MIJN STEMLIJST","MY VOTING LIST")}</div><h3 id="discover-draft-count">–</h3><p class="muted">${this.layoutText("Persoonlijke voorbereiding · nog geen officiële stem","Personal draft · not submitted to NPO")}</p><form id="discover-draft-form" class="draft-form"><label>${this.layoutText("Artiest","Artist")}<input id="discover-draft-artist" required maxlength="300"></label><label>${this.layoutText("Titel","Title")}<input id="discover-draft-title" required maxlength="300"></label><button type="submit">${this.layoutText("Toevoegen","Add")}</button></form><div id="discover-draft-list"></div><div class="daily-actions"><button id="discover-draft-copy">${this.layoutText("Kopieer lijst","Copy list")}</button><button id="discover-draft-refresh">${this.layoutText("Vernieuwen","Refresh")}</button></div><textarea id="discover-draft-export" readonly hidden aria-label="${this.layoutText("Stemlijst kopiëren","Copy draft")}"></textarea><p class="muted" id="discover-draft-status" role="status"></p></section>
<section class="tools"><div class="eyebrow">${this.layoutText("MUZIEKQUIZ","MUSIC QUIZ")}</div><div id="discover-quiz-content"></div></section>
<section class="tools" id="discover-nl-radio" hidden><div class="eyebrow">NL RADIO · ${this.layoutText("NUMMERHISTORIE","TRACK HISTORY")}</div><label>${this.layoutText("Geselecteerde zender","Selected station")}<select id="discover-nl-station"></select></label><div id="discover-nl-content" aria-live="polite"></div></section>
<section class="tools"><h3>${this.layoutText("Ranglijst zoeken","Search ranking")}</h3><top2000-ranking-card id="discover-ranking"></top2000-ranking-card></section>
<section class="tools"><h3>${this.layoutText("Favorieten","Favorites")}</h3><top2000-favorites-card id="discover-favorites"></top2000-favorites-card></section>
<section class="full"><h3>Top 2000 Insights</h3><top2000-insights id="discover-insights"></top2000-insights></section>
</div><footer class="support-footer">${this.supportLink()}<span>Top 2000 Discover · ${esc(this._panel.config.version||"")}</span></footer></main>`;
      this.bindDashboardSelector(root);
      const logo=root.getElementById("discover-logo");
      if(logo){const fallback=()=>{logo.hidden=true;const mark=logo.closest?.(".brand-mark");if(mark)mark.hidden=true;const label=root.getElementById("discover-logo-fallback");if(label)label.hidden=false;};logo.addEventListener("error",fallback,{once:true});if(logo.complete&&!logo.naturalWidth)fallback();}
      this.bindDiscoverDraft(root,this.draftContext(ids,d));
      this._discoverQuiz={entity:ids.nowplaying,year:live.list_year,step:0,round:0,score:0};
      this.renderDiscoverQuiz(root);
      const spoilerButton=root.getElementById("discover-spoiler");if(spoilerButton)spoilerButton.onclick=()=>this.toggleSpoilers();
      const liveButton=root.getElementById("discover-live");if(liveButton)liveButton.onclick=()=>{this.dashboardView("control");this.render();};
      for(const [tag,id,config] of [["top2000-ranking-card","discover-ranking",{nowplaying:ids.nowplaying,compact:true,discover_actions:true}],["top2000-favorites-card","discover-favorites",{nowplaying:ids.nowplaying,votes:ids.votes,compact:true}],["top2000-insights","discover-insights",null]]){
        const card=root.getElementById(id);
        if(!card)continue;
        if(id==="discover-ranking")card.addEventListener?.("top2000-discover-action",async event=>{
          if(!this._discoverRendered||signature!==this._discoverSignature||this.spoilerEnabled())return;
          const track=event.detail?.track;if(!track)return;
          const action=event.detail.action;
          if(!["play","draft"].includes(action))return;
          const ok=await (action==="play"?this.discoverPlay(root,track):this.addDiscoverDraft(root,track));
          if(!card.isConnected||signature!==this._discoverSignature||!this._discoverRendered)return;
          card.discoverStatus=action==="play"?(ok?this.layoutText("Afspeelopdracht verzonden.","Playback requested."):this.layoutText("Kies een Music Assistant-speler of controleer de verbinding.","Select a Music Assistant player or check the connection.")):(ok?this.layoutText("Toegevoegd aan je stemlijst.","Added to your draft."):this.layoutText("Niet toegevoegd; controleer je stemlijst.","Not added; check your draft."));
          card.render?.();
        });
        customElements.whenDefined(tag).then(()=>{if(!card.isConnected||!this._discoverRendered||signature!==this._discoverSignature)return;if(config){card.setConfig(config);card.hass=this._hass;}else{card.configure(this._hass,ids.nowplaying);card.ensureLoaded();}});
      }
    }else{
      for(const id of ["discover-ranking","discover-favorites"]){const card=root.getElementById(id);if(card&&typeof card.setConfig==="function"&&card.config)card.hass=this._hass;}
    }
    this._festiveTheme=festiveState(this._panel.config).theme;
    const start=root.getElementById("discover-start");
    if(start){const moment=new Date(d.start);start.textContent=Number.isFinite(moment.getTime())?moment.toLocaleString(this._hass.language||"nl-NL",{timeZone:"Europe/Amsterdam",day:"numeric",month:"long",year:"numeric",hour:"2-digit",minute:"2-digit"}):"";}
    const reveal=root.getElementById("discover-reveal");
    if(reveal)reveal.textContent=d.reveal?.status==="loaded"?this.layoutText("Officiële ranglijst beschikbaar","Official ranking available"):d.reveal?.start?this.layoutText("Bekendmaking: ","Announcement: ")+new Date(d.reveal.start).toLocaleDateString(this._hass.language||"nl-NL",{timeZone:"Europe/Amsterdam",day:"numeric",month:"long"}):this.layoutText("Bekendmakingsdatum nog niet aangekondigd","Announcement date not announced");
    const radio=root.getElementById("discover-radio");
    if(radio)radio.textContent=live.connected===false?this.layoutText("Radiostream offline","Radio stream offline"):[live.artist,live.title].filter(Boolean).join(" – ")||this.layoutText("Radioprogramma","Radio programme");
    this.discoverCountdown(root,d);
    this.discoverPlayerPicker(root);
    this.loadDiscoverTrack(root,ids,live,this.discoverDate());
    this.updateDiscoverRadio(root,ids,live);
  }
  render() {
    if (!this._hass || !this._panel) return;
    if(this._fullscreenEditor&&this._fullscreenEditorUser!==this._hass.user?.id)this.dismissFullscreenEditor(false);
    if (this._layoutEditing&&!this._fullscreenEditor) return;
    const spoiler = this.spoilerEnabled();
    const ids = this._panel.config.entities;
    const states = this._hass.states;
    const beschikbaar = id => !!states[id] && !["unavailable","unknown"].includes(states[id].state);
    const live = beschikbaar(ids.nowplaying) ? states[ids.nowplaying].attributes : {};
    const d = beschikbaar(ids.countdown) ? states[ids.countdown].attributes : {};
    const canManageTest = this._hass.user?.is_admin === true;
    const locked = live.ranking_active || live.phase === "live" || d.phase === "live";
    const test = states[ids.testmodus]?.state === "on" && !locked;
    if(this.useDiscover(d.phase||live.phase,locked,test,spoiler)){this.renderDiscover(ids,live,d);return;}
    if(this._discoverRendered){this._discoverRendered=false;this._discoverRequest=null;this._discoverTrackKey=null;this._discoverDraft=null;this._discoverQuiz=null;this._html=null;}

    const layout=this.readLayout();
    const upcomingLimit=layout.nextCount==="auto"?50:layout.nextCount;
    if(this._historyDialog&&(spoiler||this._historyDialog._user!==this._hass.user?.id||(this._historyDialog._current?!this.currentFullscreenHistoryAllowed(layout):this._historyDialog._legacyRecent?layout.trackInfoMode==="unified":!this.fullscreenHistoryAllowed(layout))))this.closeFullscreenHistory();
    const recent=live.recent_tracks_extended??live.recent_tracks;
    this._recentTracks=Array.isArray(recent)?recent.filter(t=>t&&Number.isInteger(t.position)&&Number.isInteger(t.year)).slice(0,layout.recentCount):[];
    const a = test && !spoiler ? (beschikbaar(ids.test) ? states[ids.test].attributes : {}) : live;
    const upcoming=Array.isArray(a.next_tracks_extended??a.next_tracks)?(a.next_tracks_extended??a.next_tracks).filter(n=>n&&typeof n==="object").slice(0,upcomingLimit):[];
    const p = beschikbaar(ids.program) ? states[ids.program].attributes : {};
    const c = states[ids.countdown]?.state || "Onbekend";
    const esc = v => String(v ?? "").replace(/[&<>"']/g, x => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[x]));
    const hero=!spoiler&&!layout.hidden.includes("tracks-card")?this.nextHeroMarkup(upcoming[0],a.list_year,layout,ids.nowplaying,esc,!!(test||live.ranking_active)):"";
    const listRow=(n,index,year,list,featured="")=>this._tvMode?this.fullscreenTrackMarkup(n,index,year,layout,esc,list,featured):this.inlineTrackMarkup(n,index,year,layout,esc,list,featured);
    const upcomingRows=upcoming.map((n,index)=>listRow(n,index,a.list_year,"upcoming",index===0?hero:"")).join("");
    const recentRows=(this._recentTracks||[]).map((n,index)=>layout.trackInfoMode==="unified"?listRow(n,index,n.year,"recent"):this.legacyRecentMarkup(n,index,n.year,layout,esc)).join("");
    const recentPanelMarkup='<section class="recent-panel"><div class="eyebrow">'+this.layoutText("RECENT AFGESPEELD","RECENTLY PLAYED")+'</div>'+(recentRows||'<p class="muted">'+(locked?this.layoutText("Nog geen live nummers geregistreerd","No live tracks recorded yet"):this.layoutText("Beschikbaar tijdens de Top 2000","Available during the Top 2000"))+'</p>')+'</section>';
    const musicFacts=!spoiler&&!layout.hidden.includes("music-card")&&(test||live.playing_music===true)?this.factsMarkup(a,layout,ids.nowplaying,esc):"";
    const liveStats=!spoiler&&!layout.hidden.includes("progress-card")&&!test?this.liveStatsMarkup(live,layout,ids.nowplaying,esc):"";
    const personalMarkup=this.personalLiveMarkup(live,ids,!spoiler&&!test,esc);
    const currentStats=this._tvMode&&!spoiler&&layout.nowPlayingDetailsLayout==="inline"&&layout.currentStats&&Array.isArray(a.history)&&a.history.length
      ?'<div class="tv-current-stats">'+(Number.isInteger(a.previous_position)?'<span>'+esc(Number.isInteger(a.list_year)?a.list_year-1:"Vorige editie")+': #'+esc(a.previous_position)+'</span>':"")+fullscreenMovement(a,esc,true)+(Number.isInteger(a.best_position)?'<span>Beste bekende notering: #'+esc(a.best_position)+'</span>':"")+'</div>':"";
    const currentDetails=this.currentFullscreenHistoryAllowed(layout)&&Array.isArray(a.history)&&a.history.length
      ?'<button type="button" class="tv-current-history" id="tv-current-history">Nummerinformatie &amp; historie</button>':"";
    const inlineNowPlaying=layout.nowPlayingDetailsLayout==="inline";
    const fullscreenDetailsWaiting=this._tvMode&&!inlineNowPlaying&&!test&&live.playing_music===false;
    const historyContent=fullscreenDetailsWaiting
      ?'<p class="muted">'+this.layoutText("Wachten op het volgende nummer.","Waiting for the next track.")+'</p>'
      :Array.isArray(a.history)&&a.history.length
        ?(window.top2000TrackHistoryDetail?.(a,a.list_year,esc)||'<p class="muted">Geen nummerhistorie beschikbaar.</p>')
        :'<p class="muted">'+this.layoutText("Geen nummerhistorie beschikbaar.","No track history available.")+'</p>';
    const historyDisclosure='<details id="current-history"><summary>'+this.layoutText("Nummerinformatie &amp; historie","Track information &amp; history")+'</summary>'+historyContent+'</details>';
    const artistDisclosure='<details id="artist-panel"><summary>'+this.layoutText("Artiestenstatistieken","Artist statistics")+'</summary><top2000-artist-insights id="artist-card"></top2000-artist-insights></details>';
    const inlineDetails=!spoiler&&!this._tvMode&&inlineNowPlaying?
      (Array.isArray(a.history)&&a.history.length?historyDisclosure:"")+artistDisclosure:"";
    const historyCard=spoiler||inlineNowPlaying?"":'<section class="current-history-card">'+historyDisclosure+'</section>';
    const lyricsText=layout.lyricsEntity?this.lyricsContent(layout,live,states,test):"";
    const lyricsMarkup=layout.lyricsEntity&&!layout.hidden.includes("lyrics-card")?'<section class="lyrics-card"><div class="eyebrow">'+this.layoutText("SONGTEKST","LYRICS")+'</div>'+(lyricsText?'<div class="lyrics-body" tabindex="0" role="region" aria-label="'+this.layoutText("Songtekst","Lyrics")+'">'+esc(lyricsText)+'</div>':'<p class="muted">'+this.layoutText("Geen songtekst beschikbaar.","No lyrics available.")+'</p>')+'</section>':"";
    const artistCardMarkup=spoiler||inlineNowPlaying?"":'<section class="artist-stats-card">'+artistDisclosure+'</section>';
    const image = v => typeof v === "string" && v.startsWith("https://") ? '<img alt="" referrerpolicy="no-referrer" src="'+esc(v)+'">' : "";
    const artState=states[ids.albumhoes]?.attributes;
    const localPicture= a.cover_id && artState?.top2000_cover_id===a.cover_id && /^\/api\/image_proxy\/image\.[a-z0-9_]+\?/.test(artState.entity_picture||"") ? artState.entity_picture : null;
    const coverSource=localPicture?localPicture+"&cover="+encodeURIComponent(a.cover_id):a.cover_url;
    const broadcastStatus=a===live&&live.connected&&live.playing_music===false
      ?(["news","advertisement"].includes(live.metadata_status)?live.metadata_status
        :live.metadata_status==="unknown"&&live.playlist_state==="program"&&live.playlist_delayed===false?"program"
        :live.metadata_status):null;
    const stationIsTop2000=live.phase==="live"||d.phase==="live";
    const stationName=stationIsTop2000?"NPO Radio 2 Top 2000":"NPO Radio 2";
    const stationUrl=stationIsTop2000?"https://cms-assets.nporadio.nl/npoRadio2/NPO-Radio-2-Top-2000-Logo-RGB.png":"https://www.nporadio2.nl/svg/npo_radio2_logo.svg";
    const broadcastLabel=broadcastStatus==="advertisement"?"Reclame":broadcastStatus==="news"?"NOS Journaal":null;
    const broadcastTile=broadcastLabel?'<span class="broadcast-tile" role="img" aria-label="'+esc(broadcastLabel)+'"><strong>'+ (broadcastStatus==="news"?"NOS":"STER")+'</strong><small>'+esc(broadcastLabel)+'</small></span>':"";
    const vinylArtwork=layout.coverStyle==="vinyl"&&((test&&!spoiler)||live.playing_music===true)&&!!a.artist&&!!a.title&&typeof coverSource==="string"&&(localPicture||coverSource.startsWith("https://"));
    const coverMarkup='<img alt="Top 2000" src="/top2000-artwork-fallback.png"'+(typeof coverSource==="string"&&(localPicture||coverSource.startsWith("https://"))?' data-cover-source="'+esc(coverSource)+'"':"")+'>';

    const homePath = this._panel.config.home_dashboard_path;
    const homeLink = typeof homePath === "string" && /^\/[A-Za-z0-9_-]+(?:\/[A-Za-z0-9_-]+)*\/?$/.test(homePath)
      ? '<a class="home-link" href="'+esc(homePath)+'" aria-label="Naar eigen dashboard" title="Home"><svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M3 10 12 3l9 7v11h-7v-7h-4v7H3z"/></svg></a>' : "";
    const voteContent = ids.votes && beschikbaar(ids.votes) ? '<top2000-votes-card id="vote-card"></top2000-votes-card>' : '<p class="muted">Stemlijstsensor niet beschikbaar. Controleer of de Top 2000-integratie met dezelfde server-app verbonden is en of de sensor Mijn stemlijst is ingeschakeld.</p>';
    const rank = spoiler ? (live.ranking_active && !test ? a.position : null) : a.position ?? a.historical_position;
    const root = this.shadowRoot || this.attachShadow({mode:"open"});
    // Replacing the panel detaches the focused search field, triggering HA shortcuts.
    const focusedRanking=root.getElementById("ranking-card");
    const sameUser=this._lastRenderedUser===this._hass.user?.id;
    if(sameUser && !this._tvMode && !spoiler && (["day","personal-filter"].includes(root.getElementById("day-planning-card")?.shadowRoot?.activeElement?.id) || root.getElementById("favorites-card")?.shadowRoot?.activeElement || focusedRanking?.shadowRoot?.activeElement?.id==="ranking-query" || root.getElementById("insights-card")?.shadowRoot?.activeElement?.id==="year")) return;
    this._lastRenderedUser=this._hass.user?.id;
    const pct = v => Math.max(0, Math.min(100, Number(v) || 0));
    const bar = v => '<div class="bar"><i style="width:'+pct(v)+'%"></i></div>';
    const mode = locked ? "LIVE" : test ? "TEST" : d.phase === "countdown" ? "COUNTDOWN" : "RADIO";
    const tijd = v => { const x = new Date(v); return v && Number.isFinite(x.getTime()) ? x.toLocaleTimeString("nl-NL",{hour:"2-digit",minute:"2-digit",timeZone:"Europe/Amsterdam"}) : "–"; };
    const playlistHealth=this.playlistHealth(live);
    const monitorRows=`<div class="status"><span>Radiostream</span><b class="${live.connected?"ok":"warn"}">${live.connected===true?"Verbonden":live.connected===false?"Offline":"Onbekend"}</b></div><div class="status"><span>${this.layoutText("NPO-metadata","NPO metadata")}</span><b class="${playlistHealth.level==="ok"?"ok":playlistHealth.level==="warning"?"warn":playlistHealth.level==="metadata-outage"?"metadata-outage":""}">${esc(playlistHealth.label)}</b></div><div class="status"><span>${this.layoutText("Laatste NPO-nummer","Last NPO track")}</span><b>${tijd(live.playlist_last_track_start)}</b></div><div class="status"><span>Ranglijst</span><b>${esc(live.list_year || "Niet geladen")}</b></div><div class="status"><span>Nummers</span><b>${esc(live.total ?? "–")}</b></div><div class="status"><span>Programma-API</span><b class="${p.program_available&&!p.program_stale?"ok":"warn"}">${p.program_available&&!p.program_stale?"Actief":"Niet actueel"}</b></div><div class="status"><span>Laatste contact</span><b>${tijd(live.last_contact)}</b></div><div class="status"><span>Matchpercentage</span><b>${a.match_confidence!=null?esc(a.match_confidence)+"%":"–"}</b></div><div class="status"><span>Muziekherkenning</span><b class="${a.matched?"ok":live.playing_music?"warn":""}">${broadcastLabel|| (broadcastStatus==="program"?"Radioprogramma":live.metadata_status==="transition"?"Metadata wisselt":a.matched?"Match":live.playing_music?"Geen match":live.metadata_status==="unknown"?"Onbekend":"Geen muziek")}</b></div>`;
    const health=this.serverHealth(live,p);
    const statusButton=layout.monitorMode==="status"?'<button class="home-link monitor-toggle" id="monitor-toggle" type="button" '+(this._layoutEditing?'disabled ':'')+'aria-haspopup="dialog" aria-label="'+esc(this.layoutText("Servermonitoring","Server monitoring")+' · '+health.label)+'" title="'+esc(health.label)+'" data-health="'+health.level+'"><svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12h4l3-7 4 14 3-7h4"/></svg></button>':"";
    const monitorChanged=this._monitorRows!==monitorRows;this._monitorRows=monitorRows;
    if(this._monitorDialog){
      if(layout.monitorMode!=="status"||this._monitorDialogUser!==this._hass.user?.id)this.closeMonitor();
      else{const content=this._monitorDialog.querySelector(".monitor-dialog-body");if(content&&monitorChanged)content.innerHTML=monitorRows;}
    }
    const total = Number(a.total) || 2000;
    const rankingProgress = !test && live.ranking_active ? live.ranking_progress ?? a.progress : a.progress;
    const activeRank = ((test&&!spoiler) || live.ranking_active) && a.position != null ? Number(a.position) : null;
    const played = !test && live.ranking_active && Number.isInteger(live.ranking_played) ? live.ranking_played : activeRank !== null && Number.isInteger(activeRank) && activeRank >= 1 && activeRank <= total ? total-activeRank : d.phase==="countdown" && (!test||spoiler) ? 0 : null;
    const reveal=d.reveal;
    const revealDate=reveal?.start&&reveal?.end&&Number.isFinite(Date.parse(reveal.start))&&Number.isFinite(Date.parse(reveal.end))
      ? new Intl.DateTimeFormat("nl-NL",{day:"numeric",month:"long",timeZone:"Europe/Amsterdam"}).format(new Date(reveal.start))+" · "
        +new Intl.DateTimeFormat("nl-NL",{hour:"2-digit",minute:"2-digit",timeZone:"Europe/Amsterdam"}).format(new Date(reveal.start))+"–"
        +new Intl.DateTimeFormat("nl-NL",{hour:"2-digit",minute:"2-digit",timeZone:"Europe/Amsterdam"}).format(new Date(reveal.end))
      : "Datum bekendmaking nog niet aangekondigd";
    const revealMarkup=!locked&&reveal&&["countdown","waiting","disabled"].includes(reveal.status)?'<div class="next-program reveal"><div class="eyebrow">BEKENDMAKING TOP 2000 '+esc(reveal.year)+'</div><h3 id="reveal-clock">'+(reveal.status==="countdown"?"–":reveal.status==="disabled"?"Automatische import uitgeschakeld":"Wachten op de officiële lijst")+'</h3><p class="muted">'+esc(revealDate)+'</p><p class="muted">'+(reveal.enabled?"Automatische import zodra beschikbaar":"Schakel automatische import in via Serverbeheer")+'</p></div>':"";
    const clock = ["days","hours","minutes","seconds"].map((k,i)=>{const value=d[k] == null ? "–" : String(d[k]).padStart(2,"0");return '<div><strong'+(value.length>2?' data-wide':"")+'>'+esc(value)+'</strong><small>'+["DAGEN","UREN","MIN","SEC"][i]+'</small></div>';}).join("");
    const radioUrl = "https://icecast.omroep.nl/radio2-bb-mp3";
    const radioEnabled = this._radioEnabled ?? (this.radioPref("enabled") === "true");
    const candidates = Object.values(states).filter(e => e.entity_id.startsWith("media_player.") && beschikbaar(e.entity_id) && (Number(e.attributes.supported_features) & 512)).sort((a,b)=>(a.attributes.friendly_name || a.entity_id).localeCompare(b.attributes.friendly_name || b.entity_id,"nl"));
    const visible = this.radioVisibleSpeakers();
    const players = candidates.filter(e => visible === null || visible.includes(e.entity_id));
    const speakerLabel = e => (e.attributes.friendly_name || e.entity_id) + " (" + e.entity_id + (this._hass.entities?.[e.entity_id]?.platform ? " · " + this._hass.entities[e.entity_id].platform : "") + ")";
    const settings = this._radioSettings ? '<div class="speaker-settings"><p>Kies welke speakers zichtbaar zijn. Je voorkeur wordt in deze browser onthouden.</p>'+candidates.map(e=>'<label><input type="checkbox" data-speaker="'+esc(e.entity_id)+'" '+(visible===null || visible.includes(e.entity_id)?"checked":"")+'><span>'+esc(speakerLabel(e))+'</span></label>').join("")+'<button id="radio-all">Alle speakers tonen</button></div>' : "";
    const selected = this._radioSpeaker ?? this.radioPref("speaker") ?? "";
    const browserSelected=selected==="__top2000_browser__";
    if(this._browserAudio&&this._browserRadioUser!==this._hass.user?.id)this.stopBrowserRadio(false);
    const browserState=this._browserRadioState||"idle";
    const player = players.find(e=>e.entity_id===selected);
    const features = Number(player?.attributes.supported_features) || 0;
    const needsAudio = this.isBrowserMod(player) && (player.attributes.is_volume_muted === true || player.attributes.audio_interaction_required === true);
    const radioPlaying = player?.state === "playing" && this.isRadio(player);
    const canStop = player?.state === "playing" && !!(features & 4097);
    const radioVolume = this.radioVolumeLevel(player);
    const browserVolumeSupported=browserSelected&&radioEnabled&&this.browserRadioVolumeSupported();
    const browserPercent=Math.round(this.browserRadioVolume()*100);
    const radioStates = {playing:"Speelt af",paused:"Gepauzeerd",idle:"Inactief",off:"Uit",on:"Aan",standby:"Stand-by",buffering:"Bufferen"};
    const radio = radioEnabled ? '<div class="radio-controls"><label for="radio-speaker">Afspelen op</label><select id="radio-speaker"><option value="">Kies een speaker</option><option value="__top2000_browser__" '+(browserSelected?"selected":"")+'>Dit apparaat (browser)</option>'+players.map(e=>'<option value="'+esc(e.entity_id)+'" '+(e.entity_id===selected?"selected":"")+'>'+esc(speakerLabel(e))+'</option>').join("")+'</select><button id="radio-settings" aria-expanded="'+!!this._radioSettings+'">Speakers instellen</button>'+settings+'<div class="radio-buttons"><button id="radio-play" '+((!player&&!browserSelected)||(browserSelected&&browserState!=="idle")?"disabled":"")+'>▶ Luisteren</button><button id="radio-stop" '+(!(browserSelected?browserState!=="idle":canStop)?"disabled":"")+'>■ Stop</button></div><p class="muted">'+esc(browserSelected?(browserState==="playing"?this.layoutText("NPO Radio 2 speelt op dit apparaat","NPO Radio 2 playing on this device"):browserState==="buffering"?this.layoutText("Bufferen…","Buffering…"):this.layoutText("Speelt rechtstreeks in deze browser","Plays directly in this browser")):player ? (radioPlaying?"NPO Radio 2 speelt": "Speakerstatus: "+(radioStates[player.state] || player.state)) : "Selecteer een beschikbare mediaspeler")+'</p>'+(needsAudio?'<button id="radio-unmute">Geluid inschakelen</button><p class="muted">Tik zo nodig op het scherm van de speler.</p>':"")+(browserSelected?(browserVolumeSupported?this.radioVolumeMarkup("browser-radio-volume",browserPercent):'<p class="muted" id="browser-hardware-volume">'+esc(this.layoutText("Gebruik de volumeknoppen van je apparaat.","Use your device’s volume buttons."))+'</p>')+'<button id="browser-radio-mute" type="button" aria-pressed="'+(this._browserRadioMuted===true)+'">'+(this._browserRadioMuted===true?"Geluid aan":"Dempen")+'</button><small class="muted">De live stream kan iets achterlopen.</small>':"")+((features & 4) && Number.isFinite(radioVolume)?this.radioVolumeMarkup("radio-volume",radioVolume):"")+(!browserSelected||browserVolumeSupported?this.radioVolumePreferences("radio-volume"):"")+'<p class="warn" role="status">'+esc(this._radioError || "")+'</p></div>' : "";
    const festive = festiveState(this._panel.config);
    const previousFestiveTheme = this._festiveTheme;
    this._festiveTheme = festive.theme;
    const christmas = festive.theme === "christmas", newyear = festive.theme === "newyear", newyearDay = festive.theme === "newyear_day";
    const festiveDecor = christmas ? '<div class="festive-decoration snow" aria-hidden="true">'+Array.from({length:16},(_,i)=>`<i style="--x:${(i*37)%100}%;--delay:${-(i%7)}s;--duration:${6+i%5}s">❄</i>`).join("")+'</div><div class="festive-lights" aria-hidden="true">'+ "<i></i>".repeat(18)+'</div>' : (newyear || newyearDay) ? '<div class="festive-decoration fireworks" aria-hidden="true"><i></i><i></i><i></i></div>'+(newyearDay?'<div class="festive-decoration confetti" aria-hidden="true">'+Array.from({length:18},(_,i)=>`<i style="--x:${(i*37)%100}%;--delay:${-(i%7)}s;--duration:${5+i%5}s"></i>`).join("")+"</div>":"") : "";
    const festiveGreeting = christmas ? "Fijne kerstdagen!" : newyear ? "Fijne jaarwisseling!" : newyearDay ? "Gelukkig Nieuwjaar!" : "";
    const festiveCountdown = newyear ? '<div class="festive-countdown"><span>Tot het nieuwe jaar</span><strong id="festive-clock">'+(festive.preview?"23:59:59":"--:--:--")+'</strong></div>' : "";
    const finale = newyear && !test && live.ranking_active && Number.isInteger(activeRank) && activeRank>=1 && activeRank<=10;
    const html = `<style>
    :host{display:block;color:#fff;background:#04131f;min-height:100vh;font:15px system-ui}*{box-sizing:border-box}main{max-width:1280px;margin:auto;padding:20px}header{background:linear-gradient(125deg,#901c20,#e50914 43%,#06434b 44%,#04131f);padding:16px 22px;border-radius:20px;margin-bottom:16px;display:flex;align-items:center;justify-content:space-between;gap:12px}h1,h2,p{margin:0}h1{font-size:30px;font-weight:900;letter-spacing:-1px}h2{font-size:22px;overflow-wrap:anywhere}p{margin-top:7px;overflow-wrap:anywhere}small,.muted{color:#b4cbd0;font-size:12px}.eyebrow{font-size:11px;font-weight:800;letter-spacing:1.6px;color:#b4cbd0;margin-bottom:14px}.grid{display:grid;grid-template-columns:1.35fr 1fr 1fr;gap:14px;align-items:stretch}.column{display:grid;grid-template-rows:auto 1fr;gap:14px;min-width:0}.brand{display:flex;align-items:center;gap:0;min-width:0}.mark{display:grid;place-items:center;width:48px;height:48px;border:2px solid white;border-radius:12px;font-size:19px;font-weight:900;transform:rotate(-5deg)}footer{text-align:right;color:#b4cbd0;font-size:11px;padding:12px 2px}.status b{text-align:right;overflow-wrap:anywhere}section{background:linear-gradient(145deg,#102c35,#071923 75%);border:1px solid #ffffff12;border-radius:18px;padding:18px;min-width:0;box-shadow:0 6px 20px #0002}.music{display:flex;align-items:center;gap:16px;min-height:150px}.copy{flex:1;min-width:0}.art{position:relative;width:140px;height:140px;flex-shrink:0;background:#ffffff0b;border-radius:12px;display:grid;place-items:center;font-size:48px}.art img{width:100%;height:100%;object-fit:cover;border-radius:12px}.art img.station-logo{object-fit:contain;padding:12px}.rank{position:absolute;right:2px;bottom:5px;transform:rotate(-5deg);background:linear-gradient(145deg,#f00032,#c90025);padding:5px 9px;border-radius:5px;font-size:26px;font-weight:900;box-shadow:0 4px 14px #0008}.program{display:flex;gap:12px;align-items:center}.program img{width:84px;height:84px;object-fit:cover;border-radius:10px}.bar{height:6px;border-radius:9px;background:#ffffff16;overflow:hidden;margin:12px 0 6px}.bar i{display:block;height:100%;background:#e50914;border-radius:9px}.clock{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;text-align:center}.clock div{background:#ffffff09;border-radius:10px;padding:12px 2px}.clock strong{display:block;font-size:clamp(20px,2.5vw,32px);color:#ff5261;font-variant-numeric:tabular-nums}.clock small{font-size:10px}.mode{font-size:12px;font-weight:800;letter-spacing:1px;background:#04131fbb;border:1px solid #ffffff33;border-radius:20px;padding:8px 12px}.track{display:flex;gap:12px;align-items:center;padding:10px 0;border-bottom:1px solid #ffffff12}.track:last-child{border:0}.track b{color:#ff5261;min-width:52px;font-size:17px}.track span{min-width:0;overflow-wrap:anywhere}.track small{display:block;margin-top:3px}.status{display:flex;justify-content:space-between;gap:10px;padding:10px 0;border-bottom:1px solid #ffffff12}.status:last-child{border:0}.ok{color:#70e4a4}.warn{color:#ffc56b}button{width:100%;margin-top:14px;background:#c90920;color:white;border:0;border-radius:10px;padding:12px;cursor:pointer;font:inherit;font-weight:700}button:disabled{opacity:.5;cursor:default}button:focus-visible{outline:2px solid white;outline-offset:3px}@media(max-width:1000px){.grid{grid-template-columns:1fr 1fr}.column:first-child{grid-row:span 2}}@media(max-width:650px){main{padding:12px}.grid{grid-template-columns:1fr}.column:first-child{grid-row:auto}.art{width:120px;height:120px}header{padding:16px}h1{font-size:25px}}
    @media(min-width:1000.01px){main:not(.tv-mode) .grid{grid-template-columns:minmax(0,1.35fr) minmax(0,1fr) minmax(0,1fr);align-items:start}main:not(.tv-mode) .column{display:flex;flex-direction:column;align-self:start}}
    .layout-group-title{margin:12px 2px 4px;color:#b4cbd0;font-size:12px;font-weight:700}.layout-column-picker{min-width:0;max-width:90px;padding:5px;border:1px solid #ffffff30;border-radius:6px;background:#14343e;color:white;font:inherit;font-size:12px}
    .brand-mark{position:relative;display:block;width:240px;aspect-ratio:5/2;flex-shrink:0}.brand-logo{position:absolute;inset:0;display:block;width:100%;height:100%;object-fit:contain}.brand-title{font-size:22px;font-weight:800;margin:0}.brand-logo[hidden],.brand-fallback[hidden]{display:none}@media(max-width:650px){.brand-mark{width:130px}.brand-title{font-size:16px}.brand{gap:8px}.mode{font-size:10px;padding:6px 8px}} .next-program{margin-top:20px;padding:14px;background:#ffffff06;border:1px solid #ffffff12;border-radius:12px}.next-program .eyebrow{margin-bottom:8px}.next-program h3{margin:0;font-size:17px}.counts{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:18px}.counts div{background:#ffffff08;padding:12px;border-radius:10px}.counts strong{display:block;font-size:24px;font-variant-numeric:tabular-nums}.counts small{display:block;margin-top:4px}@media(max-width:400px){.brand-mark{width:100px}.brand-title{font-size:14px}header{padding:12px;gap:6px}.brand{gap:2px}.mode{letter-spacing:0}} @media(max-width:650px){
main{padding:10px 12px max(16px,env(safe-area-inset-bottom));}
header{padding:8px 10px;gap:6px;border-radius:16px;margin-bottom:12px}
.brand{gap:0;flex:1}.brand-mark{width:clamp(80px,25vw,120px)}.brand-title{font-size:clamp(12px,3.4vw,16px);white-space:nowrap}.mode{font-size:9px;letter-spacing:0;padding:6px;flex-shrink:0}
.grid{grid-template-columns:minmax(0,1fr);gap:12px}.column{display:contents}
section{padding:14px;border-radius:16px}.eyebrow{margin-bottom:10px}.music{min-height:110px;gap:10px}.art{width:clamp(90px,29vw,140px);height:clamp(90px,29vw,140px)}.rank{font-size:22px}.program img{width:72px;height:72px;flex-shrink:0}h2{font-size:20px}.next-program{margin-top:12px;padding:12px}.status{padding:8px 0}.counts{margin-top:12px}.clock strong{font-size:26px}.clock div{padding:9px 2px}.clock small{font-size:9px}
}
@media(max-width:340px){.brand-mark{width:72px}.brand-title{font-size:11px}.mode{font-size:8px;padding:5px}}
.radio-card{margin-top:14px;padding-top:12px;border-top:1px solid #ffffff16}.radio-heading{display:flex;align-items:center;justify-content:space-between;gap:8px}.radio-heading .eyebrow{margin:0}.radio-toggle{width:42px;height:26px;padding:3px;margin:0;background:#ffffff25;border-radius:20px;flex-shrink:0}.radio-toggle span{display:block;width:20px;height:20px;border-radius:50%;background:#fff;transition:transform .15s}.radio-toggle[aria-checked=true]{background:#c90920}.radio-toggle[aria-checked=true] span{transform:translateX(16px)}.radio-controls{display:grid;gap:6px;margin-top:10px}.radio-controls label{font-size:12px;color:#b4cbd0}.radio-controls select{width:100%;padding:8px;border-radius:8px;background:#102c35;color:white;border:1px solid #ffffff33;font:inherit}.radio-buttons{display:flex;gap:8px}.radio-buttons button{margin:0;padding:9px}.radio-controls p{margin:0;font-size:12px}.radio-controls p:empty{display:none}.radio-controls input{width:100%;margin:2px 0;accent-color:#e50914;background:transparent;appearance:none;height:20px}.volume-stepper{display:grid;grid-template-columns:44px minmax(0,1fr) 44px;gap:8px;align-items:center;margin:6px 0}.volume-stepper button{width:44px;min-width:44px;height:40px;margin:0;padding:0;font-size:23px;line-height:1}.volume-stepper output{text-align:center;font-variant-numeric:tabular-nums;font-weight:600}.volume-preferences{margin-top:8px}.volume-preferences select{width:100%;margin-bottom:6px}.radio-controls .volume-wheel{display:flex;align-items:center;gap:8px;cursor:pointer}.radio-controls .volume-wheel input[type=checkbox]{appearance:auto;width:16px;height:16px;flex-shrink:0;margin:0}.radio-controls input::-webkit-slider-runnable-track{background:#ffffff26;height:5px;border-radius:5px}.radio-controls input::-webkit-slider-thumb{appearance:none;background:#e50914;width:16px;height:16px;border-radius:50%;margin-top:-5.5px}.radio-controls input::-moz-range-track{background:#ffffff26;height:5px;border-radius:5px}.radio-controls input::-moz-range-thumb{background:#e50914;width:16px;height:16px;border:0;border-radius:50%}
.speaker-settings{display:grid;gap:8px;padding:8px;border:1px solid #ffffff26;border-radius:8px}.speaker-settings label{display:flex;align-items:center;gap:8px;overflow-wrap:anywhere}.speaker-settings input[type=checkbox]{appearance:auto;width:16px;height:16px;flex-shrink:0}.speaker-settings button,#radio-settings{margin:0;background:#ffffff18;color:white;font-size:12px}
.utility-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin-top:14px;align-items:start}.utility-grid:empty{display:none}.votes-panel{margin:0;background:linear-gradient(145deg,#102c35,#071923 75%);border:1px solid #ffffff16;border-radius:12px;padding:0;min-width:0;overflow-wrap:anywhere;align-self:start}.votes-panel>summary{display:flex;align-items:center;justify-content:space-between;gap:8px;list-style:none;cursor:pointer;font-size:13px;font-weight:700;letter-spacing:.1px;color:#d9e7ea;min-height:44px;padding:10px 12px}.votes-panel>summary::-webkit-details-marker{display:none}.votes-panel>summary::after{content:"";width:7px;height:7px;border-right:2px solid #b4cbd0;border-bottom:2px solid #b4cbd0;transform:rotate(45deg);flex-shrink:0;margin:0 3px 4px 0}.votes-panel[open]{grid-column:1/-1;padding:0 14px 14px;border-color:#ffffff30}.votes-panel[open]>summary{padding:10px 0;margin-bottom:8px;border-bottom:1px solid #ffffff15}.votes-panel[open]>summary::after{transform:rotate(225deg);margin-bottom:0}.votes-panel>summary:focus-visible{outline:2px solid #ff5261;outline-offset:-3px;border-radius:8px}.votes-panel>summary:hover{color:#fff;background:#ffffff06}@media(max-width:850px){.utility-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}}@media(max-width:360px){.utility-grid{grid-template-columns:minmax(0,1fr)}}
.history-info{margin-top:8px;display:grid;gap:3px;min-width:0;overflow-wrap:anywhere;font-size:12px;line-height:1.4;color:#aac3ca}.history-summary{display:flex;flex-wrap:wrap;column-gap:10px;row-gap:2px;align-items:baseline}.history-best,.history-years{display:block}.history-years{font-size:11px;opacity:.85}.history-info .rise{color:#70e4a4}.history-info .fall{color:#ff9ca5}.festive header{position:relative;isolation:isolate;overflow:hidden}.festive header>.brand,.festive header>.mode,.festive header>.festive-countdown{position:relative;z-index:1}.festive .brand{position:relative}.festive .brand-title{white-space:normal}.festive-greeting{font-size:12px;color:#ffe8b7;margin-top:4px;font-weight:600}.festive-preview{font-size:10px;color:#fff;margin-left:5px}.christmas header{border:1px solid #f5d99a77;background:linear-gradient(125deg,#891a22,#c90920 43%,#14513e 44%,#071923)}.christmas .brand-logo{filter:drop-shadow(0 1px 3px #0008)}.brand-mark .festive-hat{position:absolute;width:19.2%;height:auto;left:23%;top:-6.25%;transform:rotate(-16deg);pointer-events:none;z-index:2}.festive-decoration{position:absolute;inset:0;overflow:hidden;pointer-events:none;z-index:0}.snow i{position:absolute;left:var(--x);top:-15px;font-style:normal;color:#fff8;font-size:12px;animation:festive-snow var(--duration) var(--delay) linear infinite}.festive-lights{position:absolute;top:1px;left:5%;right:5%;display:flex;justify-content:space-between;pointer-events:none}.festive-lights i{width:5px;height:5px;border-radius:50%;background:#ffd783;box-shadow:0 0 6px #ffd783}.festive-lights i:nth-child(3n){background:#eeced0}.festive-lights i:nth-child(3n+1){background:#9edeb9}.newyear header,.newyear_day header{border:1px solid #ffd78388;background:linear-gradient(125deg,#59242e,#91242c 43%,#423722 44%,#071923)}.newyear .rank,.newyear .mode,.newyear_day .rank,.newyear_day .mode{border:1px solid #ffd78388}.newyear .festive-countdown{display:grid;gap:3px;text-align:center;color:#ffe3a2;white-space:nowrap;font-size:11px}.festive-countdown strong{font-size:21px;font-variant-numeric:tabular-nums}.fireworks i{position:absolute;width:115px;height:115px;left:72%;top:-12%;border-radius:50%;background:repeating-conic-gradient(from 15deg,#ffd78300 0deg 12deg,#ffd7839c 12deg 14deg,#ffd78300 14deg 30deg);mask-image:radial-gradient(transparent 0 19%,black 22% 62%,transparent 70%);animation:festive-burst 5s infinite ease-out}.fireworks i:nth-child(2){left:48%;top:20%;width:85px;height:85px;animation-delay:-2s}.fireworks i:nth-child(3){left:88%;top:38%;width:68px;height:68px;animation-delay:-3.5s}.newyear_day .festive-greeting{font-size:16px;color:#ffe3a2}.confetti i{position:absolute;left:var(--x);top:-15px;width:5px;height:9px;border-radius:1px;background:#ffd783;animation:festive-confetti var(--duration) var(--delay) linear infinite}.confetti i:nth-child(3n){background:#e85d68}.confetti i:nth-child(3n+1){background:#fff}.no-motion .confetti i{top:var(--x)}@keyframes festive-confetti{0%{top:-15px;opacity:0;transform:rotate(0deg)}12%{opacity:.8}85%{opacity:.8}100%{top:100%;opacity:0;transform:rotate(360deg)}}.finale .music-card{border-color:#ffd783a0;box-shadow:0 0 20px #ffd78318}.festive-finale{color:#ffe3a2;font-weight:800;font-size:12px;margin-bottom:8px}.no-motion .festive-decoration i{animation:none!important}.no-motion .snow i{top:var(--x)}@keyframes festive-snow{0%{top:-15px;opacity:0}12%{opacity:1}85%{opacity:1}100%{top:100%;opacity:0}}@keyframes festive-burst{0%,100%{opacity:.2;transform:scale(.65)}40%{opacity:.85;transform:scale(1.1)}75%{opacity:.15;transform:scale(1.2)}}@media(prefers-reduced-motion:reduce){.festive-decoration i{animation:none!important}}@media(max-width:650px){.festive-greeting{font-size:10px}.festive-countdown strong{font-size:14px}.newyear .festive-countdown{font-size:9px}.festive header{flex-wrap:wrap}.festive .brand{flex:1 1 auto}}
.dashboard-view{display:flex;align-items:center;justify-content:flex-end;gap:8px;margin:0 0 12px;color:#b4cad1;font-size:13px}.dashboard-view select{background:#16333f;color:#fff;border:1px solid #ffffff38;border-radius:8px;padding:8px 10px;font:inherit}.header-actions{display:flex;align-items:center;gap:8px;flex-shrink:0;position:relative;z-index:1}.home-link{display:inline-flex;align-items:center;gap:6px;color:#fff;text-decoration:none;background:#04131fbb;border:1px solid #ffffff44;border-radius:20px;padding:8px 12px;font-weight:700;font-size:12px}.header-actions .dashboard-edit{font-family:inherit;line-height:normal;cursor:pointer;margin:0;box-shadow:none;white-space:nowrap}.header-actions .home-link{box-sizing:border-box;min-height:36px;justify-content:center;line-height:normal}.home-link:focus-visible{outline:2px solid white;outline-offset:3px}.home-link:hover{background:#ffffff22}@media(max-width:650px){header{flex-wrap:wrap}.home-link{padding:7px}.home-link span{display:none}}
.compact-layout:not(.tv-mode){padding:12px}.compact-layout:not(.tv-mode) .grid,.compact-layout:not(.tv-mode) .column{gap:8px}.compact-layout:not(.tv-mode) section{padding:10px;border-radius:12px}.compact-layout:not(.tv-mode) header{margin-bottom:8px}.compact-layout:not(.tv-mode) .track,.compact-layout:not(.tv-mode) .status{padding-block:5px}[hidden]{display:none!important}@media(max-width:650px){.grid>*,section,.music,.track,.track-history summary{min-width:0}.music .copy,.track span,.track-history summary span{min-width:0;overflow-wrap:anywhere}header{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center}.brand{min-width:0;flex-wrap:wrap}.brand-title{white-space:normal;overflow-wrap:anywhere}.header-actions{display:grid;grid-template-columns:repeat(2,40px);gap:6px;justify-content:end;max-width:none;flex-shrink:0}.header-actions .mode{grid-column:1/-1;justify-self:end;white-space:nowrap}.header-actions .dashboard-edit,.header-actions .home-link{box-sizing:border-box;width:40px;min-width:40px;max-width:40px;height:40px;min-height:40px;padding:0;margin:0;display:inline-flex;align-items:center;justify-content:center;border-radius:10px}.header-actions .dashboard-edit span,.header-actions .home-link span{display:none}.header-actions .dashboard-edit ha-icon,.header-actions .home-link ha-icon{--mdc-icon-size:22px}.layout-row{gap:4px}.layout-editor{padding:10px}.layout-row button{min-height:36px}.track-history summary{flex-wrap:nowrap}}.recent-panel .track:not(:last-child){border-bottom:1px solid #ffffff12}.recent-panel .track:last-child{border:0}.layout-editor{box-sizing:border-box;max-width:620px;width:100%;margin:12px auto;padding:16px;border:1px solid #ffffff18;border-radius:18px;background:linear-gradient(145deg,#102832,#091c26)}.layout-editor h2{font-size:18px;margin:0 0 6px}.layout-hint{font-size:12px;color:#aac3ca;margin:0 0 12px}.layout-rows{max-height:min(52vh,440px);overflow:auto;overscroll-behavior:contain}.layout-row{display:flex;align-items:center;gap:8px;padding:5px 2px;min-height:36px;border-bottom:1px solid #ffffff12}.layout-row label{display:flex;align-items:center;gap:7px;min-width:0;font-size:13px;overflow-wrap:anywhere}.layout-row input[type=checkbox]{width:16px;height:16px;flex:0 0 16px;accent-color:#c90920;margin:0}.layout-handle{color:#aac3ca;font-size:18px;padding:4px;flex-shrink:0}.layout-editor .layout-row button,.layout-editor .layout-footer button{width:auto;min-width:0;max-width:none;flex:0 0 auto;margin:0;padding:6px 10px;background:#ffffff0b;border:1px solid #ffffff25;border-radius:8px;color:#fff;font-size:12px;line-height:1.2;box-shadow:none}.layout-editor .layout-row button{width:32px;height:32px;padding:0;font-size:16px}.layout-editor button:disabled{opacity:.3}.layout-editor button:not(:disabled):hover{background:#ffffff22}.layout-footer{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}.layout-editor .layout-footer button:first-child{background:#c90920;border-color:#c90920}#votes-panel>details>p,#votes-panel>details>p{font-size:13px;line-height:1.5;margin:8px 0}#votes-panel>details>summary{cursor:pointer;padding:6px 0}#votes-panel>details{margin-top:12px;border-top:1px solid #ffffff12;padding-top:8px}.grid{align-items:start}.votes-panel{align-self:start}.votes-panel #vote-card{display:block;max-height:420px;overflow:auto;overscroll-behavior:contain}.header-actions .spoiler-toggle{width:auto;margin:0;box-shadow:none;white-space:nowrap;cursor:pointer}.header-actions .spoiler-toggle[aria-pressed=true]{background:#c90920;border-color:#ff6570}.spoiler-toggle svg{flex-shrink:0}@media(max-width:1100px){.header-actions{display:grid;grid-template-columns:repeat(3,40px);gap:6px;justify-content:end}.header-actions .mode{grid-column:1/-1;justify-self:end}.header-actions .home-link,.header-actions .spoiler-toggle{box-sizing:border-box;width:40px;min-width:40px;max-width:40px;height:40px;min-height:40px;padding:0;margin:0;border-radius:10px}.header-actions .home-link span,.header-actions .spoiler-toggle span{display:none}.brand-title{white-space:normal;overflow-wrap:anywhere}.brand-mark{max-width:100%}}@media(max-width:650px){.festive header>.festive-countdown{grid-column:1/-1;grid-row:2}.header-actions{grid-column:2;grid-row:1}}.profile-picker{display:block;width:100%;margin:8px 0;padding:9px;border-radius:8px;background:#14343e;color:white;border:1px solid #ffffff30;font:inherit}.header-actions .tv-toggle{width:auto;margin:0;white-space:nowrap;cursor:pointer}@media(max-width:1100px){.header-actions .tv-toggle{box-sizing:border-box;width:40px;height:40px;min-width:40px;padding:0;justify-content:center;border-radius:10px;font-size:10px}}.tv-mode{position:fixed;inset:0;z-index:9999;max-width:none;overflow:auto;background:#04131f;padding:clamp(12px,2vw,40px);font-size:clamp(14px,1.15vw,24px)}.tv-mode header{margin-bottom:clamp(10px,1vw,22px)}.tv-mode .grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:clamp(8px,1vw,24px)}.tv-mode .column{display:contents}.tv-mode .music{min-height:clamp(160px,24vw,480px)}.tv-mode .music h2{font-size:clamp(26px,3.8vw,82px)}.tv-mode .music .copy>p:not(.muted){font-size:clamp(20px,2.4vw,48px)}.tv-mode .art{width:clamp(130px,21vw,420px);height:clamp(130px,21vw,420px)}.tv-mode .art .rank{font-size:clamp(22px,3vw,64px)}.tv-mode .radio-card,.tv-mode .utility-grid,.tv-mode footer,.tv-mode #test{display:none!important}.tv-mode .tracks-card details>summary{pointer-events:none}.tv-mode .history-info{display:none}@media(max-width:850px){.tv-mode .grid{grid-template-columns:1fr}.tv-mode .music-card{grid-column:auto}.tv-mode .music{min-height:130px}}.broadcast-tile{width:100%;height:100%;display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center;gap:6px;border-radius:inherit;color:#fff;background:#14343e}.broadcast-tile strong{font-size:clamp(20px,3vw,48px);letter-spacing:1px}.broadcast-tile small{font-size:clamp(10px,1vw,17px);color:#b4cbd0}@media(max-width:1100px){header{flex-wrap:wrap}.header-actions .tv-toggle span{display:none}.header-actions .tv-toggle{width:40px;height:40px}}
@media(max-width:1000px){:host{overflow-anchor:none}}
@media(max-width:650px){header{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}.brand{grid-column:1/3;grid-row:1;flex-wrap:nowrap;justify-content:flex-start}.brand-title{white-space:normal}.header-actions{display:contents}.header-actions .mode{grid-column:3;grid-row:1;justify-self:end;align-self:start}.festive-countdown{grid-column:1/-1}.header-actions .home-link,.header-actions .dashboard-edit{width:100%;max-width:none;min-width:0;height:36px;min-height:36px}.header-actions .home-link span,.header-actions .dashboard-edit span{display:inline;font-size:10px}.header-actions .tv-toggle{display:none}.tv-mode .header-actions .tv-toggle{display:inline-flex;width:100%;height:36px}.tv-mode .header-actions .tv-toggle span{display:inline}}
/* Desktop artwork preferences use the card width, not the browser width. */
.desktop-cover-large .music-card,.desktop-cover-xl .music-card{container:desktop-music / inline-size}
.desktop-cover-large .music .art,.desktop-cover-xl .music .art{height:auto;aspect-ratio:1;min-width:0;min-height:0}
.desktop-cover-large .music .art{width:min(200px,54%)}
.desktop-cover-xl .music .art{width:min(260px,60%)}
.desktop-cover-large .music .copy,.desktop-cover-xl .music .copy{overflow-wrap:anywhere}
@container desktop-music (max-width:390px){
  .desktop-cover-xl .music{flex-direction:column-reverse;align-items:stretch}
  .desktop-cover-xl .music .art{width:min(260px,100%);align-self:center}
}
@container desktop-music (max-width:285px){
  .desktop-cover-large .music{flex-direction:column-reverse;align-items:stretch}
  .desktop-cover-large .music .art{width:min(200px,100%);align-self:center}
}
/* Fullscreen uses the available height as well as width. Cards stay within the viewport. */
 .layout-profile-label{display:flex;flex-direction:column;gap:4px;color:#d9e7ea;font-size:13px}
.layout-editor-nav{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:5px;margin:12px 0 16px}
.layout-editor .layout-editor-nav button{width:100%;margin:0;min-height:40px;padding:8px 5px;border:1px solid #ffffff25;border-radius:8px;background:#ffffff08;color:#d9e7ea;font-size:12px;font-weight:600;line-height:1.25;box-shadow:none}
.layout-editor .layout-editor-nav button[aria-pressed=true]{background:#c90920;border-color:#c90920;color:white}
.layout-editor-page{display:flex;flex-direction:column;gap:12px}.layout-version{display:block;color:#aac3ca;margin-bottom:8px;font-size:11px}
.layout-editor-group{border:1px solid #ffffff14;border-radius:12px;padding:12px;background:#ffffff04;min-width:0}
.layout-editor-group h3:not(.layout-group-title){font-size:14px;font-weight:650;margin:0 0 10px;color:#fff}
.layout-editor-group .layout-hint{margin:0 0 10px;line-height:1.4}
.layout-editor-group .fullscreen-fields{gap:10px 12px}
.layout-editor-group .fullscreen-fields label{display:flex;flex-direction:column;gap:4px;min-width:0}
.layout-editor .fullscreen-fields.track-list-fields,.layout-editor .fullscreen-fields.track-hero-fields{grid-template-columns:repeat(2,minmax(0,1fr));align-items:end}.track-list-fields .track-info-field,.track-hero-fields:has(>label[hidden])>label:not([hidden]){grid-column:1/-1}.track-list-fields select,.track-hero-fields select{min-width:0;max-width:100%;margin-bottom:0}.layout-editor .track-list-fields label,.layout-editor .track-hero-fields label{gap:6px}@media(max-width:480px){.layout-editor .fullscreen-fields.track-list-fields,.layout-editor .fullscreen-fields.track-hero-fields{grid-template-columns:minmax(0,1fr)}}
.layout-editor-group .fullscreen-toggles{margin:6px 0 0}
.layout-editor-group .layout-rows{max-height:none;overflow:visible}
.layout-editor>.layout-footer{position:sticky;bottom:0;background:#102832;padding:10px 0 4px;z-index:2;border-top:1px solid #ffffff14}
.layout-editor>.layout-footer button{min-height:40px;flex:1}
.layout-editor .layout-management-actions button:first-child{background:#ffffff0b;border-color:#ffffff25}
@media(max-width:600px){.layout-editor-nav{grid-template-columns:repeat(2,minmax(0,1fr))}.layout-editor-group{padding:9px}.layout-editor .layout-row{gap:4px}.layout-editor .layout-row button{width:28px}.layout-editor .layout-column-picker{max-width:76px}}
.fullscreen-editor .layout-editor-nav{grid-template-columns:repeat(2,minmax(0,1fr))}
 .fullscreen-editor.layout-editor{position:fixed;inset:0 0 0 auto;z-index:10000;width:min(380px,42vw);max-width:none;height:100%;margin:0;border-radius:12px 0 0 12px;overflow:auto;overscroll-behavior:contain;box-shadow:-8px 0 32px #0008}
.fullscreen-editor.preview-bottom{inset:auto 0 0;width:100%;height:48%;border-radius:12px 12px 0 0}
.fullscreen-editor .layout-rows{max-height:none;overflow:visible}
.fullscreen-editor .fullscreen-fields{grid-template-columns:repeat(auto-fit,minmax(120px,1fr))}
.fullscreen-editor>.layout-footer{position:sticky;bottom:-16px;background:#102832;padding:12px 0;z-index:1}
.fullscreen-editor>.layout-footer button{min-height:36px}
 .fullscreen-fields{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:4px 12px}.fullscreen-fields label{font-size:13px;color:#d9e7ea}.fullscreen-toggles{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:10px;margin:12px 0}.fullscreen-toggles label{display:flex;align-items:center;gap:6px;font-size:13px}.fullscreen-toggles input{accent-color:#c90920}
.tv-mode{--tv-gap:clamp(6px,1.1vmin,22px);--tv-pad:clamp(8px,1.35vmin,24px);--tv-art:26vmin;--tv-title:5.5vmin;--tv-song:3.3vmin;--tv-text:1.65vmin;display:flex;flex-direction:column;gap:var(--tv-gap);padding:var(--tv-gap);height:100%;min-height:0;overflow:hidden;font-size:clamp(12px,var(--tv-text),28px)}
.tv-mode[data-tv-cover=normal]{--tv-art:20vmin}.tv-mode[data-tv-cover=xl]{--tv-art:42vmin}
.tv-mode[data-tv-font=normal]{--tv-title:4.2vmin;--tv-song:2.6vmin;--tv-text:1.45vmin}
.tv-mode[data-tv-font=large]{--tv-title:6.5vmin;--tv-song:4vmin;--tv-text:2.1vmin}
.tv-mode header{flex:0 0 auto;min-height:0;margin:0;padding:var(--tv-pad);flex-wrap:nowrap}
.tv-mode .brand-mark{width:clamp(100px,20vmin,240px)}
.tv-mode .brand-title{font-size:clamp(14px,2.4vmin,30px)}
.tv-mode .fullscreen-toolbar{display:flex;justify-content:flex-end;flex:0 0 auto}
.tv-mode .fullscreen-toolbar .mode{display:none}.tv-mode .fullscreen-toolbar .header-actions{display:flex}.tv-mode .fullscreen-toolbar .tv-toggle{width:auto;padding:8px 12px}.tv-mode .fullscreen-toolbar .tv-toggle span{display:inline}
.tv-mode .grid{flex:1;min-height:0;grid-template-columns:repeat(12,minmax(0,1fr));grid-template-rows:minmax(0,1.25fr) minmax(0,1fr);gap:var(--tv-gap);align-items:stretch}
.tv-mode .grid[data-tv-rows="1"]{grid-template-rows:minmax(0,1fr)}
.tv-mode[data-tv-preset=compact] .grid[data-tv-rows="2"]{grid-template-rows:minmax(0,1fr) minmax(0,1fr)}
.tv-mode[data-tv-preset=lyrics][data-tv-size-mode=original] .grid[data-tv-rows="2"]{grid-template-rows:minmax(0,0.8fr) minmax(0,1.2fr)}
.tv-mode[data-tv-preset=artwork] .grid[data-tv-rows="2"]{grid-template-rows:minmax(0,2fr) minmax(0,1fr)}
.tv-mode .grid[data-tv-rows="3"]{grid-template-rows:minmax(0,1.05fr) repeat(2,minmax(0,1fr))}
.tv-mode .grid[data-tv-rows="4"]{grid-template-rows:repeat(4,minmax(0,1fr))}
.tv-mode[data-tv-size-mode=flexible] .grid{overflow:auto;align-content:stretch;overscroll-behavior:contain}
.current-history-card,.artist-stats-card{min-width:0;overflow-wrap:anywhere}.current-history-card details,.artist-stats-card details{margin:0}.current-history-card summary,.artist-stats-card summary{cursor:pointer}.track-history-content:empty{display:none}.recent-history-button{width:100%;text-align:left;background:transparent;color:inherit;border:0;border-bottom:1px solid #ffffff16;border-radius:0;padding:8px 0}.recent-history-button:focus-visible{outline:2px solid #fff;outline-offset:2px}
.tv-mode .grid>section{min-height:0;min-width:0;overflow:auto;padding:var(--tv-pad);border-radius:clamp(8px,1.5vmin,18px)}
.lyrics-body{white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.55;max-height:24rem;overflow:auto;overscroll-behavior:contain;scrollbar-width:thin}.tv-mode .lyrics-card{overscroll-behavior:contain}.tv-mode .lyrics-body{max-height:none;overflow:visible}.tv-mode .current-history-card summary,.tv-mode .artist-stats-card summary{font-weight:700;overflow-wrap:anywhere}.tv-mode .current-history-card>details,.tv-mode .artist-stats-card>details{display:block}.tv-mode .current-history-card,.tv-mode .artist-stats-card{overscroll-behavior:contain}
.tv-mode .tv-fit-content{display:flow-root;min-width:0;max-width:100%}
.tv-mode .music-card{display:flex;flex-direction:column}
.tv-mode .eyebrow{margin-bottom:clamp(4px,.9vmin,14px)}
.tv-mode .music{flex:1;min-height:0;gap:var(--tv-gap);container-type:size}
.tv-mode .music h2{font-size:clamp(20px,var(--tv-title),80px);font-size:clamp(20px,min(var(--tv-title),10cqh),80px)}
.tv-mode .music .copy>p:not(.muted){font-size:clamp(14px,var(--tv-song),48px);font-size:clamp(14px,min(var(--tv-song),7cqh),48px)}
.tv-mode .art{width:var(--tv-art);height:var(--tv-art);width:min(var(--tv-art),100cqh,45cqw,520px);height:min(var(--tv-art),100cqh,45cqw,520px);max-width:45%;max-height:100%;aspect-ratio:1;flex-shrink:0}
.tv-mode[data-tv-preset=artwork] .music{flex-direction:column-reverse;justify-content:center;text-align:center}
.tv-mode[data-tv-preset=artwork] .music .copy{flex:0 1 auto;max-width:100%;min-height:0}
.tv-mode[data-tv-preset=artwork] .art{width:min(var(--tv-art),60cqh,85cqw,520px);height:min(var(--tv-art),60cqh,85cqw,520px);max-width:85%}
/* The rank badge follows the actual cover, not the viewport. */
.tv-mode .art{container-type:inline-size}
.tv-mode .art .rank{font-size:clamp(16px,4vmin,60px);font-size:min(clamp(16px,4vmin,60px),22cqw);padding:min(5px,4cqw) min(9px,5cqw);white-space:nowrap}
/* Countdown columns must never grow beyond the tile's available width. */
.tv-mode .clock{grid-template-columns:repeat(4,minmax(0,1fr));gap:clamp(2px,.55vmin,6px);min-width:0}
.tv-mode .clock div,.tv-mode .counts div{padding:clamp(4px,.8vmin,12px) 2px}
.tv-mode .clock > div{min-width:0;container-type:inline-size}
.tv-mode .clock strong{font-size:clamp(12px,2vmin,36px);font-size:min(clamp(20px,4vmin,60px),65cqw);line-height:1.15;white-space:nowrap}
.tv-mode .clock strong[data-wide]{font-size:min(clamp(20px,4vmin,60px),42cqw)}
.tv-mode .clock small{display:block;font-size:min(12px,20cqw);white-space:nowrap}
.tv-mode .program img{width:clamp(40px,8vmin,100px);height:clamp(40px,8vmin,100px)}
.tv-mode .next-program{margin-top:var(--tv-gap);padding:var(--tv-pad)}
.tv-mode .track{padding:clamp(3px,.55vmin,10px) 0;gap:8px}
.tv-mode .track small{margin-top:1px;font-size:clamp(10px,calc(var(--tv-text)*.85),22px)}
.tv-mode .track b{font-size:clamp(12px,calc(var(--tv-text)*1.12),26px);min-width:0}
.tv-mode .track span{min-width:0;overflow-wrap:anywhere;font-size:clamp(12px,var(--tv-text),28px)}
.tv-mode .counts{margin-top:var(--tv-gap);gap:var(--tv-gap)}
.tv-mode .bar{margin:var(--tv-gap) 0 4px}
.tv-mode .tracks-card details>summary{pointer-events:none}
.tv-mode .tv-track-row{width:100%;box-sizing:border-box;text-align:left;border:0;border-bottom:1px solid #ffffff15;background:transparent;color:inherit;border-radius:0;margin:0;display:flex;align-items:center;font:inherit;gap:8px}
.tv-mode button.tv-track-row:hover,.tv-mode button.tv-track-row:focus-visible{background:#ffffff12;outline:2px solid #a9c5cc;outline-offset:-2px;border-radius:6px}
.track>span:not(.tv-movement){flex:1}
.track>.tv-movement{font-size:12px;font-weight:650;flex:0 0 auto;max-width:35%;text-align:right;font-variant-numeric:tabular-nums}
.tv-mode .tv-movement{font-size:clamp(10px,calc(var(--tv-text)*.85),22px);font-weight:650;flex:0 0 auto;max-width:35%;text-align:right}
.tv-movement.rise{color:#70e4a4}.tv-movement.fall{color:#ff9ca5}.tv-movement.new,.tv-movement.same{color:#b4cbd0}
.personal-markers{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:6px}.personal-marker{font-size:clamp(11px,1.3vmin,16px);font-weight:700;border-radius:6px;padding:3px 7px}.personal-marker.vote{color:#86e6b2;background:#36b97920}.personal-marker.favorite,.personal-alert{color:#ffd27b;background:#ffbc2220}.personal-alert{font-size:clamp(11px,1.35vmin,18px);padding:6px 8px;border-radius:7px;margin:6px 0;overflow-wrap:anywhere}
.tv-mode .tv-current-stats{display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 12px;margin:6px 0;color:#b4cbd0;font-size:clamp(11px,var(--tv-text),24px)}
.tv-mode .tv-current-stats .tv-movement{max-width:none;text-align:left}
.tv-mode .tv-current-history{width:auto;margin:6px 0 0;padding:5px 10px;background:#ffffff0b;border:1px solid #ffffff35;font-size:clamp(11px,var(--tv-text),20px)}
#fullscreen-history-dialog{box-sizing:border-box;width:min(760px,92vw);max-height:88vh;overflow:auto;background:#102832;color:#fff;border:1px solid #3b5660;border-radius:18px;padding:clamp(12px,2vw,26px);font:inherit;z-index:10001}
#fullscreen-history-dialog::backdrop{background:#020a10bb}
.tv-history-heading{display:flex;align-items:flex-start;justify-content:space-between;gap:12px}.tv-history-heading h2{margin:0;overflow-wrap:anywhere;font-size:clamp(18px,2.4vw,32px)}
.tv-history-heading .tv-history-close{width:40px;height:40px;flex-shrink:0;margin:0;padding:0;background:#ffffff12;border:1px solid #ffffff35}
.tv-history-explorer{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin-top:12px;color:#b4cbd0}.tv-history-explorer select{width:auto;margin:0;background:#071923;color:white}.tv-history-explorer output{font-weight:bold;color:white}
@media(max-width:850px) and (orientation:portrait){.tv-mode .grid{grid-template-columns:minmax(0,1fr);grid-template-rows:none!important;grid-auto-rows:auto;overflow:auto}.tv-mode .grid>section{grid-column:1!important;grid-row:auto!important;overflow:visible}.tv-mode .music{min-height:clamp(160px,35vmin,320px)}.tv-mode .tracks-card{max-height:45vh;overflow:auto!important}}
/* Keep programme information compact without truncating names or time ranges. */
.program-card.program-compact .eyebrow{margin-bottom:8px}
.program-card.program-compact .program{gap:10px}
.program-card.program-compact .program img{width:64px;height:64px;flex-shrink:0}
.program-card.program-compact .program h2{line-height:1.2}
.program-card.program-compact .program p,.program-card.program-compact .next-program p{margin-top:3px;line-height:1.35}
.program-card.program-compact .bar{margin:8px 0 4px}
.program-card.program-compact .program-meta{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:baseline;gap:2px 8px;line-height:1.4;font-variant-numeric:tabular-nums}
.program-card.program-compact .next-program{margin-top:10px;padding:9px 0 0;background:none;border:0;border-top:1px solid #ffffff16;border-radius:0}
.program-card.program-compact .next-program .eyebrow{margin-bottom:4px}
main:not(.tv-mode) .program-card.program-compact{padding:14px 18px}
main:not(.tv-mode) .program-card.program-compact .program h2{font-size:19px}
main:not(.tv-mode) .program-card.program-compact .next-program h3{font-size:16px;line-height:1.2}
main.compact-layout:not(.tv-mode) .program-card.program-compact{padding:10px}
@media(max-width:650px){main:not(.tv-mode) .program-card.program-compact{padding:12px 14px}main:not(.tv-mode) .program-card.program-compact .program img{width:60px;height:60px}}
.tv-mode .program-card.program-compact .program img{width:clamp(36px,6.5vmin,85px);height:clamp(36px,6.5vmin,85px)}
.tv-mode .program-card.program-compact .next-program{margin-top:clamp(5px,.8vmin,12px);padding-top:clamp(5px,.8vmin,12px)}
/* Single compact icon toolbar on every screen. */
.header-actions,.tv-mode .fullscreen-toolbar .header-actions{display:flex;flex-wrap:wrap;justify-content:flex-end;align-items:center;gap:6px;max-width:100%}
.header-actions .mode{font-size:10px;letter-spacing:.5px;padding:5px 8px;white-space:nowrap;align-self:center}
.header-actions .home-link,.tv-mode .header-actions .tv-toggle,.tv-mode .fullscreen-toolbar .header-actions .tv-toggle{display:inline-flex;flex:0 0 34px;width:34px;min-width:34px;max-width:34px;height:34px;min-height:34px;padding:0;margin:0;border-radius:9px;justify-content:center;align-items:center}
.header-actions .home-link svg{width:18px;height:18px;flex-shrink:0}
.header-actions .monitor-toggle[data-health="ok"]{color:#70e4a4;border-color:#70e4a466}
.header-actions .monitor-toggle[data-health="warning"]{color:#ffc56b;border-color:#ffc56b66}
.header-actions .monitor-toggle[data-health="offline"]{color:#ff6677;border-color:#ff667777}
.header-actions .monitor-toggle[data-health="metadata-outage"]{color:#ff6677;border-color:#ff667777}
.status .metadata-outage{color:#ff6677}
.header-actions .home-link:focus-visible{outline:2px solid #fff;outline-offset:2px}
#monitor-dialog{box-sizing:border-box;width:min(460px,92vw);max-height:85vh;overflow:auto;background:#102832;color:#fff;border:1px solid #3b5660;border-radius:18px;padding:20px;font:inherit;z-index:10001}
#monitor-dialog::backdrop{background:#020a10bb}
#monitor-dialog .monitor-dialog-body{margin-top:12px}
@media(max-width:650px){
  main:not(.tv-mode) header{display:grid;grid-template-columns:minmax(0,1fr);gap:8px}
  main:not(.tv-mode) header>.brand,main:not(.tv-mode).festive header>.festive-countdown,main:not(.tv-mode) .header-actions{grid-column:1;grid-row:auto}
  main:not(.tv-mode) .header-actions{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:5px}
  .header-actions .home-link,.tv-mode .header-actions .tv-toggle,.tv-mode .fullscreen-toolbar .header-actions .tv-toggle{flex-basis:38px;width:38px;min-width:38px;max-width:38px;height:38px;min-height:38px}
}

.next-hero-row{list-style:none;border-bottom:1px solid #ffffff20;margin-bottom:3px}
.next-hero{display:flex;align-items:center;gap:12px;padding:8px 0;width:100%;min-width:0}
.next-hero-cover{width:min(88px,35%);height:auto;aspect-ratio:1;object-fit:cover;border-radius:8px;flex-shrink:0}
.hero-small .next-hero-cover{width:min(56px,30%)}.hero-large .next-hero-cover{width:min(132px,40%)}
.next-hero-copy{min-width:0;overflow-wrap:anywhere;line-height:1.35}.next-hero-copy small,.next-hero-copy>span{display:block}.next-hero-copy b{color:#ff6574}.next-hero-copy strong{font-size:1.05em}.next-hero-copy .tv-movement{display:block;font-size:.85em;max-width:100%;text-align:left}
.music-facts,.live-stats{border-top:1px solid #ffffff20;margin-top:12px;padding-top:10px;overflow-wrap:anywhere}
.fact-lines{display:flex;flex-wrap:wrap;gap:5px 12px;color:#c5dbe0;font-size:.88em}.music-facts p{margin:6px 0;font-size:.9em}.music-facts a{color:#c5dbe0}.facts-links{display:flex;flex-wrap:wrap;align-items:center;gap:4px 8px;margin-top:5px}.music-facts .facts-read-more{display:inline-flex;align-items:center;padding:5px 8px;border:1px solid #ffffff35;background:#ffffff0b;border-radius:6px;color:#fff;text-decoration:none;font-size:.8em;font-weight:650;line-height:1.3}.music-facts .facts-read-more:hover,.music-facts .facts-read-more:focus-visible{background:#ffffff20;outline:2px solid #a9c5cc;outline-offset:1px}.live-stats small{display:block;margin-top:4px}.fact-decade{display:grid;grid-template-columns:3em minmax(0,1fr) 2em;align-items:center;gap:6px;font-size:.8em}.fact-decade .bar{margin:4px 0}
/* Music Facts must never take height away from the fullscreen artwork.
   Keep the full text accessible by scrolling only the text column. */
.tv-mode .music .copy{min-height:0;max-height:100%;overflow:auto;overscroll-behavior:contain;scrollbar-width:thin}
.tv-mode .music .copy:focus-visible{outline:2px solid #a9c5cc;outline-offset:-2px;border-radius:6px}
.tv-mode .music-facts,.tv-mode .live-stats{margin-top:5px;padding-top:5px}
.tv-mode .music-facts .eyebrow{margin-bottom:4px}
.tv-mode .music-facts .fact-lines{gap:3px 8px;line-height:1.3}
.tv-mode .music-facts p{font-size:.8em;line-height:1.35;margin:4px 0}
.tv-mode .music-facts .facts-excerpt{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}
.tv-mode .facts-links{margin-top:3px;gap:3px 6px}
.tv-mode .music-facts .facts-read-more{padding:3px 6px}.tv-mode .next-hero{gap:7px}.tv-mode .next-hero-cover{max-width:28%}
/* Optional LP: a decorative local CSS record, behind the actual album art only.
   Its 20% protrusion is reserved in every profile and cover size. */
.music .art.vinyl-art{isolation:isolate;margin-inline-end:28px}
.music .vinyl-art img{position:relative;z-index:1}
.music .vinyl-art .rank{z-index:2}
.music .vinyl-disc{display:none;pointer-events:none;position:absolute;z-index:0;inset-block-start:3%;inset-inline-start:26%;width:94%;height:94%;border-radius:50%;border:1px solid #49515b66;background:conic-gradient(from 25deg,#b4cfe000 0deg,#bed7ff22 28deg,#6e91b000 62deg,#05090d88 113deg,#526a7c00 158deg,#b4d2ec22 207deg,#55748c00 242deg,#05090d88 310deg,#b4cfe000 360deg),radial-gradient(circle,#0b1720 0 2%,#baaa87 2% 3.5%,#8c2635 3.5% 21%,#15191e 21% 23%,transparent 23%),repeating-radial-gradient(circle,#212830 0 1px,#111820 1px 3px);box-shadow:2px 2px 6px #0006}
.music .vinyl-art img[data-cover-loaded="true"]~.vinyl-disc{display:block}
.desktop-cover-large .music .art.vinyl-art{margin-inline-end:min(40px,10.8%)}
.desktop-cover-xl .music .art.vinyl-art{margin-inline-end:min(52px,12%)}
@container desktop-music (max-width:390px){
  .desktop-cover-xl .music .art.vinyl-art{width:min(260px,83%);margin-inline-end:min(52px,16.6%)}
}
@container desktop-music (max-width:285px){
  .desktop-cover-large .music .art.vinyl-art{width:min(200px,83%);margin-inline-end:min(40px,16.6%)}
}
.tv-mode .music .art.vinyl-art{margin-inline-end:calc(min(var(--tv-art),100cqh,45cqw,520px) * .2)}
.tv-mode[data-tv-preset=artwork] .music .art.vinyl-art{width:min(var(--tv-art),60cqh,82cqw,520px);height:min(var(--tv-art),60cqh,82cqw,520px);max-width:82%;margin-inline-end:calc(min(var(--tv-art),60cqh,82cqw,520px) * .2)}
${KOFI_STYLES}
</style><main class="${this._tvMode?"tv-mode ":this.screenProfile()==="desktop"&&layout.cover!=="normal"?"desktop-cover-"+layout.cover+" ":""}${festive.theme ? "festive "+festive.theme+(festive.animations?"":" no-motion")+(finale?" finale":"") : ""}"><header>${festiveDecor}<div class="brand"><span class="brand-mark"><img class="brand-logo" referrerpolicy="no-referrer" src="https://cms-assets.nporadio.nl/npoRadio2/NPO-Radio-2-Top-2000-Logo-RGB.png" alt="NPO Radio 2 Top 2000">${christmas?'<svg class="festive-hat" aria-hidden="true" viewBox="0 0 50 40"><path d="M6 29Q13 5 32 3L44 14Q30 10 33 29Z" fill="#d70b20" stroke="#fff" stroke-width="1"/><rect x="4" y="26" width="34" height="10" rx="5" fill="white"/><circle cx="44" cy="14" r="5" fill="white"/></svg>':""}</span><div><h1 class="brand-fallback" hidden>TOP 2000</h1><p class="brand-title">Control Center</p>${festiveGreeting?'<p class="festive-greeting">'+festiveGreeting+(festive.preview?'<span class="festive-preview">· Voorbeeld</span>':"")+'</p>':""}</div></div>${festiveCountdown}<div class="header-actions"><span class="mode">${mode}</span>${statusButton}<button class="home-link spoiler-toggle" id="spoiler-toggle" type="button" aria-label="${this.layoutText("Spoilervrij","Spoiler-free")}" title="${this.layoutText("Spoilervrij","Spoiler-free")} · ${spoiler?this.layoutText("aan","on"):this.layoutText("uit","off")}" aria-pressed="${spoiler}"><svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7"/><circle cx="12" cy="12" r="3"/>${spoiler?'<path d="M3 3l18 18"/>':""}</svg></button>${homeLink}${this.supportLink(true)}</div></header>${this._tvMode?"":this.dashboardSelector()}<div class="grid"><div class="column"><section class="music-card">${finale?'<p class="festive-finale">✦ De laatste tien nummers!</p>':""}<div class="eyebrow">${test&&!spoiler?"TESTUITZENDING":"NU OP DE RADIO"}</div><div class="music"><div class="copy"${this._tvMode&&musicFacts?' tabindex="0" role="region" aria-label="'+this.layoutText("Nummerinformatie","Track information")+'"':""}>${personalMarkup}<h2>${esc(broadcastLabel || a.artist || (live.connected?(broadcastStatus==="unknown"?"Nummerinformatie onbekend":"Radioprogramma"):"Geen verbinding"))}</h2><p>${esc(a.title || "")}</p><p class="muted">${test&&!spoiler?"Testgegevens":live.playlist_delayed===true?this.layoutText("NPO-metadata: "+playlistHealth.label+(live.playing_music?" · streammetadata":""),"NPO metadata: "+playlistHealth.label+(live.playing_music?" · stream metadata":"")):live.metadata_status==="transition"?"Laatst bekende nummer · metadata wisselt":live.ranking_active?"Live ranglijst":rank!=null?"Historische notering "+esc(a.list_year):"NPO Radio 2"}</p>${spoiler||this._tvMode?"":panelHistoryMarkup(a,esc)}${currentStats}${currentDetails}${this._tvMode?musicFacts:""}</div><div class="art${vinylArtwork?" vinyl-art":""}">${broadcastTile || (!test && live.connected && live.playing_music === false ? '<img class="station-logo" referrerpolicy="no-referrer" src="'+stationUrl+'" alt="'+stationName+'">' : coverMarkup||'<img alt="Top 2000" src="/top2000-artwork-fallback.png">')}${vinylArtwork?'<span class="vinyl-disc" aria-hidden="true"></span>':""}${rank!=null?'<span class="rank">#'+esc(rank)+'</span>':""}</div></div>${this._tvMode?"":musicFacts}${inlineDetails}<div class="radio-card"><div class="radio-heading"><div class="eyebrow">LIVE RADIO · NPO RADIO 2</div><button class="radio-toggle" id="radio-toggle" role="switch" aria-label="Radiobediening" aria-checked="${radioEnabled}" aria-expanded="${radioEnabled}"><span></span></button></div>${radio}</div></section>${historyCard}${artistCardMarkup}${lyricsMarkup}<section class="program-card${layout.programSize==="compact"?" program-compact":""}"><div class="eyebrow">RADIOPROGRAMMA</div><div class="program"><div class="copy"><h2>${esc(p.dj_name || p.program_name || "Niet beschikbaar")}</h2>${p.dj_name && p.program_name ? "<p>"+esc(p.program_name)+"</p>" : ""}</div>${image(p.program_image)}</div>${p.program_progress!=null?bar(p.program_progress):""}${layout.programSize==="compact"?'<div class="program-meta">'+(p.program_progress!=null?'<small>'+esc(p.program_progress)+'% verstreken</small>':"")+'<span class="muted">'+tijd(p.program_start)+' – '+tijd(p.program_end)+'</span></div>':(p.program_progress!=null?'<small>'+esc(p.program_progress)+'% verstreken</small>':"")+'<p class="muted">'+tijd(p.program_start)+' – '+tijd(p.program_end)+'</p>'}<div class="next-program"><div class="eyebrow">HIERNA OP NPO RADIO 2</div><h3>${esc(p.next_dj || p.next_program || "Nog niet bekend")}</h3>${p.next_dj&&p.next_program?"<p>"+esc(p.next_program)+"</p>":""}${p.next_program_start?"<p class=\"muted\">Vanaf "+tijd(p.next_program_start)+" uur</p>":"<p class=\"muted\">"+(p.next_dj||p.next_program?"Starttijd nog niet bekend":"Wachten op de volgende programmering")+"</p>"}</div></section></div><div class="column"><section class="countdown-card"><div class="eyebrow">COUNTDOWN</div>${d.phase==="countdown"?'<div class="clock">'+clock+'</div>':'<h2>'+esc(c)+'</h2>'}<p class="muted">Start: 25 december ${esc(d.year || live.year || "")} · 00:00</p>${revealMarkup}${locked || !canManageTest ? "" : '<button id="test">'+(states[ids.testmodus]?.state==="on"?"Testmodus uitschakelen":"Testmodus inschakelen")+'</button>'}</section>${spoiler?"":`<section class="tracks-card"><div class="eyebrow">${test||live.ranking_active?(layout.nextCount==="auto"?"VOLGENDE NUMMERS":layout.nextCount===5?"VOLGENDE VIJF NUMMERS":"VOLGENDE "+layout.nextCount+" NUMMERS"):(layout.nextCount==="auto"?"VOLGENDE NOTERINGEN":layout.nextCount===5?"VOLGENDE VIJF NOTERINGEN":"VOLGENDE "+layout.nextCount+" NOTERINGEN")}</div>${upcomingRows || "<p>Geen gegevens beschikbaar</p>"}<p class="muted">${test?"Testlijst":live.ranking_active?"Volgende noteringen":"Historische lijst, geen radiovoorspelling"}</p></section>`}${recentPanelMarkup}</div><div class="column"><section class="monitor-card"><div class="eyebrow">SERVERMONITORING</div>${monitorRows}</section><section class="progress-card"><div class="eyebrow">RANGLIJSTVOORTGANG</div><h2>${(!spoiler||live.ranking_active)&&rankingProgress!=null?esc(rankingProgress)+"%":d.phase==="countdown"?"0 / 2000":"Nog niet actief"}</h2>${(!spoiler||live.ranking_active)&&rankingProgress!=null?bar(rankingProgress):d.phase==="countdown"?bar(0):""}<p class="muted">${test&&!spoiler?"Testvoortgang":live.ranking_active?"Live voortgang":"Start tijdens de Top 2000"}</p><div class="counts"><div><strong>${played===null?"–":played}</strong><small>Afgespeeld</small></div><div><strong>${played===null?"–":total-played}</strong><small>Resterend</small></div></div><p class="muted">${test&&!spoiler?"Simulatie op basis van notering":live.ranking_active?((live.ranking_intermission||live.playlist_delayed===true&&!Number.isInteger(live.position))?"Laatst bevestigde ranglijstpositie":"Inclusief het huidige nummer bij resterend"):""}</p>${liveStats}</section>${spoiler||(this._tvMode&&layout.hidden.includes("companion-card"))?"":'<section class="companion-card"><div class="eyebrow">TOP 2000 COMPANION</div><top2000-companion id="companion-content"></top2000-companion></section>'}</div></div><div class="utility-grid">${spoiler?"":`<details class="votes-panel" id="votes-panel"><summary>Mijn stemlijst</summary>${voteContent}</details>`}<details class="votes-panel" id="timeline-panel"><summary>Live tijdlijn</summary><top2000-timeline id="timeline-card" style="--top2000-timeline-text:#fff;--top2000-timeline-muted:#b4cbd0;--top2000-timeline-button:#14343e"></top2000-timeline></details>${spoiler?"":`<details class="votes-panel" id="day-planning-panel"><summary>${this.layoutText("Dagplanning","Daily schedule")}</summary><top2000-day-planning id="day-planning-card"></top2000-day-planning></details>`}${spoiler?"":`<details class="votes-panel" id="favorites-panel"><summary>Favorieten</summary><top2000-favorites-card id="favorites-card"></top2000-favorites-card></details>`}${spoiler?"":`<details class="votes-panel" id="ranking-panel"><summary>Ranglijst zoeken</summary><top2000-ranking-card id="ranking-card"></top2000-ranking-card></details>`}${spoiler?"":`<details class="votes-panel" id="insights-panel"><summary>Top 2000 Insights</summary><top2000-insights id="insights-card"></top2000-insights></details>`}</div><footer${this._tvMode?"":' class="support-footer"'}>${this.supportLink()}<span>Top 2000 Control Center · ${this._panel.config.version ? 'V'+esc(this._panel.config.version) : 'Versie onbekend'}</span></footer></main>`;
    const extraSignature=JSON.stringify([this._hass.user?.id, this.screenProfile(),this.isPhone(),this._tvMode,this._recentTracks,states[ids.votes]?.attributes?.lists,ids.nowplaying,live.timeline_year,live.timeline_count]);
    if (html === this._html && extraSignature===this._extraSignature) { const card=root.getElementById("vote-card"); if(card) card.hass=this._hass; const ranking=root.getElementById("ranking-card"); if(ranking) ranking.hass=this._hass; const companion=root.getElementById("companion-content"); if(companion?.configure)companion.configure(this._hass,ids.nowplaying,live,d.phase,!layout.hidden.includes("companion-card"),ids.votes); return; }
    const scrollSnapshot=capturePanelScroll(this);
    this._html = html;this._extraSignature=extraSignature;
    const oldArtist = root.getElementById("artist-panel");
    const fullscreenDetails=!!this._tvMode&&!inlineNowPlaying&&!spoiler;
    const enteringFullscreenDetails=fullscreenDetails&&!this._fullscreenDetailsRendered;
    const artistOpen = oldArtist?.open === true || (fullscreenDetails&&!layout.hidden.includes("artist-stats-card")&&(enteringFullscreenDetails||!oldArtist||oldArtist.parentElement?.hidden));
    const previousArtist = root.getElementById("artist-card");
    const oldInsights = root.getElementById("insights-panel");
    const insightOpen = oldInsights?.open === true;
    const previousInsights = root.getElementById("insights-card");
    const oldRanking=root.getElementById("ranking-panel");
    const previousRanking=root.getElementById("ranking-card");
    const rankingOpen=oldRanking?.open===true;
    const previousCompanion=root.getElementById("companion-content");
    const previousCompanionScroll=this._tvMode?(root.querySelector?.(".companion-card")?.scrollTop||0):0;
    const previousPlanning = root.getElementById("day-planning-card");
    const planningOpen = root.getElementById("day-planning-panel")?.open === true;
    const previousTimeline = root.getElementById("timeline-card");
    const timelineOpen = root.getElementById("timeline-panel")?.open === true;
    const previousFavorites = root.getElementById("favorites-card");
    const favoritesOpen = root.getElementById("favorites-panel")?.open === true;
    const previousVotes = root.getElementById("votes-panel");
    if (previousVotes) this._votesOpen = previousVotes.open;
    const previousCard = root.getElementById("vote-card");
    const voteView = previousCard?.captureVoteView?.();
    const animationTimes = previousFestiveTheme === festive.theme && festive.animations ? festiveAnimationTimes(root) : [];
    const oldHistory=root.getElementById("current-history");
    const historyOpen=oldHistory?.open===true||(fullscreenDetails&&!layout.hidden.includes("current-history-card")&&(enteringFullscreenDetails||!oldHistory||oldHistory.parentElement?.hidden));
    this._fullscreenDetailsRendered=fullscreenDetails;
    const detailKey=JSON.stringify([this._hass.user?.id,a.artist,a.title,a.position]);
    const historyScroll=this._detailKey===detailKey?(oldHistory?.parentElement?.scrollTop||0):0;
    const artistScroll=this._detailKey===detailKey?(oldArtist?.parentElement?.scrollTop||0):0;this._detailKey=detailKey;
    const opened=new Map([...(root.querySelectorAll?.("details[data-history-key]")||[])].map(e=>[e.dataset.historyKey,{open:e.open,all:e.querySelector("details.history-all")?.open===true}]));
    const currentAll=oldHistory?.querySelector?.("details.history-all")?.open===true;
    const previousCover=root.querySelector?.(".art img:not(.station-logo)");
    const artworkKey=JSON.stringify([a.artist,a.title,coverSource]);
    const artworkIdentity=JSON.stringify([a.artist,a.title,a.cover_url]);
    const keepCover=previousCover&&(this._artworkKey===artworkKey||
      (this._artworkIdentity===artworkIdentity&&previousCover.dataset?.coverLoaded==="true"));
    this._artworkKey=artworkKey;
    this._artworkIdentity=artworkIdentity;
    const musicTextKey=this._tvMode?JSON.stringify([this._hass.user?.id, a.list_year, a.position??a.historical_position, a.artist,a.title,layout.preset,layout.factsMode,spoiler]):null;
    const musicTextScroll=musicTextKey&&this._musicTextKey===musicTextKey?(root.querySelector?.(".music .copy")?.scrollTop||0):0;
    this._musicTextKey=musicTextKey;
    const lyricsKey=JSON.stringify([this._hass.user?.id,layout.lyricsEntity,live.artist,live.title,lyricsText]);
    const lyricsSelector=this._tvMode?".lyrics-card":".lyrics-body";
    const lyricsScroll=this._lyricsKey===lyricsKey?(root.querySelector?.(lyricsSelector)?.scrollTop||0):0;
    this._lyricsKey=lyricsKey;
    const previousQueueScroll=this._tvMode?(root.querySelector?.(".tracks-card")?.scrollTop||0):0;
    const previousFlexibleScroll=this._tvMode&&layout.sizeMode==="flexible"?(root.querySelector?.(".grid")?.scrollTop||0):0;
    const preserved=[this._fullscreenEditor,this._historyDialog?.open?this._historyDialog:null,this._monitorDialog?.open?this._monitorDialog:null].filter(Boolean);
    if(preserved.length){
      // Keep the modal connected (focus, scroll, chosen year and pending request)
      // while the dashboard behind it continues updating.
      const template=document.createElement("template");template.innerHTML=html;
      for(const node of [...root.childNodes])if(!preserved.includes(node))node.remove();
      root.insertBefore(template.content,preserved[0]);
    }else root.innerHTML = html;
    this.bindDashboardSelector(root);
    const heroImg=root.querySelector?.(".next-hero-cover");if(heroImg)heroImg.onerror=()=>{heroImg.onerror=null;heroImg.src="/top2000-artwork-fallback.png";};
    if(keepCover){const replacement=root.querySelector?.(".art img:not(.station-logo)");if(replacement)replacement.replaceWith(previousCover);}

    this.applyLayout(root);
    const lyricsNode=root.querySelector?.(lyricsSelector);if(lyricsNode)lyricsNode.scrollTop=lyricsScroll;
    const home=root.querySelector("a.home-link");
    if(home)home.onclick=event=>this.navigateFullscreenHome(event,homePath);
    if(locked){const countdown=root.querySelector(".countdown-card");if(countdown)countdown.hidden=true;}
    if(this._tvMode){this.placeFullscreen(root,layout);const flexibleGrid=root.querySelector(".grid");if(flexibleGrid&&layout.sizeMode==="flexible")flexibleGrid.scrollTop=previousFlexibleScroll;const queue=root.querySelector(".tracks-card");if(queue&&layout.nextCount!=="auto")queue.scrollTop=previousQueueScroll;const copy=root.querySelector(".music .copy");if(copy)copy.scrollTop=musicTextScroll;}else this._tvObserver?.disconnect();
    this.bindInlineTrackHistory(root,upcoming,this._recentTracks,a.list_year,ids.nowplaying,esc,opened);
    const historyDetail=root.getElementById("current-history");
    if(historyDetail){historyDetail.open=historyOpen;const nested=historyDetail.querySelector?.("details.history-all");if(nested)nested.open=currentAll;if(historyDetail.parentElement)historyDetail.parentElement.scrollTop=historyScroll;}
    if (animationTimes.length) restoreFestiveAnimationTimes(root, animationTimes);
    const festiveTimer=root.getElementById("festive-clock");
    if(festiveTimer)festiveTimer.textContent=festive.preview?"23:59:59":festiveClock(festive.seconds);
    const artistPanel = root.getElementById("artist-panel");
    if (previousArtist && root.getElementById("artist-card")) root.getElementById("artist-card").replaceWith(previousArtist);
    const artistCard = root.getElementById("artist-card");
    if (artistPanel && artistCard) {
      artistCard.configure(this._hass, ids.nowplaying, fullscreenDetailsWaiting?"":a.artist || "");
      artistPanel.open = artistOpen;
      if(artistPanel.parentElement)artistPanel.parentElement.scrollTop=artistScroll;
      artistPanel.ontoggle = () => { if (artistPanel.open&&(inlineNowPlaying||!layout.hidden.includes("artist-stats-card"))) artistCard.ensureLoaded(); };
      if (artistOpen&&(inlineNowPlaying||!layout.hidden.includes("artist-stats-card"))) artistCard.ensureLoaded();
    }
    const newInsights = root.getElementById("insights-panel");
    if (previousInsights && root.getElementById("insights-card")) root.getElementById("insights-card").replaceWith(previousInsights);
    const insightCard = root.getElementById("insights-card");
    if (newInsights && insightCard) {
      insightCard.configure(this._hass, ids.nowplaying);
      newInsights.open = insightOpen;
      newInsights.ontoggle = () => { if (newInsights.open) insightCard.ensureLoaded(); };
      if (insightOpen) insightCard.ensureLoaded();
    }
    const timelinePanel = root.getElementById("timeline-panel");
    if (previousTimeline && root.getElementById("timeline-card")) root.getElementById("timeline-card").replaceWith(previousTimeline);
    const timelineCard = root.getElementById("timeline-card");
    if (timelinePanel && timelineCard?.configure) {
      timelinePanel.open = timelineOpen;
      timelineCard.configure(this._hass, ids.nowplaying, live.timeline_year, live.timeline_count, timelineOpen);
      timelinePanel.ontoggle = () => timelineCard.setOpen(timelinePanel.open);
    }
    if(previousCompanion&&!spoiler&&root.getElementById("companion-content"))root.getElementById("companion-content").replaceWith(previousCompanion);
    const companion=root.getElementById("companion-content");
    if(companion?.configure)companion.configure(this._hass,ids.nowplaying,live,d.phase,!layout.hidden.includes("companion-card"),ids.votes);
    if(this._tvMode){this.fitFullscreenTiles(root);const card=root.querySelector(".companion-card");if(card&&companion?.detailsOpen)card.scrollTop=previousCompanionScroll;}
    const planningPanel=root.getElementById("day-planning-panel");
    if(previousPlanning && root.getElementById("day-planning-card"))root.getElementById("day-planning-card").replaceWith(previousPlanning);
    const planningCard=root.getElementById("day-planning-card");
    if(planningPanel && planningCard?.configure){
      planningPanel.open=planningOpen;
      planningCard.configure(this._hass,ids.nowplaying,planningOpen&&!planningPanel.hidden&&!this._tvMode,ids.votes);
      planningPanel.ontoggle=()=>planningCard.setOpen(planningPanel.open&&!planningPanel.hidden&&!this._tvMode);
    }
    const favoritePanel=root.getElementById("favorites-panel");
    if(favoritePanel)favoritePanel.open=favoritesOpen;
    if(previousFavorites && root.getElementById("favorites-card"))root.getElementById("favorites-card").replaceWith(previousFavorites);
    const favoriteCard=root.getElementById("favorites-card");
    if(favoriteCard)customElements.whenDefined("top2000-favorites-card").then(()=>{if(favoriteCard.isConnected){favoriteCard.setConfig({nowplaying:ids.nowplaying,votes:ids.votes,compact:true});favoriteCard.hass=this._hass;}});
    const newRanking=root.getElementById("ranking-panel");
    if(newRanking)newRanking.open=rankingOpen;
    if(previousRanking && root.getElementById("ranking-card"))root.getElementById("ranking-card").replaceWith(previousRanking);
    const rankingCard=root.getElementById("ranking-card");
    if(rankingCard)customElements.whenDefined("top2000-ranking-card").then(()=>{if(rankingCard.isConnected){rankingCard.setConfig({nowplaying:ids.nowplaying,compact:true});rankingCard.hass=this._hass;}});
    const votesPanel = root.getElementById("votes-panel");
    if (votesPanel) votesPanel.open = this._votesOpen === true;
    if (previousCard && root.getElementById("vote-card")) root.getElementById("vote-card").replaceWith(previousCard);
    const voteCard=root.getElementById("vote-card"); if(voteCard?.setConfig){voteCard.setConfig({votes:ids.votes,compact:true});voteCard.hass=this._hass;voteCard.restoreVoteView?.(voteView);} else if(voteCard) customElements.whenDefined("top2000-votes-card").then(()=>{if(voteCard.isConnected){voteCard.setConfig({votes:ids.votes,compact:true});voteCard.hass=this._hass;voteCard.restoreVoteView?.(voteView);}});
const artwork=root.querySelector?.(".art img:not(.station-logo)");
    if(!keepCover&&artwork?.dataset?.coverSource){
      const source=artwork.dataset.coverSource;
      const loadCover=(url, fallback)=>{
        const loader=new Image();
        loader.referrerPolicy="no-referrer";
        loader.onload=()=>{
          if(!artwork.isConnected||root.querySelector(".art img:not(.station-logo)")!==artwork)return;
          artwork.src=url;
          artwork.dataset.coverLoaded="true";
          if(!globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches)
            artwork.animate?.([{opacity:0.55},{opacity:1}],{duration:240,easing:"ease-out"});
        };
        loader.onerror=()=>{if(artwork.isConnected&&fallback)loadCover(fallback,null);};
        loader.src=url;
      };
      loadCover(source,localPicture&&typeof a.cover_url==="string"&&a.cover_url.startsWith("https://")?a.cover_url:null);
    }
    const logo = root.querySelector(".brand-logo");
    const fallback = () => { logo.hidden = true; const mark=logo.closest?.(".brand-mark");if(mark)mark.hidden=true;root.querySelector(".brand-fallback").hidden = false; };
    logo.addEventListener("error", fallback, {once:true});
    if (logo.complete && !logo.naturalWidth) fallback();
    const stationLogo = root.querySelector(".station-logo");
    if (stationLogo) { const fallbackStation = () => { stationLogo.replaceWith(document.createTextNode(stationName)); }; stationLogo.addEventListener("error", fallbackStation, {once:true}); if (stationLogo.complete && !stationLogo.naturalWidth) fallbackStation(); }
    const currentHistory=root.getElementById("tv-current-history");
    if(currentHistory)currentHistory.onclick=()=>this.openFullscreenHistory(a,a.list_year,ids.nowplaying,"#tv-current-history",esc);
    for(const button of root.querySelectorAll("[data-tv-track], [data-tv-recent], [data-legacy-recent]")){
      const legacy=button.dataset.legacyRecent!==undefined;
      const recent=legacy||button.dataset.tvRecent!==undefined;
      const index=Number(legacy?button.dataset.legacyRecent:recent?button.dataset.tvRecent:button.dataset.tvTrack);
      const track=(recent?this._recentTracks:upcoming)[index],year=recent?track?.year:a.list_year;
      const selector=(recent?".recent-panel":".tracks-card")+' [data-focus-key="'+year+'-'+track?.position+'"]';
      button.onclick=()=>this.openFullscreenHistory(track,year,ids.nowplaying,selector,esc,legacy,recent);
    }
    const spoilerToggle=root.getElementById("spoiler-toggle");
    if(spoilerToggle)spoilerToggle.onclick=()=>this.toggleSpoilers();
    const monitorToggle=root.getElementById("monitor-toggle");if(monitorToggle)monitorToggle.onclick=()=>this.openMonitor();
    root.getElementById("radio-toggle").onclick = () => {
      this._radioEnabled = !radioEnabled;
      if(!this._radioEnabled)this.stopBrowserRadio(false);
      this.radioPref("enabled", String(this._radioEnabled));
      this.render();
    };
    const settingsButton = root.getElementById("radio-settings");
    if (settingsButton) settingsButton.onclick = () => { this._radioSettings = !this._radioSettings; this.render(); };
    const allButton = root.getElementById("radio-all");
    if (allButton) allButton.onclick = () => this.setRadioVisible(null);
    root.querySelectorAll("[data-speaker]").forEach(box => {
      box.onchange = () => {
        const ids = new Set(visible ?? candidates.map(e => e.entity_id));
        if (box.checked) ids.add(box.dataset.speaker);
        else ids.delete(box.dataset.speaker);
        this.setRadioVisible([...ids]);
      };
    });
    const speaker = root.getElementById("radio-speaker");
    if (speaker) speaker.onchange = () => {
      if(browserSelected&&speaker.value!==selected)this.stopBrowserRadio(false);
      this._radioSpeaker = speaker.value;
      this.radioPref("speaker", speaker.value);
      this._radioError = "";
      this.render();
    };
    const play = root.getElementById("radio-play");
    if(play&&browserSelected)play.onclick=()=>this.startBrowserRadio(radioUrl);
    if (play && player) play.onclick = async () => {
      let url = radioUrl;
      let browserMod = this.isBrowserMod(player);
      try {
        const registry = await this._hass.callWS({type:"config/entity_registry/get",entity_id:player.entity_id});
        if (registry.platform) browserMod = registry.platform === "browser_mod";
        if (registry.platform === "sonos") url = "x-rincon-mp3radio://icecast.omroep.nl/radio2-bb-mp3";
      } catch {
        if (String(player.attributes.media_content_id || "").startsWith("x-rincon-")) url = "x-rincon-mp3radio://icecast.omroep.nl/radio2-bb-mp3";
      }
      const started = await this.radioAction("play_media",{entity_id:player.entity_id,media_content_id:url,media_content_type:"music"});
      const current = this._hass.states[player.entity_id];
      if (started && browserMod && (current?.attributes?.is_volume_muted === true || current?.attributes?.audio_interaction_required === true)) await this.radioAction("volume_mute",{entity_id:player.entity_id,is_volume_muted:false});
    };
    const unmute = root.getElementById("radio-unmute");
    if (unmute && needsAudio) unmute.onclick = () => this.radioAction("volume_mute",{entity_id:player.entity_id,is_volume_muted:false});
    const stop = root.getElementById("radio-stop");
    if(stop&&browserSelected)stop.onclick=()=>this.stopBrowserRadio();
    if (stop && canStop) stop.onclick = () => {
      const current = this._hass.states[player.entity_id];
      const currentFeatures = Number(current?.attributes?.supported_features) || 0;
      if (current?.state === "playing" && (currentFeatures & 4097)) {
        if (!this.isRadio(current) && !window.confirm("De actieve radiostream kan niet worden herkend. Wil je de huidige weergave stoppen?")) return;
        this.radioAction((currentFeatures & 4096) ? "media_stop" : "media_pause",{entity_id:player.entity_id});
      }
    };
    const browserMute=root.getElementById("browser-radio-mute");
    if(browserMute)browserMute.onclick=()=>{this._browserRadioMuted=!this._browserRadioMuted;if(this._browserAudio)this._browserAudio.muted=this._browserRadioMuted;this.render();};
    this.bindRadioVolumePreferences(root,"radio-volume");
    if(browserVolumeSupported)this.bindRadioVolumeControls(root,"browser-radio-volume",null,browserPercent,percent=>this.browserRadioVolume(percent/100));
    else if(player)this.bindRadioVolumeControls(root,"radio-volume",player,radioVolume);
    this.tick();
    restorePanelScroll(this,scrollSnapshot);
    if (canManageTest && root.getElementById("test")) root.getElementById("test").onclick = () => this._hass.callService("switch", this._hass.states[ids.testmodus]?.state === "on" ? "turn_off":"turn_on", {entity_id:ids.testmodus});
  }
}
if (!customElements.get("top2000-panel")) customElements.define("top2000-panel", Top2000Panel);




class Top2000Insights extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({mode:"open"});
    this._sequence = 0;
    this._tab = 'artists'; this._page = 0;
  }
  configure(hass, entity) {
    this._hass = hass;
    if (entity !== this._entity) {
      this._entity = entity;
      this._page = 0;
      this._data = null;
      this._error = false;
      this._loading = false;
      this._sequence++;
      this.render();
    }
  }
  ensureLoaded() {
    if (!this._data && !this._loading && !this._error) this.load();
  }
  async load(year) {
    const sequence = ++this._sequence;
    this._page = 0;
    this._loading = true;
    this._error = false;
    this.render();
    try {
      const result = await this._hass.callWS({type:"top2000/ranking", entity_id:this._entity, insights:true, ...(year ? {year} : {})});
      if (sequence !== this._sequence) return;
      this._data = result;
    } catch (e) {
      if (sequence !== this._sequence) return;
      this._error = e?.code || "ranking_unavailable";
    } finally {
      if (sequence === this._sequence) {
        this._loading = false;
        this.render();
      }
    }
  }
  render() {
    const esc = v => String(v ?? "").replace(/[&<>"']/g, x => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[x]));
    const stats = this._data?.stats;
    const years = this._data?.years || [];
    const bar = (label,count,max) => '<div class="line"><span>'+esc(label)+'</span><b>'+esc(count)+'</b></div><div class="track"><i style="width:'+Math.max(0,Math.min(100,Number(count)/Math.max(1,max)*100))+'%"></i></div>';
    const movement = rows => rows.length ? rows.map(t=>'<details><summary class="line"><span>'+esc(t.artist)+' – '+esc(t.title)+'<small>#'+esc(t.previous_position)+' → #'+esc(t.position)+'</small></span><b class="'+(t.change>0?'up':'down')+'">'+(t.change>0?'+':'')+esc(t.change)+'</b></summary>'+(window.top2000TrackHistoryDetail?.(t,stats.year,esc)||'')+'</details>').join("") : '<p>Geen eenduidige wijzigingen.</p>';
    const tabs=[["artists","Artiesten"],["decades","Decennia"],["rises","Stijgers"],["falls","Dalers"],["incoming","Nieuw t.o.v. vorig jaar"],["removed","Verdwenen"],["debuts","Debuten"],["returns","Terugkeerders"],["uninterrupted","Sinds 1999"]];
    const rows=stats?({artists:stats.top_artists,decades:stats.decades,rises:stats.previous_available?stats.rises:[],falls:stats.previous_available?stats.falls:[],incoming:stats.incoming,removed:stats.removed,debuts:stats.debuts,returns:stats.returns,uninterrupted:stats.uninterrupted}[this._tab]||[]):[];
    const pages=Math.max(1,Math.ceil(rows.length/5));
    this._page=Math.max(0,Math.min(this._page,pages-1));
    const visible=rows.slice(this._page*5,this._page*5+5);
    const content=!stats?"":["incoming","removed","debuts","returns","uninterrupted"].includes(this._tab)?(stats[this._tab]==null?'<p>Onvoldoende historische gegevens voor deze categorie.</p>':visible.map(t=>'<div class="line"><span>'+esc(t.artist)+' – '+esc(t.title)+'</span><b>#'+esc(t.position)+'</b></div>').join("")||'<p>Geen nummers in deze categorie.</p>'):this._tab==="artists"?visible.map(t=>bar(t.artist,t.count,stats.top_artists[0]?.count)).join(""):this._tab==="decades"?visible.map(t=>bar(t.decade+"–"+(t.decade+9),t.count,stats.total)).join("")+'<small>Onbekend uitgavejaar: '+esc(stats.unknown_release_year)+'</small>':stats.previous_available?movement(visible):'<p>Importeer de voorgaande editie voor vergelijking.</p>';
    const metrics=stats?[[stats.total,"Nummers"],[stats.artist_count,"Unieke artiesten"],...(stats.previous_available?[[stats.new_entries,"Niet in vorige editie"],[stats.removed_entries,"Verdwenen"]]:[]),...(Array.isArray(stats.debuts)?[[stats.debuts.length,"Debuten"],[stats.returns.length,"Terugkeerders"]]:[]),...(Array.isArray(stats.uninterrupted)?[[stats.uninterrupted.length,"Sinds 1999"]]:[]),...(Number.isFinite(stats.average_age)?[[stats.average_age,"Gem. leeftijd (jaar)"]]:[])]:[];
    this.shadowRoot.innerHTML = `<style>:host{display:block;color:#fff;font:inherit}button,select{font:inherit;color:#fff;background:#14343e;border:1px solid #ffffff30;border-radius:8px;padding:8px}button{cursor:pointer}.toolbar,.line{display:flex;align-items:center;justify-content:space-between;gap:12px}.toolbar{flex-wrap:wrap;margin-bottom:16px}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));gap:14px}.card{background:#071923;border:1px solid #ffffff16;border-radius:12px;padding:14px;min-width:0}.line{padding:7px 0;overflow-wrap:anywhere}.line b{flex-shrink:0}.track{background:#ffffff15;height:6px;border-radius:6px;overflow:hidden}.track i{display:block;height:100%;background:#e50914}.up{color:#70e4a4}.down{color:#ff9ca5}h3{font-size:13px;text-transform:uppercase;letter-spacing:1px;color:#b4cbd0;margin:0 0 12px}p,small{color:#b4cbd0}small{display:block}.numbers{font-size:18px;font-weight:700}.metrics{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,100px),1fr));gap:6px;margin-bottom:10px}.metrics>div{background:#ffffff08;border-radius:8px;padding:8px;min-width:0}.metrics strong{font-size:18px}.tabs{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px;margin-bottom:8px}.tabs button{padding:7px 3px;font-size:12px;min-width:0}.tabs button[aria-pressed=true]{background:#c90920;border-color:#c90920}.results .line{padding:5px 0}.results .track{height:4px;margin-bottom:4px}.pagination{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:8px}.pagination button{padding:5px 8px;font-size:12px}button:disabled{opacity:.45;cursor:default}.toolbar{margin-bottom:8px}.toolbar button{padding:5px 8px}@media(max-width:350px){.tabs{grid-template-columns:repeat(2,minmax(0,1fr))}}</style>
      <div class="toolbar"><label>Editie <select id="year" ${this._loading?"disabled":""}>${years.map(y=>'<option '+(stats?.year===y?'selected':'')+'>'+esc(y)+'</option>').join("")}</select></label><button id="refresh" ${this._loading?"disabled":""} aria-label="Vernieuwen" title="Vernieuwen">↻</button></div>
      ${this._loading?'<p role="status">Statistieken ophalen…</p>':this._error?'<p role="alert">Insights niet beschikbaar. '+esc(({ranking_invalid:"Ongeldig antwoord van de server.",ranking_timeout:"De server reageert niet op tijd.",ranking_missing:"Deze editie is niet beschikbaar.",unauthorized:"Geen toegang tot deze ranglijst."})[this._error] || "Controleer de verbinding met de server-app.")+'</p>':!stats?'<p>Importeer een officiële ranglijst om statistieken te bekijken.</p>':
      '<div class="metrics">'+metrics.map(([n,label])=>'<div><strong>'+esc(n)+'</strong><small>'+esc(label)+'</small></div>').join("")+'</div>'+([["Oudste bekende",stats.oldest],["Nieuwste bekende",stats.newest]].filter(([,r])=>r).map(([label,r])=>'<small>'+label+': '+esc(r.artist)+' – '+esc(r.title)+' ('+esc(r.release_year)+')</small>').join(''))+'<nav class="tabs" aria-label="Insights categorie">'+tabs.map(([key,label])=>'<button id="tab-'+key+'" aria-pressed="'+(this._tab===key)+'">'+label+'</button>').join("")+'</nav><div class="results">'+(content||'<p>Geen gegevens beschikbaar.</p>')+'</div>'+(pages>1?'<div class="pagination"><button id="prev" '+(this._page===0?'disabled':'')+'>‹ Vorige</button><small>Pagina '+(this._page+1)+' / '+pages+'</small><button id="next" '+(this._page===pages-1?'disabled':'')+'>Volgende ›</button></div>':'')}

    `;
    this.shadowRoot.getElementById("year").onchange = e=>this.load(Number(e.target.value));
    this.shadowRoot.getElementById("refresh").onclick = ()=>this.load(stats?.year);
    for(const [key] of tabs){const el=this.shadowRoot.getElementById("tab-"+key);if(el)el.onclick=()=>{this._tab=key;this._page=0;this.render();};}
    for(const [id,delta] of [["prev",-1],["next",1]]){const el=this.shadowRoot.getElementById(id);if(el)el.onclick=()=>{this._page+=delta;this.render();};}
  }
}
if (!customElements.get("top2000-insights")) customElements.define("top2000-insights", Top2000Insights);

class Top2000ArtistInsights extends HTMLElement {
  constructor() { super(); this.attachShadow({mode:"open"}); this._sequence=0; }
  configure(hass, entity, artist) {
    this._hass=hass;
    if (this._entity===entity && this._artist===artist) return;
    this._entity=entity; this._artist=artist; this._sequence++;
    this._data=null; this._loading=false; this._error=false; this.render();
  }
  ensureLoaded() { if(this._artist && this._entity && !this._data && !this._loading && !this._error) this.load(); }
  async load() {
    const sequence=++this._sequence;
    this._loading=true; this._error=false; this.render();
    try {
      const result=await this._hass.callWS({type:"top2000/ranking",entity_id:this._entity,artist:this._artist});
      if(sequence===this._sequence) this._data=result;
    } catch(e) { if(sequence===this._sequence) this._error=true; }
    finally { if(sequence===this._sequence) {this._loading=false;this.render();} }
  }
  render() {
    const esc=v=>String(v??"").replace(/[&<>"']/g,x=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[x]));
    const d=this._data;
    const max=Math.max(1,...(d?.years||[]).map(r=>r.count));
    this.shadowRoot.innerHTML=`<style>:host{display:block;color:#fff;margin:12px 0;font:inherit}.metrics{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.metric{background:#ffffff08;border:1px solid #ffffff18;border-radius:9px;padding:10px;overflow-wrap:anywhere}small,p{color:#b4cbd0}small{display:block}strong{font-size:18px}.trend{display:flex;align-items:end;gap:2px;height:80px;margin:12px 0 4px}.trend span{flex:1;background:#e50914;min-width:0;border-radius:2px 2px 0 0}.years,.row{display:flex;justify-content:space-between;gap:10px}.row{padding:7px 0;border-bottom:1px solid #ffffff16;overflow-wrap:anywhere}.row b{flex-shrink:0}details{margin-top:12px}summary{cursor:pointer}button{background:#14343e;color:white;border:1px solid #ffffff30;border-radius:8px;padding:8px;font:inherit}a{color:#b4cbd0}</style>
    <p>${esc(this._artist||"Geen artiest beschikbaar")}</p>
    ${this._loading?'<p role="status">Artiestenstatistieken ophalen…</p>':this._error?'<p role="alert">Artiestenstatistieken niet beschikbaar. Controleer de server-app.</p><button id="retry">Opnieuw proberen</button>':!d?'':!d.total?'<p>Geen noteringen in de geladen edities.</p>':'<div class="metrics"><div class="metric"><small>Unieke nummers</small><strong>'+esc(d.unique_tracks)+'</strong></div><div class="metric"><small>Totale noteringen</small><strong>'+esc(d.total)+'</strong></div><div class="metric"><small>Beste bekende notering</small><strong>#'+esc(d.best?.position)+' ('+esc(d.best?.year)+')</strong><small>'+esc(d.best?.title)+'</small></div><div class="metric"><small>Genoteerde edities</small><strong>'+d.years.filter(r=>r.count>0).length+' / '+d.years.length+'</strong></div></div><p>Noteringen per geladen editie</p><div class="trend" aria-hidden="true">'+d.years.map(r=>'<span title="'+esc(r.year)+': '+esc(r.count)+'" style="height:'+Math.max(1,Math.min(100,r.count/max*100))+'%"></span>').join("")+'</div><div class="years"><small>'+esc(d.years[0]?.year)+'</small><small>'+esc(d.years.at(-1)?.year)+'</small></div><details><summary>Alle edities</summary>'+d.years.map(r=>'<div class="row"><span>'+esc(r.year)+'</span><b>'+esc(r.count)+'</b></div>').join("")+'</details><details><summary>Alle genoteerde nummers ('+esc(d.unique_tracks)+')</summary>'+d.tracks.map(t=>'<div class="row"><span>'+esc(t.title)+'<small>'+esc(t.count)+' noteringen</small></span><b>#'+esc(t.best_position)+' ('+esc(t.best_year)+')</b></div>').join("")+'</details><p><small>Alleen geladen edities; historische bron: <a href="https://top2000database.wordpress.com/" target="_blank" rel="noopener noreferrer">Erwin Groenhof – Top 2000 Database</a>.</small></p>'}`;
    const retry=this.shadowRoot.getElementById("retry");if(retry)retry.onclick=()=>this.load();
  }
}
if(!customElements.get("top2000-artist-insights"))customElements.define("top2000-artist-insights",Top2000ArtistInsights);

class Top2000DayPlanning extends HTMLElement {
  constructor(){super();this.attachShadow({mode:"open"});this._seq=0;this._offset=0;this._filter="all";}
  connectedCallback(){this._timer=setInterval(()=>{if(this._open&&!this._loading&&!["day","personal-filter"].includes(this.shadowRoot.activeElement?.id))this.load(this._day,this._offset);},300000);}
  disconnectedCallback(){clearInterval(this._timer);}
  configure(hass,entity,open,votesEntity){
    const voteChanged=this._hass?.states?.[this._votesEntity]!==hass?.states?.[votesEntity];
    const changedUser=this._hass?.user?.id!==hass?.user?.id;
    this._hass=hass;this._votesEntity=votesEntity;
    if(entity!==this._entity||changedUser){this._seq++;this._entity=entity;this._open=false;this._day=undefined;this._offset=0;this._filter="all";this._data=null;this._favorites=[];this._error=false;this._loading=false;}
    this.setOpen(open);
    if(voteChanged&&open&&this._data&&!this._loading&&!["day","personal-filter"].includes(this.shadowRoot.activeElement?.id)){if(this._filter==="all")this.render();else this.load(this._day,this._offset);}
  }
  setOpen(open){const wasOpen=this._open;this._open=open;if(open&&!wasOpen&&!this._loading)this.load(this._day,this._offset);}
  async load(day=this._day,offset=0){
    if(!this._entity)return;
    const seq=++this._seq;
    this._day=day;this._offset=offset;this._loading=true;this._error=false;this.render();
    try{
      const personal=this._filter!=="all";
      const data=await this._hass.callWS({type:personal?"top2000/companion":"top2000/ranking",entity_id:this._entity,
        ...(personal?{planning_filter:this._filter}:{day_planning:true}),offset,...(day===undefined?{}:{day})});
      if(seq!==this._seq)return;
      this._data=data;this._day=data.day;this._offset=data.offset;
      // Personal markers are optional; denied or unavailable favorites never block planning.
      this._favorites=[];
      this._loading=false;this.render();
      if(!personal&&data.status==="ready"&&data.tracks?.length){
        try{const result=await this._hass.callWS({type:"top2000/favorites",entity_id:this._entity});if(seq!==this._seq)return;this._favorites=Array.isArray(result.lists)?result.lists:[];}catch{}
      }
    }catch{if(seq===this._seq)this._error=true;}
    finally{if(seq===this._seq){this._loading=false;this.render();}}
  }
  text(nl,en){return String(this._hass?.language||"nl").startsWith("en")?en:nl;}
  render(){
    const esc=v=>String(v??"").replace(/[&<>"']/g,x=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[x]));
    const data=this._data;
    const dayLabel=value=>new Date(value+"T12:00:00Z").toLocaleDateString(this._hass?.language||"nl-NL",{weekday:"short",day:"numeric",month:"short",timeZone:"Europe/Amsterdam"});
    const time=value=>new Date(value).toLocaleTimeString("nl-NL",{hour:"2-digit",minute:"2-digit",timeZone:"Europe/Amsterdam"});
    const messages={waiting:this.text("Wacht op de volledige officiële ranglijst.","Waiting for the complete official ranking."),finished:this.text("De uitzending is afgelopen. Bekijk de Live tijdlijn.","The broadcast has ended. See the Live timeline."),unavailable:this.text("Geen betrouwbare actuele notering. De schatting is tijdelijk niet beschikbaar.","No reliable current rank. Estimates are temporarily unavailable.")};
    const key=v=>String(v||"").normalize("NFKD").toLowerCase().replace(/[^\p{L}\p{N}]/gu,"");
    const voteLists=this._hass?.states?.[this._votesEntity]?.attributes?.lists;const votes=Array.isArray(voteLists)?voteLists:[];
    const same=(a,b)=>key(a.artist)===key(b.artist)&&key(a.title)===key(b.title);
    let hour="";
    const rows=(data?.tracks||[]).map(t=>{
      const official=t.airtime_source==="official"&&t.broadcast_start&&t.broadcast_end;
      const label=official?time(t.broadcast_start):time(t.estimated_time).slice(0,2)+":00";
      const end=official?time(t.broadcast_end):label.slice(0,2)+":59";
      const head=label!==hour?'<h3 class="hour">'+esc(label)+' – '+esc(end)+'</h3>':"";
      hour=label;
      const favorite=data.personal_filter?t.favorite===true:(this._favorites||[]).some(l=>(l.items||[]).some(f=>key(f.artist)===key(t.artist)&&(!f.title||key(f.title)===key(t.title))));
      const voted=data.personal_filter?t.voted===true:votes.some(l=>(l.tracks||[]).some(v=>!v.ambiguous&&(Number.isInteger(v.position)?v.position===t.position:same(v,t))));
      return head+'<div class="row"><b>#'+esc(t.position)+'</b><span><strong>'+esc(t.artist)+'</strong><small>'+esc(t.title)+'</small>'+(favorite?'<span class="marker favorite">★ '+this.text("Favoriet","Favorite")+'</span>':"")+(voted?'<span class="marker vote">✓ '+this.text("Stemlijst","Voting list")+'</span>':"")+'</span><time>'+esc(official?label+'–'+end:'ca. '+time(t.estimated_time))+'</time></div>';
    }).join("");
    const filterPicker='<label>'+this.text("Toon","Show")+' <select id="personal-filter" '+(this._loading?'disabled':'')+'>'+[
      ["all",this.text("Alle nummers","All tracks")],["personal",this.text("Stemlijst & favorieten","Voting lists & favorites")],
      ["votes",this.text("Alleen stemlijst","Voting lists only")],["favorites",this.text("Alleen favorieten","Favorites only")]
    ].map(([value,label])=>'<option value="'+value+'" '+(value===this._filter?'selected':'')+'>'+esc(label)+'</option>').join("")+'</select></label>';
    const notes=data?.personal_filter&&!this._loading&&!this._error
      ? (data.planning_unavailable?'<p>'+this.text("Niet alle persoonlijke uitzendtijden zijn bekend.","Not all personal airtimes are known.")+'</p>':"")+
        (data.personal_filter!=="favorites"&&!data.votes_ready?'<p>'+this.text("Stemlijst niet beschikbaar of nog niet gekoppeld.","Voting list unavailable or not yet matched.")+'</p>':"")
      : "";
    this.shadowRoot.innerHTML='<style>:host{display:block;color:#fff;font:inherit}.toolbar,.pagination{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:10px 0}button,select{background:#14343e;color:#fff;border:1px solid #ffffff30;border-radius:8px;padding:8px 10px;font:inherit}button{cursor:pointer}button:disabled,select:disabled{opacity:.5;cursor:default}small,p{color:#b4cbd0}small{display:block}.row{display:grid;grid-template-columns:55px minmax(0,1fr) auto;align-items:center;gap:10px;padding:8px 0;border-bottom:1px solid #ffffff18;overflow-wrap:anywhere}.hour{font-size:12px;letter-spacing:.6px;color:#b4cbd0;background:#ffffff0b;border-radius:7px;padding:7px 9px;margin:12px 0 2px}.marker{display:inline-block;font-size:10px;font-weight:700;border-radius:5px;padding:2px 6px;margin:4px 4px 0 0}.favorite{color:#ffd27b;background:#ffbc2220}.vote{color:#86e6b2;background:#36b97920}.row b{color:#ef626c}.row time{font-variant-numeric:tabular-nums;white-space:nowrap}@media(max-width:380px){.row{grid-template-columns:45px minmax(0,1fr)}.row time{grid-column:2}}</style>'+
      '<p>'+this.text("Officiële NPO-uurblokken indien beschikbaar (Nederlandse tijd). Ca. = schatting. Tijden kunnen verschuiven.","Official NPO hourly windows when available (Dutch time). Ca. = estimate. Times may change.")+'</p>'+
      '<div class="toolbar">'+(data?'<label>'+this.text("Dag","Day")+' <select id="day" '+(this._loading?'disabled':'')+'>'+data.days.map((d,i)=>'<option value="'+i+'" '+(i===(this._day??data.day)?'selected':'')+'>'+esc(dayLabel(d))+'</option>').join("")+'</select></label>':'')+filterPicker+'<button id="refresh" '+(this._loading?'disabled':'')+'>'+this.text("Vernieuwen","Refresh")+'</button></div>'+
      (this._loading?'<p role="status">'+this.text("Dagplanning ophalen…","Loading schedule…")+'</p>':this._error?'<p role="alert">'+this.text("Dagplanning niet beschikbaar. Controleer of de server-app is bijgewerkt en probeer opnieuw.","Schedule unavailable. Check that the server app is updated and try again.")+'</p>':!data?'':data.status!=="ready"?'<p>'+esc(messages[data.status]||"")+'</p>':!data.total?'<p>'+ (this._filter==="all"?this.text("Geen komende nummers op deze dag.","No upcoming tracks on this day."):this.text("Geen komende persoonlijke nummers op deze dag.","No upcoming personal tracks on this day."))+'</p>':'<p>'+esc(data.offset+1)+'–'+esc(Math.min(data.offset+data.page_size,data.total))+' / '+esc(data.total)+'</p>'+rows)+
      notes+(!this._error&&data?.status==="ready"&&data.total>data.page_size?'<div class="pagination"><button id="prev" '+(!data.offset||this._loading?'disabled':'')+'>'+this.text("Vorige","Previous")+'</button><button id="next" '+(data.offset+data.page_size>=data.total||this._loading?'disabled':'')+'>'+this.text("Volgende","Next")+'</button></div>':"");
    const get=id=>this.shadowRoot.getElementById(id);
    get("refresh").onclick=()=>this.load(this._day,this._offset);
    if(get("day"))get("day").onchange=e=>this.load(Number(e.target.value),0);
    if(get("personal-filter"))get("personal-filter").onchange=e=>{this._filter=["all","personal","votes","favorites"].includes(e.target.value)?e.target.value:"all";return this.load(this._day,0);};
    if(get("prev"))get("prev").onclick=()=>this.load(this._day,Math.max(0,data.offset-data.page_size));
    if(get("next"))get("next").onclick=()=>this.load(this._day,data.offset+data.page_size);
  }
}
if(!customElements.get("top2000-day-planning"))customElements.define("top2000-day-planning",Top2000DayPlanning);

// Live personal planning, distinct from inferred or simulated listening.
class Top2000Companion extends HTMLElement {
  constructor(){super();this.attachShadow({mode:"open"});this.seq=0;this.artwork=new Map();this.detailsOpen=false;this.extraCount=3;}
  connectedCallback(){
    this.timer=setInterval(()=>{if(this.visible&&!this.loading&&!this.shadowRoot.activeElement)this.load();},60000);
  }
  disconnectedCallback(){
    clearInterval(this.timer);
    Promise.resolve().then(()=>{if(!this.isConnected){this.seq++;this.visible=false;this.loading=false;this.data=null;this.artwork.clear();}});
  }
  configure(hass,entity,live,phase,visible,votesEntity){
    const attrs=hass.states?.[votesEntity]?.attributes;
    const context=JSON.stringify([hass.user?.id,entity,live.year,attrs?true:false]);
    const signature=JSON.stringify([phase,live.phase,live.list_year,live.ranking_active?live.position:null,live.ranking_played,live.ranking_intermission,live.timeline_count,attrs?.ready,
      attrs?.lists?.map(v=>[v.id,v.label,v.tracks?.map(t=>[t.artist,t.title,t.position,t.ambiguous])])]);
    const changed=context!==this.context;
    if(changed||!visible){this.seq++;this.data=null;this.loading=false;this.error=false;this.artwork.clear();}
    if(changed){this.voteId=undefined;this.favoriteId=undefined;
      this.countStorageId="top2000.companion.count.v1."+JSON.stringify([hass.user?.id||"default",entity]);
      let saved=null;try{saved=localStorage.getItem(this.countStorageId);}catch{}
      this.extraCount=saved!==null&&Number.isInteger(Number(saved))&&Number(saved)>=0&&Number(saved)<=10?Number(saved):3;
    }
    if(changed||!visible)this.detailsOpen=false;
    const refresh=changed||!this.visible||signature!==this.signature;
    this.context=context;this.signature=signature;this._hass=hass;this.entity=entity;this.visible=visible;
    if(visible&&refresh){this.seq++;this.loading=false;this.load();}
    else if(!visible){this.shadowRoot.innerHTML="";}
  }
  text(nl,en){return String(this._hass?.language||"nl").startsWith("en")?en:nl;}
  async load(){
    if(!this.visible||this.loading)return;
    if(!this.entity){this.error=true;this.render();return;}
    const seq=++this.seq;this.loading=true;this.error=false;
    if(!this.data)this.render();
    try{
      const data=await this._hass.callWS({type:"top2000/companion",entity_id:this.entity,
        ...(this.voteId?{vote_id:this.voteId}:{}),...(this.favoriteId?{favorite_id:this.favoriteId}:{})});
      if(seq!==this.seq||!this.visible)return;
      if(!data||!Array.isArray(data.upcoming)||!Array.isArray(data.vote_lists)||!Array.isArray(data.favorite_lists))throw Error("Invalid companion");
      this.data=data;this.voteId=data.selected_vote;this.favoriteId=data.selected_favorite;
    }catch{if(seq===this.seq){this.data=null;this.error=true;}}
    if(seq===this.seq){this.loading=false;this.render();}
  }
  async loadCover(track,image,seq,attempt=0){
    if(!image||!track||!this.visible||seq!==this.seq)return;
    const key=this.data.year+":"+track.position;
    try{
      let url=this.artwork.get(key);
      if(!url){
        const result=await this._hass.callWS({type:"top2000/companion",entity_id:this.entity,year:this.data.year,position:track.position});
        if(seq!==this.seq||!this.visible)return;
        if(result?.year!==this.data.year||result.position!==track.position)return;
        if(typeof result.cover_url!=="string"||!result.cover_url.startsWith("https://")){
          if(attempt<2&&image.isConnected)setTimeout(()=>{if(image.isConnected&&seq===this.seq&&this.visible)this.loadCover(track,image,seq,attempt+1);},attempt===0?1800:4000);
          return;
        }
        url=result.cover_url;
        if(this.artwork.size>=12)this.artwork.clear();
        this.artwork.set(key,url);
      }
      if(seq!==this.seq||!this.visible||!image.isConnected)return;
      image.onerror=()=>{image.onerror=null;image.src="/top2000-artwork-fallback.png";this.artwork.delete(key);};
      image.src=url;
    }catch{}
  }
  render(){
    const panel=this.getRootNode?.().host;
    const scrollSnapshot=capturePanelScroll(panel);
    const t=this.text.bind(this);
    const esc=v=>String(v??"").replace(/[&<>"']/g,x=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[x]));
    const d=this.data,p=d?.progress,first=d?.upcoming?.[0];
    const ranked=Number.isInteger(p?.played),played=ranked?p.played:p?.observed;
    const cover=first?this.artwork.get(d.year+":"+first.position):null;
    const day=value=>new Date(value.length===10?value+"T12:00:00Z":value).toLocaleDateString(this._hass?.language||"nl-NL",{day:"numeric",month:"short",timeZone:"Europe/Amsterdam"});
    const time=value=>new Date(value).toLocaleTimeString("nl-NL",{hour:"2-digit",minute:"2-digit",timeZone:"Europe/Amsterdam"});
    const airtime=row=>row?.airtime_source==="official"&&row.broadcast_start&&row.broadcast_end
      ? day(row.broadcast_start)+" · "+time(row.broadcast_start)+"–"+time(row.broadcast_end)
      : row?.estimated_time?t("Ca. ","Approx. ")+day(row.estimated_time)+" · "+time(row.estimated_time):t("Tijd nog niet bekend","Time not yet known");
    const markers=row=>[row.voted?t("Stemlijst","Voting list"):"",row.favorite?t("Favoriet","Favorite"):""].filter(Boolean).join(" · ");
    const select=(id,label,rows,selected,all)=>rows.length>1||all&&rows.length?'<label>'+esc(label)+'<select id="'+id+'">'+(all?'<option value="">'+t("Alle favorieten","All favorites")+'</option>':"")+rows.map(r=>'<option value="'+esc(r.id)+'" '+(r.id===selected?"selected":"")+'>'+esc(r.label)+'</option>').join("")+'</select></label>':rows.length===1?'<span class="list-label">'+esc(label)+': '+esc(rows[0].label)+'</span>':"";
    const style='<style>'+
      ':host{display:block;min-width:0;font:inherit;color:inherit;container-type:inline-size}*{box-sizing:border-box}p{margin:8px 0}'+
      '.hero{display:grid;grid-template-columns:56px minmax(0,1fr);align-items:start;gap:10px;padding:4px 0}.hero img{width:56px;aspect-ratio:1;object-fit:cover;border-radius:8px}.hero strong{font-size:15px;line-height:1.3}.hero .title{display:block;font-size:14px;line-height:1.3}.hero .copy,.upcoming span{min-width:0;overflow-wrap:anywhere}.rank{color:#ff6574;font-weight:800;white-space:nowrap;font-size:12px}.muted,small{color:#b4cbd0;font-size:12px;line-height:1.35}small{display:block}'+
      '.label{font-size:12px;line-height:1.35;color:#b4cbd0;font-weight:600;margin-bottom:3px}.grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px;margin:9px 0}.stat{min-width:0;border-radius:8px;background:#ffffff09;padding:7px 8px;display:flex;flex-direction:column;justify-content:space-between;gap:3px}.stat strong{font-size:19px;color:#ff6574;line-height:1.15;font-variant-numeric:tabular-nums;overflow-wrap:anywhere}.stat small{font-size:11px}.bar{height:3px;border-radius:3px;background:#ffffff19;overflow:hidden}.bar i{display:block;height:100%;background:#ff455d}'+
      '.more{border-top:1px solid #ffffff20;margin-top:8px}.more summary{display:flex;align-items:center;justify-content:space-between;gap:8px;cursor:pointer;list-style:none;padding:9px 0 0;font-size:13px;font-weight:600;color:#d9e8eb}.more summary::-webkit-details-marker{display:none}.more summary::after{content:"";width:7px;height:7px;border-right:2px solid currentColor;border-bottom:2px solid currentColor;transform:rotate(45deg);margin:0 3px 4px;flex-shrink:0}.more[open] summary::after{transform:rotate(225deg);margin-bottom:0}.more summary:focus-visible{outline:2px solid #b4cbd0;outline-offset:3px;border-radius:3px}.more-content{padding-top:12px}'+
      '.upcoming{display:grid;grid-template-columns:max-content minmax(0,1fr);gap:8px;padding:7px 0;border-top:1px solid #ffffff15;font-size:13px}.upcoming:last-child{padding-bottom:0}.controls{display:flex;flex-wrap:wrap;gap:8px;align-items:end;margin:8px 0}.controls label{color:#b4cbd0;font-size:12px;flex:1;min-width:110px}.controls select{display:block;width:100%;margin-top:4px}.controls button,.controls select,.retry{font:inherit;background:#14343e;color:#fff;border:1px solid #ffffff30;border-radius:8px;padding:7px 10px;min-height:36px}.list-label{font-size:12px;color:#b4cbd0;overflow-wrap:anywhere}.controls button:disabled,.retry:disabled{opacity:.5}.note{margin:8px 0 0}.status-note{margin-top:5px}'+
      '@container(max-width:220px){.hero{grid-template-columns:40px minmax(0,1fr);gap:6px}.hero img{width:40px}.grid{grid-template-columns:minmax(0,1fr)}.controls label{min-width:0}}'+
      '</style>';
    let body="",extra="";
    const refresh='<button id="companion-refresh" class="retry" '+(this.loading?"disabled":"")+'>'+t("Vernieuwen","Refresh")+'</button>';
    if(this.error)body='<p role="alert">'+t("Companion niet beschikbaar. Controleer of de app is bijgewerkt.","Companion unavailable. Check that the app is updated.")+'</p>'+refresh;
    else if(!d)body='<p role="status">'+t("Persoonlijke planning ophalen…","Loading personal schedule…")+'</p>';
    else{
      const controls=select("vote",t("Stemlijst","Voting list"),d.vote_lists,d.selected_vote,false)+select("favorite",t("Favorieten","Favorites"),d.favorite_lists,d.selected_favorite,true)+
        '<label>'+t("Extra komende nummers","Additional upcoming tracks")+'<select id="personal-count">'+[0,1,2,3,4,5,6,7,8,9,10].map(n=>'<option value="'+n+'" '+(n===this.extraCount?'selected':'')+'>'+n+'</option>').join("")+'</select></label>';
      if(!d.ready)body+='<p>'+t("Wachten op de volledige officiële ranglijst.","Waiting for the complete official ranking.")+'</p>';
      else if(!d.vote_lists.length&&!d.favorite_lists.length)body+='<p>'+t("Importeer je stemlijst in de app of voeg favorieten toe via het Control Center.","Import your voting list in the app or add favorites in Control Center.")+'</p>';
      else{
        if(first)body+='<div class="label">'+t("Eerstvolgende voor jou","Next for you")+'</div><div class="hero"><img id="companion-cover" src="'+esc(cover||"/top2000-artwork-fallback.png")+'" alt="" referrerpolicy="no-referrer"><div class="copy"><strong><span class="rank">#'+esc(first.position)+'</span> '+esc(first.artist)+'</strong><span class="title">'+esc(first.title)+'</span><small>'+esc(airtime(first))+'</small><small>'+esc(markers(first))+'</small></div></div>';
        else body+='<p>'+ (d.phase==="finished"?t("De Top 2000 is afgelopen.","The Top 2000 has ended."):d.schedule_only?t("Geen komend persoonlijk nummer in de beschikbare planning.","No upcoming personal track in the available schedule."):t("Geen komende nummers uit jouw selectie.","No upcoming tracks from your selection."))+'</p>';
        body+='<div class="grid"><div class="stat"><strong>'+(p?esc(played)+" / "+esc(p.matched):"–")+'</strong><small>'+(ranked?t("Afgespeeld in de lijst","Played in the ranking"):t("Herkend afgespeeld","Observed completed"))+(p?' · '+esc(Math.max(0,p.matched-played))+' '+(ranked?t("resterend","remaining"):t("nog niet herkend","not yet observed")):"")+'</small>'+(p&&p.matched>0?'<div class="bar" role="progressbar" aria-label="'+t("Voortgang stemlijst","Voting list progress")+'" aria-valuenow="'+esc(played)+'" aria-valuemin="0" aria-valuemax="'+esc(Math.max(1,p.matched))+'"><i style="width:'+Math.min(100,100*played/Math.max(1,p.matched))+'%"></i></div>':"")+'</div><div class="stat"><strong>'+esc(d.day_count??"–")+'</strong><small>'+t("Nog gepland op","Still scheduled on")+' '+esc(day(d.day))+'</small></div></div>';
        if(p)body+='<small class="status-note">'+esc(p.total)+' '+t("stemmen","votes")+' · '+esc(p.matched)+' '+t("genoteerd","charted")+' · '+esc(Math.max(0,p.total-p.matched))+' '+t("niet gekoppeld","unmatched")+(Number.isInteger(d.vote_upcoming_count)?' · '+esc(d.vote_upcoming_count)+' '+t("nog gepland","still scheduled"):'')+'</small>';
        if(d.schedule_only)body+='<small class="status-note">'+t("Alleen planning; actuele notering onbekend.","Schedule only; live rank unknown.")+'</small>';
        if(d.planning_unavailable)body+='<small class="status-note">'+t("Niet alle uitzendtijden zijn bekend.","Not all broadcast times are known.")+'</small>';
        if(d.upcoming.length>1&&this.extraCount>0)extra+='<div class="label">'+t("Daarna","After that")+'</div>'+d.upcoming.slice(1,1+this.extraCount).map(row=>'<div class="upcoming"><b class="rank">#'+esc(row.position)+'</b><span>'+esc(row.artist)+'<small>'+esc(row.title)+'</small><small>'+esc(airtime(row))+' · '+esc(markers(row))+'</small></span></div>').join("");
        extra+='<p class="muted note">'+(ranked?t("Afgespeeld volgens de laatst bevestigde ranglijstpositie; geen persoonlijke luistertijd. Zelf herkend: ","Played according to the last confirmed ranking position; not personal listening time. Directly observed: ")+esc(p.observed)+'. ': "")+t("Officiële uurblokken waar beschikbaar. Tijden kunnen verschuiven. Herkende nummers zijn serverwaarnemingen, geen persoonlijke luistertijd.","Official hourly windows where available. Times may change. Observed tracks are server observations, not personal listening time.")+'</p>';
      }
      const summary=d.upcoming.length>1?t("Meer nummers & instellingen","More tracks & settings"):t("Details & instellingen","Details & settings");
      body+='<details class="more" id="companion-more"'+(this.detailsOpen?' open':'')+'><summary>'+esc(summary)+'</summary><div class="more-content">'+extra+'<div class="controls">'+controls+refresh+'</div></div></details>';
    }
    this.shadowRoot.innerHTML=style+body;
    const get=id=>this.shadowRoot.getElementById(id);
    const more=get("companion-more");
    if(more)more.ontoggle=()=>{if(get("companion-more")===more&&typeof more.open==="boolean")this.detailsOpen=more.open;};
    if(get("companion-refresh"))get("companion-refresh").onclick=()=>this.load();
    if(get("personal-count"))get("personal-count").onchange=e=>{
      const value=Number(e.target.value);if(!Number.isInteger(value)||value<0||value>10)return;
      this.extraCount=value;try{localStorage.setItem(this.countStorageId,String(value));}catch{}this.render();
    };
    if(get("vote"))get("vote").onchange=e=>{this.voteId=e.target.value;this.seq++;this.loading=false;this.data=null;this.load();};
    if(get("favorite"))get("favorite").onchange=e=>{this.favoriteId=e.target.value||undefined;this.seq++;this.loading=false;this.data=null;this.load();};
    if(first)this.loadCover(first,get("companion-cover"),this.seq);
    restorePanelScroll(panel,scrollSnapshot);
  }
}
if(!customElements.get("top2000-companion"))customElements.define("top2000-companion",Top2000Companion);
