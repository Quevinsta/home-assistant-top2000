function historyMarkup(a, esc, year = a.list_year) {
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
// Rank 1 is at the top; missing and ambiguous editions never connect the line.
function trackHistoryDetail(track, edition, esc) {
  const validYear = y => Number.isInteger(y) && y >= 1999 && y <= 2100;
  if (!validYear(edition)) return "";
  const history = new Map((Array.isArray(track.history) ? track.history : []).filter(r=>r && validYear(r.year) && r.year <= edition && Number.isInteger(r.position) && r.position >= 1 && r.position <= 2000).map(r=>[r.year,r.position]));
  const loaded = new Set((Array.isArray(track.history_years)?track.history_years:[]).filter(validYear));
  const ambiguous = new Set((Array.isArray(track.history_ambiguous_years)?track.history_ambiguous_years:[]).filter(validYear));
  if (!history.size) return '<p class="muted">Geen eenduidige nummerhistorie beschikbaar.</p>';
  const start = Math.min(2020, ...loaded, edition);
  const years = Array.from({length:edition-start+1},(_,i)=>start+i);
  const x = y => 48+(y-start)*300/Math.max(1,edition-start);
  const y = rank => 12+(rank-1)*126/1999;
  const ranks = [...history.values()], best = Math.min(...ranks), worst = Math.max(...ranks);
  const labels = rank => years.filter(a=>history.get(a)===rank).join(", ");
  const changes = years.filter(a=>history.has(a)&&history.has(a-1)).map(a=>({year:a,change:history.get(a-1)-history.get(a)}));
  const rise = changes.filter(a=>a.change>0).sort((a,b)=>b.change-a.change)[0];
  const fall = changes.filter(a=>a.change<0).sort((a,b)=>a.change-b.change)[0];
  const grid = [1,500,1000,1500,2000].map(r=>'<line x1="48" x2="348" y1="'+y(r)+'" y2="'+y(r)+'" stroke="currentColor" opacity=".15"/><text x="42" y="'+(y(r)+3)+'" text-anchor="end">'+r+'</text>').join("");
  const segments = years.filter(a=>history.has(a)&&history.has(a-1)).map(a=>'<line x1="'+x(a-1)+'" y1="'+y(history.get(a-1))+'" x2="'+x(a)+'" y2="'+y(history.get(a))+'" stroke="#e50914" stroke-width="2.5"/>').join("");
  const dots = years.filter(a=>history.has(a)).map(a=>'<circle cx="'+x(a)+'" cy="'+y(history.get(a))+'" r="3" fill="#e50914"><title>'+a+': #'+history.get(a)+'</title></circle>').join("");
  const tickStep = Math.max(1, Math.ceil(Math.max(1,edition-start)/6));
  const ticks=years.filter((a,i)=>i===0||a===edition||(i%tickStep===0 && edition-a>=tickStep)).map(a=>'<text x="'+x(a)+'" y="156" text-anchor="middle">'+a+'</text>').join("");
  const rows=years.map(a=>'<div class="history-row"><span>'+a+'</span><strong>'+(history.has(a)?'#'+history.get(a):ambiguous.has(a)?'Meerdere matches':loaded.has(a)?'Niet genoteerd':'Niet geïmporteerd')+'</strong></div>').join("");
  return '<div class="history-detail"><style>.history-detail{--history-accent:#e50914;margin:12px 0;padding:12px;border-radius:12px;background:#ffffff06;min-width:0;overflow-wrap:anywhere}.history-metrics{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-bottom:12px}.history-metrics>span{display:block;min-width:0;background:#ffffff09;border:1px solid #ffffff12;border-radius:9px;padding:10px;font-size:12px;line-height:1.4;color:var(--secondary-text-color,#b4cbd0)}.history-metrics>span strong{display:block;margin-top:5px;font-size:16px;line-height:1.3;color:var(--primary-text-color,#fff);font-weight:750}.history-metrics>.history-best-metric strong,.history-metrics>.history-rise strong{color:#70e4a4}.history-metrics>.history-worst strong,.history-metrics>.history-fall strong{color:#ff9ca5}.history-metrics>.history-count{grid-column:1/-1}.history-detail svg{display:block;margin:10px 0;color:var(--secondary-text-color,#b4cbd0)}.history-detail small{display:block;line-height:1.5;color:var(--secondary-text-color,#b4cbd0)}.history-detail details{margin-top:12px;border-top:1px solid #ffffff20;padding-top:10px}.history-detail summary,#current-history>summary{cursor:pointer;font-size:13px;font-weight:650;line-height:1.5;text-transform:none;letter-spacing:normal;color:inherit}.history-row{display:flex;justify-content:space-between;gap:12px;padding:7px 0;border-bottom:1px solid #ffffff16;font-size:13px}.history-row strong{text-align:right}.history-row:last-child{border:0}#current-history{margin-top:12px} .track-history summary{cursor:pointer}</style><div class="history-metrics"><span class="history-best-metric">Beste bekende notering<strong>#'+best+' ('+labels(best)+')</strong></span><span class="history-worst">Slechtste bekende notering<strong>#'+worst+' ('+labels(worst)+')</strong></span><span class="history-rise">Grootste stijging<strong>'+(rise?'↑ '+rise.change+' ('+rise.year+')':'–')+'</strong></span><span class="history-fall">Grootste daling<strong>'+(fall?'↓ '+Math.abs(fall.change)+' ('+fall.year+')':'–')+'</strong></span><span class="history-count">Genoteerde edities<strong>'+history.size+' / '+[...loaded].filter(a=>a<=edition).length+'</strong></span></div><svg viewBox="0 0 370 165" role="img" aria-label="Historische noteringen, positie 1 bovenaan" style="width:100%;max-height:230px;font-size:10px;fill:currentColor">'+grid+segments+dots+ticks+'</svg><small>Alleen eenduidige noteringen; ontbrekende edities onderbreken de lijn. Stijging en daling tussen opeenvolgende jaren.</small>'+ '<details class="history-all"><summary>Alle historische noteringen</summary>'+rows+'</details></div>';
}
if (typeof window !== "undefined") window.top2000TrackHistoryDetail = trackHistoryDetail;
// Top 2000 Lovelace cards. No external dependencies.
(() => {
  const specs = {
    "now-playing": ["Nu op de radio", ["nowplaying", "test", "testmodus", "countdown"], 4],
    countdown: ["Countdown", ["countdown"], 2],
    "recent-tracks": ["Recent afgespeeld", ["nowplaying"], 3],
    "vote-statistics": ["Stemlijststatistieken", ["votes"], 3],
    program: ["DJ en programmering", ["program"], 3],
    progress: ["Ranglijstvoortgang", ["nowplaying", "test", "testmodus", "countdown"], 2],
    "next-tracks": ["Volgende nummers", ["nowplaying", "test", "testmodus", "countdown"], 4],
    status: ["Servermonitoring", ["nowplaying", "program"], 3],
    test: ["Testmodus", ["testmodus", "nowplaying", "countdown"], 2],
    radio: ["Live radio", [], 3],
    votes: ["Mijn stemlijst", ["votes"], 5],
    ranking: ["Ranglijst zoeken", ["nowplaying"], 5],
    "vote-progress": ["Mijn Top 2000", ["votes"], 3],
  };
  const available = e => e && !["unknown", "unavailable"].includes(e.state);
  const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const pct = x => Math.max(0, Math.min(100, Number(x) || 0));
  const bar = x => '<div class="bar"><i style="width:'+pct(x)+'%"></i></div>';
  const image = x => typeof x === "string" && x.startsWith("https://") ? '<img alt="" referrerpolicy="no-referrer" src="'+esc(x)+'">' : "";
  const estimate = x => {const d=new Date(x);return x && Number.isFinite(d.getTime()) ? d.toLocaleString("nl-NL",{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit",timeZone:"Europe/Amsterdam"}) : "";};
  const time = x => { const d = new Date(x); return x && Number.isFinite(d.getTime()) ? d.toLocaleTimeString("nl-NL",{hour:"2-digit",minute:"2-digit",timeZone:"Europe/Amsterdam"}) : "–"; };
  const airtimeLabel = t => t?.airtime_source === "official" && t.broadcast_start && t.broadcast_end
    ? estimate(t.broadcast_start)+"–"+time(t.broadcast_end)
    : t?.estimated_time ? "ca. "+estimate(t.estimated_time) : "";
  const airtimeSuffix = t => airtimeLabel(t) ? " · "+esc(airtimeLabel(t)) : "";
  const rolesAll = ["nowplaying","countdown","program","test","testmodus","votes"];
  const registryKey = (hass,id) => {
    const e=hass.entities?.[id];
    return e?.config_entry_id || e?.device_id || hass.states[id]?.attributes?.top2000_instance;
  };
  const roleCandidates = (hass,role) => {
    const expected={nowplaying:"top_2000_now_playing",countdown:"top_2000_countdown",program:"npo_radio_2_programma",test:"top_2000_test",testmodus:"top_2000_testmodus",votes:"top_2000_stemlijst"}[role];
    const domain=role==="testmodus"?"switch":"sensor";
    return Object.values(hass.states).filter(e=>{
      if(!e.entity_id.startsWith(domain+"."))return false;
      const registry=hass.entities?.[e.entity_id];
      return e.attributes?.top2000_role===role || (registry?.platform==="top2000" && (registry.unique_id?.endsWith("_"+role)||e.entity_id.split(".")[1].replace(/_\d+$/,"")===expected));
    });
  };
  const automaticInstance=hass=>{
    const candidates=roleCandidates(hass,"nowplaying");
    if(candidates.length===1)return candidates[0].entity_id;
    const main=candidates.filter(e=>{
      const reg=hass.entities?.[e.entity_id],device=hass.devices?.[reg?.device_id];
      const names=[hass.configEntries?.[reg?.config_entry_id]?.title,device?.name_by_user,device?.name].filter(Boolean);
      return names.some(n=>/\b(main|stable|stabiel|productie)\b/i.test(n))&&!names.some(n=>/\bbeta\b/i.test(n));
    });
    if(main.length===1&&registryKey(hass,main[0].entity_id))return main[0].entity_id;
    return undefined;
  };
  const instanceFields=(hass,config={})=>{
    if(!hass?.states)return [{name:"instance",required:false,selector:{entity:{domain:"sensor",integration:"top2000"}}}];
    const candidates=roleCandidates(hass,"nowplaying");
    if(candidates.length===1&&!config.instance&&!instanceAmbiguous(hass,config))return [];
    if(!candidates.length)return [{name:"instance",required:false,selector:{entity:{domain:"sensor",integration:"top2000"}}}];
    const options=candidates.map(e=>{
      const reg=hass.entities?.[e.entity_id],device=hass.devices?.[reg?.device_id];
      const entry=hass.configEntries?.[reg?.config_entry_id];
      const name=entry?.title||device?.name_by_user||device?.name||"Top 2000";
      return {value:e.entity_id,label:name+" ("+e.entity_id+")"};
    });
    if(config.instance&&!options.some(o=>o.value===config.instance))options.push({value:config.instance,label:config.instance});
    return [{name:"instance",required:false,selector:{select:{mode:"dropdown",options:[{value:"",label:"Automatisch detecteren"+(automaticInstance(hass)?" ("+automaticInstance(hass)+")":"")},...options]}}}];
  };
  const idFor = (hass, config, role) => {
    config={...config,...(config.entity_overrides||{})};
    if(typeof config[role]==="string"&&config[role].trim())return config[role];
    const explicit=rolesAll.some(key=>typeof config[key]==="string"&&config[key].trim());
    if(!config.instance&&!explicit){const auto=automaticInstance(hass);if(auto&&registryKey(hass,auto))config.instance=auto;}
    const anchors=[...new Set([config.instance,...rolesAll.map(key=>config[key])].map(id=>registryKey(hass,id)).filter(Boolean))];
    if(anchors.length>1)return undefined;
    if(config.instance && !registryKey(hass,config.instance))return roleCandidates(hass,role).some(e=>e.entity_id===config.instance)?config.instance:undefined;
    const allKeys=new Set(rolesAll.flatMap(key=>roleCandidates(hass,key).map(e=>registryKey(hass,e.entity_id))).filter(Boolean));
    if(!anchors.length && allKeys.size>1)return undefined;
    const candidates=roleCandidates(hass,role).filter(e=>!anchors.length||registryKey(hass,e.entity_id)===anchors[0]);
    return candidates.length===1?candidates[0].entity_id:undefined;
  };
  const instanceAmbiguous=(hass,c)=>!automaticInstance(hass)&&!c.instance&&!c.nowplaying&&!c.entity_overrides?.nowplaying&&(roleCandidates(hass,"nowplaying").length>1||new Set(rolesAll.flatMap(role=>roleCandidates(hass,role).map(e=>registryKey(hass,e.entity_id))).filter(Boolean)).size>1);
  const countLimit=(value,fallback)=>Number.isInteger(Number(value))&&Number(value)>=1?Math.min(50,Number(value)):fallback;
  const configLabel=schema=>({count:"Aantal nummers",instance:"Top 2000-integratie",style:"Stijl",show_cover:"Albumhoes tonen",show_rank:"Ranglijstpositie tonen",title:"Titel",hide_during_live:"Verbergen tijdens uitzending"}[schema.name]||schema.name);
  const streamUrl = "https://icecast.omroep.nl/radio2-bb-mp3";
  const isRadio = e => {
    const a = e?.attributes || {};
    const station = v => typeof v === "string" && /^(?:npo\s+)?radio\s*2$/i.test(v.trim());
    let url = String(a.media_content_id || "").trim().replace(/^(?:x-rincon-mp3radio:\/\/|builtin:\/\/radio\/)/i, "");
    if (/^icecast\.omroep\.nl\//i.test(url)) url = "https://" + url;
    try { const u = new URL(url); if (["https:","http:"].includes(u.protocol) && u.hostname === "icecast.omroep.nl" && u.pathname === "/radio2-bb-mp3" && !u.username && !u.password) return true; } catch {}
    return station(a.media_channel) || (String(a.media_content_type).toLowerCase() === "radio" && [a.media_title,a.source,a.media_album_name].some(station));
  };
  const isBrowserMod = (hass, e) => {
    const platform = hass.entities?.[e?.entity_id]?.platform;
    return !!e && (platform ? platform === "browser_mod" : typeof e.attributes?.audio_interaction_required === "boolean");
  };
  class TopCard extends HTMLElement {
    setConfig(config) { if(this.config && this.config.nowplaying!==config.nowplaying){this.rankingResult=null;this.rankingError="";} this.config = {...config}; this.render(); }
    set hass(hass) { this._hass = hass; if(this.kind!=="ranking" || !this.shadowRoot?.activeElement) this.render(); }
    captureVoteView() {
      return Array.from(this.shadowRoot?.querySelectorAll?.("details[data-vote-key]") || [], detail => ({
        key:detail.dataset.voteKey, open:detail.open,
        scroll:detail.querySelector(".vote-tracks")?.scrollTop ?? 0
      }));
    }
    restoreVoteView(snapshot) {
      const byKey=new Map((snapshot||[]).map(item=>[item.key,item]));
      for(const detail of this.shadowRoot?.querySelectorAll?.("details[data-vote-key]") || []){
        const saved=byKey.get(detail.dataset.voteKey);
        if(!saved)continue;
        detail.open=saved.open;
        const tracks=detail.querySelector(".vote-tracks");
        if(tracks&&saved.open)tracks.scrollTop=saved.scroll;
      }
    }
    getCardSize() { return specs[this.kind][2]; }
    connectedCallback() { this.render(); if (this.kind === "countdown") this.timer = setInterval(() => this.render(), 1000); }
    disconnectedCallback() { clearInterval(this.timer); }
    async action(domain, service, data) {
      let success = false;
      try { await this._hass.callService(domain, service, data); this.error = ""; success = true; }
      catch { this.error = "Opdracht mislukt. Controleer de entiteit."; }
      this.render();
      return success;
    }
    async rankingFavorite(index,listId){
      if(this.favoriteBusy||this._hass?.user?.is_admin!==true)return;
      const entity=idFor(this._hass,this.config,"nowplaying"),track=this.rankingResult?.tracks?.[index];
      if(!entity||!track)return;
      this.favoriteBusy=true;this.favoriteStatus="";this.render();
      try{
        const result=await this._hass.callWS({type:"top2000/favorites",entity_id:entity});
        if(entity!==idFor(this._hass,this.config,"nowplaying"))return;
        if(!listId){this.favoriteChoice={index,entity,track,lists:result.lists};this.favoriteStatus=result.lists.length?"Kies een favorietenlijst.":"Maak eerst een favorietenlijst aan bij Favorieten.";return;}
        const row=result.lists.find(l=>l.id===listId);
        if(!row)throw Error("missing");
        const key=v=>String(v||"").normalize("NFKD").toLowerCase().replace(/[^\p{L}\p{N}]/gu,"");
        if(row.items.some(i=>key(i.artist)===key(track.artist)&&key(i.title)===key(track.title))){this.favoriteStatus="Dit nummer staat al in deze lijst.";this.favoriteChoice=null;return;}
        if(row.items.length>=100){this.favoriteStatus="Deze lijst bevat al 100 favorieten.";return;}
        const lists=result.lists.map(l=>l.id===listId?{...l,items:[...l.items,{artist:track.artist,title:track.title}]}:l);
        await this._hass.callWS({type:"top2000/favorites",entity_id:entity,lists,revision:result.revision});
        this.favoriteChoice=null;this.favoriteStatus="Toegevoegd aan favorieten.";
      }catch(e){this.favoriteStatus=e?.code==="conflict"?"Lijst gewijzigd. Probeer opnieuw.":"Favoriet kon niet worden opgeslagen.";}
      finally{this.favoriteBusy=false;this.render();}
    }
    async searchRanking(offset=0) {
      if(this.rankingBusy)return;
      const id=idFor(this._hass,this.config,"nowplaying");if(!id)return;
      this.rankingBusy=true;this.rankingError="";this.favoriteChoice=null;this.favoriteStatus="";this.render();
      try {
        const result=await this._hass.callWS({type:"top2000/ranking",entity_id:id,query:this.rankingQuery||"",offset:Math.floor(offset/50)*50});
        const start=offset%50;
        this.rankingResult={...result,offset,tracks:(result.tracks||[]).slice(start,start+5)};
      }
      catch(error) {
        this.rankingResult=null;
        const code=error?.code;
        this.rankingError=({ranking_missing:"De server-app ondersteunt zoeken nog niet. Werk de app bij naar 0.4.0.",ranking_timeout:"De server-app reageert niet. Controleer of deze draait.",ranking_invalid:"De server gaf een ongeldig ranglijstantwoord. Controleer het app-logboek.",ranking_unavailable:"De server-app is niet bereikbaar. Controleer de verbinding.",unauthorized:"Geen leesrechten voor deze Top 2000-entiteit.",not_found:"De Top 2000-integratie is niet geladen.",unknown_command:"De integratie ondersteunt zoeken nog niet. Herstart Home Assistant na de update."})[code]||"Zoeken mislukt. Controleer het Home Assistant-logboek.";
      }
      finally {this.rankingBusy=false;this.render();}
    }
    render() {
      if (!this._hass || !this.config) return;
      const hass = this._hass, c = this.config, kind = this.kind;
      const state = role => hass.states[idFor(hass,c,role)];
      const attrs = role => available(state(role)) ? state(role).attributes : {};
      const live = attrs("nowplaying"), d = attrs("countdown"), p = attrs("program");
      const locked = live.ranking_active || live.phase === "live" || d.phase === "live";
      const test = !locked && state("testmodus")?.state === "on";
      const a = test ? attrs("test") : live;
      const instance=registryKey(hass,idFor(hass,c,"nowplaying"));
      const artState=!test&&a.cover_id&&instance?Object.values(hass.states).find(e=>e.entity_id.startsWith("image.")&&registryKey(hass,e.entity_id)===instance&&e.attributes?.top2000_cover_id===a.cover_id)?.attributes:null;
      const localPicture=/^\/api\/image_proxy\/image\.[a-z0-9_]+\?/.test(artState?.entity_picture||"")?artState.entity_picture:null;
      const coverSource=localPicture?localPicture+"&cover="+encodeURIComponent(a.cover_id):a.cover_url;
    const broadcastStatus=a===live&&live.connected&&live.playing_music===false?live.metadata_status:null;
    const stationIsTop2000=live.phase==="live"||d.phase==="live";
    const stationMarkup=!test&&live.connected&&live.playing_music===false?'<img class="station-logo" referrerpolicy="no-referrer" style="object-fit:contain;padding:8px" src="'+(stationIsTop2000?"https://cms-assets.nporadio.nl/npoRadio2/NPO-Radio-2-Top-2000-Logo-RGB.png":"https://www.nporadio2.nl/svg/npo_radio2_logo.svg")+'" alt="'+(stationIsTop2000?"NPO Radio 2 Top 2000":"NPO Radio 2")+'">':"";
    const broadcastLabel=broadcastStatus==="advertisement"?"Reclame":broadcastStatus==="news"?"NOS Journaal":null;
    const broadcastTile=broadcastLabel?'<span class="broadcast-tile" role="img" aria-label="'+esc(broadcastLabel)+'"><strong>'+ (broadcastStatus==="news"?"NOS":"STER")+'</strong><small>'+esc(broadcastLabel)+'</small></span>':"";
    const coverMarkup='<img alt="Top 2000" src="/top2000-artwork-fallback.png"'+(typeof coverSource==="string"&&(localPicture||coverSource.startsWith("https://"))?' data-cover-source="'+esc(coverSource)+'"':"")+'>';

      const rank = a.position ?? a.historical_position;
      const total = Number(a.total) || 2000;
      const activeRank = (test || live.ranking_active) && a.position != null ? Number(a.position) : null;
      const played = activeRank !== null && Number.isInteger(activeRank) && activeRank >= 1 && activeRank <= total ? total-activeRank : d.phase === "countdown" && !test ? 0 : null;
      const missing = instanceAmbiguous(hass,c) ? "<p class='muted'>Meerdere Top 2000-instanties gevonden. Kies een Top 2000-instantie in de kaartconfiguratie.</p>" : "<p class='muted'>Geen gegevens beschikbaar. Controleer de kaartconfiguratie.</p>";
      const stats=list=>{const tracks=Array.isArray(list.tracks)?list.tracks:[],ranks=tracks.map(t=>t.position).filter(n=>Number.isInteger(n)&&n>0),changes=tracks.filter(t=>Number.isInteger(t.position)&&Number.isInteger(t.previous_position)).map(t=>({name:t.artist+" – "+t.title,delta:t.previous_position-t.position}));return '<div class="status"><span>'+esc(list.label)+'</span><b>'+ranks.length+' / '+tracks.length+' genoteerd</b></div>'+(ranks.length?'<p>Hoogste: #'+Math.min(...ranks)+' · Laagste: #'+Math.max(...ranks)+'</p>':"")+[["Stijgers",changes.filter(t=>t.delta>0).sort((a,b)=>b.delta-a.delta)],["Dalers",changes.filter(t=>t.delta<0).sort((a,b)=>a.delta-b.delta)]].map(([label,rows])=>'<p class="muted">'+label+': '+(rows.length?rows.slice(0,3).map(t=>esc(t.name)+" ("+(t.delta>0?"+":"")+t.delta+")").join(", "):"Geen vergelijkingsgegevens")+'</p>').join("");};
      if(kind==="countdown")this.hidden=c.hide_during_live===true&&locked;
      let body = "", player, canStop;
      switch (kind) {
        case "now-playing":
          if (!available(state(test?"test":"nowplaying"))) { body = missing; break; }
          body = '<div class="media now-playing"><div class="copy"><h2>'+esc(broadcastLabel || a.artist || (live.connected?(live.metadata_status==="unknown"?"Nummerinformatie onbekend":"Radioprogramma"):"Geen verbinding"))+'</h2><p>'+esc(a.title || "")+'</p><small>'+esc(test?"Testmodus":live.metadata_status==="transition"?"Laatst bekende nummer · metadata wisselt":live.ranking_active?"Live ranglijst":rank!=null?"Historische notering "+(a.list_year||""):"NPO Radio 2")+'</small>'+historyMarkup(a,esc)+(c.show_cover===false&&rank!=null&&c.show_rank!==false?'<b class="rank">#'+esc(rank)+'</b>':"")+'</div>'+(c.show_cover!==false?'<div class="art">'+(broadcastTile||stationMarkup||coverMarkup||'<img alt="Top 2000" src="/top2000-artwork-fallback.png">')+(rank!=null&&c.show_rank!==false?'<b class="rank">#'+esc(rank)+'</b>':"")+'</div>':"")+'</div>'+(Array.isArray(a.history)&&a.history.length?'<details id="current-history" class="track-history"><summary>Nummerinformatie &amp; historie</summary>'+trackHistoryDetail(a,a.list_year,esc)+'</details>':""); break;
        case "recent-tracks": {
          const recent=live.recent_tracks_extended??live.recent_tracks;
          const history=Array.isArray(recent)?recent.slice(0,countLimit(c.count,3)):[];
          body=history.map(t=>'<div class="track"><b>#'+esc(t.position)+'</b><span>'+esc(t.artist)+'<small>'+esc(t.title)+'</small></span></div>').join("")||'<p class="muted">Beschikbaar tijdens de Top 2000</p>';break;
        }
        case "vote-statistics": {
          const lists=attrs("votes").lists;
          body=Array.isArray(lists)&&lists.length?lists.map(stats).join(""):missing;break;
        }
        case "countdown": {
          if (!available(state("countdown"))) { body = missing; break; }
          const seconds = Math.max(0, Math.floor((Date.parse(d.start)-Date.now())/1000));
          const values = Number.isFinite(seconds)?[Math.floor(seconds/86400),Math.floor(seconds/3600)%24,Math.floor(seconds/60)%60,seconds%60]:[d.days,d.hours,d.minutes,d.seconds];
          body = d.phase==="countdown"?'<div class="clock">'+values.map((v,i)=>'<div><strong>'+esc(v==null?"–":String(v).padStart(2,"0"))+'</strong><small>'+["DAGEN","UREN","MIN","SEC"][i]+'</small></div>').join("")+'</div><small>Start: 25 december · 00:00</small>':"<h2>"+esc(state("countdown").state)+"</h2>"; break;
        }
        case "program":
          if (!available(state("program"))) { body = missing; break; }
          body = '<div class="media"><div><h2>'+esc(p.dj_name||p.program_name||"Niet beschikbaar")+'</h2><p>'+esc(p.dj_name?p.program_name:"")+'</p><small>'+time(p.program_start)+' – '+time(p.program_end)+'</small></div>'+(c.show_cover!==false?image(p.program_image):"")+'</div>'+(p.program_progress!=null?bar(p.program_progress):"")+'<p class="muted">Hierna: '+esc(p.next_dj||p.next_program||"Nog niet bekend")+'</p>'; break;
        case "progress":
          if (!available(state(test?"test":"nowplaying"))) { body = missing; break; }
          body = '<h2>'+esc(a.progress!=null&&(test||live.ranking_active)?a.progress+"%":played===0?"0 / "+total:"Nog niet actief")+'</h2>'+bar(test||live.ranking_active?a.progress:0)+'<div class="counts"><span>Afgespeeld <b>'+esc(played??"–")+'</b></span><span>Resterend <b>'+esc(played===null?"–":total-played)+'</b></span></div>'; break;
        case "next-tracks": {
          const n = countLimit(c.count,5);
          const next=a.next_tracks_extended??a.next_tracks;
          body = (Array.isArray(next)?next.filter(t=>t&&typeof t==="object").slice(0,n):[]).map(t=>'<details class="track-history"><summary><b>#'+esc(t.position)+'</b><span>'+esc(t.artist)+'<small>'+esc(t.title)+'</small></span></summary>'+trackHistoryDetail(t,a.list_year,esc)+'</details>').join("")||missing;
          body += '<small>'+esc(test?"Testlijst":live.ranking_active?"Volgende noteringen":"Historische lijst, geen radiovoorspelling")+'</small>'; break;
        }
        case "status":
          if (!available(state("nowplaying"))) { body = missing; break; }
          body = [["Radiostream",live.connected?"Verbonden":"Offline"],["Ranglijst",live.list_year||"Niet geladen"],["Nummers",live.total??"–"],["Programma-API",p.program_available&&!p.program_stale?"Actief":"Niet actueel"],["Laatste contact",time(live.last_contact)],["Matchpercentage",a.match_confidence==null?"–":a.match_confidence+"%"]].map(([k,v])=>'<div class="status"><span>'+esc(k)+'</span><b>'+esc(v)+'</b></div>').join(""); break;
        case "test":
          body = !available(state("testmodus"))?missing:locked?'<p>Testmodus niet beschikbaar tijdens de uitzending.</p>':'<button id="test">'+(test?"Testmodus uitschakelen":"Testmodus inschakelen")+'</button>'; break;
        case "ranking": {
          const result=this.rankingResult;
          body=c.compact?'<form id="ranking-form" class="compact-search"><input id="ranking-query" aria-label="Artiest, titel of positie" maxlength="120" value="'+esc(this.rankingDraft||"")+'" placeholder="Artiest, titel of positie…"><button type="submit" aria-label="Zoeken" title="Zoeken" '+(this.rankingBusy?"disabled":"")+'><ha-icon icon="mdi:magnify"></ha-icon></button></form>':'<form id="ranking-form"><label for="ranking-query">Artiest, titel of positie</label><input id="ranking-query" maxlength="120" value="'+esc(this.rankingDraft||"")+'" placeholder="Bijv. Queen of #1" style="box-sizing:border-box;width:100%;padding:9px;border-radius:8px;background:var(--card-background-color);color:var(--primary-text-color)"><button '+(this.rankingBusy?"disabled":"")+'>Zoeken</button></form>';
          if(this.rankingError)body+='<p role="status">'+esc(this.rankingError)+'</p>';
          if(result) {
            body+='<small>'+esc(result.year??"Geen lijst")+' · '+(result.official?"Huidige editie":"Historische lijst")+' · '+esc(result.total)+' resultaten</small>';
            body+=(result.tracks||[]).map((t,index)=>'<details class="track-history"><summary><b>#'+esc(t.position)+'</b><span>'+esc(t.artist)+'<small>'+esc(t.title)+airtimeSuffix(t)+'</small></span>'+(hass.user?.is_admin===true?'<button type="button" class="ranking-star" id="ranking-fav-'+index+'" aria-label="Toevoegen aan favorieten" title="Toevoegen aan favorieten" '+(this.favoriteBusy?'disabled':'')+'>☆</button>':'')+'</summary>'+trackHistoryDetail(t,result.year,esc)+'</details>').join("");
            if(hass.user?.is_admin===true&&this.favoriteChoice?.lists.length){body+='<div><small>'+esc(this.favoriteChoice.track.artist)+' – '+esc(this.favoriteChoice.track.title)+'</small><select id="ranking-fav-list" aria-label="Favorietenlijst">'+this.favoriteChoice.lists.map(l=>'<option value="'+esc(l.id)+'">'+esc(l.label)+'</option>').join("")+'</select><button id="ranking-fav-save" '+(this.favoriteBusy?'disabled':'')+'>Toevoegen</button><button id="ranking-fav-cancel">Annuleren</button></div>';}
            if(this.favoriteStatus)body+='<small role="status">'+esc(this.favoriteStatus)+'</small>';
            if(result.official)body+='<small>Officiële NPO-uurblokken indien beschikbaar; ca. = schatting. Exacte uitzendminuut niet bekend.</small>';
            const total=Number(result.total)||0, offset=Number(result.offset)||0;
            const count=(result.tracks||[]).length;
            if(total===0)body+='<small>Geen resultaten gevonden.</small>';
            else if(count>0)body+='<small style="text-align:center;margin-top:12px" role="status">Resultaten '+(offset+1)+'–'+Math.min(offset+count,total)+' van '+total+'</small>';
            if(total>5)body+='<div class="buttons" style="align-items:center"><button id="ranking-prev" '+(this.rankingBusy||offset===0?"disabled":"")+'>‹ Vorige</button><small style="white-space:nowrap" aria-label="Paginanummer">'+(Math.floor(offset/5)+1)+' / '+Math.ceil(total/5)+'</small><button id="ranking-next" '+(this.rankingBusy||offset+5>=total?"disabled":"")+'>Volgende ›</button></div>';
          }
          break;
        }
        case "vote-progress": {
          if (!available(state("votes"))) { body = missing; break; }
          const v = attrs("votes");
          const summaries = Array.isArray(v.summaries) ? v.summaries : [];
          body = (!v.ready ? '<p class="muted">Wacht op de officiële ranglijst '+esc(v.year)+'</p>' : "") +
            summaries.map(s=>'<section><h2>'+esc(s.label)+'</h2><div class="counts">'+[["Gestemd",s.total],["In de lijst",s.matched],["Gepasseerd",s.passed]].map(([label,value])=>'<span><small>'+esc(label)+'</small><b>'+esc(value??"–")+'</b></span>').join("")+'</div>'+(s.progress!=null?bar(s.progress)+'<small>'+esc(s.progress)+'% van je genoteerde nummers gepasseerd</small>':'<small>Voortgang nog niet beschikbaar</small>')+(s.unmatched!=null?'<p class="muted">'+esc(s.unmatched)+' zonder exacte match · '+esc(s.ambiguous)+' dubbelzinnig</p>':"")+(s.next?'<div class="track"><b>#'+esc(s.next.position)+'</b><div>'+esc(s.next.artist)+'<small>'+esc(s.next.title)+'</small></div></div><small>Eerstvolgende gekozen notering'+airtimeSuffix(s.next)+'</small>':"")+'</section>').join("");
          if (!summaries.length) body += '<p>Geen persoonlijke voortgang beschikbaar.</p>';
          break;
        }
        case "votes": {
          if (!available(state("votes"))) { body = missing; break; }
          const v = attrs("votes");
          body = (Array.isArray(v.summaries)?v.summaries.map(s=>'<div class="status"><span>'+esc(s.label)+'</span><b>'+esc(s.matched??"–")+' / '+esc(s.total)+' genoteerd</b></div>'+(v.observed_completed?.[s.id]!=null?'<div class="status"><span>Geregistreerd afgespeeld</span><b>'+esc(v.observed_completed[s.id])+'</b></div>':'')+(c.compact?'<progress class="vote-progress" aria-label="Genoteerde nummers" max="'+Math.max(1,Number(s.total)||0)+'" '+(s.matched==null?'value="0"':'value="'+Math.max(0,Number(s.matched)||0)+'"')+'></progress>':'')).join(""):"") + (v.ready ? "" : '<p class="muted">Wacht op de officiële ranglijst '+esc(v.year)+'</p>')+
            (Array.isArray(v.lists)?v.lists:[]).map(list=>'<details class="vote-list" data-vote-key="tracks:'+esc(list.id??list.label)+'"><summary>'+esc(list.label)+' · '+esc(list.tracks.length)+' nummers</summary><div class="vote-tracks" style="max-height:300px;overflow:auto;overscroll-behavior:contain">'+list.tracks.map(t=>{
              const r=t.position, current=v.current_position;
              const status=!v.ready?"Nog onbekend":r==null?(t.ambiguous?"Meerdere matches":"Geen exacte match"):current==null?"Genoteerd":r>current?"Gepasseerd":r===current?"Nu op de radio":r===current-1?"Hierna":"Nog te gaan";
              return '<div class="track"><b>'+esc(r==null?"–":"#"+r)+'</b><div>'+esc(t.artist)+'<small>'+esc(t.title)+' · '+esc(status)+airtimeSuffix(t)+'</small></div></div>';
            }).join("")+'</div></details><details class="vote-list" data-vote-key="stats:'+esc(list.id??list.label)+'"><summary>Stemlijststatistieken'+(v.lists.length>1?' – '+esc(list.label):'')+'</summary>'+stats(list)+'</details>').join("");
          if (!v.lists?.length) body += '<p>Importeer je stemlijst in de Top 2000-app (Serverbeheer).</p>';
          else if (hass.user?.is_admin === true) {
            const lists = v.lists.filter(l=>l.tracks?.length);
            if(lists.length) body += (c.compact?'<details class="vote-list vote-test" data-vote-key="test"><summary>Testmelding versturen</summary>':'<div class="status"><span>Testmelding (geen live-uitzending)</span></div>')+'<label for="vote-test-list">Stemlijst</label><select id="vote-test-list">'+lists.map(l=>'<option value="'+esc(l.id)+'" '+(l.id===this.voteTestList?"selected":"")+'>'+esc(l.label)+'</option>').join("")+'</select><label for="vote-test-distance">Moment</label><select id="vote-test-distance">'+[1,3,5,0].map(n=>'<option value="'+n+'" '+(n===(this.voteTestDistance??1)?"selected":"")+'>'+(n===0?"Nu live":n+" nummer(s) vooraf")+'</option>').join("")+'</select><button id="vote-test" '+(this.voteTestBusy?"disabled":"")+'>Testmelding versturen</button><small role="status">'+esc(this.voteTestStatus||"Test je stemlijstautomatisering of blueprint. Schakel Testmeldingen toestaan in en kies dezelfde stemlijst en afstand.")+'</small>'+(c.compact?'</details>':'');
          }
          break;
        }
        case "radio": {
          const players = Object.values(hass.states).filter(e=>e.entity_id.startsWith("media_player.")&&available(e)&&(Number(e.attributes.supported_features)&512)&&(!Array.isArray(c.speakers)||c.speakers.length===0||c.speakers.includes(e.entity_id))).sort((a,b)=>(a.attributes.friendly_name||a.entity_id).localeCompare(b.attributes.friendly_name||b.entity_id,"nl"));
          player = players.find(e=>e.entity_id===(this.selected??c.speaker));
          const features = Number(player?.attributes.supported_features)||0;
          canStop = player?.state==="playing" && !!(features&4097);
          body = '<label for="speaker">Afspelen op</label><select id="speaker"><option value="">Kies een speaker</option>'+players.map(e=>'<option value="'+esc(e.entity_id)+'" '+(e===player?"selected":"")+'>'+esc((e.attributes.friendly_name||e.entity_id)+" ("+e.entity_id+")")+'</option>').join("")+'</select><div class="buttons"><button id="play" '+(!player?"disabled":"")+'>▶ Luisteren</button><button id="stop" '+(!canStop?"disabled":"")+'>■ Stop</button></div><small>'+esc(player?.state==="playing"&&isRadio(player)?"NPO Radio 2 speelt":player?"Speakerstatus: "+player.state:"Selecteer een speaker")+'</small>'+(isBrowserMod(hass,player)&&(player.attributes.is_volume_muted===true||player.attributes.audio_interaction_required===true)?'<button id="unmute">Geluid inschakelen</button><small>Tik zo nodig op het scherm van de speler.</small>':"")+((features&4)&&Number.isFinite(player.attributes.volume_level)?'<label for="volume">Volume '+Math.round(player.attributes.volume_level*100)+'%</label><input id="volume" type="range" min="0" max="100" value="'+Math.round(player.attributes.volume_level*100)+'">':""); break;
        }
      }
      const branded = c.style !== "theme";
      const brandCss = branded ? 'ha-card.top2000-brand{--ha-card-background:transparent;--ha-card-border-width:0px;--ha-card-box-shadow:none;background:transparent!important;border:0!important;box-shadow:none!important;padding:0!important;backdrop-filter:none!important} .top2000-surface{box-sizing:border-box;--primary-text-color:#fff;--secondary-text-color:#b4cbd0;--primary-color:#e50914;--divider-color:#ffffff16;--secondary-background-color:#ffffff09;--card-background-color:#102c35;--text-primary-color:#fff;background:linear-gradient(145deg,#102c35,#071923 75%);color:#fff;border:1px solid #ffffff12;border-radius:18px;box-shadow:0 6px 20px #0002;padding:18px}.heading{font-size:11px;font-weight:800;letter-spacing:1.6px;text-transform:uppercase;margin-bottom:14px}.media img{width:clamp(76px,25%,140px);height:auto;aspect-ratio:1;flex-shrink:0;border-radius:12px}.rank{transform:rotate(-5deg);background:linear-gradient(145deg,#f00032,#c90025);font-size:22px;font-weight:900;box-shadow:0 4px 14px #0008}.clock strong,.track b{color:#ff5261}.clock strong{display:block;font-variant-numeric:tabular-nums}.bar i{background:#e50914}button{background:#c90920;color:white;font-weight:700;border:0}.warn{color:#ffc56b}' : "";
      const sizeCss = kind === "now-playing" ? ':host{container-type:inline-size}.now-playing{min-height:150px;gap:16px}.now-playing h2{font-size:22px;line-height:1.25}.now-playing p{margin-top:7px}.now-playing .copy{flex:1;min-width:0}.now-playing .art{position:relative;display:grid;place-items:center;flex-shrink:0;width:140px;height:140px;border-radius:12px;background:#ffffff0b}.now-playing .broadcast-tile{width:100%;height:100%;display:flex;flex-direction:column;justify-content:center;align-items:center;background:#14343e;color:white;border-radius:inherit;text-align:center;gap:6px}.now-playing .broadcast-tile strong{font-size:26px;letter-spacing:1px}.now-playing .broadcast-tile small{color:#b4cbd0}.now-playing .art img{width:100%;height:100%;object-fit:cover;border-radius:12px}.now-playing .art .rank{position:absolute;right:2px;bottom:5px;font-size:26px;padding:5px 9px;margin:0;line-height:1.1}.now-playing .art ha-icon{--mdc-icon-size:48px}@container (max-width:420px){.now-playing{min-height:110px;gap:10px}.now-playing h2{font-size:20px}.now-playing .art{width:clamp(76px,29cqw,140px);height:clamp(76px,29cqw,140px)}.now-playing .art .rank{font-size:22px}}' : "";
      const html = '<style>:host{display:block}ha-card{padding:16px;color:var(--primary-text-color);background:var(--ha-card-background,var(--card-background-color));box-sizing:border-box}h2,p{margin:4px 0;overflow-wrap:anywhere}h2{font-size:20px;line-height:1.2}.history-info{margin-top:8px;display:grid;gap:3px;min-width:0;overflow-wrap:anywhere;font-size:12px;line-height:1.4;color:var(--secondary-text-color)}.history-summary{display:flex;flex-wrap:wrap;column-gap:10px;row-gap:2px;align-items:baseline}.history-best,.history-years{display:block}.history-years{font-size:11px;opacity:.85}.history-info .rise{color:#70e4a4}.history-info .fall{color:#ff9ca5}small,.muted,label{color:var(--secondary-text-color);font-size:12px}small{display:block}.heading{font-size:13px;font-weight:600;margin-bottom:12px;color:var(--secondary-text-color)}.media{display:flex;gap:12px;align-items:center;justify-content:space-between}.media>div{min-width:0}.media img{width:76px;height:76px;object-fit:cover;border-radius:8px}.rank{display:inline-block;background:#c90920;color:white;padding:3px 8px;border-radius:6px;margin-top:6px}.bar{height:7px;background:var(--divider-color);border-radius:5px;overflow:hidden;margin:12px 0}.bar i{display:block;height:100%;background:var(--primary-color,#c90920)}.clock,.counts,.buttons{display:flex;gap:8px;justify-content:space-between}.clock div{flex:1;min-width:0;text-align:center;background:var(--secondary-background-color);border-radius:8px;padding:6px 2px}.clock strong{font-size:clamp(16px,4vw,25px)}.clock small{font-size:10px}.counts b{display:block;font-size:20px}.track,.status{display:flex;gap:10px;align-items:center;padding:7px 0;border-bottom:1px solid var(--divider-color)}.track b{color:var(--primary-color)}.status{justify-content:space-between}.status b{text-align:right}button,select{font:inherit;padding:9px;border-radius:8px;border:1px solid var(--divider-color);width:100%;box-sizing:border-box}button{cursor:pointer;background:var(--primary-color);color:var(--text-primary-color,#fff);margin:8px 0}button:disabled{opacity:.45;cursor:default}select{background:var(--card-background-color);color:var(--primary-text-color);margin:5px 0}input[type=range]{width:100%;accent-color:var(--primary-color)}.warn{color:var(--error-color)}'+brandCss+sizeCss+(kind==="votes"&&c.compact?'ha-card.top2000-brand .top2000-surface{padding:0;background:transparent;border:0;box-shadow:none}.heading{display:none}.vote-list{margin:6px 0;border-top:1px solid var(--divider-color);padding:7px 0}.vote-list summary{cursor:pointer;font-weight:500}.vote-progress{display:block;width:100%;height:5px;accent-color:#ce0921;margin:4px 0 8px}.vote-test button{width:auto;padding:7px 12px}.vote-test select{margin-bottom:5px}':'')+(kind==="ranking"&&c.compact?'ha-card.top2000-brand .top2000-surface{padding:0;background:transparent;border:0;box-shadow:none}.heading{display:none}.compact-search{display:flex;align-items:center;gap:8px;margin:0 0 8px}.compact-search input{flex:1;min-width:0;width:0;box-sizing:border-box;height:40px;padding:8px 12px;border:1px solid var(--divider-color);border-radius:8px;background:var(--card-background-color);color:var(--primary-text-color);font:inherit}.compact-search button{flex:0 0 42px;width:42px;height:40px;margin:0;padding:6px;display:grid;place-items:center}.compact-search ha-icon{--mdc-icon-size:22px}':'')+'.track-history{border-bottom:1px solid var(--divider-color)}.track-history summary{cursor:pointer;padding:10px 0;display:flex;gap:12px;align-items:center}.track-history summary::after{content:"▾";margin-left:auto}.track-history summary>span{flex:1}.track-history summary .ranking-star{flex:0 0 32px;width:32px;min-width:32px;height:32px;padding:0;margin:0;background:transparent;color:var(--primary-color);border:1px solid currentColor;border-radius:8px;font-size:23px;line-height:1;display:grid;place-items:center}.track-history summary .ranking-star:hover{background:rgba(127,127,127,.15)}.track-history[open] summary::after{content:"▴"}.track-history summary b{color:var(--primary-color)}.track-history summary span{min-width:0;overflow-wrap:anywhere}.history-detail{padding:10px;border-radius:10px;background:var(--secondary-background-color)}.history-metrics{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,140px),1fr));gap:10px;font-size:12px}.history-metrics strong{display:block;font-size:14px}.history-row{display:flex;justify-content:space-between;padding:5px 0;font-size:12px;border-bottom:1px solid var(--divider-color)}</style><ha-card'+(branded?' class="top2000-brand"><section class="top2000-surface"':'')+'><div class="heading">'+esc(c.title||specs[kind][0])+'</div>'+body+(this.error?'<p class="warn" role="status">'+esc(this.error)+'</p>':"")+(branded?'</section>':'')+'</ha-card>';
      if (html === this.html) return;
      if(kind==="ranking" && this.shadowRoot?.activeElement?.id==="ranking-query" && !this.rankingBusy) return;
      this.html = html;
      const root = this.shadowRoot || this.attachShadow({mode:"open"}); const voteView=kind==="votes"?this.captureVoteView():null; const opened = [...(root.querySelectorAll?.("details.track-history, details.history-all") || [])].map((e,i)=>e.open?i:-1); const previousCover=root.querySelector?.(".art img:not(.station-logo)");
    const artworkKey=JSON.stringify([a.artist,a.title,coverSource]);
    const artworkIdentity=JSON.stringify([a.artist,a.title,a.cover_url]);
    const keepCover=previousCover&&(this._artworkKey===artworkKey||
      (this._artworkIdentity===artworkIdentity&&previousCover.dataset?.coverLoaded==="true"));
    this._artworkKey=artworkKey;
    this._artworkIdentity=artworkIdentity;
    root.innerHTML=html;
    if(keepCover){const replacement=root.querySelector?.(".art img:not(.station-logo)");if(replacement)replacement.replaceWith(previousCover);}
    const artwork=root.querySelector?.(".art img:not(.station-logo)");if(!keepCover&&artwork?.dataset?.coverSource){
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
    } [...(root.querySelectorAll?.("details.track-history, details.history-all") || [])].forEach((e,i)=>{if(opened.includes(i))e.open=true;});
      if(voteView)this.restoreVoteView(voteView);
      const on=(id,event,fn)=>{const el=root.getElementById(id);if(el)el[event]=fn;};
      if(kind==="ranking"){
        const input=root.getElementById("ranking-query");
        if(input) {
          for(const event of ["keydown","keyup","keypress"]) input.addEventListener?.(event,e=>e.stopPropagation());
          input.oninput=e=>{this.rankingDraft=e.target.value;};
        }
        on("ranking-form","onsubmit",e=>{e.preventDefault();this.rankingQuery=(this.rankingDraft||"").trim();this.searchRanking(0);});
        (this.rankingResult?.tracks||[]).forEach((_,index)=>on("ranking-fav-"+index,"onclick",e=>{e.preventDefault();e.stopPropagation();return this.rankingFavorite(index);}));
        on("ranking-fav-save","onclick",()=>{const choice=this.favoriteChoice,list=root.getElementById("ranking-fav-list");if(choice&&list&&choice.entity===idFor(this._hass,this.config,"nowplaying"))return this.rankingFavorite(choice.index,list.value);});
        on("ranking-fav-cancel","onclick",()=>{this.favoriteChoice=null;this.favoriteStatus="";this.render();});
        on("ranking-prev","onclick",()=>this.searchRanking(Math.max(0,this.rankingResult.offset-5)));
        on("ranking-next","onclick",()=>this.searchRanking(this.rankingResult.offset+5));
      }
      if(kind==="votes" && hass.user?.is_admin===true){
        on("vote-test-list","onchange",e=>{this.voteTestList=e.target.value;});
        on("vote-test-distance","onchange",e=>{this.voteTestDistance=Number(e.target.value);});
        on("vote-test","onclick",async()=>{
          if(this.voteTestBusy || this._hass.user?.is_admin!==true)return;
          const current=this._hass.states[idFor(this._hass,c,"votes")];
          if(!available(current))return;
          const v=current.attributes, lists=(v.lists||[]).filter(l=>l.tracks?.length);
          const list=lists.find(l=>l.id===this.voteTestList)||lists[0], track=list?.tracks[0];
          if(!track)return;
          const distance=this.voteTestDistance??1;
          if(![0,1,3,5].includes(distance))return;
          this.voteTestBusy=true;this.voteTestStatus="Testevent versturen…";this.render();
          try {
            await this._hass.callWS({type:"fire_event",event_type:"top2000_stemlijst",event_data:{test:true,year:v.year,list_id:list.id,list_name:list.label,artist:track.artist,title:track.title,position:track.position??null,distance}});
            this.voteTestStatus="Testevent verstuurd. Controleer je automatisering: testmeldingen moeten toegestaan zijn en stemlijst en afstand moeten overeenkomen.";
          } catch {this.voteTestStatus="Testevent mislukt. Controleer je rechten en verbinding.";}
          finally {this.voteTestBusy=false;this.render();}
        });
      }
      on("test","onclick",()=>{const id=idFor(this._hass,c,"testmodus");if(id)this.action("switch",this._hass.states[id]?.state==="on"?"turn_off":"turn_on",{entity_id:id});});
      on("speaker","onchange",e=>{this.selected=e.target.value;this.error="";this.render();});
      on("play","onclick",async()=>{if(!player)return; let url=streamUrl,browserMod=isBrowserMod(this._hass,player);try{const r=await this._hass.callWS({type:"config/entity_registry/get",entity_id:player.entity_id});if(r.platform)browserMod=r.platform==="browser_mod";if(r.platform==="sonos")url="x-rincon-mp3radio://icecast.omroep.nl/radio2-bb-mp3";}catch{if(String(player.attributes.media_content_id||"").startsWith("x-rincon-"))url="x-rincon-mp3radio://icecast.omroep.nl/radio2-bb-mp3";}const started=await this.action("media_player","play_media",{entity_id:player.entity_id,media_content_id:url,media_content_type:"music"});const current=this._hass.states[player.entity_id];if(started&&browserMod&&(current?.attributes?.is_volume_muted===true||current?.attributes?.audio_interaction_required===true))await this.action("media_player","volume_mute",{entity_id:player.entity_id,is_volume_muted:false});});
      on("unmute","onclick",()=>{if(isBrowserMod(this._hass,player))this.action("media_player","volume_mute",{entity_id:player.entity_id,is_volume_muted:false});});
      on("stop","onclick",()=>{if(!player)return;const e=this._hass.states[player.entity_id],f=Number(e?.attributes?.supported_features)||0;if(e?.state==="playing"&&(f&4097)&&(isRadio(e)||window.confirm("De actieve radiostream kan niet worden herkend. Wil je de huidige weergave stoppen?")))this.action("media_player",f&4096?"media_stop":"media_pause",{entity_id:player.entity_id});});
      on("volume","onchange",e=>{if(player)this.action("media_player","volume_set",{entity_id:player.entity_id,volume_level:Number(e.target.value)/100});});
    }
  }
  // HA calls getConfigElement without hass, then assigns hass and config to the editor.
  function createCardEditor(cardClass) {
    const tag="top2000-card-editor";
    if(!customElements.get(tag)) customElements.define(tag,class extends HTMLElement {
      constructor(){super();this.attachShadow({mode:"open"});}
      set hass(hass){this._hass=hass;this.render();}
      setConfig(config){this._config={...config};this.render();}
      connectedCallback(){this.render();}
      render(){
        if(!this._hass||!this._config||!this.cardClass)return;
        const {schema,computeLabel}=this.cardClass.buildConfigForm(this._hass,this._config);
        const signature=JSON.stringify(schema);
        if(!this.form){
          this.form=document.createElement("ha-form");
          this.shadowRoot.appendChild(this.form);
          this.form.addEventListener("value-changed",event=>{
            event.stopPropagation();
            const config={...this._config,...event.detail.value};
            if(config.instance==="")delete config.instance;
            this._config=config;
            this.dispatchEvent(new CustomEvent("config-changed",{detail:{config},bubbles:true,composed:true}));
          });
        }
        this.form.hass=this._hass;
        if(this.signature!==signature){this.signature=signature;this.form.schema=schema;this.form.computeLabel=computeLabel;}
        if(this.form.data!==this._config)this.form.data=this._config;
      }
    });
    const editor=document.createElement(tag);editor.cardClass=cardClass;return editor;
  }
  for (const [kind,[name,roles]] of Object.entries(specs)) {
    const tag = "top2000-"+kind+"-card";
    if (customElements.get(tag)) continue;
    class Card extends TopCard {
      get kind() {return kind;}
      static getStubConfig() { return {style:"top2000",...(kind==="next-tracks"?{count:5}:kind==="recent-tracks"?{count:3}:{}),...(["now-playing","program"].includes(kind)?{show_cover:true}:{}),...(kind==="now-playing"?{show_rank:true}:{})}; }
      static getConfigElement(){return createCardEditor(this);}
      static buildConfigForm(hass,config={}) {
        const schema = [{name:"title",selector:{text:{}}},{name:"style",selector:{select:{options:[{value:"top2000",label:"Top 2000 (rood/petrol)"},{value:"theme",label:"Home Assistant-thema"}]}}},...(roles.length?[...instanceFields(hass,config),{name:"entity_overrides",type:"expandable",title:"Entiteiten handmatig instellen (optioneel)",schema:roles.map(role=>({name:role,required:false,selector:{entity:{domain:role==="testmodus"?"switch":"sensor",integration:"top2000"}}}))}]:[])];
        if (["now-playing","program"].includes(kind)) schema.push({name:"show_cover",selector:{boolean:{}}});
        if (kind==="now-playing") schema.push({name:"show_rank",selector:{boolean:{}}});
        if (kind==="countdown") schema.push({name:"hide_during_live",selector:{boolean:{}}});
        if (["next-tracks","recent-tracks"].includes(kind)) schema.push({name:"count",selector:{number:{min:1,max:50,step:1,mode:"box"}}});
        if (kind==="radio") schema.push({name:"speaker",selector:{entity:{domain:"media_player"}}},{name:"speakers",selector:{entity:{domain:"media_player",multiple:true}}});
        return {schema,computeLabel:configLabel};
      }
    }
    customElements.define(tag,Card);
    window.customCards = window.customCards || [];
    window.customCards.push({type:tag,name:"Top 2000 – "+name,description:"Losse Top 2000-kaart voor je eigen dashboard.",preview:false,documentationURL:"https://github.com/Quevinsta/home-assistant-top2000"});
  }
  class FavoritesCard extends HTMLElement {
    constructor(){super();this.attachShadow({mode:"open"});this.lists=[];this.selected="";this.error="";}
    static getStubConfig(){return {};}
    static getConfigElement(){return createCardEditor(this);}
      static buildConfigForm(hass,config={}){return {computeLabel:configLabel,schema:[{name:"title",selector:{text:{}}},...instanceFields(hass,config),{name:"entity_overrides",type:"expandable",title:"Entiteiten handmatig instellen (optioneel)",schema:[{name:"nowplaying",required:false,selector:{entity:{domain:"sensor",integration:"top2000"}}},{name:"votes",required:false,selector:{entity:{domain:"sensor",integration:"top2000"}}}]}]};}
    setConfig(c){this.config=c;this.update();}
    set hass(h){this._hass=h;this.update();}
    getCardSize(){return 4;}
    connectedCallback(){this.scheduleTimer=setInterval(()=>{if(this.selected&&!this.shadowRoot.activeElement)this.loadSchedule();},300000);}
    disconnectedCallback(){clearInterval(this.scheduleTimer);}
    update(){if(!this._hass||!this.config)return;const id=idFor(this._hass,this.config,"nowplaying");const votes=this._hass.states[idFor(this._hass,this.config,"votes")]?.attributes?.lists; if(id===this.entity){const signature=JSON.stringify([votes||[],this._hass.states[id]?.attributes?.timeline_count]);if(signature!==this.voteSignature&&!this.shadowRoot.activeElement){this.voteSignature=signature;this.render();if(this.selected)this.refreshObserved();}return;}this.entity=id;this.lists=[];this.selected="";this.revision=undefined;this.render();if(id)this.load();}
    async load(lists){if(!this.entity||this.busy)return;this.busy=true;const entity=this.entity;try{const result=await this._hass.callWS({type:"top2000/favorites",entity_id:entity,...(lists?{lists,revision:this.revision}: {})});if(entity!==this.entity)return;this.lists=result.lists;this.observedCompleted=result.observed_completed||{};this.revision=result.revision;this.error="";if(!this.lists.some(l=>l.id===this.selected))this.selected=this.lists[0]?.id||"";}catch(e){this.error=e.message||"Favorieten niet beschikbaar";}finally{this.busy=false;}this.render();if(this.selected&&!this.shadowRoot.activeElement)this.loadSchedule();}
    async refreshObserved(){
      if(this.observedBusy||!this.entity)return;
      this.observedBusy=true;const entity=this.entity;
      try{const result=await this._hass.callWS({type:"top2000/favorites",entity_id:entity});
        if(entity===this.entity){this.observedCompleted=result.observed_completed||{};if(!this.shadowRoot.activeElement)this.render();}
      }catch{}finally{this.observedBusy=false;}
    }
    scheduleText(nl,en){return String(this._hass?.language||'nl').startsWith('en')?en:nl;}
    async loadSchedule(){
      if(this.scheduleBusy||!this.entity)return;
      this.scheduleBusy=true;this.scheduleError="";this.render();
      const entity=this.entity, selected=this.selected;
      try{
        const items=this.lists.find(l=>l.id===selected)?.items||[];
        const key=v=>String(v||"").normalize("NFKD").toLowerCase().replace(/[^\p{L}\p{N}]/gu,"");
        const matches=new Map();
        for(let offset=0;offset<2000;offset+=50){
          const result=await this._hass.callWS({type:"top2000/ranking",entity_id:entity,offset});
          if(entity!==this.entity||selected!==this.selected)return;
          if(!result.official){this.schedule=[];this.scheduleError=this.scheduleText("Wacht op de officiële ranglijst.","Waiting for the official ranking.");return;}
          for(const track of result.tracks||[])if(items.some(i=>key(i.artist)===key(track.artist)&&(!i.title||key(i.title)===key(track.title))))matches.set(track.position,track);
          if(offset+50>=result.total)break;
        }
        if(entity===this.entity&&selected===this.selected)this.schedule=[...matches.values()].sort((a,b)=>b.position-a.position);
      }catch(e){this.scheduleError=e.message||this.scheduleText("Planning niet beschikbaar","Schedule unavailable");}
      finally{this.scheduleBusy=false;this.render();}
    }
    render(){const scroll=this.shadowRoot.querySelector?.(".favorite-items")?.scrollTop||0;const votes=this._hass?.states[idFor(this._hass,this.config||{},"votes")]?.attributes?.lists;const sources=Array.isArray(votes)?votes.filter(l=>Array.isArray(l.tracks)&&l.tracks.length):[];const live=this._hass?.states?.[this.entity]?.attributes;const currentRank=live?.ranking_active&&live.connected&&live.playing_music&&live.matched&&Number.isInteger(live.position)?live.position:null;const next=(this.schedule||[]).find(t=>currentRank!=null?t.position<currentRank&&!!airtimeLabel(t):Date.parse(t.broadcast_end||t.estimated_time)>Date.now());const row=this.lists.find(l=>l.id===this.selected), admin=this._hass?.user?.is_admin && this.revision!==undefined;const compact=this.config?.compact===true,pages=Math.max(1,Math.ceil((row?.items.length||0)/5));this.favoritePage=Math.max(0,Math.min(this.favoritePage||0,pages-1));const start=compact?this.favoritePage*5:0,items=compact?(row?.items||[]).slice(start,start+5):(row?.items||[]);this.shadowRoot.innerHTML=`<ha-card><style>:host{display:block}ha-card{padding:18px;background:linear-gradient(145deg,#102c35,#071923);color:#fff;border-radius:18px}h3{margin:0 0 12px}input,select,button{box-sizing:border-box;font:inherit;color:inherit;background:#17343d;border:1px solid #ffffff33;border-radius:8px;padding:9px;min-width:0}button{cursor:pointer}button.primary{background:#d50921} .line{display:flex;gap:8px;flex-wrap:wrap;margin:8px 0}.line input,.line select{flex:1;min-width:120px}.item{display:flex;justify-content:space-between;align-items:center;gap:8px;border-top:1px solid #ffffff18;padding:8px 0}.muted{color:#b4cbd0;font-size:13px}details{margin:8px 0}summary{cursor:pointer;padding:8px 0}.favorite-items,.schedule-items{max-height:300px;overflow:auto;overscroll-behavior:contain}.stats{display:flex;gap:8px;align-items:center;margin:10px 0}.stats strong{font-size:22px}dialog{color:#fff;background:#102c35;border:1px solid #ffffff33;border-radius:16px;width:min(420px,85vw);max-height:80vh;overflow:auto}dialog::backdrop{background:#0009}${compact?"ha-card{padding:0;background:transparent;border:0;box-shadow:none}.line{margin:4px 0;gap:6px}.line select{min-width:0}button,select{padding:6px 9px}details{margin:4px 0}summary{padding:6px 0}.item{padding:5px 0}.favorite-items{max-height:none}.muted{margin:6px 0;font-size:12px}.favorite-pagination{display:flex;align-items:center;justify-content:space-between;gap:6px;margin:6px 0}.favorite-pagination button:disabled{opacity:.45}#open-import{margin-right:6px}":""}</style>${compact?"":"<h3>"+esc(this.config?.title||"Favorieten")+"</h3>"}<div class="line"><select id="list"><option value="">Kies een lijst</option>${this.lists.map(l=>`<option value="${esc(l.id)}" ${l.id===this.selected?"selected":""}>${esc(l.label)}</option>`).join("")}</select><button id="refresh" aria-label="Vernieuwen" title="Vernieuwen">${compact?"↻":"Vernieuwen"}</button>${compact&&row?`<strong>${row.items.length}</strong>`:""}</div>${row?`${compact?"":`<div class="stats"><strong>${row.items.length}</strong> ${this.scheduleText("Favorieten","Favorites")}</div>`}<p class="muted">${this.scheduleText("Geregistreerd afgespeeld","Observed completed")}: ${esc(this.observedCompleted?.[row.id]??"–")}</p><p class="muted">${this.scheduleText("Eerstvolgende favoriet","Next favorite")}: ${next?esc(next.artist+" – "+next.title+" · "+airtimeLabel(next)):esc(this.scheduleError||this.scheduleText("Nog geen uitzendtijd beschikbaar","No broadcast time available yet"))}</p><details id="favorite-items-toggle" ${this.itemsOpen?"open":""}><summary>${this.scheduleText("Alle favorieten","All favorites")} (${row.items.length})</summary><div class="favorite-items">`+items.map((i,n)=>`<div class="item"><span>${esc(i.artist)}${i.title?" – "+esc(i.title):" · alle nummers"}</span>${admin?`<button id="remove-${start+n}" aria-label="Verwijder favoriet">×</button>`:""}</div>`).join("")+"</div>"+(compact&&pages>1?`<div class="favorite-pagination"><button id="fav-prev" ${this.favoritePage===0?"disabled":""}>‹ Vorige</button><small>Pagina ${this.favoritePage+1}/${pages}</small><button id="fav-next" ${this.favoritePage===pages-1?"disabled":""}>Volgende ›</button></div>`:"")+"</details>":"<p>Geen favorietenlijst geselecteerd.</p>"}${admin?`<button id="open-import">${this.scheduleText("Stemlijst importeren","Import voting list")}</button><dialog id="import-toggle"><button id="close-import" aria-label="Close">×</button>`:""}${admin&&sources.length?`<div class="line"><select id="import-source">${sources.map((l,i)=>`<option value="${i}">${esc(l.label)}</option>`).join("")}</select><button id="import-new">${this.scheduleText("Stemlijst als nieuwe lijst","Import voting list as new list")}</button>${row?`<button id="import-existing">${this.scheduleText("Importeer in geselecteerde lijst","Import into selected list")}</button>`:""}</div>`:admin?`<p class="muted">${this.scheduleText("Stemlijst importeren: geen stemlijsten beschikbaar.","Import voting list: no voting lists available.")}</p>`:""}${admin?"</dialog>":""}${admin?`<button id="open-manage">⚙ ${this.scheduleText("Favorieten beheren","Manage favorites")}</button><dialog id="manage-toggle"><button id="close-manage" aria-label="Close">×</button><div class="line"><input id="name" maxlength="60" placeholder="Nieuwe lijstnaam"><button id="create" class="primary">Lijst maken</button></div>${row?`<div class="line"><input id="artist" maxlength="160" placeholder="Artiest"><input id="title" maxlength="160" placeholder="Titel (optioneel)"><button id="add" class="primary">Toevoegen</button></div><div class="line"><button id="delete">Lijst verwijderen</button></div>`:""}</dialog>`:""}${row?`<details ${this.scheduleOpen?"open":""} id="schedule"><summary>${this.scheduleText("Persoonlijke uitzendplanning","Personal broadcast schedule")}</summary><button id="schedule-refresh" ${this.scheduleBusy?"disabled":""}>${this.scheduleBusy?this.scheduleText("Laden…","Loading…"):this.scheduleText("Planning vernieuwen","Refresh schedule")}</button><p class="muted">${this.scheduleText("Officiële NPO-uurblokken indien beschikbaar; ca. = schatting.","Official NPO hourly windows when available; ca. = estimate.")}</p><div class="schedule-items">${(this.schedule||[]).map(t=>`<div class="item"><span>#${esc(t.position)} · ${esc(t.artist)} – ${esc(t.title)}</span><span>${airtimeLabel(t)?esc(airtimeLabel(t)):this.scheduleText("Tijd onbekend","Time unknown")}</span></div>`).join("")}</div><p role="status">${esc(this.scheduleError||"")}</p></details>`:""}${compact?`<details><summary class="muted">Over favorietenmeldingen</summary><p class="muted">Meldingen via de favorieten-blueprint. Een lege titel volgt alle nummers van die artiest.</p></details>`:`<p class="muted">Meldingen via de favorieten-blueprint. Een lege titel volgt alle nummers van die artiest.</p>`}<p role="status">${esc(this.error)}</p></ha-card>`;
      const get=id=>this.shadowRoot.getElementById(id), on=(id,fn)=>{const el=get(id);if(el)el.onclick=fn;};
      for(const id of ["name","artist","title","list"]){const el=get(id);if(el)el.onkeydown=e=>e.stopPropagation();}
      for(const kind of ["import","manage"]){on("open-"+kind,()=>get(kind+"-toggle")?.showModal());on("close-"+kind,()=>get(kind+"-toggle")?.close());}for(const [id,prop] of [["favorite-items-toggle","itemsOpen"]]){const el=get(id);if(el)el.ontoggle=()=>{this[prop]=el.open;};}const sc=this.shadowRoot.querySelector?.(".favorite-items");if(sc)sc.scrollTop=scroll;
      const select=get("list");if(select)select.onchange=e=>{this.selected=e.target.value;this.favoritePage=0;this.schedule=undefined;this.scheduleError="";this.render();this.loadSchedule();};
      on("fav-prev",()=>{this.favoritePage--;this.render();});on("fav-next",()=>{this.favoritePage++;this.render();});
      on("refresh",()=>this.load());
      on("schedule-refresh",()=>this.loadSchedule());
      const schedule=get("schedule");if(schedule)schedule.ontoggle=()=>{this.scheduleOpen=schedule.open;if(schedule.open&&!this.scheduleBusy&&!this.schedule&&!this.scheduleError)this.loadSchedule();};
      if(!admin)return;
      on("create",()=>{const label=get("name").value.trim();if(label)this.load([...this.lists,{label,items:[]}]);});
      const importVotes=(existing)=>{
        const source=sources[Number(get("import-source")?.value)];
        if(!source)return;
        const items=source.tracks.filter(t=>typeof t.artist==="string"&&t.artist.trim()&&typeof t.title==="string"&&t.title.trim()).map(t=>({artist:t.artist.trim(),title:t.title.trim()}));
        const key=t=>[t.artist,t.title].map(v=>v.normalize("NFKD").toLowerCase().replace(/[^\p{L}\p{N}]/gu,"")).join("|");
        const merged=[...(existing?row.items:[]),...items], unique=[...new Map(merged.map(t=>[key(t),t])).values()];
        if(unique.length>100||(!existing&&this.lists.length>=10)){this.error=this.scheduleText("Maximaal 10 lijsten en 100 favorieten per lijst.","Maximum 10 lists and 100 favorites per list.");this.render();return;}
        this.load(existing?this.lists.map(l=>l.id===row.id?{...l,items:unique}:l):[...this.lists,{label:String(source.label||"Stemlijst").slice(0,60),items:unique}]);
      };
      on("import-new",()=>importVotes(false));
      on("import-existing",()=>importVotes(true));
      if(!row)return;
      const change=items=>this.load(this.lists.map(l=>l.id===row.id?{...l,items}:l));
      on("add",()=>{const artist=get("artist").value.trim(),title=get("title").value.trim();if(artist)change([...row.items,{artist,title}]);});
      row.items.forEach((_,n)=>on("remove-"+n,()=>change(row.items.filter((_,i)=>i!==n))));
      on("delete",()=>{if(window.confirm("Favorietenlijst verwijderen?"))this.load(this.lists.filter(l=>l.id!==row.id));});
    }
  }
  if(!customElements.get("top2000-favorites-card")){
    customElements.define("top2000-favorites-card",FavoritesCard);
    window.customCards.push({type:"top2000-favorites-card",name:"Top 2000 – Favorieten",description:"Volg favoriete nummers en artiesten.",preview:false});
  }
class Top2000Insights extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({mode:"open"});
    this._sequence = 0;
    this._tab = 'artists'; this._page = 0;
  }
  configure(hass, entity) {
    this._hass = hass;
    const edition=hass?.states?.[entity]?.attributes?.list_year;
    if (entity !== this._entity || (edition!=null && this._edition!==edition)) {
      this._edition=edition;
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
    const tabs=[["artists","Artiesten"],["decades","Decennia"],["rises","Stijgers"],["falls","Dalers"],["incoming","Nieuw"],["removed","Verdwenen"]];
    const rows=stats?({artists:stats.top_artists,decades:stats.decades,rises:stats.previous_available?stats.rises:[],falls:stats.previous_available?stats.falls:[],incoming:stats.incoming||[],removed:stats.removed||[]}[this._tab]||[]):[];
    const pages=Math.max(1,Math.ceil(rows.length/5));
    this._page=Math.max(0,Math.min(this._page,pages-1));
    const visible=rows.slice(this._page*5,this._page*5+5);
    const content=!stats?"":this._tab==="artists"?visible.map(t=>bar(t.artist,t.count,stats.top_artists[0]?.count)).join(""):this._tab==="decades"?visible.map(t=>bar(t.decade+"–"+(t.decade+9),t.count,stats.total)).join("")+'<small>Onbekend uitgavejaar: '+esc(stats.unknown_release_year)+'</small>':["incoming","removed"].includes(this._tab)&&stats.previous_available?visible.map(t=>'<div class="line"><span>'+esc(t.artist)+' – '+esc(t.title)+'</span><b>#'+esc(t.position)+'</b></div>').join(""):stats.previous_available?movement(visible):'<p>Importeer de voorgaande editie voor vergelijking.</p>';
    const metrics=stats?[[stats.total,"Nummers"],[stats.artist_count,"Unieke artiesten"],...(stats.previous_available?[[stats.new_entries,"Niet in vorige editie"],...(Number.isInteger(stats.removed_entries)?[[stats.removed_entries,"Verdwenen"]]:[])]:[])]:[];
    this.shadowRoot.innerHTML = `<style>:host{display:block;color:var(--primary-text-color,#fff);font:inherit}button,select{font:inherit;color:var(--primary-text-color,#fff);background:var(--card-background-color,#14343e);border:1px solid #ffffff30;border-radius:8px;padding:8px}button{cursor:pointer}.toolbar,.line{display:flex;align-items:center;justify-content:space-between;gap:12px}.toolbar{flex-wrap:wrap;margin-bottom:16px}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));gap:14px}.card{background:#071923;border:1px solid #ffffff16;border-radius:12px;padding:14px;min-width:0}.line{padding:7px 0;overflow-wrap:anywhere}.line b{flex-shrink:0}.track{background:#ffffff15;height:6px;border-radius:6px;overflow:hidden}.track i{display:block;height:100%;background:#e50914}.up{color:#70e4a4}.down{color:#ff9ca5}h3{font-size:13px;text-transform:uppercase;letter-spacing:1px;color:var(--secondary-text-color,#b4cbd0);margin:0 0 12px}p,small{color:var(--secondary-text-color,#b4cbd0)}small{display:block}.numbers{font-size:18px;font-weight:700}.metrics{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,100px),1fr));gap:6px;margin-bottom:10px}.metrics>div{background:#ffffff08;border-radius:8px;padding:8px;min-width:0}.metrics strong{font-size:18px}.tabs{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px;margin-bottom:8px}.tabs button{padding:7px 3px;font-size:12px;min-width:0}.tabs button[aria-pressed=true]{background:#c90920;border-color:#c90920}.results .line{padding:5px 0}.results .track{height:4px;margin-bottom:4px}.pagination{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:8px}.pagination button{padding:5px 8px;font-size:12px}button:disabled{opacity:.45;cursor:default}.toolbar{margin-bottom:8px}.toolbar button{padding:5px 8px}@media(max-width:350px){.tabs{grid-template-columns:repeat(2,minmax(0,1fr))}}</style>
      <div class="toolbar"><label>Editie <select id="year" ${this._loading?"disabled":""}>${years.map(y=>'<option '+(stats?.year===y?'selected':'')+'>'+esc(y)+'</option>').join("")}</select></label><button id="refresh" ${this._loading?"disabled":""} aria-label="Vernieuwen" title="Vernieuwen">↻</button></div>
      ${this._loading?'<p role="status">Statistieken ophalen…</p>':this._error?'<p role="alert">Insights niet beschikbaar. '+esc(({ranking_invalid:"Ongeldig antwoord van de server.",ranking_timeout:"De server reageert niet op tijd.",ranking_missing:"Deze editie is niet beschikbaar.",unauthorized:"Geen toegang tot deze ranglijst."})[this._error] || "Controleer de verbinding met de server-app.")+'</p>':!stats?'<p>Importeer een officiële ranglijst om statistieken te bekijken.</p>':
      '<div class="metrics">'+metrics.map(([n,label])=>'<div><strong>'+esc(n)+'</strong><small>'+esc(label)+'</small></div>').join("")+'</div>'+((stats.ambiguous_current||stats.ambiguous_previous)?'<small>Niet eenduidig gekoppeld: '+esc(stats.ambiguous_current||0)+' in deze editie, '+esc(stats.ambiguous_previous||0)+' in de vorige. Niet meegeteld bij wijzigingen.</small>':"")+'<nav class="tabs" aria-label="Insights categorie">'+tabs.map(([key,label])=>'<button id="tab-'+key+'" aria-pressed="'+(this._tab===key)+'">'+label+'</button>').join("")+'</nav><div class="results">'+(content||'<p>Geen gegevens beschikbaar.</p>')+'</div>'+(pages>1?'<div class="pagination"><button id="prev" '+(this._page===0?'disabled':'')+'>‹ Vorige</button><small>Pagina '+(this._page+1)+' / '+pages+'</small><button id="next" '+(this._page===pages-1?'disabled':'')+'>Volgende ›</button></div>':'')}

    `;
    this.shadowRoot.getElementById("year").onchange = e=>this.load(Number(e.target.value));
    this.shadowRoot.getElementById("refresh").onclick = ()=>this.load(stats?.year);
    for(const [key] of tabs){const el=this.shadowRoot.getElementById("tab-"+key);if(el)el.onclick=()=>{this._tab=key;this._page=0;this.render();};}
    for(const [id,delta] of [["prev",-1],["next",1]]){const el=this.shadowRoot.getElementById(id);if(el)el.onclick=()=>{this._page+=delta;this.render();};}
  }
}
if (!customElements.get("top2000-insights")) customElements.define("top2000-insights", Top2000Insights);


  class InsightsCard extends HTMLElement {
    constructor(){super();this.attachShadow({mode:"open"});}
    static getStubConfig(){return {style:"top2000"};}
    static getConfigElement(){return createCardEditor(this);}
    static buildConfigForm(hass,config={}){return {computeLabel:configLabel,schema:[{name:"title",selector:{text:{}}},...instanceFields(hass,config)]};}
    getCardSize(){return 5;}
    setConfig(c){this.config=c;this.update();}
    set hass(h){this._hass=h;this.update();}
    update(){
      if(!this.config||!this._hass)return;
      const entity=idFor(this._hass,this.config,"nowplaying");
      if(!this.insights||this.entity!==entity||this.heading!==this.config.title){
        this.entity=entity;this.heading=this.config.title;
        this.shadowRoot.innerHTML='<style>ha-card{padding:16px;box-sizing:border-box;min-width:0}h3{margin:0 0 12px;font-size:16px}</style><ha-card><h3>'+esc(this.config.title||"Insights")+'</h3><div id="content">'+(!entity?"Kies een Top 2000-instantie.":"")+'</div></ha-card>';
        this.insights=entity?document.createElement("top2000-insights"):null;
        if(this.insights)this.shadowRoot.getElementById("content").appendChild(this.insights);
      }
      if(this.insights){this.insights.configure(this._hass,entity);this.insights.ensureLoaded();}
    }
  }
  if(!customElements.get("top2000-insights-card")){
    customElements.define("top2000-insights-card",InsightsCard);
    window.customCards.push({type:"top2000-insights-card",name:"Top 2000 – Insights",description:"Statistieken per editie.",preview:false});
  }

class Top2000Timeline extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({mode:"open"});
    this._seq=0;
    this._offset=0;
  }
  configure(hass, entity, year, count, open) {
    this._hass=hass;
    const changed=entity!==this._entity || year!==this._year;
    const updated=count!==this._count;
    this._entity=entity;this._year=year;this._count=count;
    if(changed){this._seq++;this._data=null;this._error=false;this._loading=false;this._offset=0;}
    // Keep an older page intact. The refresh button can return to the latest tracks.
    if(updated && this._offset===0){this._seq++;this._loading=false;this._data=null;this._error=false;}
    this.setOpen(open);
  }
  setOpen(open) {
    this._open=open;
    if(open && !this._data && !this._loading && !this._error) this.load();
  }
  async load(offset=this._offset){
    if(!this._entity){this._error=true;this.render();return;}
    const seq=++this._seq;
    this._loading=true;this._error=false;this.render();
    try {
      const result=await this._hass.callWS({type:"top2000/timeline",entity_id:this._entity,offset});
      if(seq!==this._seq)return;
      this._data=result;this._offset=result.offset;
    } catch {
      if(seq!==this._seq)return;
      this._error=true;
    }
    if(seq===this._seq){this._loading=false;this.render();}
  }
  render(){
    const esc=v=>String(v??"").replace(/[&<>"']/g,x=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[x]));
    const time=v=>v&&Number.isFinite(new Date(v).getTime())?new Date(v).toLocaleString("nl-NL",{timeZone:"Europe/Amsterdam",day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"}):"Tijd onbekend";
    const data=this._data;
    const rows=(data?.tracks||[]).map(t=>'<div class="track"><b>#'+esc(t.position)+'</b>'+(typeof t.cover_url==="string"&&t.cover_url.startsWith("https://")?'<img alt="" loading="lazy" referrerpolicy="no-referrer" src="'+esc(t.cover_url)+'">':'<span class="placeholder" aria-hidden="true">♪</span>')+'<span class="copy"><strong>'+esc(t.artist)+'</strong><small>'+esc(t.title)+'</small></span><small class="time">'+esc(time(t.observed_at))+'</small></div>').join("");
    this.shadowRoot.innerHTML='<style>:host{display:block;color:var(--top2000-timeline-text,var(--primary-text-color,#fff));font:inherit;margin-top:12px}small,p{color:var(--top2000-timeline-muted,var(--secondary-text-color,#b4cbd0))}p{margin:8px 0}.track{display:grid;grid-template-columns:60px 40px minmax(0,1fr) auto;align-items:center;gap:10px;padding:8px 0;border-bottom:1px solid #ffffff18}.track b{color:#ef626c}.copy{min-width:0;overflow-wrap:anywhere}.copy small{display:block}.track img,.placeholder{width:40px;height:40px;border-radius:6px;object-fit:cover}.placeholder{display:grid;place-items:center;background:#ffffff0a}.buttons{display:flex;gap:8px;flex-wrap:wrap;margin:12px 0}button{background:var(--top2000-timeline-button,var(--card-background-color,#14343e));color:inherit;border:1px solid #ffffff30;border-radius:8px;padding:8px 12px;font:inherit;cursor:pointer}button:disabled{opacity:.4;cursor:default}@media(max-width:430px){.track{grid-template-columns:52px 32px minmax(0,1fr);gap:6px}.track img,.placeholder{width:32px;height:32px}.time{grid-column:3}}</style>'+
      '<p>Alleen daadwerkelijk herkende live-nummers. Tijden zijn eerste waarnemingen, geen officiële uitzendtijden.</p>'+
      (this._loading?'<p role="status">Tijdlijn ophalen…</p>':this._error?'<p role="alert">Tijdlijn niet beschikbaar. Probeer opnieuw.</p>':!data?.count?'<p>Nog geen live-nummers geregistreerd. De testmodus vult deze tijdlijn niet.</p>':'<p><strong>'+esc(data.year)+' · '+esc(data.count)+' geregistreerd</strong> · '+esc(data.offset+1)+'–'+esc(Math.min(data.offset+data.page_size,data.count))+'</p>'+rows)+
      '<div class="buttons"><button id="refresh" '+(this._loading?'disabled':'')+'>Nieuwste / vernieuwen</button><button id="prev" '+(!data?.offset||this._loading?'disabled':'')+'>Vorige</button><button id="next" '+(!data||data.offset+data.page_size>=data.count||this._loading?'disabled':'')+'>Volgende</button></div>';
    this.shadowRoot.getElementById("refresh").onclick=()=>this.load(0);
    this.shadowRoot.getElementById("prev").onclick=()=>{if(data?.offset)this.load(Math.max(0,data.offset-data.page_size));};
    this.shadowRoot.getElementById("next").onclick=()=>{if(data&&data.offset+data.page_size<data.count)this.load(data.offset+data.page_size);};
  }
}
if(!customElements.get("top2000-timeline"))customElements.define("top2000-timeline",Top2000Timeline);

  class TimelineCard extends HTMLElement {
    constructor(){super();this.attachShadow({mode:"open"});}
    static getStubConfig(){return {style:"top2000"};}
    static getConfigElement(){return createCardEditor(this);}
    static buildConfigForm(hass,config={}){
      return {computeLabel:configLabel,schema:[{name:"title",selector:{text:{}}},{name:"style",selector:{select:{options:[{value:"top2000",label:"Top 2000"},{value:"theme",label:"Home Assistant"}]}}},...instanceFields(hass,config)]};
    }
    getCardSize(){return 8;}
    setConfig(c){this.config=c;this.update();}
    set hass(h){this._hass=h;this.update();}
    update(){
      if(!this.config||!this._hass)return;
      const entity=idFor(this._hass,this.config,"nowplaying");
      const style=this.config.style==="theme"?"theme":"top2000";
      if(!this.timeline||this.entity!==entity||this.heading!==this.config.title||this.styleMode!==style){
        this.entity=entity;this.heading=this.config.title;this.styleMode=style;
        this.shadowRoot.innerHTML='<style>ha-card{padding:16px;box-sizing:border-box;min-width:0}ha-card.brand{background:linear-gradient(145deg,#102c35,#071923 75%);color:#fff;--top2000-timeline-text:#fff;--top2000-timeline-muted:#b4cbd0;--top2000-timeline-button:#14343e}h3{margin:0;font-size:16px}</style><ha-card class="'+(style==="theme"?"":"brand")+'"><h3>'+esc(this.config.title||"Live tijdlijn")+'</h3><div id="content">'+(!entity?"Kies een Top 2000-instantie.":"")+'</div></ha-card>';
        this.timeline=entity?document.createElement("top2000-timeline"):null;
        if(this.timeline)this.shadowRoot.getElementById("content").appendChild(this.timeline);
      }
      const attrs=this._hass.states[entity]?.attributes||{};
      if(this.timeline)this.timeline.configure(this._hass,entity,attrs.timeline_year,attrs.timeline_count,true);
    }
  }
  if(!customElements.get("top2000-timeline-card")){
    customElements.define("top2000-timeline-card",TimelineCard);
    window.customCards.push({type:"top2000-timeline-card",name:"Top 2000 – Live tijdlijn",description:"Werkelijk herkende live-nummers met eerste waarneming.",preview:false});
  }


// The local observation summary is intentionally not a personal listening tracker.
class Top2000Wrapped extends HTMLElement {
  constructor(){super();this.attachShadow({mode:"open"});this.seq=0;this.view="overview";this.slide=0;this.artworkSession=0;this.artworkCache=new Map();}
  configure(hass,entity,year,count,phase,open){
    const changed=entity!==this.entity || year!==this.edition || hass.user?.id!==this._hass?.user?.id;
    const voteId=hass.states?idFor(hass,{nowplaying:entity},"votes"):undefined;
    const voteLists=hass.states?.[voteId]?.attributes?.lists;
    const voteSignature=JSON.stringify(Array.isArray(voteLists)?voteLists.map(v=>[v.label,(v.tracks||[]).map(x=>[x.artist,x.title,x.position])]):null);
    if(this.voteSignature&&this.voteSignature!=="null"&&voteSignature==="null"){
      this.exitFullscreen(false);this.artworkSession++;this.view="overview";this.presentationData=null;this.reset();
    }
    const updated=count!==this.count || phase!==this.phase || voteSignature!==this.voteSignature;
    this.voteSignature=voteSignature;
    this._hass=hass;this.entity=entity;this.edition=year;this.count=count;this.phase=phase;
    if(changed){this.year=year;this.selectedVote=0;this.exitFullscreen(false);this.artworkSession++;this.view="overview";this.presentationData=null;this.reset();this.render();}
    else if(updated&&this.year===year)this.reset();
    this.setOpen(open);
  }
  reset(){this.seq++;this.data=null;this.error=false;this.loading=false;}
  setOpen(open){
    this.open=open;
    if(!open&&this.fullscreenSurface)this.exitFullscreen();
    if(open&&this.view==="overview"&&!this.data&&!this.error&&!this.loading)this.load();
  }
  async load(){
    if(this.view!=="overview")return;
    if(!this.entity||!Number.isInteger(this.year)){this.render();return;}
    const seq=++this.seq;
    this.loading=true;this.error=false;this.render();
    try{
      const data=await this._hass.callWS({type:"top2000/wrapped",entity_id:this.entity,year:this.year});
      if(seq!==this.seq)return;
      if(data?.year!==this.year)throw Error("Invalid edition");
      this.data=data;
      this.selectedVote=Math.min(this.selectedVote||0,Math.max(0,(data.personal||[]).length-1));
    }catch{if(seq===this.seq)this.error=true;}
    if(seq===this.seq){this.loading=false;this.render();}
  }
  startPresentation(demo=false, mode="personal"){
    const year=this.year||2026;
    if(!demo&&!(mode==="personal"?this.data?.personal?.[this.selectedVote||0]:this.data?.chart))return;
    const track=(position,artist,title,change)=>({position,artist,title,change});
    const best=track(12,"Neon Horizon","Echoes of December",86);
    const rise=track(103,"The Paper Satellites","Lights on the Water",613);
    const fall=track(582,"Velvet Atlas","Midnight Train",-172);
    const newcomer=track(307,"June & the Stars","A Place to Stay",null);
    this.presentationData=demo?{
      year, personal:[{label:"Voorbeeld / Sample",total:35,matched:28,ambiguous:0,top100:6,best,rise,fall,
        top_artists:[{artist:"Neon Horizon",count:5},{artist:"Velvet Atlas",count:3}],
        decades:[{decade:1980,count:12},{decade:1990,count:7},{decade:2000,count:5},{decade:1970,count:4}],
        decade_known:28,newcomers:[newcomer],debuts:[newcomer],previous:{year:year-1,total:35,matched:24,ambiguous:0,top100:4}}],
      chart:{total:2000,artist_count:794,winner:track(1,"The Paper Satellites","Northern Lights",1),top_artists:[{artist:"Neon Horizon",count:29}],
        decades:[{decade:1980,count:471},{decade:1990,count:390}],unknown_release_year:5,new_entries:93,removed_entries:93,rises:rise,falls:fall}
    }:this.data;
    this.presentationVote=demo?0:(this.selectedVote||0);this.presentationMode=mode;
    this.artworkSession++;this.artworkCache.clear();
    this.seq++;this.loading=false;this.view=demo?"demo":"presentation";this.slide=0;
    this.render();this.shadowRoot.getElementById("wrapped-next")?.focus?.();
  }
  disconnectedCallback(){
    Promise.resolve().then(()=>{if(!this.isConnected){this.artworkSession++;this.exitFullscreen(false);}});
  }
  enterFullscreen(){
    if(this.fullscreenSurface||!this.presentationData)return;
    const surface=document.createElement("div");
    surface.style.cssText="position:fixed;inset:0;z-index:2147483647;background:#071923;overflow:auto;color:white;font:16px system-ui,sans-serif";
    surface.setAttribute("role","dialog");surface.setAttribute("aria-modal","true");surface.setAttribute("aria-label","Wrapped");
    this.fullscreenRoot=surface.attachShadow({mode:"open"});this.fullscreenSurface=surface;
    document.body.appendChild(surface);
    this.fullscreenChange=()=>{if(document.fullscreenElement===surface)this.nativeFullscreen=true;else if(this.nativeFullscreen)this.exitFullscreen();};
    this.fullscreenKey=e=>{if(e.key==="Escape"){e.preventDefault();this.exitFullscreen();}};
    document.addEventListener("fullscreenchange",this.fullscreenChange);
    document.addEventListener("keydown",this.fullscreenKey);
    this.render();
    this.fullscreenRoot.getElementById("wrapped-fullscreen")?.focus?.();
    try{surface.requestFullscreen?.()?.catch(()=>{});}catch{}
  }
  exitFullscreen(render=true){
    const surface=this.fullscreenSurface;if(!surface)return;
    this.fullscreenSurface=null;this.fullscreenRoot=null;this.nativeFullscreen=false;
    document.removeEventListener("fullscreenchange",this.fullscreenChange);
    document.removeEventListener("keydown",this.fullscreenKey);
    if(document.fullscreenElement===surface){try{document.exitFullscreen?.()?.catch(()=>{});}catch{}}
    surface.remove();
    if(render){this.render();this.shadowRoot.getElementById("wrapped-fullscreen")?.focus?.();}
  }
  loadArtwork(root){
    if(this.view!=="presentation"||!this.presentationData)return;
    const session=this.artworkSession,year=this.presentationData.year;
    const images=root.querySelectorAll?.("img[data-wrapped-rank]")||[];
    for(const image of images){
      const position=Number(image.dataset.wrappedRank);
      if(!Number.isInteger(position)||position<1||position>2000)continue;
      const apply=url=>{if(session!==this.artworkSession||!image.isConnected||!url)return;
        image.onerror=()=>{image.onerror=null;image.src="/top2000-artwork-fallback.png";};
        image.src=url;};
      if(this.artworkCache.has(position)){const cached=this.artworkCache.get(position);if(cached)cached.then(url=>{if(url)apply(url);});continue;}
      const lookup=async()=>{
        for(let attempt=0;attempt<3;attempt++){
          if(session!==this.artworkSession)return null;
          try{
            const r=await this._hass.callWS({type:"top2000/wrapped",entity_id:this.entity,year,position});
            if(r?.year===year&&r.position===position&&typeof r.cover_url==="string"&&r.cover_url.startsWith("https://"))return r.cover_url;
          }catch{return null;}
          if(attempt<2)await new Promise(resolve=>setTimeout(resolve,1500*(attempt+1)));
        }
        return null;
      };
      const pending=lookup();this.artworkCache.set(position,pending);
      pending.then(url=>{if(url)apply(url);else if(session===this.artworkSession)this.artworkCache.delete(position);});
    }
  }
  highlights(t){
    const d=this.presentationData,v=this.presentationMode==="personal"?d?.personal?.[this.presentationVote]:null,c=d?.chart;
    const result=[];
    const song=(label,x,delta="")=>{if(x)result.push([label,(delta?delta+" · ":"")+"#"+x.position+" · "+x.artist+" – "+x.title]);};
    const leading=(rows,key)=>{if(!rows?.length)return null;const top=rows.filter(x=>x.count===rows[0].count);return top.map(x=>key==="decade"?x.decade+"s":x.artist).join(" / ")+" · "+top[0].count;};
    if(v){
      song(t("Hoogste notering","Highest rank"),v.best);
      song(t("Grootste stijger","Biggest climber"),v.rise,v.rise?"↑ "+v.rise.change:"");
      song(t("Grootste daler","Biggest faller"),v.fall,v.fall?"↓ "+Math.abs(v.fall.change):"");
      if(v.top_artists?.length)result.push([t("Meest gekozen artiesten","Most-voted artists"),leading(v.top_artists,"artist")]);
      if(v.decades?.length)result.push([t("Favoriet decennium","Favourite decade"),leading(v.decades,"decade")]);
      if(v.newcomers!=null)result.push([t("Nieuw of terug","New or returning"),String(v.newcomers.length)]);
      if(v.debuts!=null)result.push([t("Debutanten","Debuts"),String(v.debuts.length)]);
      if(v.previous)result.push([String(v.previous.year),v.previous.matched+" / "+v.previous.total+" "+t("genoteerd","charted")]);
      if(v.ambiguous)result.push([t("Onzekere matches","Uncertain matches"),String(v.ambiguous)]);
    }else if(c){
      song(t("Nummer één","Number one"),c.winner);
      song(t("Grootste stijger","Biggest climber"),c.rises,c.rises?"↑ "+c.rises.change:"");
      song(t("Grootste daler","Biggest faller"),c.falls,c.falls?"↓ "+Math.abs(c.falls.change):"");
      if(c.top_artists?.length)result.push([t("Meeste noteringen","Most entries"),leading(c.top_artists,"artist")]);
      if(c.decades?.length)result.push([t("Grootste decennium","Largest decade"),leading([...c.decades].sort((a,b)=>b.count-a.count),"decade")]);
      if(c.new_entries!=null)result.push([t("Nieuw of terug","New or returning"),String(c.new_entries)]);
      if(c.removed_entries!=null)result.push([t("Verdwenen","Removed"),String(c.removed_entries)]);
    }
    return result;
  }
  // Export only the explicitly selected public-facing figures, not a list name,
  // entity ID, address, raw archive or account information. No external images.
  shareContent(t){
    const d=this.presentationData;
    if(!d)return null;
    const v=this.presentationMode==="personal"?d.personal?.[this.presentationVote]:null;
    const c=d.chart;
    const top=v?.best||(!v?c?.winner:null);
    return {heading:v?t("Mijn Top 2000","My Top 2000"):t("Top 2000 editie","Top 2000 edition"),year:d.year,
      demo:this.view==="demo",metrics:v?[[v.matched+" / "+v.total,t("Stemmen in de lijst","Votes in the chart")],[String(v.top100),t("In de top 100","In the top 100")]]:
        [[String(c?.total??0),t("Nummers","Tracks")],[String(c?.artist_count??0),t("Artiesten","Artists")]],
      track:top?{position:top.position,artist:top.artist,title:top.title}:null,highlights:this.highlights(t)};
  }
  downloadShare(t){
    const data=this.shareContent(t);if(!data)return;
    try{
      const canvas=document.createElement("canvas");canvas.width=1080;canvas.height=1920;
      const ctx=canvas.getContext("2d");if(!ctx)throw Error("Canvas");
      const gradient=ctx.createLinearGradient(0,0,1080,1920);gradient.addColorStop(0,"#102c35");gradient.addColorStop(1,"#071923");ctx.fillStyle=gradient;ctx.fillRect(0,0,1080,1920);
      ctx.fillStyle="#ce0921";ctx.fillRect(0,0,1080,24);
      const draw=(text,x,y,size,color="#fff",weight="600",maxWidth=900)=>{ctx.font=weight+" "+size+"px system-ui, sans-serif";ctx.fillStyle=color;let value=String(text);while(value.length>1&&ctx.measureText(value).width>maxWidth)value=value.slice(0,-2)+"…";ctx.fillText(value,x,y);};
      ctx.fillStyle="#a80d20";ctx.fillRect(0,0,1080,350);
      draw("TOP 2000  /  WRAPPED",80,105,34,"#fff","800");draw(data.heading,80,224,65);draw(data.year,80,310,68,"#fff","800");
      data.metrics.forEach(([value,label],i)=>{const y=390+i*225;ctx.fillStyle="#ffffff12";ctx.fillRect(64,y,952,190);draw(value,92,y+100,88,"#ff6876","800");draw(label,92,y+157,36,"#e0edf0");});
      if(data.track){draw("#"+data.track.position,80,1010,76,"#ff6876","800");draw(data.track.artist,80,1090,52);draw(data.track.title,80,1150,40,"#e0edf0");}
      data.highlights.slice(1,6).forEach(([label,value],i)=>{const y=1220+i*112;draw(label,80,y,28,"#b4cbd0");draw(value,80,y+46,35,"#fff","700");});
      draw(data.demo?t("DEMO · FICTIEVE GEGEVENS","DEMO · FICTIONAL DATA"):"Top 2000 · Quevinsta",80,1850,30,"#b4cbd0");
      const link=document.createElement("a");link.download="top2000-wrapped-"+data.year+(data.demo?"-demo":"")+".png";link.href=canvas.toDataURL("image/png");link.click();
    }catch{const status=(this.fullscreenRoot||this.shadowRoot).getElementById("wrapped-share-status");if(status)status.textContent=t("Download niet beschikbaar in deze browser.","Download unavailable in this browser.");}
  }
  closePresentation(){
    this.exitFullscreen(false);this.artworkSession++;this.artworkCache.clear();
    this.view="overview";this.presentationData=null;this.slide=0;
    this.render();if(this.open&&!this.data&&!this.error)this.load();
    this.shadowRoot.getElementById("wrapped-demo")?.focus?.();
  }
  renderPresentation(t){
    const d=this.presentationData, demo=this.view==="demo";
    const metric=(value,label)=>'<strong class="big">'+esc(value)+'</strong><p>'+esc(label)+'</p>';
    const v=this.presentationMode==="personal"?d.personal?.[this.presentationVote]:null,c=d.chart;
    const track=(x)=>x?'<div class="track-feature"><img alt="" referrerpolicy="no-referrer" src="/top2000-artwork-fallback.png" data-wrapped-rank="'+esc(x.position)+'"><div>'+metric("#"+x.position,x.artist)+'<p class="track">'+esc(x.title)+'</p></div></div>':"";
    const summary=()=>'<div class="summary-grid">'+this.highlights(t).map(([label,value])=>'<div class="summary-item"><small>'+esc(label)+'</small><strong>'+esc(value)+'</strong></div>').join("")+'</div>';
    const rows=(items)=>{const max=Math.max(1,...items.map(x=>Number(x.count)||0));return items.map(x=>'<div class="distribution"><div class="item"><span>'+esc(x.artist||x.decade+"s")+'</span><b>'+esc(x.count)+'</b></div><div class="bar" aria-hidden="true"><i style="width:'+Math.max(0,Math.min(100,(Number(x.count)||0)*100/max))+'%"></i></div></div>').join("");};
    const songs=(items)=>'<div class="song-list">'+items.slice(0,35).map(x=>'<div class="item"><span>'+esc(x.artist)+' – '+esc(x.title)+'</span><b>#'+esc(x.position)+'</b></div>').join("")+'</div>';
    const slides=[];
    if(v){
      slides.push([t("Jouw stemmen doen ertoe","Your votes matter"),metric(v.matched+" / "+v.total,t("van jouw stemmen in de Top 2000","of your votes in the Top 2000"))+
        (v.ambiguous?'<p>'+esc(v.ambiguous)+' '+t("onzekere matches zijn niet meegeteld.","uncertain matches were excluded.")+'</p>':"")]);
      slides.push([t("Zo dicht bij de top!","So close to the top!"),metric(v.top100,t("stemmen in de top 100","votes in the top 100"))]);
      if(v.best)slides.push([t("Jouw hoogst genoteerde keuze","Your highest-ranked choice"),track(v.best)]);
      if(v.top_artists?.length){const top=v.top_artists.filter(x=>x.count===v.top_artists[0].count);slides.push([t("Jouw favoriete artiesten","Your most-voted artists"),rows(top.slice(0,5))+(top.length>5?'<p>'+esc(top.length)+' '+t("artiesten delen de eerste plek.","artists share first place.")+'</p>':"")]);}
      if(v.decades?.length){const leading=v.decades.filter(x=>x.count===v.decades[0].count);slides.push([t("Jouw muzikale tijdperk","Your musical era"),metric(leading.map(x=>x.decade+"s").join(" / "),t("meest gekozen decennium van genoteerde stemmen","most voted decade among charted votes"))+rows(v.decades)+'<p>'+esc(v.decade_known)+' / '+esc(v.matched)+' '+t("genoteerde stemmen met bekend jaar","charted votes with known release year")+'</p>']);}
      if(v.rise)slides.push([t("Jouw grootste stijger","Your biggest climber"),metric("↑ "+v.rise.change,t("plaatsen gestegen","places up"))+track(v.rise)]);
      if(v.fall)slides.push([t("Jouw grootste daler","Your biggest faller"),metric("↓ "+Math.abs(v.fall.change),t("plaatsen gedaald","places down"))+track(v.fall)]);
      if(v.newcomers?.length)slides.push([t("Niet genoteerd in de vorige editie","Not in the previous edition"),metric(v.newcomers.length,t("stemmen terug of nieuw in de lijst","votes returning or new to the chart"))+songs(v.newcomers)]);
      if(v.debuts?.length)slides.push([t("Voor het eerst in de Top 2000","First time in the Top 2000"),metric(v.debuts.length,t("debutanten uit jouw stemlijst","debuts from your voting list"))+songs(v.debuts)]);
      if(v.previous)slides.push([t("Vergeleken met vorig jaar","Compared with last year"),metric(v.matched+" / "+v.total,d.year)+'<p>'+esc(v.previous.matched)+' / '+esc(v.previous.total)+' · '+esc(v.previous.year)+'</p><p>'+t("Vergelijking met de opgeslagen stemlijst met dezelfde naam.","Comparison with the saved voting list of the same name.")+'</p>']);
      slides.push([t("Jouw Top 2000 in één beeld","Your Top 2000 in one image"),metric(v.matched+" / "+v.total,t("stemmen genoteerd","votes charted"))+'<p>'+esc(v.top100)+' '+t("in de top 100","in the top 100")+'</p>'+summary()]);
    }else if(c){
      slides.push([t("De lijst in cijfers","The chart in numbers"),metric(c.total,t("nummers","tracks"))+'<p>'+esc(c.artist_count)+' '+t("unieke artiesten","unique artists")+'</p>']);
      if(c.winner)slides.push([t("De nummer één","The number one"),track(c.winner)]);
      if(c.top_artists?.length)slides.push([t("Artiesten met de meeste noteringen","Artists with the most entries"),rows(c.top_artists.slice(0,5))]);
      if(c.decades?.length)slides.push([t("De muziek door de decennia","Music through the decades"),rows([...c.decades].sort((a,b)=>b.count-a.count).slice(0,6))+(c.unknown_release_year?'<p>'+esc(c.unknown_release_year)+' '+t("onbekend jaar","unknown year")+'</p>':"")]);
      if(c.new_entries!=null)slides.push([t("Verschuivingen in de lijst","Changes in the chart"),metric(c.new_entries,t("niet in de vorige editie","not in the previous edition"))+'<p>'+esc(c.removed_entries)+' '+t("verdwenen","removed")+'</p>']);
      if(c.rises)slides.push([t("Grootste stijger","Biggest climber"),metric("↑ "+c.rises.change,t("plaatsen gestegen","places up"))+track(c.rises)]);
      if(c.falls)slides.push([t("Grootste daler","Biggest faller"),metric("↓ "+Math.abs(c.falls.change),t("plaatsen gedaald","places down"))+track(c.falls)]);
      slides.push([t("De editie in één beeld","The edition in one image"),metric(c.total,t("nummers","tracks"))+'<p>'+esc(c.artist_count)+' '+t("unieke artiesten","unique artists")+'</p>'+summary()]);
    }
    const current=slides[this.slide];
    const root=this.fullscreenRoot||this.shadowRoot;
    if(this.fullscreenRoot)this.shadowRoot.innerHTML='<p role="status">'+t("Wrapped wordt fullscreen weergegeven.","Wrapped is shown fullscreen.")+'</p>';
    root.innerHTML=`<style>
      :host{display:block;min-width:0;margin-top:12px;color:inherit;font:inherit}
      .story{box-sizing:border-box;min-width:0;padding:clamp(16px,4%,32px);border-radius:16px;background:radial-gradient(ellipse at 100% 0%,#26606b 0,transparent 58%),linear-gradient(145deg,#102c35,#071923 75%);color:#fff;border:1px solid #ffffff25;overflow-wrap:anywhere}
      .story[data-scene="1"]{background:radial-gradient(ellipse at 100% 0%,#9f172b 0,transparent 65%),linear-gradient(145deg,#301625,#101a27)}.story[data-scene="2"]{background:radial-gradient(ellipse at 0% 100%,#1d6773 0,transparent 65%),linear-gradient(145deg,#122631,#091722)}.story-head,.actions,.item,.day{display:flex;align-items:center;justify-content:space-between;gap:12px}.story-head,.actions{flex-wrap:wrap}.story-head strong{font-size:19px}.demo{display:block;background:#f9d76d;color:#292211;border-radius:8px;padding:8px 12px;margin:12px 0;font-weight:650;font-size:13px}.steps{display:flex;gap:5px;margin:18px 0}.steps i{height:4px;flex:1;background:#ffffff30;border-radius:4px}.steps i.done{background:#ff6574}
      .slide{min-height:220px;display:flex;flex-direction:column;justify-content:center;animation:wrapped-in .24s ease-out}.slide h2{margin:0 0 16px;font-size:clamp(19px,4vw,32px);line-height:1.2}.big{font-size:clamp(42px,8vw,76px);line-height:1;color:#ff6574;font-variant-numeric:tabular-nums}.slide p{margin:8px 0;color:#e0edf0;line-height:1.5}.track{font-weight:600;font-size:20px}.item,.day{padding:9px 0;border-bottom:1px solid #ffffff25}.song-list{max-height:320px;overflow:auto;scrollbar-width:thin}.distribution{margin-bottom:10px}.distribution .item{border:0;padding:4px 0}.distribution .bar{height:5px}.item b{text-align:right;flex-shrink:0}.item small{display:block;color:#b4cbd0}.bar{height:10px;flex:1;background:#ffffff16;border-radius:10px;overflow:hidden}.bar i{display:block;height:100%;background:#ff6574}.day b{min-width:32px;text-align:right}
      button{font:inherit;background:#183c46;color:#fff;border:1px solid #ffffff40;border-radius:9px;padding:9px 14px;cursor:pointer}button:disabled{opacity:.45;cursor:default}button:focus-visible{outline:2px solid #fff;outline-offset:3px}#wrapped-next{background:#be1020}.actions{margin-top:20px}.note{font-size:12px;color:#b4cbd0;line-height:1.5;margin:16px 0 0}
      .story-tools{display:flex;gap:8px;flex-wrap:wrap}.story{container-type:inline-size}.track-feature{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.4fr);gap:clamp(12px,4cqw,35px);align-items:center;margin:15px 0}.track-feature img{width:100%;max-width:320px;aspect-ratio:1;object-fit:cover;border-radius:14px;box-shadow:0 12px 30px #0005}.track-feature p{font-size:clamp(16px,3cqw,30px)}.track-feature .big{font-size:clamp(36px,8cqw,80px)}.summary-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,210px),1fr));gap:10px;margin-top:12px}.summary-item{background:#ffffff10;border:1px solid #ffffff20;border-radius:12px;padding:12px;min-width:0}.summary-item small{display:block;color:#b4cbd0;margin-bottom:7px}.summary-item strong{display:block;line-height:1.35}.story[data-scene="cover"]{background:radial-gradient(ellipse at 0% 40%,#a41b2d,transparent 65%),#0b202a}.story[data-scene="distribution"]{background:radial-gradient(ellipse at 100% 100%,#1d6773,transparent 65%),#102c35}.story[data-scene="summary"]{background:linear-gradient(145deg,#172e3b,#311a29)}button{min-height:44px}.story-head,.actions{gap:8px}.big{font-size:clamp(32px,9cqw,76px)}.story-tools button{min-width:0}
      ${this.fullscreenRoot?":host{min-height:100%;margin:0;display:grid;place-items:center;box-sizing:border-box;padding:clamp(8px,2vw,24px)}.story{width:100%;max-width:1150px;margin:auto;box-sizing:border-box}.slide{min-height:min(42vh,420px)}":""}
      @container(max-width:420px){.track-feature{grid-template-columns:1fr}.track-feature img{max-width:190px;margin:auto}.summary-grid{grid-template-columns:1fr}.story-tools{width:100%}.story-tools button{flex:1}.slide h2{font-size:22px}}
      @keyframes wrapped-in{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}@media(prefers-reduced-motion:reduce){.slide{animation:none}}
      </style><section class="story" data-scene="${current[1].includes("summary-grid")?"summary":current[1].includes("track-feature")?"cover":current[1].includes("distribution")?"distribution":this.slide%3}" aria-label="Wrapped"><div class="story-head"><strong>Wrapped ${esc(d.year)}</strong><div class="story-tools"><button id="wrapped-fullscreen">${this.fullscreenRoot?t("Fullscreen verlaten","Exit fullscreen"):t("Fullscreen","Fullscreen")}</button><button id="wrapped-close">${t("Terug naar overzicht","Back to overview")}</button></div></div>
      ${demo?'<div class="demo" role="status">'+t("DEMO · Fictieve gegevens, niet opgeslagen","DEMO · Fictional data, not saved")+'</div>':""}
      <div class="steps" aria-hidden="true">${slides.map((_,i)=>'<i class="'+(i<=this.slide?"done":"")+'"></i>').join("")}</div>
      <div class="slide" aria-live="polite"><h2>${esc(current[0])}</h2>${current[1]}</div>
      <div class="actions"><button id="wrapped-prev" ${this.slide===0?"disabled":""}>${t("Vorige","Previous")}</button><span>${this.slide+1} / ${slides.length}</span><button id="wrapped-next">${this.slide===slides.length-1?t("Afronden","Finish"):t("Volgende","Next")}</button></div>
      ${this.slide===slides.length-1?'<div class="actions"><button id="wrapped-share">'+t("Download Story (PNG)","Download Story (PNG)")+'</button><small id="wrapped-share-status" role="status">'+t("Zonder stemlijstnaam of accountgegevens.","Without voting-list name or account details.")+'</small></div>':""}
      <p class="note">${demo?t("Dit is alleen een voorbeeld van de presentatie.","This is only a presentation sample."):t("Gebaseerd op de officiële ranglijst en de gekozen stemlijst, niet op luistergedrag.","Based on the official chart and selected voting list, not listening behaviour.")}</p></section>`;
    const share=root.getElementById("wrapped-share");
    if(share)share.onclick=()=>this.downloadShare(t);
    root.getElementById("wrapped-fullscreen").onclick=()=>this.fullscreenSurface?this.exitFullscreen():this.enterFullscreen();
    root.getElementById("wrapped-close").onclick=()=>this.closePresentation();
    root.getElementById("wrapped-prev").onclick=()=>{if(this.slide>0){this.slide--;this.render();root.getElementById(this.slide?"wrapped-prev":"wrapped-next")?.focus?.();}};
    root.getElementById("wrapped-next").onclick=()=>{if(this.slide===slides.length-1)this.closePresentation();else{this.slide++;this.render();root.getElementById("wrapped-next")?.focus?.();}};
    this.loadArtwork(root);
  }
  render(){
    const en=String(this._hass?.language||"nl").startsWith("en"), t=(nl,enText)=>en?enText:nl;
    if(this.view!=="overview"&&this.presentationData){this.renderPresentation(t);return;}
    const d=this.data, counts=d?.days||[], max=Math.max(1,...counts.map(x=>Number(x.count)||0));
    const years=[...new Set([this.edition,...(d?.years||[]),this.year])].filter(y=>Number.isInteger(y)&&y>=1999&&y<=2100).sort((a,b)=>b-a);
    const metric=(label,value)=>'<div class="metric"><strong>'+esc(value)+'</strong><span>'+esc(label)+'</span></div>';
    const pct=Math.max(0,Math.min(100,Number(d?.coverage)||0));
    const barRows=counts.map(day=>'<div class="day"><span>'+esc(day.date?.slice(-2))+'</span><div class="bar"><i style="width:'+Math.max(0,Math.min(100,100*(Number(day.count)||0)/max))+'%"></i></div><b>'+esc(day.count)+'</b></div>').join("");
    const artistRows=(d?.top_artists||[]).map(a=>'<div class="line"><span>'+esc(a.artist)+'</span><b>'+esc(a.count)+'</b></div>').join("");
    const voteRows=(d?.votes||[]).map(v=>'<div class="line"><span>'+esc(v.label)+'</span><b>'+esc(v.observed)+' / '+esc(v.matched)+' '+t("herkend","observed")+'<small>'+esc(v.total)+' '+t("stemmen","votes")+'</small></b></div>').join("");
    const v=d?.personal?.[this.selectedVote||0],chart=d?.chart;
    const personal=v?'<div class="block"><label>'+t("Stemlijst","Voting list")+' <select id="wrapped-list">'+d.personal.map((item,i)=>'<option value="'+i+'" '+(i===(this.selectedVote||0)?'selected':'')+'>'+esc(item.label)+'</option>').join("")+'</select></label><div class="metrics">'+metric(t("Stemmen genoteerd","Votes charted"),v.matched+" / "+v.total)+metric(t("Top 100","Top 100"),v.top100)+(v.best?metric(t("Hoogste notering","Highest rank"),"#"+v.best.position):"")+'</div><button id="wrapped-present">'+t("Bekijk mijn Wrapped","View my Wrapped")+'</button></div>':
      '<div class="block"><h3>'+t("Mijn Wrapped","My Wrapped")+'</h3><p>'+t("Geen stemlijstresultaten beschikbaar. Importeer een stemlijst in de app, controleer de ranglijst en je toegangsrechten.","No voting-list results available. Import a list in the app, check the chart and your access permissions.")+'</p></div>';
    const general=chart?'<div class="block"><h3>'+t("De editie in beeld","Edition recap")+'</h3><div class="metrics">'+metric(t("Nummers","Tracks"),chart.total)+metric(t("Artiesten","Artists"),chart.artist_count)+'</div><button id="wrapped-general">'+t("Bekijk editieoverzicht","View edition recap")+'</button></div>':"";
    const status=d?.status==="finished"?t("Editie afgelopen","Edition finished"):d?.status==="live"?t("Live overzicht","Live overview"):t("Start 25 december","Starts 25 December");
    this.shadowRoot.innerHTML='<style>:host{display:block;color:inherit;margin-top:12px;min-width:0;font:inherit}.hero{background:linear-gradient(115deg,#9e151e,#cf0719 50%,#143b47);padding:clamp(16px,3vw,30px);border-radius:14px;color:#fff}.hero h2{margin:4px 0;font-size:clamp(26px,4vw,48px);line-height:1}.hero p{margin:8px 0 0}.tools{display:flex;align-items:center;gap:12px;justify-content:space-between;margin:12px 0;flex-wrap:wrap}select,button{font:inherit;color:#fff;background:#14343e;border:1px solid #ffffff35;border-radius:8px;padding:8px 12px;width:auto;margin:0}select{max-width:100%}select option{background:#14343e;color:#fff}button{cursor:pointer}button:disabled{opacity:.5}.metrics,.sections{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,125px),1fr));gap:10px;margin:12px 0}.metric,.block{min-width:0;background:#ffffff09;border:1px solid #ffffff12;border-radius:12px;padding:14px;overflow-wrap:anywhere}.metric strong{display:block;font-size:clamp(22px,3vw,34px);color:#ff6876}.metric span,small,p.note{color:var(--top2000-wrapped-muted,#b4cbd0);font-size:13px}.coverage,.bar{height:8px;background:#ffffff16;border-radius:8px;overflow:hidden}.coverage i,.bar i{display:block;height:100%;background:#ff455d;border-radius:8px}.sections{grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr))}.block h3{margin:0 0 10px;font-size:16px}.line,.day{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:8px 0;border-bottom:1px solid #ffffff12}.line b{text-align:right;flex-shrink:0}.line small{display:block}.day .bar{flex:1}.day b{min-width:28px;text-align:right}.best{margin:12px 0}.best strong{color:#ff6876}.note{line-height:1.55}@media(max-width:580px){.metrics{grid-template-columns:repeat(2,minmax(0,1fr))}.sections{grid-template-columns:1fr}.metric,.block{padding:10px}}</style>'+
      '<div class="hero"><small style="color:#fff">'+esc(status)+'</small><h2>Wrapped '+esc(this.year||"")+'</h2><p>'+t("Jouw stemlijst, jouw Top 2000","Your voting list, your Top 2000")+'</p></div>'+
      '<div class="tools"><label>'+t("Editie","Edition")+' <select id="wrapped-year">'+years.map(y=>'<option value="'+y+'" '+(y===this.year?'selected':'')+'>'+y+'</option>').join("")+'</select></label><button id="wrapped-refresh" '+(this.loading?'disabled':'')+'>'+t("Vernieuwen","Refresh")+'</button></div>'+
      (this.loading?'<p role="status">'+t("Overzicht ophalen…","Loading summary…")+'</p>':this.error?'<p role="alert">'+t("Wrapped niet beschikbaar. Probeer opnieuw.","Wrapped unavailable. Try again.")+'</p>':personal+general)+
      '<details class="block"><summary>'+t("Technische live-registratie","Technical live observations")+'</summary>'+
      (!d?.observed_count?'<p>'+t("Nog geen live-nummers geregistreerd voor deze editie. De testmodus telt niet mee.","No live tracks recorded for this edition. Test mode does not count.")+'</p>':
      '<div class="metrics">'+metric(t("Herkende nummers","Observed tracks"),d.observed_count)+metric(t("Ranglijst vastgelegd","Chart coverage"),pct+"%")+metric(t("Unieke artiesten","Unique artists"),d.unique_artists)+'</div><div class="coverage" role="progressbar" aria-label="'+t("Ranglijst vastgelegd","Chart coverage")+'" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+pct+'"><i style="width:'+pct+'%"></i></div>'+
      (d.best_track?'<div class="block best"><h3>'+t("Hoogst genoteerde herkenning","Highest ranked observation")+'</h3><strong>#'+esc(d.best_track.position)+'</strong> · '+esc(d.best_track.artist)+' – '+esc(d.best_track.title)+'</div>':"")+
      '<div class="sections"><div class="block"><h3>'+t("Meest herkende artiesten","Most observed artists")+'</h3>'+artistRows+'</div><div class="block"><h3>'+t("Herkend per dag · december","Observed per day · December")+'</h3>'+barRows+'<small>'+esc(d.timestamped_count)+' '+t("nummers met geregistreerde tijd","tracks with recorded time")+'</small></div></div>'+
      (voteRows?'<div class="block"><h3>'+t("Mijn stemlijsten · huidige stand","My voting lists · current snapshot")+'</h3>'+voteRows+'</div>':""))+
      '</details><div class="tools"><button id="wrapped-demo">'+t("Bekijk demo","View demo")+'</button><button id="wrapped-demo-general">'+t("Demo editieoverzicht","Edition demo")+'</button></div>'+
      '<p class="note">'+t("De persoonlijke en algemene overzichten gebruiken de officiële ranglijst. Live-registratie is afzonderlijk en meet geen persoonlijke luistertijd.","Personal and edition recaps use the official chart. Live observations are separate and do not measure personal listening time.")+'</p>';
    this.shadowRoot.getElementById("wrapped-year").onchange=e=>{this.year=Number(e.target.value);this.selectedVote=0;this.reset();this.load();};
    this.shadowRoot.getElementById("wrapped-refresh").onclick=()=>this.load();
    const present=this.shadowRoot.getElementById("wrapped-present");
    if(present)present.onclick=()=>this.startPresentation();
    const generalButton=this.shadowRoot.getElementById("wrapped-general");
    if(generalButton)generalButton.onclick=()=>this.startPresentation(false,"general");
    const select=this.shadowRoot.getElementById("wrapped-list");
    if(select)select.onchange=e=>{this.selectedVote=Number(e.target.value);this.render();this.shadowRoot.getElementById("wrapped-list")?.focus?.();};
    this.shadowRoot.getElementById("wrapped-demo").onclick=()=>this.startPresentation(true);
    this.shadowRoot.getElementById("wrapped-demo-general").onclick=()=>this.startPresentation(true,"general");
  }
}
if(!customElements.get("top2000-wrapped"))customElements.define("top2000-wrapped",Top2000Wrapped);

class WrappedCard extends HTMLElement {
  constructor(){super();this.attachShadow({mode:"open"});}
  static getStubConfig(){return {style:"top2000"};}
  static getConfigElement(){return createCardEditor(this);}
  static buildConfigForm(hass,config={}){
    return {computeLabel:configLabel,schema:[{name:"title",selector:{text:{}}},{name:"style",selector:{select:{options:[{value:"top2000",label:"Top 2000"},{value:"theme",label:"Home Assistant"}]}}},...instanceFields(hass,config)]};
  }
  getCardSize(){return 7;}
  setConfig(c){this.config=c;this.update();}
  set hass(h){this._hass=h;this.update();}
  update(){
    if(!this.config||!this._hass)return;
    const entity=idFor(this._hass,this.config,"nowplaying"), style=this.config.style==="theme"?"theme":"top2000";
    let shield=false;
    try{shield=localStorage.getItem("top2000.spoiler.v1."+(this._hass.user?.id||"default"))==="true";}catch{}
    const en=String(this._hass.language||"nl").startsWith("en");
    const signature=JSON.stringify([entity,style,this.config.title,shield,en]);
    if(this.signature!==signature){
      this.signature=signature;
      if(this.wrapped){this.wrapped.reset();this.wrapped.presentationData=null;this.wrapped.setOpen(false);}
      this.shadowRoot.innerHTML='<style>ha-card{padding:16px;box-sizing:border-box;min-width:0}ha-card.brand{background:linear-gradient(145deg,#102c35,#071923 75%);color:#fff}ha-card:not(.brand){--top2000-wrapped-muted:var(--secondary-text-color);}</style><ha-card class="'+(style==="theme"?"":"brand")+'">'+(this.config.title?'<h3>'+esc(this.config.title)+'</h3>':"")+'<div id="content">'+(shield?(en?"Wrapped is hidden in spoiler-free mode.":"Wrapped is verborgen in spoilervrije modus."):!entity?(en?"Choose a Top 2000 instance.":"Kies een Top 2000-instantie."):"")+'</div></ha-card>';
      this.wrapped=entity&&!shield?document.createElement("top2000-wrapped"):null;
      if(this.wrapped)this.shadowRoot.getElementById("content").appendChild(this.wrapped);
    }
    const a=this._hass.states[entity]?.attributes||{};
    const countdown=this._hass.states[idFor(this._hass,{...this.config,nowplaying:entity},"countdown")]?.attributes||{};
    if(this.wrapped)this.wrapped.configure(this._hass,entity,a.year??countdown.year??a.timeline_year??a.list_year,a.timeline_count,a.phase??countdown.phase,true);
  }
}
if(!customElements.get("top2000-wrapped-card")){
  customElements.define("top2000-wrapped-card",WrappedCard);
  window.customCards.push({type:"top2000-wrapped-card",name:"Top 2000 – Wrapped",description:"Persoonlijk stemlijstoverzicht, editieoverzicht en deelkaart.",preview:false});
}

})();
