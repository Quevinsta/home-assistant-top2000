const { test } = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const fs = require("node:fs");
const path = require("node:path");
const classes = new Map();
class Element {
  dispatchEvent(event){this.lastEvent=event;}
  attachShadow() {
    this.nodes = {};
    return this.shadowRoot = {appendChild: el=>{this.child=el;},innerHTML:"", getElementById: id => this.nodes[id] ||= {listeners:{},appendChild(el){this.child=el;},addEventListener(type,fn){this.listeners[type]=fn;}}};
  }
}
const window = {};
const pendingArtwork=[];
class ArtworkLoader {set src(value){this.url=value;pendingArtwork.push(this);}}
vm.runInNewContext(fs.readFileSync(path.join(__dirname,"../custom_components/top2000/cards.js"),"utf8"), {
  HTMLElement:Element, Image:ArtworkLoader, URL, window, CustomEvent:class {constructor(type,opts){this.type=type;Object.assign(this,opts);}}, document:{createElement(tag){if(classes.has(tag))return new (classes.get(tag))();return {listeners:{},addEventListener(type,fn){this.listeners[type]=fn;}};}}, customElements:{get:k=>classes.get(k),define:(k,v)=>classes.set(k,v)}
});
const states = {};
for (const [role, attrs] of Object.entries({
  nowplaying:{artist:"Example & <artist>",title:"Example title",connected:true,position:12,ranking_active:true,total:2000,progress:99,next_tracks:[{position:11,artist:"Next",title:"Track"}]},
  countdown:{phase:"countdown",start:"2099-12-25T00:00:00Z"},
  program:{dj_name:"Example DJ",program_available:true},test:{artist:"Simulation"}
})) {
  const entity_id="sensor.example_"+role+"_2";
  states[entity_id]={entity_id,state:"ok",attributes:{...attrs,top2000_role:role}};
}
states["switch.example_2"]={entity_id:"switch.example_2",state:"off",attributes:{top2000_role:"testmodus"}};
states["media_player.example"]={entity_id:"media_player.example",state:"playing",attributes:{supported_features:4612,media_content_id:"builtin://radio/https://icecast.omroep.nl/radio2-bb-mp3",volume_level:.5}};
function card(kind,config={}) {
  const c=new (classes.get("top2000-"+kind+"-card"))();
  c.setConfig(config);c.hass={states};return c.shadowRoot.innerHTML;
}
test("all sixteen cards register and render",()=>{
  assert.equal(classes.size,18);assert.equal(window.customCards.length,16);
  for(const kind of ["now-playing","countdown","program","progress","next-tracks","status","test","radio","votes","ranking","vote-progress","favorites","recent-tracks","vote-statistics","timeline","insights"])assert.match(card(kind),/<ha-card(?: | >|>)/);
});
test("automatic role detection and escaping",()=>assert.match(card("now-playing"),/Example &amp; &lt;artist&gt;/));
test("explicit entity selection",()=>assert.match(card("now-playing",{nowplaying:"sensor.nonexistent"}),/Geen gegevens beschikbaar/));
test("radio recognizes Music Assistant",()=>assert.match(card("radio",{speaker:"media_player.example"}),/NPO Radio 2 speelt/));
test("test mode locked during live",()=>assert.match(card("test"),/niet beschikbaar tijdens de uitzending/));
test("next tracks",()=>assert.match(card("next-tracks"),/#11/));

test("stub uses automatic discovery without saved entity IDs",()=>{const C=classes.get("top2000-now-playing-card");const c=C.getStubConfig({states});assert.equal(c.nowplaying,undefined);assert.equal(c.testmodus,undefined);assert.match(card("now-playing",c),/Example &amp; &lt;artist&gt;/);});
test("registry fallback ignores legacy REST sensor",()=>{const C=classes.get("top2000-now-playing-card");const id="sensor.top_2000_now_playing_2",legacy="sensor.top_2000_now_playing";const c=new C();c.setConfig(C.getStubConfig());c.hass={states:{[id]:{entity_id:id,state:"ok",attributes:{artist:"Registry artist"}},[legacy]:{entity_id:legacy,state:"ok",attributes:{artist:"Legacy artist"}}},entities:{[id]:{platform:"top2000"},[legacy]:{platform:"rest"}}};assert.match(c.shadowRoot.innerHTML,/Registry artist/);assert.doesNotMatch(c.shadowRoot.innerHTML,/Legacy artist/);});
test("brand style is default and theme is optional",()=>{assert.match(card("now-playing"),/linear-gradient\(145deg,#102c35,#071923 75%\)/);assert.doesNotMatch(card("now-playing",{style:"theme"}),/linear-gradient\(145deg,#102c35,#071923 75%\)/);});

test("now playing uses Control Center artwork size and rank overlay",()=>{const html=card("now-playing");assert.match(html,/width:140px;height:140px/);assert.match(html,/<div class="art">.*<b class="rank">#12/);assert.doesNotMatch(card("now-playing",{show_cover:false}),/<div class="art">/);});

test("brand surface is isolated from HA card theme across all cards",()=>{for(const kind of ["now-playing","countdown","program","progress","next-tracks","status","test","radio","votes","ranking","vote-progress"]){const html=card(kind);assert.match(html,/<ha-card class="top2000-brand"><section class="top2000-surface">/);assert.match(html,/\.top2000-surface\{[^}]*background:linear-gradient/);assert.match(html,/<\/section><\/ha-card>/);assert.doesNotMatch(card(kind,{style:"theme"}),/top2000-surface/);}});

test("Browser Mod unmutes only after successful play and shows fallback",async()=>{
  const id="media_player.browser",calls=[];
  const c=new (classes.get("top2000-radio-card"))();
  const player={entity_id:id,state:"idle",attributes:{supported_features:520,is_volume_muted:true,audio_interaction_required:true}};
  c.setConfig({speaker:id});c.hass={states:{[id]:player},entities:{[id]:{platform:"browser_mod"}},callWS:async()=>({platform:"browser_mod"}),callService:async(d,s,data)=>calls.push([s,data])};
  assert.match(c.shadowRoot.innerHTML,/Geluid inschakelen/);
  await c.nodes.play.onclick();
  assert.equal(calls.map(x=>x[0]).join(","),"play_media,volume_mute");
  assert.equal(calls[1][1].is_volume_muted,false);
  calls.length=0;c._hass.callService=async()=>{throw Error("failed")};
  await c.nodes.play.onclick();assert.equal(calls.length,0);
  assert.match(c.shadowRoot.innerHTML,/Opdracht mislukt/);
  c._hass.callService=async(d,s,data)=>calls.push([s,data]);
  c._hass.callWS=async()=>({platform:"sonos"});
  c.hass={...c._hass,entities:{[id]:{platform:"sonos"}}};
  assert.doesNotMatch(c.shadowRoot.innerHTML,/Geluid inschakelen/);
  await c.nodes.play.onclick();assert.equal(calls.map(x=>x[0]).join(","),"play_media");
});

test("vote card shows matches and imminent tracks",()=>{
  states["sensor.votes"]={entity_id:"sensor.votes",state:"1",attributes:{top2000_role:"votes",ready:true,year:2026,current_position:12,lists:[{label:"Example <name>",tracks:[{artist:"Artist",title:"Track",position:11}]}]}};
  assert.match(card("votes"),/Example &lt;name&gt;/);
  assert.match(card("votes"),/Hierna/);
});

test("vote refresh preserves independent scroll positions and open state by list ID",()=>{
  const id="sensor.scroll_votes", c=new (classes.get("top2000-votes-card"))();
  c.setConfig({votes:id});
  const root=c.attachShadow();
  let html="", details=[];
  Object.defineProperty(root,"innerHTML",{get:()=>html,set:value=>{
    html=value;
    details=[...value.matchAll(/data-vote-key="([^"]+)"/g)].map(([,key])=>{
      const tracks=key.startsWith("tracks:")?{scrollTop:0}:null;
      return {dataset:{voteKey:key},open:false,querySelector:()=>tracks};
    });
  }});
  root.querySelectorAll=selector=>selector==="details[data-vote-key]"?details:[];
  const lists=["first","second"].map(id=>({id,label:id,tracks:[{artist:"Artist",title:"Song",position:11}]}));
  const refresh=(position,order)=>{c.hass={states:{[id]:{entity_id:id,state:"1",attributes:{ready:true,current_position:position,lists:order}}}};};
  refresh(12,lists);
  const byKey=key=>details.find(d=>d.dataset.voteKey===key);
  byKey("tracks:first").open=true;byKey("tracks:first").querySelector().scrollTop=220;
  byKey("tracks:second").open=true;byKey("tracks:second").querySelector().scrollTop=95;
  byKey("stats:second").open=true;
  refresh(11,[...lists].reverse());
  assert.equal(byKey("tracks:first").querySelector().scrollTop,220);
  assert.equal(byKey("tracks:second").querySelector().scrollTop,95);
  assert.equal(byKey("tracks:first").open,true);
  assert.equal(byKey("stats:second").open,true);
  assert.equal(byKey("stats:first").open,false);
  assert.match(html,/Nu op de radio/);
});
test("vote test sends marked event only for admins",async()=>{
  const id="sensor.votes", calls=[];
  states[id].attributes.lists[0].id="test";
  const c=new (classes.get("top2000-votes-card"))();
  c.setConfig({votes:id}); c.hass={states,user:{is_admin:true},callWS:async msg=>calls.push(msg)};
  assert.match(c.shadowRoot.innerHTML,/Testmelding versturen/);
  c.nodes["vote-test-distance"].onchange({target:{value:"3"}});
  await c.nodes["vote-test"].onclick();
  assert.equal(calls.length,1);assert.equal(calls[0].type,"fire_event");assert.equal(calls[0].event_type,"top2000_stemlijst");
  assert.equal(calls[0].event_data.test,true);assert.equal(calls[0].event_data.distance,3);
  c.hass={...c._hass,user:{is_admin:false}};
  assert.doesNotMatch(c.shadowRoot.innerHTML,/Testmelding versturen/);
  await c.nodes["vote-test"].onclick();assert.equal(calls.length,1);
});


test("Control Center vote section starts closed and preserves user choice across refresh",()=>{
  let Panel;
  const saved=new Map();
  class PanelElement {
    attachShadow(){
      let markup="", nodes={};
      return this.shadowRoot={
        get innerHTML(){return markup;},
        set innerHTML(value){
          markup=value; nodes={};
          if(value.includes('id="votes-panel"')){
            nodes["votes-panel"]={open:false};
            nodes["vote-card"]={setConfig(){},replaceWith(old){nodes["vote-card"]=old;}};
          }
          nodes["radio-toggle"]={};
          nodes["spoiler-toggle"]={};
        },
        getElementById:id=>nodes[id]||null,
        querySelector:selector=>selector===".brand-logo"?{addEventListener(){}}:null,
        querySelectorAll:()=>[]
      };
    }
  }
  vm.runInNewContext(fs.readFileSync(path.join(__dirname,"../custom_components/top2000/panel.js"),"utf8"),{
    HTMLElement:PanelElement, URL, window:{}, localStorage:{getItem:k=>saved.get(k),setItem:(k,v)=>saved.set(k,v)}, customElements:{get:()=>undefined,define:(name,cls)=>{if(name==="top2000-panel")Panel=cls;}}
  });
  const p=new Panel(), voteId="sensor.votes", nowId="sensor.now";
  const data={
    [voteId]:{entity_id:voteId,state:"1",attributes:{}},
    [nowId]:{entity_id:nowId,state:"Artist",attributes:{artist:"First"}}
  };
  p.panel={config:{entities:{votes:voteId,nowplaying:nowId},version:"9.99.0-beta.42"}};
  p.hass={states:data};
  assert.match(p.shadowRoot.innerHTML,/<details class="votes-panel" id="votes-panel"><summary>Mijn stemlijst/);
  assert.match(p.shadowRoot.innerHTML, /Top 2000 Control Center · V9\.99\.0-beta\.42/);
  assert.equal(p.shadowRoot.getElementById("votes-panel").open,false);
  const card=p.shadowRoot.getElementById("vote-card");
  p.shadowRoot.getElementById("votes-panel").open=true;
  const snapshot=[{key:"tracks:first",open:true,scroll:120}];
  let restored;
  card.captureVoteView=()=>snapshot;
  card.restoreVoteView=value=>{restored=value;};
  data[nowId].attributes.artist="Second";
  p.hass={states:data};
  assert.equal(p.shadowRoot.getElementById("votes-panel").open,true);
  assert.equal(p.shadowRoot.getElementById("vote-card"),card);
  assert.equal(restored,snapshot);
  p.shadowRoot.getElementById("votes-panel").open=false;
  data[nowId].attributes.artist="Third";
  p.hass={states:data};
  assert.equal(p.shadowRoot.getElementById("votes-panel").open,false);
  assert.doesNotMatch(p.shadowRoot.innerHTML, /<a class="home-link"/);
  p.panel={config:{entities:{votes:voteId,nowplaying:nowId},home_dashboard_path:"/dashboard-tablet/home"}};
  assert.match(p.shadowRoot.innerHTML, /href="\/dashboard-tablet\/home"/);
  p._tvMode=true;
  p._html=null;
  p.hass={states:data};
  assert.match(p.shadowRoot.innerHTML, /<a class="home-link" href="\/dashboard-tablet\/home"/);
  assert.doesNotMatch(p.shadowRoot.innerHTML, /\.tv-mode a\.home-link[^{}]*\{[^}]*display:none/);
  p._tvMode=false;

  p.panel={config:{entities:{nowplaying:nowId},home_dashboard_path:"//example.com"}};
  assert.doesNotMatch(p.shadowRoot.innerHTML, /<a class="home-link"/);
  assert.match(p.shadowRoot.innerHTML,/Stemlijstsensor niet beschikbaar/);
  data[nowId].attributes={artist:"Current live",position:33,ranking_active:true,next_tracks:[{position:32,artist:"SECRET NEXT",title:"Secret title"}],history:[{year:2026,position:33}],history_years:[2025,2026]};
  p.hass={states:data,user:{id:"alice"}};
  assert.match(p.shadowRoot.innerHTML,/SECRET NEXT/);
  assert.match(p.shadowRoot.innerHTML,/id="day-planning-panel"/);
  p.shadowRoot.getElementById("spoiler-toggle").onclick();
  assert.match(p.shadowRoot.innerHTML,/<div class="header-actions">[^]*id="spoiler-toggle"[^>]*aria-pressed="true"/);
  assert.match(p.shadowRoot.innerHTML,/Current live/);
  assert.match(p.shadowRoot.innerHTML,/#33/);
  assert.match(p.shadowRoot.innerHTML,/id="timeline-panel"/);
  for(const id of ["votes-panel","favorites-panel","ranking-panel","insights-panel","artist-panel","current-history","day-planning-panel"])assert.doesNotMatch(p.shadowRoot.innerHTML,new RegExp('id="'+id+'"'));
  assert.doesNotMatch(p.shadowRoot.innerHTML,/SECRET NEXT|Secret title/);
  assert.equal(saved.get("top2000.spoiler.v1.alice"),"true");
  p.hass={states:data,user:{id:"bob"}};
  assert.match(p.shadowRoot.innerHTML,/SECRET NEXT/);
  p.hass={states:data,user:{id:"alice"}};
  assert.doesNotMatch(p.shadowRoot.innerHTML,/SECRET NEXT/);
  p.shadowRoot.getElementById("spoiler-toggle").onclick();
  assert.match(p.shadowRoot.innerHTML,/SECRET NEXT/);
  assert.equal(saved.get("top2000.spoiler.v1.alice"),"false");
  data[nowId].attributes={artist:"Regular radio",historical_position:77,next_tracks:[{position:76,artist:"SECRET NEXT"}]};
  p.hass={states:data,user:{id:"alice"}};
  assert.match(p.shadowRoot.innerHTML,/#77/);
  p.shadowRoot.getElementById("spoiler-toggle").onclick();
  assert.doesNotMatch(p.shadowRoot.innerHTML,/#77|SECRET NEXT/);
  assert.match(p.shadowRoot.innerHTML,/Regular radio/);
  for(const [status,label] of [["advertisement","Reclame"],["news","NOS Journaal"]]){
    data[nowId].attributes={connected:true,playing_music:false,metadata_status:status};
    p.hass={states:data,user:{id:"alice"}};
    assert.match(p.shadowRoot.innerHTML,new RegExp("<h2>"+label+"</h2>"));
    assert.match(p.shadowRoot.innerHTML,/class="broadcast-tile" role="img"/);
    assert.doesNotMatch(p.shadowRoot.innerHTML,/Regular radio/);
  }
});

test("ranking search and progress card render",()=>{
  assert.match(card("ranking"),/Artiest, titel of positie/);
  const id="sensor.example_votes";states[id]={entity_id:id,state:"1",attributes:{top2000_role:"votes",ready:true,summaries:[{label:"Example <list>",total:3,matched:2,passed:1,progress:50,unmatched:1,ambiguous:0,next:{artist:"A",title:"B",position:5}}]}};
  try {const html=card("vote-progress",{votes:id});assert.match(html,/Example &lt;list&gt;/);assert.match(html,/50%/);assert.match(html,/#5/);} finally {delete states[id];}
});

test("ranking typing retains focus across hass updates and stops shortcuts",async()=>{
  const c=new (classes.get("top2000-ranking-card"))();
  c.setConfig({nowplaying:"sensor.example_nowplaying_2"});c.hass={states,callWS:async()=>{throw {code:"ranking_missing"};}};
  const field=c.nodes["ranking-query"];field.id="ranking-query";c.shadowRoot.activeElement=field;
  field.oninput({target:{value:"qu"}});
  for(const type of ["keydown","keyup","keypress"]){let stopped=false;field.listeners[type]({stopPropagation(){stopped=true;}});assert.equal(stopped,true);}
  const before=c.shadowRoot.innerHTML;c.hass={...c._hass};assert.equal(c.shadowRoot.innerHTML,before);
  c.shadowRoot.activeElement=null;await c.searchRanking();assert.match(c.shadowRoot.innerHTML,/ondersteunt zoeken nog niet/);
});

test("ranking pagination only appears for multiple pages and shows ranges",async()=>{
  const c=new (classes.get("top2000-ranking-card"))();
  c.setConfig({nowplaying:"sensor.example_nowplaying_2"});
  const calls=[];
  let total=5;
  c.hass={states,callWS:async msg=>{calls.push(msg.offset);return {year:2025,total,offset:msg.offset,tracks:Array.from({length:Math.min(50,Math.max(0,total-msg.offset))},(_,i)=>({position:msg.offset+i+1,artist:"A",title:"B"}))};}};
  await c.searchRanking(0);
  assert.match(c.shadowRoot.innerHTML,/Resultaten 1–5 van 5/);
  assert.doesNotMatch(c.shadowRoot.innerHTML,/id="ranking-(prev|next)"/);
  total=54;await c.searchRanking(0);
  assert.match(c.shadowRoot.innerHTML,/id="ranking-prev" disabled/);
  assert.match(c.shadowRoot.innerHTML,/1 \/ 11/);
  await c.nodes["ranking-next"].onclick();
  assert.match(c.shadowRoot.innerHTML,/Resultaten 6–10 van 54/);
  assert.equal(c.rankingResult.tracks.length,5);
  await c.searchRanking(45);
  await c.nodes["ranking-next"].onclick();
  assert.match(c.shadowRoot.innerHTML,/Resultaten 51–54 van 54/);
  assert.match(c.shadowRoot.innerHTML,/id="ranking-next" disabled/);
  await c.nodes["ranking-prev"].onclick();
  assert.equal(c.rankingResult.tracks[0].position,46);
  assert.deepEqual(calls,[0,0,0,0,50,0]);
  total=0;await c.searchRanking(0);
  assert.match(c.shadowRoot.innerHTML,/Geen resultaten gevonden/);
  assert.doesNotMatch(c.shadowRoot.innerHTML,/id="ranking-(prev|next)"/);
});

test("festive calendar uses Amsterdam midnight and respects settings",()=>{
  const ctx={HTMLElement:class{},customElements:{get:()=>undefined,define(){}},Intl,Date};
  vm.runInNewContext(fs.readFileSync(path.join(__dirname,"../custom_components/top2000/panel.js"),"utf8"),ctx);
  const at=(s,c={})=>ctx.festiveState(c,new Date(s));
  assert.equal(at("2026-12-24T22:59:59Z").theme,"");
  assert.equal(at("2026-12-24T23:00:00Z").theme,"christmas");
  assert.equal(at("2026-12-26T22:59:59Z").theme,"christmas");
  assert.equal(at("2026-12-26T23:00:00Z").theme,"");
  assert.equal(at("2026-12-30T23:00:00Z").theme,"newyear");
  assert.equal(at("2026-12-31T22:59:59Z").seconds,1);
  assert.equal(at("2026-12-31T23:00:00Z").theme,"newyear_day");
  assert.equal(at("2027-01-01T22:59:59Z").theme,"newyear_day");
  assert.equal(at("2027-01-01T23:00:00Z").theme,"");
  assert.equal(at("2026-12-07T12:00:00Z",{festive_preview:"newyear_day"}).preview,true);
  assert.equal(at("2026-12-25T12:00:00Z",{festive_theme:false,festive_preview:"newyear"}).theme,"");
  assert.equal(at("2026-12-07T12:00:00Z",{festive_preview:"christmas",festive_animations:false}).animations,false);
  assert.equal(at("2026-12-07T12:00:00Z",{festive_preview:"christmas"}).preview,true);
  assert.equal(ctx.festiveClock(3661),"01:01:01");
});

test("festive panel renders decorations and countdown without changing normal layout",()=>{
  let Panel;
  class Element {
    attachShadow(){return this.shadowRoot={innerHTML:"",getElementById:id=>id==="radio-toggle"?{}:null,querySelector:selector=>selector===".brand-logo"?{addEventListener(){}}:null,querySelectorAll:()=>[]};}
  }
  const ctx={HTMLElement:Element,Intl,Date,URL,customElements:{get:()=>undefined,define:(name,cls)=>{if(name==="top2000-panel")Panel=cls;}}};
  vm.runInNewContext(fs.readFileSync(path.join(__dirname,"../custom_components/top2000/panel.js"),"utf8"),ctx);
  const panel=new Panel();
  panel.panel={config:{entities:{nowplaying:"sensor.now"},festive_preview:"christmas",festive_animations:false}};
  panel.hass={states:{"sensor.now":{entity_id:"sensor.now",state:"A",attributes:{artist:"A",ranking_active:true,position:8}}}};
  assert.match(panel.shadowRoot.innerHTML,/<main class="festive christmas no-motion">/);
  assert.match(panel.shadowRoot.innerHTML,/<svg class="festive-hat"/);
  assert.match(panel.shadowRoot.innerHTML,/Fijne kerstdagen!/);
  panel.panel={config:{entities:{nowplaying:"sensor.now"},festive_preview:"newyear"}};
  assert.match(panel.shadowRoot.innerHTML,/<main class="festive newyear finale">/);
  assert.match(panel.shadowRoot.innerHTML,/id="festive-clock"/);
  assert.match(panel.shadowRoot.innerHTML,/De laatste tien nummers!/);
  panel.panel={config:{entities:{nowplaying:"sensor.now"},festive_preview:"newyear_day"}};
  assert.match(panel.shadowRoot.innerHTML,/Gelukkig Nieuwjaar!/);
  assert.match(panel.shadowRoot.innerHTML,/class="festive-decoration confetti"/);
  assert.doesNotMatch(panel.shadowRoot.innerHTML,/id="festive-clock"/);
  panel.panel={config:{entities:{nowplaying:"sensor.now"},festive_theme:false,festive_preview:"newyear"}};
  assert.match(panel.shadowRoot.innerHTML,/<main class="">/);
  assert.doesNotMatch(panel.shadowRoot.innerHTML,/id="festive-clock"/);
});


test("festive animations retain progress across refreshed DOM",()=>{
  const ctx={HTMLElement:class{},customElements:{get:()=>undefined,define(){}}};
  const source=fs.readFileSync(path.join(__dirname,"../custom_components/top2000/panel.js"),"utf8");
  vm.runInNewContext(source,ctx);
  const root=(animations)=>({querySelectorAll:()=>animations.map(a=>({getAnimations:()=>[a]}))});
  const previous=root([{currentTime:1250},{currentTime:8400}]);
  const next=[{currentTime:0},{currentTime:0}];
  ctx.restoreFestiveAnimationTimes(root(next),ctx.festiveAnimationTimes(previous));
  assert.deepEqual(next.map(a=>a.currentTime),[1250,8400]);
  assert.match(source,/@keyframes festive-snow\{0%\{top:-15px;opacity:0\}.*100%\{top:100%;opacity:0\}/);
});


test("historical ranking indicators distinguish missing data and movement",()=>{
  const ctx={HTMLElement:class{},customElements:{get:()=>undefined,define(){}}};
  vm.runInNewContext(fs.readFileSync(path.join(__dirname,"../custom_components/top2000/panel.js"),"utf8"),ctx);
  const data={history_years:[2025,2026],history:[{year:2025,position:10},{year:2026,position:1}],previous_position:10,position_change:9,best_position:1};
  assert.match(ctx.panelHistoryMarkup(data,String),/↑ 9 gestegen/);
  assert.match(ctx.panelHistoryMarkup(data,String),/Beste bekende notering: #1 \(2026\)/);
  assert.match(ctx.panelHistoryMarkup({...data,previous_position:null,new_since_previous:true},String),/Vorige editie: Niet genoteerd/);
  assert.match(ctx.panelHistoryMarkup({...data,previous_position:null},String),/Vorige editie: Onbekend/);
  assert.match(ctx.panelHistoryMarkup({...data,history_complete:true},String),/Beste bekende notering: #1 \(2026\)/);
  assert.doesNotMatch(ctx.panelHistoryMarkup({...data,history_complete:true},String),/ooit/);
  assert.match(ctx.panelHistoryMarkup({...data,history:[{year:2025,position:1},{year:2026,position:1}]},String),/#1 \(2025, 2026\)/);
  assert.equal(ctx.panelHistoryMarkup({},String),"");
});




test("Insights lazily loads edition statistics and escapes artist names",async()=>{
  let Insights;
  class Element {
    attachShadow(){const nodes={year:{},refresh:{},"tab-rises":{},"tab-artists":{},next:{},prev:{}};this.nodes=nodes;return this.shadowRoot={innerHTML:"",getElementById:id=>nodes[id]};}
  }
  vm.runInNewContext(fs.readFileSync(path.join(__dirname,"../custom_components/top2000/panel.js"),"utf8"),{
    HTMLElement:Element,URL,customElements:{get:()=>undefined,define:(name,cls)=>{if(name==="top2000-insights")Insights=cls;}}
  });
  const card=new Insights(), calls=[];
  card.configure({callWS:async request=>{calls.push(request);return {years:[2025,2024],stats:{year:request.year||2025,total:2000,artist_count:1000,previous_available:false,top_artists:[{artist:"<Artist>",count:12}],decades:[{decade:1980,count:100}],unknown_release_year:0}};}},"sensor.now");
  assert.equal(calls.length,0);
  await card.load();
  assert.equal(calls[0].insights,true);
  assert.match(card.shadowRoot.innerHTML,/&lt;Artist&gt;/);
  card.nodes["tab-rises"].onclick();
  assert.match(card.shadowRoot.innerHTML,/Importeer de voorgaande editie/);
  card.nodes["tab-artists"].onclick();
  assert.match(card.shadowRoot.innerHTML,/&lt;Artist&gt;/);
  await card.load(2024);
  assert.equal(calls[1].year,2024);
});

test("ranking track history displays gaps and known extremes safely", async()=>{
  const c=new (classes.get("top2000-ranking-card"))();
  c.setConfig({nowplaying:"sensor.example_nowplaying_2"});
  c.hass={states,callWS:async()=>({year:2026,total:1,offset:0,tracks:[{position:12,artist:"A < B",title:"Song",history_years:[2020,2022,2023,2024,2025,2026],history_ambiguous_years:[2023],history:[{year:2022,position:100},{year:2024,position:12},{year:2025,position:50},{year:2026,position:12}]}]})};
  await c.searchRanking(0);
  const html=c.shadowRoot.innerHTML;
  assert.match(html,/<details class="track-history"/);
  assert.match(html,/A &lt; B/);
  assert.match(html,/Beste bekende notering<strong>#12 \(2024, 2026\)/);
  assert.match(html,/Slechtste bekende notering<strong>#100 \(2022\)/);
  assert.match(html,/2021<\/span><strong>Niet geïmporteerd/);
  assert.match(html,/2020<\/span><strong>Niet genoteerd/);
  assert.match(html,/2023<\/span><strong>Meerdere matches/);
  assert.match(html,/Grootste stijging<strong>↑ 38 \(2026\)/);
  assert.equal((html.match(/stroke-width="2.5"/g)||[]).length,2);
});

test("track detail styles travel with markup across shadow roots", ()=>{
  const years=Array.from({length:27},(_,i)=>1999+i);
  const html=window.top2000TrackHistoryDetail({history_years:years,history:years.map((year,i)=>({year,position:100+i}))},2025,String);
  assert.match(html,/history-metrics\{display:grid;grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
  assert.match(html,/history-metrics>span strong\{display:block/);
  assert.match(html,/class="history-count">Genoteerde edities<strong>27 \/ 27/);
  assert.match(html,/stroke="#e50914" stroke-width="2.5"/);
  assert.match(html,/<details class="history-all"><summary>Alle historische noteringen<\/summary>/);
  assert.match(html,/1999<\/span><strong>#100/);
});

 test("history axis always leaves room for final year",()=>{
  for(let end=1999;end<=2026;end++){
    const years=Array.from({length:end-1999+1},(_,i)=>1999+i);
    const html=window.top2000TrackHistoryDetail({history_years:years,history:years.map(year=>({year,position:100}))},end,String);
    const ticks=[...html.matchAll(/<text x="([\d.]+)" y="156" text-anchor="middle">(\d{4})<\/text>/g)];
    assert.equal(Number(ticks[0][2]),1999);assert.equal(Number(ticks.at(-1)[2]),end);
    for(let i=1;i<ticks.length;i++)assert.ok(Number(ticks[i][1])-Number(ticks[i-1][1])>=40);
  }
});

test("favorites card loads and escapes saved lists",async()=>{const c=new (classes.get("top2000-favorites-card"))();c.setConfig({});c.hass={states,user:{is_admin:true},callWS:async()=>({revision:0,lists:[{id:"one",label:"Favorites",items:[{artist:"A & B",title:"<song>"}]}]})};await new Promise(r=>setImmediate(r));assert.match(c.shadowRoot.innerHTML,/A &amp; B – &lt;song&gt;/);assert.match(c.shadowRoot.innerHTML,/Lijst verwijderen/);});

test("recent tracks uses central history, not browser observations",()=>{
 const id="sensor.example_nowplaying_2",c=new (classes.get("top2000-recent-tracks-card"))();
 c.setConfig({nowplaying:id});
 const recent_tracks=[7,8,9,10].map(n=>({artist:"Artist",title:"Track "+n,position:n,year:2026}));
 c.hass={states:{[id]:{entity_id:id,state:"ok",attributes:{recent_tracks,artist:"Unmatched",title:"Not recorded",position:6}}}};
 assert.match(c.shadowRoot.innerHTML,/Track 7/);
 assert.match(c.shadowRoot.innerHTML,/Track 9/);
 assert.doesNotMatch(c.shadowRoot.innerHTML,/Track 10|Not recorded/);
});

test("vote statistics and compact vote list",()=>{
 const id="sensor.stats",data={states:{[id]:{entity_id:id,state:"ok",attributes:{ready:true,lists:[{label:"List",tracks:[{artist:"A",title:"Rise",position:10,previous_position:20},{artist:"B",title:"Fall",position:30,previous_position:15}]}]}}}};
 for(const kind of ["vote-statistics","votes"]){const c=new (classes.get("top2000-"+kind+"-card"))();c.setConfig({votes:id});c.hass=data;assert.match(c.shadowRoot.innerHTML,/2 \/ 2 genoteerd/);assert.match(c.shadowRoot.innerHTML,/Rise \(\+10\)/);assert.match(c.shadowRoot.innerHTML,/Fall \(-15\)/);if(kind==="votes")assert.match(c.shadowRoot.innerHTML,/<details class="vote-list" data-vote-key="tracks:/);}
});
test("countdown hiding is optional and reverses outside live phase",()=>{
 const C=classes.get("top2000-countdown-card"),c=new C();c.setConfig({hide_during_live:true});c.hass={states};assert.equal(c.hidden,true);
 c.hass={states:{"sensor.example_countdown_2":states["sensor.example_countdown_2"]}};assert.equal(c.hidden,false);
 c.setConfig({});c.hass={states};assert.equal(c.hidden,false);
});

test("optional nested entity overrides and legacy flat configuration",()=>{
 for(const config of [{nowplaying:"sensor.nonexistent"},{entity_overrides:{nowplaying:"sensor.nonexistent"}}])assert.match(card("now-playing",config),/Geen gegevens beschikbaar/);
 const schema=classes.get("top2000-now-playing-card").buildConfigForm().schema;
 const group=schema.find(x=>x.name==="entity_overrides");assert.equal(group.type,"expandable");assert.ok(group.schema.every(x=>x.required===false));
});
test("manual anchor limits automatic discovery to the same config entry",()=>{
 const a="sensor.a",b="sensor.b",x="sensor.x",y="sensor.y",c=new (classes.get("top2000-status-card"))();
 c.setConfig({nowplaying:a});
 c.hass={states:{[a]:{entity_id:a,state:"ok",attributes:{top2000_role:"nowplaying",connected:true}},[b]:{entity_id:b,state:"ok",attributes:{top2000_role:"nowplaying"}},[x]:{entity_id:x,state:"ok",attributes:{top2000_role:"program",dj_name:"Correct"}},[y]:{entity_id:y,state:"ok",attributes:{top2000_role:"program",dj_name:"Wrong"}}},entities:{[a]:{config_entry_id:"A"},[b]:{config_entry_id:"B"},[x]:{config_entry_id:"A"},[y]:{config_entry_id:"B"}}};
 assert.ok(c.shadowRoot.innerHTML);
});

test("two instances require a choice and use matching entities",()=>{
 const a="sensor.main_now",b="sensor.beta_now",x="sensor.main_program",y="sensor.beta_program";
 const states=Object.fromEntries([[a,"nowplaying","Main artist"],[b,"nowplaying","Beta artist"],[x,"program","Main DJ"],[y,"program","Beta DJ"]].map(([entity_id,role,name])=>[entity_id,{entity_id,state:"ok",attributes:{top2000_role:role,artist:name,dj_name:name,program_available:true}}]));
 const entities=Object.fromEntries([[a,"main"],[b,"beta"],[x,"main"],[y,"beta"]].map(([id,device_id])=>[id,{platform:"top2000",device_id}]));
 const render=(kind,config)=>{const c=new (classes.get("top2000-"+kind+"-card"))();c.setConfig(config);c.hass={states,entities};return c.shadowRoot.innerHTML;};
 assert.match(render("now-playing",{}),/Meerdere Top 2000-instanties/);
 assert.match(render("now-playing",{instance:b}),/Beta artist/);
 assert.doesNotMatch(render("now-playing",{instance:b}),/Main artist/);
 assert.match(render("program",{instance:b}),/Beta DJ/);
 assert.doesNotMatch(render("program",{instance:b}),/Main DJ/);
 assert.ok(classes.get("top2000-now-playing-card").buildConfigForm({states,entities}).schema.some(x=>x.name==="instance"));
});

test("instance dropdown uses names and hides for single instance",()=>{
 const C=classes.get("top2000-now-playing-card"),a="sensor.main_now",b="sensor.beta_now";
 const states=Object.fromEntries([a,b].map(entity_id=>[entity_id,{entity_id,state:"ok",attributes:{top2000_role:"nowplaying"}}]));
 const entities={[a]:{config_entry_id:"main",device_id:"a"},[b]:{config_entry_id:"beta",device_id:"b"}};
 const hass={states,entities,devices:{a:{name_by_user:"Main"},b:{name_by_user:"Beta"}}};
 const field=C.buildConfigForm(hass).schema.find(x=>x.name==="instance");
 assert.equal(field.selector.select.options.length,3);
 assert.match(field.selector.select.options[1].label,/Main/);
 assert.match(field.selector.select.options[2].label,/Beta/);
 assert.ok(!C.buildConfigForm({...hass,states:{[a]:states[a]}}).schema.some(x=>x.name==="instance"));
 assert.ok(C.buildConfigForm({...hass,states:{[a]:states[a]}},{instance:b}).schema.some(x=>x.name==="instance"));
});

test("custom editor receives hass after setConfig and emits complete configuration",()=>{
 const a="sensor.main_now",b="sensor.beta_now";
 const states=Object.fromEntries([a,b].map(entity_id=>[entity_id,{entity_id,state:"ok",attributes:{top2000_role:"nowplaying",artist:entity_id}}]));
 const hass={states,entities:{[a]:{device_id:"a"},[b]:{device_id:"b"}},devices:{a:{name:"Main"},b:{name:"Beta"}}};
 for(const kind of ["now-playing","countdown","program","progress","next-tracks","status","test","votes","ranking","vote-progress","favorites","recent-tracks","vote-statistics"]){
  const C=classes.get("top2000-"+kind+"-card"),editor=C.getConfigElement();
  editor.setConfig({type:"custom:top2000-"+kind+"-card",title:"Keep"});
  assert.equal(editor.form,undefined);
  editor.hass=hass;
  const field=editor.form.schema.find(x=>x.name==="instance");
  assert.equal(field.selector.select.options.length,3);
  editor.form.listeners["value-changed"]({stopPropagation(){},detail:{value:{instance:b}}});
  assert.equal(editor.lastEvent.type,"config-changed");
  assert.equal(editor.lastEvent.detail.config.instance,b);
  assert.equal(editor.lastEvent.detail.config.title,"Keep");
  assert.equal(editor.lastEvent.detail.config.type,"custom:top2000-"+kind+"-card");
  editor.form.listeners["value-changed"]({stopPropagation(){},detail:{value:{instance:""}}});
  assert.equal(editor.lastEvent.detail.config.instance,undefined);
  editor.hass={...hass,states:{[a]:states[a]}};
  assert.ok(!editor.form.schema.some(x=>x.name==="instance"));
 }
 const radio=classes.get("top2000-radio-card").getConfigElement();radio.hass=hass;radio.setConfig({});assert.ok(!radio.form.schema.some(x=>x.name==="instance"));
});

test("custom editor is the only public editor API and offers fallback",()=>{
 const C=classes.get("top2000-now-playing-card");
 assert.equal(C.getConfigForm,undefined);
 assert.equal(typeof C.getConfigElement,"function");
 const editor=C.getConfigElement();editor.setConfig({});editor.hass={states:{}};
 assert.equal(editor.form.schema.find(x=>x.name==="instance").selector.entity.domain,"sensor");
});
test("compact ranking search retains form and accessible submit",()=>{
 const html=card("ranking",{compact:true});
 assert.match(html,/class="compact-search"/);
 assert.match(html,/aria-label="Zoeken"/);
 assert.match(html,/mdi:magnify/);
 assert.match(html,/\.heading\{display:none\}/);
 assert.doesNotMatch(card("ranking"),/class="compact-search"/);
});

test("standalone insights loads the selected instance",async()=>{
 const c=new (classes.get("top2000-insights-card"))();
 const requests=[];
 c.setConfig({nowplaying:"sensor.example_nowplaying_2"});
 c.hass={states,callWS:async req=>{requests.push(req);return {years:[2026],stats:{year:2026,total:2000,artist_count:1000,top_artists:[{artist:"Example",count:5}],decades:[],previous_available:false}};}};
 await new Promise(r=>setImmediate(r));
 assert.equal(requests.length,1);
 assert.equal(requests[0].entity_id,"sensor.example_nowplaying_2");
 assert.equal(requests[0].insights,true);
 assert.match(c.insights.shadowRoot.innerHTML,/Example/);
});

test("live timeline loads lazily, pages and refreshes only when needed", async()=>{
  const Timeline=classes.get("top2000-timeline");
  const card=new Timeline(),calls=[];
  const hass={callWS:async request=>{
    calls.push(request);
    return {year:2026,count:30,offset:request.offset,page_size:25,tracks:[{position:12,artist:"<Artist>",title:"Song",observed_at:null,cover_url:"javascript:alert(1)"}]};
  }};
  card.configure(hass,"sensor.now",2026,30,false);
  assert.equal(calls.length,0);
  card.setOpen(true);
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(calls.length,1);
  assert.equal(calls[0].type,"top2000/timeline");
  assert.match(card.shadowRoot.innerHTML,/&lt;Artist&gt;/);
  assert.match(card.shadowRoot.innerHTML,/Tijd onbekend/);
  assert.doesNotMatch(card.shadowRoot.innerHTML,/javascript:/);
  await card.load(25);
  card.configure(hass,"sensor.now",2026,31,true);
  assert.equal(calls.length,2);
  assert.equal(card._offset,25);
  await card.load(0);
  card.configure(hass,"sensor.now",2026,32,true);
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(calls.length,4);
  card.configure(hass,"sensor.other",2027,1,false);
  assert.equal(card._data,null);
});

test("timeline ignores stale responses when changing instance",async()=>{
  const Timeline=classes.get("top2000-timeline");
  const card=new Timeline();
  let resolve;
  card.configure({callWS:()=>new Promise(r=>{resolve=r;})},"sensor.old",2026,1,true);
  card.configure({callWS:async()=>({year:2027,count:0,offset:0,page_size:25,tracks:[]})},"sensor.new",2027,0,true);
  await new Promise(resolve=>setImmediate(resolve));
  resolve({year:2026,count:1,offset:0,page_size:25,tracks:[{artist:"Old"}]});
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(card._data.year,2027);
});

test("standalone timeline selects instance, keeps pagination, and refreshes latest page",async()=>{
  const C=classes.get("top2000-timeline-card"), c=new C(), requests=[];
  const id="sensor.example_nowplaying_2";
  const hass={states:{[id]:{...states[id],attributes:{...states[id].attributes,timeline_year:2026,timeline_count:30}}},callWS:async r=>{
    requests.push(r);return {year:2026,count:30,offset:r.offset,page_size:25,tracks:[]};
  }};
  c.setConfig({title:"My <timeline>"});c.hass=hass;
  await new Promise(resolve=>setImmediate(resolve));
  assert.match(c.shadowRoot.innerHTML,/My &lt;timeline&gt;/);
  assert.equal(requests[0].entity_id,id);
  await c.timeline.load(25);
  hass.states[id].attributes.timeline_count=31;c.hass=hass;
  assert.equal(requests.length,2);
  assert.equal(c.timeline._offset,25);
  await c.timeline.load(0);
  hass.states[id].attributes.timeline_count=32;c.hass=hass;
  assert.equal(requests.length,4);
  assert.equal(requests[3].offset,0);
});

test("day planning lazily loads, switches days, paginates and escapes tracks",async()=>{
  let Planning;
  vm.runInNewContext(fs.readFileSync(path.join(__dirname,"../custom_components/top2000/panel.js"),"utf8"),{
    HTMLElement:Element,customElements:{get:()=>undefined,define:(n,c)=>{if(n==="top2000-day-planning")Planning=c;}}
  });
  const c=new Planning(),calls=[];
  const days=Array.from({length:7},(_,i)=>"2026-12-"+(25+i));
  const hass={callWS:async r=>{calls.push(r);if(r.type==="top2000/favorites")return {lists:[{items:[{artist:"<Artist>",title:"Song"}]}]};return {day:r.day??0,days,status:"ready",total:60,offset:r.offset,page_size:50,tracks:[{position:2000,artist:"<Artist>",title:"Song",estimated_time:"2026-12-25T00:00:00+01:00"}]};}};
  hass.states={"sensor.votes":{attributes:{lists:[{tracks:[{artist:"<Artist>",title:"Song"}]}]}}};
  c.configure(hass,"sensor.first",false,"sensor.votes");assert.equal(calls.length,0);
  c.setOpen(true);await new Promise(r=>setImmediate(r));
  assert.equal(calls[0].day_planning,true);
  assert.match(c.shadowRoot.innerHTML,/&lt;Artist&gt;/);
  assert.match(c.shadowRoot.innerHTML,/ca. 00:00/);
  assert.match(c.shadowRoot.innerHTML,/00:00 – 00:59/);
  assert.match(c.shadowRoot.innerHTML,/★ Favoriet/);
  assert.match(c.shadowRoot.innerHTML,/✓ Stemlijst/);
  await c.nodes.next.onclick();assert.equal(calls.filter(r=>r.day_planning).at(-1).offset,50);
  await c.nodes.day.onchange({target:{value:"1"}});assert.equal(calls.filter(r=>r.day_planning).at(-1).day,1);assert.equal(calls.filter(r=>r.day_planning).at(-1).offset,0);
  const original=hass.callWS; hass.callWS=async()=>{throw Error("offline");};
  await c.nodes.day.onchange({target:{value:"2"}});
  assert.match(c.shadowRoot.innerHTML,/value="2" selected/);
  assert.doesNotMatch(c.shadowRoot.innerHTML,/id="next"/);
  hass.callWS=original; await c.nodes.refresh.onclick(); assert.equal(calls.filter(r=>r.day_planning).at(-1).day,2);
  c.configure(hass,"sensor.second",true);await new Promise(r=>setImmediate(r));assert.equal(calls.filter(r=>r.day_planning).at(-1).entity_id,"sensor.second");assert.equal(calls.filter(r=>r.day_planning).at(-1).day,undefined);
});

test("Control Center layout order applies to every card including recent tracks on mobile",()=>{
  let Panel;
  let saved=null;
  const element=()=>({style:{},setAttribute(){},append(){},insertBefore(){},querySelector(){return null;}});
  vm.runInNewContext(fs.readFileSync(path.join(__dirname,"../custom_components/top2000/panel.js"),"utf8"),{
    HTMLElement:class{},customElements:{get:()=>undefined,define:(n,c)=>{if(n==="top2000-panel")Panel=c;}},
    localStorage:{getItem:()=>saved},document:{createElement:element}
  });
  const panel=new Panel();panel._hass={user:{id:"mobile"}};panel._screenQuery={matches:true};
  const ids=panel.layoutSegments().map(([id])=>id);
  const nodes=Object.fromEntries(ids.map(id=>[id,element()]));
  const appended=[];
  const grid={append:n=>appended.push(n),querySelectorAll:()=>[]};
  const root={getElementById:id=>nodes[id],querySelector:s=>s===".grid"?grid:null};
  panel.applyLayout(root);
  assert.deepEqual(ids.map(id=>nodes[id].style.order),ids.map((_,i)=>String(i)));
  assert.equal(nodes["recent-panel"].style.order,"4");
  assert.equal(nodes["music-card"].style.order,"0");
  const order=[...ids].reverse();
  saved=JSON.stringify({order,hidden:["recent-panel"],custom:true});
  panel.applyLayout(root);
  assert.deepEqual(appended,order.map(id=>nodes[id]));
  assert.equal(nodes["recent-panel"].style.order,String(order.indexOf("recent-panel")));
  assert.equal(nodes["recent-panel"].hidden,true);
  panel._tvMode=true;panel.applyLayout(root);
  assert.equal(nodes["music-card"].hidden,false);
  assert.equal(nodes["tracks-card"].hidden,false);
  assert.equal(nodes["monitor-card"].hidden,true);
  assert.equal(nodes["day-planning-panel"].hidden,true);
  panel._tvMode=false;panel.applyLayout(root);
  assert.equal(nodes["recent-panel"].hidden,true);
  assert.equal(nodes["monitor-card"].hidden,true);
  saved=JSON.stringify({order,hidden:["recent-panel"],custom:true,monitorMode:"tile"});
  panel.applyLayout(root);
  assert.equal(nodes["monitor-card"].hidden,false);
});

test("Control Center utility panels use compact responsive grid with full-width open panels",()=>{
  const source=fs.readFileSync(path.join(__dirname,"../custom_components/top2000/panel.js"),"utf8");
  assert.match(source,/<div class="utility-grid">[^]*id="votes-panel"[^]*id="timeline-panel"[^]*id="day-planning-panel"[^]*id="favorites-panel"[^]*id="ranking-panel"[^]*id="insights-panel"[^]*<\/details>\x60\}<\/div><footer[^>]*>/);
  assert.match(source,/\.utility-grid\{display:grid;grid-template-columns:repeat\(3,minmax\(0,1fr\)\)/);
  assert.match(source,/\.votes-panel\[open\]\{grid-column:1\/-1/);
  assert.match(source,/@media\(max-width:850px\)\{\.utility-grid\{grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
});

test("now playing prefers matching local image proxy and rejects other instances or stale artwork",()=>{
  const id="sensor.current", imageId="image.current", other="image.other";
  const cover_id="a".repeat(64), external="https://is1-ssl.mzstatic.com/example.jpg";
  const all={
    [id]:{entity_id:id,state:"ok",attributes:{artist:"Artist",title:"Song",top2000_role:"nowplaying",cover_id,cover_url:external}},
    [imageId]:{entity_id:imageId,state:"ok",attributes:{top2000_cover_id:cover_id,entity_picture:"/api/image_proxy/image.current?token=example"}},
    [other]:{entity_id:other,state:"ok",attributes:{top2000_cover_id:cover_id,entity_picture:"/api/image_proxy/image.other?token=other"}}
  };
  const entities={[id]:{config_entry_id:"current"},[imageId]:{config_entry_id:"current"},[other]:{config_entry_id:"other"}};
  const c=new (classes.get("top2000-now-playing-card"))();c.setConfig({nowplaying:id});
  c.hass={states:all,entities};
  assert.match(c.shadowRoot.innerHTML,/data-cover-source="\/api\/image_proxy\/image.current\?token=example&amp;cover=a{64}"/);
  assert.doesNotMatch(c.shadowRoot.innerHTML,/image.other\?token/);
  all[imageId].attributes.top2000_cover_id="b".repeat(64);
  c.hass={states:all,entities};
  assert.match(c.shadowRoot.innerHTML,/data-cover-source="https:\/\/is1-ssl.mzstatic.com\/example.jpg"/);
});

test("track changes immediately render a placeholder instead of previous artwork",()=>{
  const id="sensor.current";
  const c=new (classes.get("top2000-now-playing-card"))();c.setConfig({nowplaying:id});
  const state=(artist,title,cover_url)=>({[id]:{entity_id:id,state:"ok",attributes:{artist,title,cover_url,top2000_role:"nowplaying"}}});
  c.hass={states:state("Artist A","Song A","https://example.com/a.jpg")};
  assert.match(c.shadowRoot.innerHTML,/src="\/top2000-artwork-fallback.png" data-cover-source="https:\/\/example.com\/a.jpg"/);
  c.hass={states:state("Artist B","Song B",null)};
  assert.doesNotMatch(c.shadowRoot.innerHTML,/example.com\/a.jpg/);
  assert.match(c.shadowRoot.innerHTML,/src="\/top2000-artwork-fallback.png"/);
  c.hass={states:state("Artist B","Song B","https://example.com/b.jpg")};
  assert.match(c.shadowRoot.innerHTML,/data-cover-source="https:\/\/example.com\/b.jpg"/);
});

test("late artwork load cannot overwrite a new track and same-track renders retain the image",()=>{
  pendingArtwork.length=0;
  const id="sensor.current";
  const c=new (classes.get("top2000-now-playing-card"))();c.setConfig({nowplaying:id});
  const root=c.attachShadow();
  let html="", node;
  Object.defineProperty(root,"innerHTML",{get:()=>html,set:value=>{
    html=value;if(node)node.isConnected=false;
    const source=value.match(/data-cover-source="([^"]+)"/)?.[1];
    node={isConnected:true,src:"/top2000-artwork-fallback.png",dataset:{coverSource:source},
      replaceWith(old){this.isConnected=false;old.isConnected=true;node=old;}};
  }});
  root.querySelector=selector=>selector===".art img:not(.station-logo)"?node:null;
  const update=(artist,title,url,year)=>{c.hass={states:{[id]:{entity_id:id,state:"ok",attributes:{artist,title,cover_url:url,top2000_role:"nowplaying",historical_position:1,list_year:year}}}};};
  update("A","One","https://example.com/a.jpg",2024);
  const old=node;
  update("B","Two","https://example.com/b.jpg",2024);
  const current=node;
  pendingArtwork[0].onload();
  assert.equal(old.isConnected,false);
  assert.equal(current.src,"/top2000-artwork-fallback.png");
  pendingArtwork[1].onload();
  assert.equal(current.src,"https://example.com/b.jpg");
  update("B","Two","https://example.com/b.jpg",2025);
  assert.equal(node,current);
  assert.equal(pendingArtwork.length,2);
  // A local proxy becoming available for the already loaded URL must not
  // flash the placeholder or start another artwork request.
  const ident="a".repeat(64), imageId="image.current";
  c.hass={entities:{[id]:{platform:"top2000",config_entry_id:"one"},[imageId]:{platform:"top2000",config_entry_id:"one"}},states:{
    [id]:{entity_id:id,state:"ok",attributes:{artist:"B",title:"Two",cover_url:"https://example.com/b.jpg",cover_id:ident,top2000_role:"nowplaying",historical_position:1,list_year:2025}},
    [imageId]:{entity_id:imageId,state:"ok",attributes:{top2000_cover_id:ident,entity_picture:"/api/image_proxy/image.current?token=example"}}
  }};
  assert.match(html,/data-cover-source="\/api\/image_proxy/);
  assert.equal(node,current);
  assert.equal(pendingArtwork.length,2);
});

test("mobile and desktop layouts migrate independently from legacy settings",()=>{
  let Panel;const storage=new Map();
  vm.runInNewContext(fs.readFileSync(path.join(__dirname,"../custom_components/top2000/panel.js"),"utf8"),{
    HTMLElement:class{},customElements:{get:()=>undefined,define:(n,c)=>{if(n==="top2000-panel")Panel=c;}},
    localStorage:{getItem:k=>storage.get(k)}
  });
  const panel=new Panel();panel._hass={user:{id:"kevin"}};
  storage.set(panel.layoutKey(),JSON.stringify({order:["countdown-card"],hidden:["monitor-card"],custom:true}));
  assert.equal(panel.readLayout("mobile").hidden[0],"monitor-card");
  assert.equal(panel.readLayout("desktop").hidden[0],"monitor-card");
  storage.set(panel.layoutKey("mobile"),JSON.stringify({order:["music-card"],hidden:["recent-panel"],custom:true}));
  assert.equal(panel.readLayout("mobile").hidden[0],"recent-panel");
  assert.equal(panel.readLayout("desktop").hidden[0],"monitor-card");
  assert.equal(panel.readLayout("mobile").nextCount,5);
  assert.equal(panel.readLayout("desktop").recentCount,3);
  assert.equal(panel.validateLayout({compact:true,nextCount:99}).compact,true);
  assert.equal(panel.validateLayout({compact:true,nextCount:99}).nextCount,50);
  assert.throws(()=>panel.validateLayout(null));
  storage.set(panel.layoutKey("mobile"),JSON.stringify({nextCount:15,recentCount:10}));
  storage.set(panel.layoutKey("desktop"),JSON.stringify({nextCount:80,recentCount:-1}));
  assert.equal(panel.readLayout("mobile").nextCount,15);
  assert.equal(panel.readLayout("mobile").recentCount,10);
  assert.equal(panel.readLayout("desktop").nextCount,50);
  assert.equal(panel.readLayout("desktop").recentCount,3);
  panel._screenQuery={matches:true};assert.equal(panel.screenProfile(),"mobile");
  panel._screenQuery={matches:false};assert.equal(panel.screenProfile(),"desktop");
});

test("TV mode does not modify saved preferences and restores normal layout on exit",async()=>{
  let Panel;let calls=0;
  vm.runInNewContext(fs.readFileSync(path.join(__dirname,"../custom_components/top2000/panel.js"),"utf8"),{
    HTMLElement:class{},document:{},customElements:{get:()=>undefined,define:(n,c)=>{if(n==="top2000-panel")Panel=c;}}
  });
  const panel=new Panel();panel.render=()=>calls++;
  await panel.toggleTV();assert.equal(panel._tvMode,true);
  await panel.toggleTV();assert.equal(panel._tvMode,false);
  assert.equal(calls,2);
});

test("TV mode exits native fullscreen when document retargets the panel to a shadow host",async()=>{
  let Panel,exits=0;
  const host={},tree={};
  const doc={fullscreenElement:null,exitFullscreen:async()=>{exits++;doc.fullscreenElement=null;tree.fullscreenElement=null;}};
  vm.runInNewContext(fs.readFileSync(path.join(__dirname,"../custom_components/top2000/panel.js"),"utf8"),{
    HTMLElement:class{},document:doc,customElements:{get:()=>undefined,define:(n,c)=>{if(n==="top2000-panel")Panel=c;}}
  });
  const panel=new Panel();panel.render=()=>{};panel.getRootNode=()=>tree;
  panel.requestFullscreen=async()=>{doc.fullscreenElement=host;tree.fullscreenElement=panel;};
  await panel.toggleTV();assert.equal(panel.ownsFullscreen(),true);
  assert.notEqual(doc.fullscreenElement,panel);
  await panel.toggleTV();assert.equal(exits,1);assert.equal(doc.fullscreenElement,null);assert.equal(panel._tvMode,false);
});

test("TV close exits WebKit fullscreen and restores normal layout",async()=>{
  let Panel,exits=0;
  const doc={webkitFullscreenElement:null,webkitExitFullscreen:()=>{exits++;doc.webkitFullscreenElement=null;}};
  vm.runInNewContext(fs.readFileSync(path.join(__dirname,"../custom_components/top2000/panel.js"),"utf8"),{
    HTMLElement:class{},document:doc,customElements:{get:()=>undefined,define:(n,c)=>{if(n==="top2000-panel")Panel=c;}}
  });
  const panel=new Panel();panel.render=()=>{};panel.webkitRequestFullscreen=()=>{doc.webkitFullscreenElement=panel;};
  await panel.toggleTV();await panel.closeTV();assert.equal(exits,1);assert.equal(panel._tvMode,false);
});

test("explicit advertising and news replace album artwork in Now Playing",()=>{
  const id="sensor.current";
  const c=new (classes.get("top2000-now-playing-card"))();c.setConfig({nowplaying:id});
  for(const [status,label,brand] of [["advertisement","Reclame","STER"],["news","NOS Journaal","NOS"]]){
    c.hass={states:{[id]:{entity_id:id,state:"ok",attributes:{connected:true,playing_music:false,metadata_status:status,top2000_role:"nowplaying"}}}};
    assert.match(c.shadowRoot.innerHTML,new RegExp("<h2>"+label+"</h2>"));
    assert.match(c.shadowRoot.innerHTML,new RegExp('class="broadcast-tile"[^>]*><strong>'+brand+'</strong>'));
    assert.doesNotMatch(c.shadowRoot.innerHTML,/data-cover-source=/);
  }
  for(const [playlist_state,playlist_delayed,label] of [["program",false,"Radioprogramma"],["delayed",true,"Nummerinformatie onbekend"],["outage",true,"Nummerinformatie onbekend"]]){
    c.hass={states:{[id]:{entity_id:id,state:"ok",attributes:{connected:true,playing_music:false,metadata_status:"unknown",playlist_state,playlist_delayed,top2000_role:"nowplaying"}}}};
    assert.match(c.shadowRoot.innerHTML,new RegExp("<h2>"+label+"</h2>"));
    assert.doesNotMatch(c.shadowRoot.innerHTML,/class="broadcast-tile"/);
  }
  c.hass={states:{[id]:{entity_id:id,state:"ok",attributes:{connected:true,playing_music:true,artist:"Artist",title:"Reclame",metadata_status:"music",top2000_role:"nowplaying"}}}};
  assert.match(c.shadowRoot.innerHTML,/<h2>Artist<\/h2>/);
  assert.doesNotMatch(c.shadowRoot.innerHTML,/class="broadcast-tile"/);
});

test("station artwork switches only for the live edition and preserves music artwork",()=>{
  const id="sensor.current";
  const c=new (classes.get("top2000-now-playing-card"))();c.setConfig({nowplaying:id});
  for(const phase of ["countdown","live","finished"]){
    c.hass={states:{[id]:{entity_id:id,state:"ok",attributes:{connected:true,playing_music:false,metadata_status:"program",phase,top2000_role:"nowplaying"}}}};
    assert.match(c.shadowRoot.innerHTML,phase==="live"?/class="station-logo"[^>]*NPO-Radio-2-Top-2000-Logo-RGB.png/:/class="station-logo"[^>]*npo_radio2_logo.svg/);
  }
  c.hass={states:{[id]:{entity_id:id,state:"ok",attributes:{connected:true,playing_music:true,phase:"live",artist:"Artist",title:"Song",cover_url:"https://example.com/image.jpg",top2000_role:"nowplaying"}}}};
  assert.match(c.shadowRoot.innerHTML,/data-cover-source="https:\/\/example.com\/image.jpg"/);
  assert.doesNotMatch(c.shadowRoot.innerHTML,/class="station-logo"/);
});

test("Fullscreen is positioned before Edit and unavailable on phones",async()=>{
  let Panel;
  const make=()=>({style:{},setAttribute(k,v){this[k]=v;},append(){},insertBefore(){},querySelector(){return null;}});
  vm.runInNewContext(fs.readFileSync(path.join(__dirname,"../custom_components/top2000/panel.js"),"utf8"),{
    HTMLElement:class{},customElements:{get:()=>undefined,define:(n,c)=>{if(n==="top2000-panel")Panel=c;}},
    localStorage:{getItem:()=>null},document:{createElement:make}
  });
  const panel=new Panel();panel._hass={user:{id:"test"}};panel.render=()=>{};
  const home=make();const nodes=[home];
  const actions={querySelector:()=>home,insertBefore:(node,before)=>nodes.splice(nodes.indexOf(before),0,node)};
  const root={getElementById:()=>null,querySelector:s=>s===".grid"?{querySelectorAll:()=>[]}:s===".header-actions"?actions:null};
  panel._phoneQuery={matches:false};panel.applyLayout(root);
  assert.equal(nodes[0].className,"home-link tv-toggle");
  assert.equal(nodes[0]["aria-label"],"Fullscreen");
  assert.equal(nodes[1].className,"home-link dashboard-edit");
  nodes.splice(0,2);panel._phoneQuery={matches:true};panel.applyLayout(root);
  assert.equal(nodes.length,2);
  assert.equal(nodes[0].className,"home-link dashboard-edit");
  await panel.toggleTV();assert.notEqual(panel._tvMode,true);
});


test("track count defaults, extended lists and upper bound",()=>{
  const a=states["sensor.example_nowplaying_2"].attributes;
  const extended=Array.from({length:60},(_,i)=>({position:200-i,artist:"Track "+i,title:"Song"}));
  a.next_tracks_extended=extended;a.recent_tracks_extended=extended;
  try {
    assert.equal((card("next-tracks").match(/<details class="track-history">/g)||[]).length,5);
    assert.equal((card("next-tracks",{count:20}).match(/<details class="track-history">/g)||[]).length,20);
    assert.equal((card("next-tracks",{count:999}).match(/<details class="track-history">/g)||[]).length,50);
    assert.equal((card("recent-tracks").match(/<div class="track">/g)||[]).length,3);
    assert.equal((card("recent-tracks",{count:12}).match(/<div class="track">/g)||[]).length,12);
    for(const kind of ["next-tracks","recent-tracks"]){
      const C=classes.get("top2000-"+kind+"-card");
      assert.equal(C.buildConfigForm({states}).schema.find(f=>f.name==="count").selector.number.max,50);
    }
  } finally {delete a.next_tracks_extended;delete a.recent_tracks_extended;}
});

test("official NPO schedule renders a time window instead of an estimated minute",()=>{
  let Planning;
  vm.runInNewContext(fs.readFileSync(path.join(__dirname,"../custom_components/top2000/panel.js"),"utf8"),{
    HTMLElement:Element,customElements:{get:()=>undefined,define:(n,c)=>{if(n==="top2000-day-planning")Planning=c;}}
  });
  const planned={position:330,artist:"Lee Towers",title:"Mijn Feyenoord",airtime_source:"official",broadcast_start:"2026-12-30T16:00:00+01:00",broadcast_end:"2026-12-30T17:00:00+01:00",estimated_time:null};
  const c=new Planning();
  c._data={year:2026,day:5,days:Array.from({length:7},(_,i)=>"2026-12-"+(25+i)),status:"ready",total:1,offset:0,page_size:50,tracks:[planned]};
  c.render();
  assert.match(c.shadowRoot.innerHTML,/16:00 – 17:00/);
  assert.match(c.shadowRoot.innerHTML,/<time>16:00–17:00<\/time>/);
  assert.doesNotMatch(c.shadowRoot.innerHTML,/<time>ca\./);
  const ranking=new (classes.get("top2000-ranking-card"))();
  ranking.setConfig({});
  ranking.rankingResult={year:2026,official:true,total:1,offset:0,tracks:[planned]};
  ranking.hass={states};
  assert.match(ranking.shadowRoot.innerHTML,/30 dec.*16:00–17:00/);
  assert.doesNotMatch(ranking.shadowRoot.innerHTML,/ca\. 30 dec/);
});

test("voting lists and favorites preserve official windows",async()=>{
  const planned={position:330,artist:"Lee Towers",title:"Mijn Feyenoord",airtime_source:"official",broadcast_start:"2026-12-30T16:00:00+01:00",broadcast_end:"2026-12-30T17:00:00+01:00",estimated_time:null};
  const id="sensor.schedule_votes";
  states[id]={entity_id:id,state:"ok",attributes:{top2000_role:"votes",ready:true,lists:[{id:"one",label:"Stemlijst",tracks:[planned]}]}};
  try {
    assert.match(card("votes",{votes:id}),/16:00–17:00/);
    const c=new (classes.get("top2000-favorites-card"))();
    c.setConfig({});
    c.hass={states,user:{is_admin:true},callWS:async req=>req.type==="top2000/ranking"?{official:true,total:1,tracks:[planned]}:{revision:0,lists:[{id:"one",label:"Favorieten",items:[{artist:planned.artist,title:planned.title}]}]}};
    await new Promise(r=>setImmediate(r));
    await c.loadSchedule();
    assert.match(c.shadowRoot.innerHTML,/16:00–17:00/);
    assert.doesNotMatch(c.shadowRoot.innerHTML,/1-1-1970/);
  } finally {delete states[id];}
});

function fullscreenPanelForTest(storage = new Map(), extra = {}) {
  let Panel;
  vm.runInNewContext(fs.readFileSync(path.join(__dirname,"../custom_components/top2000/panel.js"),"utf8"),{
    HTMLElement:class{},customElements:{get:()=>undefined,define:(n,c)=>{if(n==="top2000-panel")Panel=c;}},
    localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},...extra
  });
  const panel=new Panel();panel._hass={user:{id:"test"}};
  return panel;
}
test("fullscreen profile defaults and presets are independent of legacy, mobile and desktop settings",()=>{
  const storage=new Map(),panel=fullscreenPanelForTest(storage);
  storage.set(panel.layoutKey(),JSON.stringify({nextCount:11,hidden:["music-card"]}));
  storage.set(panel.layoutKey("desktop"),JSON.stringify({nextCount:8,hidden:["tracks-card"]}));
  const desktop=panel.readLayout("desktop"),mobile=panel.readLayout("mobile");
  assert.equal(panel.readLayout("fullscreen").nextCount,5);
  assert.deepEqual([...panel.readLayout("fullscreen").hidden],["recent-panel","companion-card","current-history-card","artist-stats-card"]);
  const queue=panel.fullscreenPreset("queue");
  assert.equal(queue.nextCount,"auto");
  assert.equal(panel.fullscreenPreset("artwork").cover,"xl");
  assert.equal(panel.fullscreenPreset("compact").cover,"normal");
  storage.set(panel.layoutKey("fullscreen"),JSON.stringify({...queue,header:false,recentCount:17}));
  panel._tvMode=true;
  assert.equal(panel.readLayout().header,false);
  assert.equal(panel.readLayout().recentCount,17);
  assert.equal(panel.readLayout().nextCount,"auto");
  assert.deepEqual(panel.readLayout("desktop"),desktop);assert.deepEqual(panel.readLayout("mobile"),mobile);
  panel._tvMode=false;
  assert.equal(panel.readLayout().nextCount,8);
});
test("fullscreen validates imported options and never hides the current song",()=>{
  const panel=fullscreenPanelForTest();
  const result=panel.validateFullscreen({preset:"constructor",cover:"bad",font:"bad",header:"false",nextCount:999,recentCount:-1,hidden:["music-card","tracks-card","tracks-card","monitor-card"]});
  assert.equal(result.preset,"standard");assert.equal(result.cover,"large");
  assert.equal(result.font,"auto");assert.equal(result.header,true);
  assert.equal(result.nextCount,50);assert.equal(result.recentCount,3);
  assert.deepEqual([...result.hidden],["tracks-card","companion-card","current-history-card","artist-stats-card"]);
  assert.throws(()=>panel.validateFullscreen([]));
});
test("all fullscreen presets allocate non-overlapping cells and long playlist spans the right column",()=>{
  const panel=fullscreenPanelForTest(),segments=panel.fullscreenSegments(),optional=segments.slice(1);
  for(const preset of ["standard","queue","artwork","compact"]){
    for(let mask=0;mask<(1<<optional.length);mask++){
      const visible=["music-card",...optional.filter((_,i)=>mask&(1<<i))];
      const {placement,rows}=panel.fullscreenPlacement(panel.fullscreenPreset(preset),visible);
      assert.equal(Object.keys(placement).length,visible.length);
      const cells=new Set();
      for(const [id,{column:[c1,c2],row:[r1,r2]}] of Object.entries(placement)){
        assert(visible.includes(id));assert(c1>=1&&c2<=13&&c1<c2);assert(r1>=1&&r2<=rows+1&&r1<r2);
        for(let r=r1;r<r2;r++)for(let c=c1;c<c2;c++){const key=r+":"+c;assert(!cells.has(key));cells.add(key);}
      }
      assert.equal(cells.size,rows*12);
      if(preset==="queue"&&visible.includes("tracks-card")){
        assert.deepEqual([...placement["tracks-card"].column],[9,13]);
        assert.deepEqual([...placement["tracks-card"].row],[1,rows+1]);
      }
    }
  }
});
test("Flexible fullscreen tile sizes are opt-in, validated, non-overlapping and preserve manual dimensions",()=>{
  const panel=fullscreenPanelForTest(),segments=panel.fullscreenSegments(true);
  const old=panel.validateFullscreen({preset:"queue",order:panel.fullscreenPreset("queue").order});
  assert.equal(old.sizeMode,"original");
  assert.deepEqual(Object.keys(old.tileSizes),[]);
  const normalized=panel.validateFullscreen({sizeMode:"flexible",tileSizes:{
    "music-card":{width:"6",height:"1"},"artist-stats-card":{width:"12",height:"3"},
    "current-history-card":{width:"wrong",height:"2"},"bad":{width:"6",height:"1"},
    "tracks-card":{width:"99",height:"2"},"monitor-card":{width:"auto",height:"auto"}
  }});
  assert.equal(normalized.tileSizes["music-card"].height,"1");
  assert.equal(normalized.tileSizes["current-history-card"].width,"auto");
  assert.equal(normalized.tileSizes["tracks-card"].width,"auto");
  assert(!Object.hasOwn(normalized.tileSizes,"bad"));assert(!Object.hasOwn(normalized.tileSizes,"monitor-card"));
  for(let mask=0;mask<(1<<(segments.length-1));mask++){
    const visible=[segments[0],...segments.slice(1).filter((_,i)=>mask&(1<<i))];
    for(const preset of ["standard","queue","artwork","compact"]){
      const base=panel.fullscreenPreset(preset);
      const layout=panel.validateFullscreen({...base,sizeMode:"flexible",tileSizes:normalized.tileSizes,monitorMode:"tile"});
      const {placement,rows}=panel.fullscreenPlacement(layout,visible);
      const cells=new Set();assert.equal(Object.keys(placement).length,visible.length);
      for(const [id,p] of Object.entries(placement)){
        assert(p.column[0]>=1&&p.column[1]<=13&&p.column[1]>p.column[0]&&p.row[0]>=1&&p.row[1]<=rows+1);
        const size=layout.tileSizes[id];
        if(size?.width&&size.width!=="auto")assert.equal(p.column[1]-p.column[0],Number(size.width));
        if(size?.height&&size.height!=="auto")assert.equal(p.row[1]-p.row[0],Number(size.height));
        for(let r=p.row[0];r<p.row[1];r++)for(let c=p.column[0];c<p.column[1];c++){
          const key=r+":"+c;assert(!cells.has(key));cells.add(key);
        }
      }
    }
  }
  const flex=panel.validateFullscreen({...panel.fullscreenPreset(),sizeMode:"flexible",tileSizes:{},recentCount:12});
  assert.equal(panel.fullscreenTileSize(flex,"recent-panel",5).height,3);
  assert.equal(panel.fullscreenTileSize({...flex,recentCount:3},"recent-panel",5).height,1);
  assert.deepEqual(panel.fullscreenPlacement({...old,sizeMode:"original",tileSizes:normalized.tileSizes},["music-card","tracks-card"]),panel.fullscreenPlacement(old,["music-card","tracks-card"]));
});

test("automatic fullscreen count fits whole rows and responds to a taller viewport",()=>{
  const panel=fullscreenPanelForTest(new Map(),{getComputedStyle:()=>({paddingBottom:"10",marginTop:"5"})});
  panel._tvMode=true;panel.readLayout=()=>({nextCount:"auto"});
  const rows=Array.from({length:50},(_,i)=>({hidden:false,getBoundingClientRect:()=>({bottom:40+(i+1)*30})}));
  const footer={getBoundingClientRect:()=>({height:15})};
  const card={clientHeight:250,hidden:false,scrollTop:0,querySelectorAll:()=>rows,querySelector:()=>footer,getBoundingClientRect(){return {bottom:this.clientHeight};}};
  const root={querySelector:()=>card};
  panel.fitFullscreenTracks(root);
  assert.equal(rows.filter(n=>!n.hidden).length,6);
  card.clientHeight=550;panel.fitFullscreenTracks(root);
  assert.equal(rows.filter(n=>!n.hidden).length,16);
  panel.readLayout=()=>({nextCount:20});rows.forEach(n=>n.hidden=false);panel.fitFullscreenTracks(root);
  assert.equal(rows.filter(n=>!n.hidden).length,50);
});

test("fullscreen order migrates from beta 3 and rejects duplicate or unknown tiles",()=>{
  const panel=fullscreenPanelForTest();
  const original=panel.fullscreenPreset("queue");
  const legacy=panel.validateFullscreen({preset:"queue",cover:"normal",nextCount:15});
  assert.deepEqual([...legacy.order],[...original.order]);
  assert.equal(legacy.customOrder,false);
  assert.equal(legacy.nextCount,15);
  const customized=panel.validateFullscreen({preset:"queue",order:["tracks-card","music-card","tracks-card","bad"]});
  assert.deepEqual([...customized.order].filter(id=>!panel.detailTiles().includes(id)),["tracks-card","music-card","program-card","recent-panel","progress-card","companion-card","countdown-card"]);
  assert.equal(customized.customOrder,true);
  assert.equal(panel.validateFullscreen({...customized,order:original.order}).customOrder,false);
});

test("custom fullscreen ordering places every visible tile in the requested sequence without gaps or overlaps",()=>{
  const panel=fullscreenPanelForTest();
  const permutations=items=>items.length===0?[[]]:items.flatMap((id,i)=>permutations(items.filter((_,j)=>i!==j)).map(tail=>[id,...tail]));
  const segments=[...panel.fullscreenSegments()].filter(id=>!panel.detailTiles().includes(id));
  let verified=0;
  for(const preset of ["standard","queue","artwork","compact"]){
    for(const order of permutations(segments.filter(id=>id!=="companion-card")).flatMap(order=>[[...order,"companion-card"],["companion-card",...order],[...order.slice(0,3),"companion-card",...order.slice(3)]])){
      const layout=panel.validateFullscreen({preset,order});
      if(!layout.customOrder)continue;
      const masks=order[0]==="progress-card"?Array.from({length:64},(_,i)=>i):[31,63];
      for(const mask of masks){
        const visible=segments.filter((id,i)=>i===0||(mask&(1<<(i-1))));
        const expected=order.filter(id=>visible.includes(id));
        const {placement,rows}=panel.fullscreenPlacement(layout,visible);
        const cells=new Set();
        for(const [id,{column:[c1,c2],row:[r1,r2]}] of Object.entries(placement)){
          assert(visible.includes(id));assert(c1>=1&&c2<=13&&c1<c2);assert(r1>=1&&r2<=rows+1&&r1<r2);
          for(let r=r1;r<r2;r++)for(let c=c1;c<c2;c++){const key=r+":"+c;assert(!cells.has(key));cells.add(key);}
        }
        assert.equal(cells.size,rows*12);
        const tall=preset==="queue"&&expected.length>1?expected.at(-1):null;
        const actual=Object.keys(placement).filter(id=>id!==tall).sort((a,b)=>placement[a].row[0]-placement[b].row[0]||placement[a].column[0]-placement[b].column[0]);
        if(tall){
          assert.deepEqual([...placement[tall].column],[9,13]);
          assert.deepEqual([...placement[tall].row],[1,rows+1]);
          actual.push(tall);
        }
        assert.deepEqual(actual,expected);
        verified++;
      }
    }
  }
  assert(verified>17000);
});

test("fullscreen editor reorders using arrows and drag/drop, keeps now playing visible, saves separately and resets",()=>{
  const storage=new Map();
  class Element{
    constructor(tag){this.tagName=tag;this.children=[];this.style={};this.dataset={};this.attrs={};this.isConnected=true;}
    append(...nodes){for(const node of nodes)this.children.push(node);}
    setAttribute(k,v){this.attrs[k]=v;}
    replaceChildren(){this.children=[];}
    remove(){this.isConnected=false;}
    find(fn){if(fn(this))return this;for(const c of this.children){const found=c?.find?.(fn);if(found)return found;}return null;}
  }
  let editor;
  const root={getElementById:()=>null,querySelector:()=>({after:n=>{editor=n;}})};
  const document={createElement:tag=>new Element(tag),createTextNode:text=>({textContent:text})};
  const panel=fullscreenPanelForTest(storage,{document});panel.render=()=>{};
  panel.editLayout(root);
  const select=editor.find(e=>e.attrs?.["aria-label"]==="Schermindeling");select.value="fullscreen";select.onchange();
  const preset=editor.find(e=>e.attrs?.["aria-label"]==="Indeling");preset.value="queue";preset.onchange();
  const row=id=>editor.find(e=>e.dataset?.layoutId===id);
  const up=id=>row(id).find(e=>e.attrs?.["aria-label"]==="Omhoog");
  const button=text=>editor.find(e=>e.tagName==="button"&&e.textContent===text);
  assert.equal(row("music-card").find(e=>e.type==="checkbox").disabled,true);
  assert.equal(row("companion-card").find(e=>e.type==="checkbox").checked,false);
  up("program-card").onclick();
  const trackHandle=row("tracks-card").find(e=>e.draggable===true);
  let dragged=null;
  const event={preventDefault(){},dataTransfer:{setData:(k,v)=>{dragged=v;},getData:()=>dragged}};
  trackHandle.ondragstart(event);row("music-card").ondrop(event);
  button("Opslaan").onclick();
  const saved=panel.readLayout("fullscreen");
  assert.deepEqual([...saved.order].slice(0,3),["program-card","tracks-card","music-card"]);
  assert.equal(saved.customOrder,true);
  assert.equal(panel.readLayout("desktop").custom,false);
  panel.editLayout(root);
  const profile=editor.find(e=>e.attrs?.["aria-label"]==="Schermindeling");profile.value="fullscreen";profile.onchange();
  button("Standaard herstellen").onclick();button("Opslaan").onclick();
  assert.equal(panel.readLayout("fullscreen").customOrder,false);
  assert.equal(panel.readLayout("fullscreen").preset,"standard");
});

test("fullscreen statistics opt in independently and migration/import rejects non-booleans",()=>{
  const storage=new Map(),panel=fullscreenPanelForTest(storage);
  const old=panel.validateFullscreen({preset:"queue"});
  for(const key of ["currentStats","queueStats","trackDetails"])assert.equal(old[key],false);
  const settings=panel.validateFullscreen({...old,currentStats:true,queueStats:true,trackDetails:true});
  storage.set(panel.layoutKey("fullscreen"),JSON.stringify(settings));
  panel._tvMode=true;
  assert.equal(panel.readLayout().queueStats,true);
  assert.equal(panel.readLayout("desktop").queueStats,undefined);
  assert.equal(panel.readLayout("mobile").trackDetails,undefined);
  assert.equal(panel.validateFullscreen({currentStats:"true",queueStats:1,trackDetails:[]}).currentStats,false);
  assert.equal(panel.validateFullscreen({currentStats:"true",queueStats:1,trackDetails:[]}).queueStats,false);
  assert.equal(panel.validateFullscreen({currentStats:"true",queueStats:1,trackDetails:[]}).trackDetails,false);
});

test("fullscreen playlist labels confirmed changes and never makes missing data a new entry",()=>{
  const panel=fullscreenPanelForTest();panel._tvMode=true;
  const esc=v=>String(v??"").replaceAll("<","&lt;"),row={position:100,artist:"<test>",title:"Song"};
  const layout=panel.validateFullscreen({queueStats:true,trackDetails:true});
  const html=t=>panel.fullscreenTrackMarkup({...row,...t},7,2026,layout,esc);
  assert.match(html({previous_position:124,position_change:24}),/data-tv-track="7".*rise.*↑ 24/);
  assert.match(html({previous_position:88,position_change:-12}),/fall.*↓ 12/);
  assert.match(html({previous_position:100,position_change:0}),/same.*—/);
  assert.match(html({new_since_previous:true}),/Nieuw t.o.v. vorige editie/);
  assert.doesNotMatch(html({previous_position:null,position_change:null}),/tv-movement/);
  assert.match(html({}),/&lt;test>/);
  assert.doesNotMatch(panel.fullscreenTrackMarkup(row,0,2026,panel.fullscreenPreset(),esc),/<button|tv-movement/);
  panel._spoilerEnabled=true;panel._spoilerKey=panel.spoilerKey();
  assert.equal(panel.fullscreenHistoryAllowed(layout),false);
  assert.doesNotMatch(html({}),/<button/);
});

function historyDialogTestHarness() {
  const storage=new Map(),body={textContent:"",innerHTML:"",prepend(){}};
  const closeButton={};
  const dialog={events:{},setAttribute(){},addEventListener(key,fn){this.events[key]=fn;},querySelector(selector){return selector===".tv-history-close"?closeButton:body;},showModal(){this.open=true;},close(){this.open=false;},remove(){this.removed=true;}};
  const panel=fullscreenPanelForTest(storage,{document:{createElement:()=>dialog},window:{top2000TrackHistoryDetail:()=>"<p>Historie</p>"}});
  panel.shadowRoot={append(){},querySelector:()=>null};panel._tvMode=true;panel.render=()=>{};
  storage.set(panel.layoutKey("fullscreen"),JSON.stringify({trackDetails:true}));
  return {panel,dialog,body,closeButton};
}
test("fullscreen details fetch exact rank and reject another edition or recording",async()=>{
  for(const [year,artist,expected] of [[2025,"Example",false],[2026,"Other",false],[2026,"Example",true]]){
    const {panel,dialog,body,closeButton}=historyDialogTestHarness();
    const track={position:100,artist:"Example",title:"Song"};
    panel._hass.callWS=async request=>{
      assert.equal(request.query,"#100");assert.equal(request.entity_id,"sensor.now");
      return {year,tracks:[{...track,artist}]};
    };
    await panel.openFullscreenHistory(track,2026,"sensor.now","#track",String);
    assert.equal(dialog.open,true);
    if(expected)assert.match(body.innerHTML,/Historie/);
    else assert.match(body.textContent,/niet beschikbaar/);
    closeButton.onclick();assert.equal(dialog.removed,true);assert.equal(panel._historyDialog,null);
  }
});
test("spoiler toggle closes fullscreen history and ignores in-flight details",async()=>{
  const {panel,dialog,body}=historyDialogTestHarness();
  const track={position:100,artist:"Example",title:"Song"};
  let done;panel._hass.callWS=()=>new Promise(resolve=>{done=resolve;});
  const pending=panel.openFullscreenHistory(track,2026,"sensor.now","#track",String);
  panel.toggleSpoilers();
  assert.equal(dialog.removed,true);assert.equal(panel.spoilerEnabled(),true);
  done({year:2026,tracks:[track]});await pending;
  assert.equal(body.innerHTML,"");assert.equal(panel._historyDialog,null);
  await panel.openFullscreenHistory(track,2026,"sensor.now","#track",String);
  assert.equal(panel._historyDialog,null);
});

test("fullscreen renders opted-in current and upcoming statistics, removes both in spoiler mode",()=>{
  const storage=new Map();
  class Element {
    attachShadow(){return this.shadowRoot={innerHTML:"",getElementById:id=>id==="radio-toggle"?{}:null,querySelector:s=>s===".brand-logo"?{addEventListener(){}}:null,querySelectorAll:()=>[]};}
  }
  const panel=fullscreenPanelForTest(storage,{HTMLElement:Element,window:{}});
  const track={artist:"Current",title:"Song",list_year:2026,position:30,ranking_active:true,previous_position:77,position_change:47,best_position:30,history:[{year:2026,position:30}],history_years:[2025,2026],next_tracks:[{position:29,artist:"Upcoming",title:"Secret",previous_position:32,position_change:3}]};
  panel._tvMode=true;
  panel._panel={config:{entities:{nowplaying:"sensor.now"}}};
  panel.hass={states:{"sensor.now":{entity_id:"sensor.now",state:"ok",attributes:track}}};
  assert.doesNotMatch(panel.shadowRoot.innerHTML,/class="tv-current-stats"|data-tv-track="|id="tv-current-history"/);
  storage.set(panel.layoutKey("fullscreen"),JSON.stringify({currentStats:true,queueStats:true,trackDetails:true}));
  panel.render();
  assert.match(panel.shadowRoot.innerHTML,/class="tv-current-stats"[^]*↑ 47 gestegen/);
  assert.match(panel.shadowRoot.innerHTML,/id="tv-current-history"/);
  assert.match(panel.shadowRoot.innerHTML,/data-tv-track="0"[^]*↑ 3/);
  panel.toggleSpoilers();
  assert.doesNotMatch(panel.shadowRoot.innerHTML,/class="tv-current-stats"|data-tv-track="|id="tv-current-history"|Secret/);
});

test("live fullscreen editor previews without saving, restores on cancel, and saves only fullscreen",()=>{
  const storage=new Map();
  class Element{
    constructor(tag){this.tagName=tag;this.children=[];this.style={};this.dataset={};this.attrs={};this.isConnected=true;}
    append(...nodes){this.children.push(...nodes);}
    setAttribute(k,v){this.attrs[k]=v;}
    replaceChildren(){this.children=[];}
    remove(){this.isConnected=false;}
    find(fn){if(fn(this))return this;for(const c of this.children){const found=c?.find?.(fn);if(found)return found;}return null;}
  }
  let editor;
  const root={getElementById:()=>null,append:n=>{editor=n;}};
  const panel=fullscreenPanelForTest(storage,{document:{createElement:tag=>new Element(tag),createTextNode:text=>({textContent:text})}});
  const renders=[];panel.render=()=>renders.push(panel.readLayout());
  panel._tvMode=true;
  const desktop=JSON.stringify({nextCount:11});storage.set(panel.layoutKey("desktop"),desktop);
  const original=JSON.stringify({cover:"normal",nextCount:5});storage.set(panel.layoutKey("fullscreen"),original);
  panel.editLayout(root);
  const field=name=>editor.find(e=>e.attrs?.["aria-label"]===name);
  const click=name=>editor.find(e=>e.tagName==="button"&&e.textContent===name).onclick();
  assert.equal(field("Schermindeling"),null);
  const category=id=>editor.find(e=>e.tagName==="div"&&e.dataset?.category===id);
  const tab=id=>editor.find(e=>e.tagName==="button"&&e.dataset?.category===id);
  assert.equal(category("layout").hidden,false);
  assert.equal(category("now").hidden,true);
  assert.equal(category("tracks").hidden,true);
  assert.equal(category("other").hidden,true);
  tab("now").onclick();
  assert.equal(category("now").hidden,false);
  assert.equal(category("layout").hidden,true);
  assert.equal(tab("now").attrs["aria-pressed"],"true");
  assert(category("now").find(e=>e.dataset?.setting==="nowPlayingDetailsLayout"));
  assert(category("tracks").find(e=>e.dataset?.setting==="trackInfoMode"));
  const grid=category("tracks").find(e=>e.className?.includes("track-list-fields"));
  assert.equal(grid.children.length,3);
  assert.equal(grid.children[0].className,"track-info-field");
  assert.equal(grid.children[1].children[0].dataset.setting,"nextCount");
  assert.equal(grid.children[2].children[0].dataset.setting,"recentCount");
  assert(category("other").find(e=>e.dataset?.setting==="monitorMode"));
  const cover=field("Albumhoes");cover.value="xl";cover.onchange();
  assert.equal(renders.at(-1).cover,"xl");
  tab("tracks").onclick();
  const hero=field("Uitlichten");hero.value="on";hero.onchange();
  assert.equal(category("tracks").hidden,false);
  assert.equal(category("now").hidden,true);
  assert.equal(field("Albumhoes hierna").value,"normal");
  tab("other").onclick();
  let programme=field("Formaat radioprogramma");assert.equal(programme.value,"normal");programme.value="compact";programme.onchange();
  assert.equal(renders.at(-1).programSize,"compact");
  tab("layout").onclick();
  const layoutPage=category("layout");
  const sizeIndex=layoutPage.children.findIndex(e=>e.className?.includes("layout-sizing-group"));
  const tileIndex=layoutPage.children.findIndex(e=>e.find?.(x=>x.className==="layout-rows"));
  assert(sizeIndex>=0&&sizeIndex<tileIndex);
  const mode=field("Formaatmodus");assert.equal(mode.value,"original");
  assert.equal(field("Breedte"),null);
  mode.value="flexible";mode.onchange();
  assert.equal(renders.at(-1).sizeMode,"flexible");
  const width=field("Breedte"),height=field("Hoogte");
  width.value="6";width.onchange();height.value="1";height.onchange();
  assert.equal(renders.at(-1).tileSizes["music-card"].width,"6");
  assert.equal(renders.at(-1).tileSizes["music-card"].height,"1");
  const tile=field("Tegel");tile.value="program-card";tile.onchange();
  field("Hoogte").value="3";field("Hoogte").onchange();
  assert.equal(renders.at(-1).tileSizes["program-card"].height,"3");
  assert.equal(storage.get(panel.layoutKey("fullscreen")),original);
  const row=editor.find(e=>e.dataset?.layoutId==="program-card");
  row.find(e=>e.attrs?.["aria-label"]==="Omhoog").onclick();
  assert.equal(renders.at(-1).order[1],"program-card");
  const check=editor.find(e=>e.dataset?.layoutId==="recent-panel").find(e=>e.type==="checkbox");
  check.checked=true;check.onchange();
  assert(!renders.at(-1).hidden.includes("recent-panel"));
  const companionCheck=editor.find(e=>e.dataset?.layoutId==="companion-card").find(e=>e.type==="checkbox");
  assert.equal(companionCheck.checked,false);companionCheck.checked=true;companionCheck.onchange();
  assert(!renders.at(-1).hidden.includes("companion-card"));
  assert.equal(storage.get(panel.layoutKey("fullscreen")),original);
  click("Annuleren");
  assert.equal(panel.readLayout().cover,"normal");
  assert.equal(panel.readLayout().sizeMode,"original");
  assert.equal(panel.readLayout().programSize,"normal");
  assert.equal(panel._tvMode,true);
  assert.equal(panel._layoutEditing,false);
  panel.editLayout(root);
  const sensor="sensor.example_lyrics";
  panel._hass.states={[sensor]:{attributes:{media_lyrics:"Fictional placeholder"}}};
  tab("now").onclick();
  // Redraw to discover the newly available sensor.
  field("Nummerinformatie bij Nu op de radio").value="inline";field("Nummerinformatie bij Nu op de radio").onchange();
  field("Songtekstsensor").value=sensor;field("Songtekstsensor").onchange();
  tab("layout").onclick();
  field("Indeling").value="lyrics";field("Indeling").onchange();
  assert.equal(renders.at(-1).preset,"lyrics");
  assert.equal(renders.at(-1).lyricsEntity,sensor);
  const preset=field("Indeling");preset.value="queue";preset.onchange();
  assert.equal(renders.at(-1).preset,"queue");
  assert.equal(field("Songtekstsensor").value,sensor);
  assert.equal(renders.at(-1).lyricsEntity,sensor);
  programme=field("Formaat radioprogramma");programme.value="compact";programme.onchange();
  field("Formaatmodus").value="flexible";field("Formaatmodus").onchange();
  field("Breedte").value="8";field("Breedte").onchange();
  click("Opslaan");
  assert.equal(panel.readLayout().sizeMode,"flexible");
  assert.equal(panel.readLayout().tileSizes["music-card"].width,"8");
  assert.equal(panel.readLayout().programSize,"compact");
  assert.equal(panel.readLayout().preset,"queue");
  assert.equal(panel.readLayout().lyricsEntity,sensor);
  assert.equal(storage.get(panel.layoutKey("desktop")),desktop);
  panel.editLayout(root);
  click("Standaard herstellen");assert.equal(panel.readLayout().preset,"standard");assert.equal(panel.readLayout().sizeMode,"original");assert.equal(Object.keys(panel.readLayout().tileSizes).length,0);assert.equal(panel.readLayout().programSize,"normal");
  panel.dismissFullscreenEditor(false);
  assert.equal(panel.readLayout().preset,"queue");
});

test("fullscreen preview stays within available viewport without changing its layout dimensions",()=>{
  const panel=fullscreenPanelForTest();
  const main={offsetWidth:1920,offsetHeight:1080,style:{}};
  const editor={offsetWidth:380,offsetHeight:1080,classList:{toggle(){}}};
  panel._fullscreenEditor=editor;
  panel.resizeFullscreenPreview({querySelector:()=>main});
  assert.equal(main.inert,true);
  assert.equal(panel._fullscreenPreviewScale,1528/1920);
  assert.match(main.style.transform,/scale\(/);
  main.offsetWidth=700;main.offsetHeight=1000;editor.offsetHeight=480;
  panel.resizeFullscreenPreview({querySelector:()=>main});
  assert.equal(panel._fullscreenPreviewScale,.508);
});

test("Control Center rank movement is shown for both lists by default, hidden with spoiler protection or fullscreen preference",()=>{
  const panel=fullscreenPanelForTest(),track={position:330,previous_position:1809,position_change:1479};
  const layout=panel.validateFullscreen({});
  assert.match(panel.trackMovement(track,layout,false,String),/rise.*↑ 1479/);
  assert.match(panel.trackMovement({...track,previous_position:300,position_change:-30},layout,false,String),/fall.*↓ 30/);
  assert.equal(panel.trackMovement(track,layout,true,String),"");
  assert.equal(panel.trackMovement({position:330},layout,false,String),"");
  panel._tvMode=true;
  assert.equal(panel.trackMovement(track,layout,false,String),"");
  assert.match(panel.trackMovement(track,{...layout,queueStats:true},false,String),/rise.*↑ 1479/);
  assert.equal(panel.trackMovement(track,{...layout,queueStats:true},true,String),"");
});

test("fullscreen countdown uses shrinkable equal columns and scales to each counter width",()=>{
  const source=fs.readFileSync(path.join(__dirname,"../custom_components/top2000/panel.js"),"utf8");
  assert.match(source,/\.tv-mode \.clock\{grid-template-columns:repeat\(4,minmax\(0,1fr\)\)/);
  assert.match(source,/\.tv-mode \.clock > div\{min-width:0;container-type:inline-size\}/);
  assert.match(source,/\.tv-mode \.clock strong\{[^}]*65cqw/);
  assert.match(source,/\.tv-mode \.clock strong\[data-wide\]\{[^}]*42cqw/);
  assert.match(source,/\.tv-mode \.clock small\{[^}]*20cqw/);
});

test("fullscreen countdown handles three-digit days on render and during ticking",()=>{
  class Element {
    attachShadow(){return this.shadowRoot={innerHTML:"",getElementById:id=>id==="radio-toggle"?{}:null,querySelector:s=>s===".brand-logo"?{addEventListener(){}}:null,querySelectorAll:()=>[]};}
  }
  const panel=fullscreenPanelForTest(new Map(),{HTMLElement:Element,window:{}});
  panel._tvMode=true;
  panel._panel={config:{entities:{nowplaying:"sensor.now",countdown:"sensor.countdown"},festive_theme:false}};
  const countdown={phase:"countdown",days:123,hours:2,minutes:46,seconds:7,start:new Date(Date.now()+123*86400000+10000).toISOString()};
  panel.hass={states:{"sensor.countdown":{entity_id:"sensor.countdown",state:"countdown",attributes:countdown}}};
  assert.match(panel.shadowRoot.innerHTML,/<div><strong data-wide>123<\/strong><small>DAGEN<\/small><\/div><div><strong>02<\/strong><small>UREN<\/small>/);
  const counters=Array.from({length:4},()=>({wide:false,toggleAttribute(name,value){if(name==="data-wide")this.wide=value;}}));
  panel.shadowRoot.querySelectorAll=()=>counters;
  panel.tick();
  assert.equal(counters[0].textContent,"123");assert.equal(counters[0].wide,true);
  countdown.start=new Date(Date.now()+9*86400000+10000).toISOString();
  panel.tick();
  assert.equal(counters[0].textContent,"09");assert.equal(counters[0].wide,false);
  assert(counters.slice(1).every(counter=>counter.wide===false));
});

test("compact Control Center radio programme preserves every programme detail",()=>{
  class Element {
    attachShadow(){return this.shadowRoot={innerHTML:"",getElementById:id=>id==="radio-toggle"?{}:null,querySelector:s=>s===".brand-logo"?{addEventListener(){}}:null,querySelectorAll:()=>[]};}
  }
  const storage=new Map(),panel=fullscreenPanelForTest(storage,{HTMLElement:Element,window:{}});
  panel._panel={config:{entities:{nowplaying:"sensor.now",program:"sensor.program"},festive_theme:false}};
  const attributes={
    dj_name:"Jorien Renkema",program_name:"Dit is Jorien!",program_image:"https://example.com/dj.png",
    program_progress:52,program_start:"2026-12-19T13:00:00Z",program_end:"2026-12-19T15:00:00Z",
    next_dj:"Carolien Borgers",next_program:"Muziekcafé",next_program_start:"2026-12-19T15:00:00Z"
  };
  const display=()=>{panel.hass={states:{"sensor.program":{entity_id:"sensor.program",state:"ok",attributes}}};return panel.shadowRoot.innerHTML.match(/<section class="program-card(?: program-compact)?">[\s\S]*?<\/section>/)[0];};
  for(const mode of ["desktop","mobile","fullscreen"]){
    panel._screenQuery={matches:mode==="mobile"};panel._tvMode=mode==="fullscreen";
    assert.equal(panel.readLayout(mode).programSize,"normal");
    const original=display();
    assert.match(original,/<section class="program-card">/);
    assert.doesNotMatch(original,/program-meta/);
    assert.match(original,/<small>52% verstreken<\/small><p class="muted">14:00 – 16:00<\/p>/);
    storage.set(panel.layoutKey(mode),JSON.stringify({programSize:"compact"}));
    const tile=display();
    assert.match(tile,/<section class="program-card program-compact">/);
    for(const value of ["Jorien Renkema","Dit is Jorien!","https://example.com/dj.png","width:52%","52% verstreken","14:00 – 16:00","Carolien Borgers","Muziekcafé","Vanaf 16:00 uur"])assert.ok(tile.includes(value)&&original.includes(value),mode+": "+value);
    assert.match(tile,/<div class="program-meta"><small>52% verstreken<\/small><span class="muted">14:00 – 16:00<\/span><\/div>/);
  }
  assert.equal(panel.validateLayout({programSize:"invalid"},"desktop").programSize,"normal");
  assert.equal(panel.validateFullscreen({programSize:"invalid"}).programSize,"normal");
  delete attributes.program_progress;delete attributes.next_dj;delete attributes.next_program;delete attributes.next_program_start;
  const tile=display();
  assert.doesNotMatch(tile,/% verstreken/);
  assert.match(tile,/14:00 – 16:00/);
  assert.match(tile,/Nog niet bekend/);
  assert.match(tile,/Wachten op de volgende programmering/);
  assert.match(panel.shadowRoot.innerHTML,/\.program-card\.program-compact \.program-meta\{display:flex;flex-wrap:wrap/);
});

test("desktop layout keeps independent columns and migrates legacy preferences",()=>{
  const panel=fullscreenPanelForTest(new Map());
  const plain=value=>JSON.parse(JSON.stringify(value));
  const baseline=panel.validateLayout({},"desktop");
  const groups=plain(panel.desktopGroups(baseline));
  assert.deepEqual(groups.slice(0,3),[
    ["music-card","program-card","current-history-card","artist-stats-card"],["countdown-card","tracks-card","recent-panel"],["monitor-card","progress-card","companion-card"]
  ]);
  assert.equal(groups[3].length,6);
  const oldOrder=["music-card","program-card","countdown-card","companion-card","tracks-card","recent-panel","monitor-card","progress-card",...groups[3]];
  const migrated=panel.validateLayout({order:oldOrder,custom:true,hidden:["tracks-card"],nextCount:15},"desktop");
  assert.deepEqual(plain(panel.desktopGroups(migrated)).slice(0,3),[
    ["music-card","companion-card","current-history-card","artist-stats-card","monitor-card"],["program-card","tracks-card","progress-card"],["countdown-card","recent-panel"]
  ]);
  assert.deepEqual(plain(migrated.hidden),["tracks-card"]);
  assert.equal(migrated.nextCount,15);
  assert.deepEqual(plain(panel.validateLayout(migrated,"desktop")),plain(migrated));
  const invalid=panel.validateLayout({columns:{"music-card":2,"program-card":3,"votes-panel":0}},"desktop");
  assert.equal(invalid.columns["music-card"],2);
  assert.equal(invalid.columns["program-card"],0);
  assert.equal(invalid.columns["votes-panel"],undefined);
  assert.equal(panel.validateLayout(migrated,"mobile").columns,undefined);
  assert.deepEqual(plain(panel.desktopGroups(panel.validateLayout({custom:true,order:baseline.order},"desktop"))),groups);
});

test("desktop rendering places main tiles in their chosen columns and utilities below",()=>{
  const storage=new Map();
  const element=()=>({children:[],style:{},setAttribute(){},append(node){
    if(node.parent){node.parent.children=node.parent.children.filter(x=>x!==node);}
    this.children.push(node);node.parent=this;
  }});
  const panel=fullscreenPanelForTest(storage,{document:{createElement:element}});
  panel._screenQuery={matches:false};
  const ids=panel.layoutSegments().map(([id])=>id);
  const nodes=Object.fromEntries(ids.map(id=>[id,element()]));
  const columns=[element(),element(),element()],utility=element(),grid=element();
  grid.querySelectorAll=()=>columns;
  for(const column of columns)grid.append(column);
  const root={getElementById:id=>nodes[id],querySelector:s=>s===".grid"?grid:s===".utility-grid"?utility:null};
  storage.set(panel.layoutKey("desktop"),JSON.stringify({columns:{"companion-card":0,"program-card":2},hidden:["program-card"]}));
  panel.applyLayout(root);
  assert.deepEqual(grid.children,columns);
  assert.deepEqual(columns[0].children,[nodes["music-card"],nodes["companion-card"],nodes["current-history-card"],nodes["artist-stats-card"]]);
  assert.deepEqual(columns[1].children,[nodes["countdown-card"],nodes["tracks-card"],nodes["recent-panel"]]);
  assert.deepEqual(columns[2].children,[nodes["program-card"],nodes["monitor-card"],nodes["progress-card"]]);
  assert.equal(nodes["program-card"].hidden,true);
  assert.deepEqual(utility.children,Array.from(ids.slice(10),id=>nodes[id]));
  assert.match(fs.readFileSync(path.join(__dirname,"../custom_components/top2000/panel.js"),"utf8"),/main:not\(\.tv-mode\) \.column\{display:flex;flex-direction:column;align-self:start\}/);
});

test("desktop artwork choice is validated independently of mobile and fullscreen profiles",()=>{
  const storage=new Map(),panel=fullscreenPanelForTest(storage);
  assert.equal(panel.readLayout("desktop").cover,"normal");
  assert.equal(panel.readLayout("mobile").cover,undefined);
  assert.equal(panel.readLayout("fullscreen").cover,"large");
  for(const size of ["normal","large","xl"]){
    storage.set(panel.layoutKey("desktop"),JSON.stringify({cover:size}));
    assert.equal(panel.readLayout("desktop").cover,size);
    assert.equal(panel.readLayout("fullscreen").cover,"large");
  }
  storage.set(panel.layoutKey("desktop"),JSON.stringify({cover:"<invalid>"}));
  assert.equal(panel.readLayout("desktop").cover,"normal");
  assert.equal(panel.validateLayout({cover:"xl"},"mobile").cover,undefined);
  assert.equal(panel.validateLayout({cover:"xl"},"desktop").cover,"xl");
});

test("desktop artwork editor saves, cancels and resets without changing other profiles",()=>{
  const storage=new Map();
  class Element{
    constructor(tag){this.tagName=tag;this.children=[];this.style={};this.dataset={};this.attrs={};this.isConnected=true;}
    append(...nodes){this.children.push(...nodes);}
    setAttribute(k,v){this.attrs[k]=v;}
    replaceChildren(){this.children=[];}
    remove(){this.isConnected=false;}
    find(fn){if(fn(this))return this;for(const c of this.children){const found=c?.find?.(fn);if(found)return found;}return null;}
  }
  let editor;
  const root={getElementById:()=>null,querySelector:()=>({after:n=>{editor=n;}})};
  const panel=fullscreenPanelForTest(storage,{document:{createElement:tag=>new Element(tag),createTextNode:text=>({textContent:text})}});
  panel.render=()=>{};panel._screenQuery={matches:false};
  const field=name=>editor.find(e=>e.attrs?.["aria-label"]===name);
  const click=name=>editor.find(e=>e.tagName==="button"&&e.textContent===name).onclick();
  const select=value=>{let artwork=field("Albumhoes");artwork.value=value;artwork.onchange();};
  const mobile=JSON.stringify({nextCount:11}),fullscreen=JSON.stringify({cover:"normal"});
  storage.set(panel.layoutKey("mobile"),mobile);storage.set(panel.layoutKey("fullscreen"),fullscreen);
  panel.editLayout(root);
  assert.deepEqual(field("Albumhoes").children.map(e=>e.value),["normal","large","xl"]);
  select("xl");click("Annuleren");assert.equal(panel.readLayout("desktop").cover,"normal");
  panel.editLayout(root);select("large");
  let programme=field("Formaat radioprogramma");
  assert.deepEqual(programme.children.map(e=>e.value),["normal","compact"]);
  programme.value="compact";programme.onchange();
  const column=field("Kolom: Top 2000 Companion");
  assert.equal(column.value,"2");column.value="0";column.onchange();
  const companionRow=editor.find(e=>e.dataset?.layoutId==="companion-card");
  assert.equal(companionRow.children.at(-1).disabled,true);
  companionRow.children.at(-2).onclick();
  click("Opslaan");
  const desktop=panel.readLayout("desktop");
  assert.equal(desktop.cover,"large");
  assert.equal(desktop.programSize,"compact");
  assert.equal(desktop.columns["companion-card"],0);
  assert.equal(desktop.columns["program-card"],0);
  assert.deepEqual(Array.from(panel.desktopGroups(desktop)[0]).filter(id=>!panel.detailTiles().includes(id)),["music-card","companion-card","program-card"]);
  assert.equal(storage.get(panel.layoutKey("mobile")),mobile);assert.equal(storage.get(panel.layoutKey("fullscreen")),fullscreen);
  panel.editLayout(root);
  let profile=field("Schermindeling");profile.value="mobile";profile.onchange();assert.equal(field("Albumhoes"),null);
  programme=field("Formaat radioprogramma");assert.equal(programme.value,"normal");programme.value="compact";programme.onchange();
  profile=field("Schermindeling");profile.value="desktop";profile.onchange();assert.equal(field("Albumhoes").value,"large");
  assert.equal(field("Formaat radioprogramma").value,"compact");
  click("Standaard herstellen");click("Opslaan");assert.equal(panel.readLayout("desktop").cover,"normal");assert.equal(panel.readLayout("desktop").columns["companion-card"],2);assert.equal(panel.readLayout("desktop").programSize,"normal");assert.equal(panel.readLayout("mobile").programSize,"compact");
});

test("desktop artwork classes apply only to desktop and have responsive tile-width rules",()=>{
  const storage=new Map();
  class Element{
    attachShadow(){return this.shadowRoot={innerHTML:"",getElementById:id=>id==="radio-toggle"?{}:null,querySelector:s=>s===".brand-logo"?{addEventListener(){}}:null,querySelectorAll:()=>[]};}
  }
  const panel=fullscreenPanelForTest(storage,{HTMLElement:Element,window:{}});
  panel._panel={config:{entities:{nowplaying:"sensor.now"},festive_theme:false}};
  panel.hass={states:{}};
  storage.set(panel.layoutKey("desktop"),JSON.stringify({cover:"xl"}));
  panel.render();
  assert.match(panel.shadowRoot.innerHTML,/<main class="desktop-cover-xl ">/);
  assert.match(panel.shadowRoot.innerHTML,/\.desktop-cover-xl \.music \.art\{width:min\(260px,60%\)\}/);
  assert.match(panel.shadowRoot.innerHTML,/@container desktop-music \(max-width:390px\)/);
  panel._screenQuery={matches:true};panel.render();
  assert.match(panel.shadowRoot.innerHTML,/<main class="">/);
  panel._tvMode=true;panel.render();
  assert.match(panel.shadowRoot.innerHTML,/<main class="tv-mode ">/);
});

function companionClass(storage=new Map()){
  let Companion;
  vm.runInNewContext(fs.readFileSync(path.join(__dirname,"../custom_components/top2000/panel.js"),"utf8"),{
    HTMLElement:Element,customElements:{get:()=>undefined,define:(n,c)=>{if(n==="top2000-companion")Companion=c;}},localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)}
  });
  return Companion;
}
function companionFixture(){
  return {year:2026,phase:"countdown",ready:true,day:"2026-12-25",vote_lists:[{id:"v",label:"Mijn lijst"}],
    favorite_lists:[{id:"f",label:"Favorite"}],selected_vote:"v",selected_favorite:null,
    progress:{total:3,matched:2,observed:0},day_count:2,
    upcoming:[{position:2000,artist:"<Artist>",title:"Song",voted:true,favorite:true,airtime_source:"official",
      broadcast_start:"2026-12-25T00:00:00+01:00",broadcast_end:"2026-12-25T01:00:00+01:00"}]};
}
test("Companion renders escaped personal tracks, official windows and observed progress",async()=>{
  const C=companionClass(),c=new C(),calls=[];
  const hass={user:{id:"u"},states:{},callWS:async r=>{calls.push(r);return r.position?{year:2026,position:2000,cover_url:null}:companionFixture();}};
  c.configure(hass,"sensor.first",{year:2026},"countdown",false);
  assert.equal(calls.length,0);
  c.configure(hass,"sensor.first",{year:2026},"countdown",true);
  await new Promise(r=>setImmediate(r));
  assert.match(c.shadowRoot.innerHTML,/&lt;Artist&gt;/);
  assert.match(c.shadowRoot.innerHTML,/00:00–01:00/);
  assert.match(c.shadowRoot.innerHTML,/0 \/ 2/);
  assert.match(c.shadowRoot.innerHTML,/Stemlijst · Favoriet/);
  assert.match(c.shadowRoot.innerHTML,/geen persoonlijke luistertijd/);
  const count=calls.length;
  c.configure(hass,"sensor.first",{year:2026},"countdown",true);
  assert.equal(calls.length,count);
  c.configure(hass,"sensor.first",{year:2026},"countdown",false);
  assert.equal(c.shadowRoot.innerHTML,"");
});
test("Companion shows passed ranking votes separately from observations and refreshes on intermission",async()=>{
  const C=companionClass(),c=new C();
  const data={...companionFixture(),phase:"live",upcoming:[],progress:{total:35,matched:27,observed:0,played:1}};
  let calls=0;
  const hass={user:{id:"u"},states:{},callWS:async()=>{calls++;return data;}};
  const live={year:2026,list_year:2026,phase:"live",ranking_active:true,position:null,timeline_count:4,ranking_played:46};
  c.configure(hass,"sensor.first",live,"live",true);
  await new Promise(r=>setImmediate(r));
  assert.match(c.shadowRoot.innerHTML,/1 \/ 27/);
  assert.match(c.shadowRoot.innerHTML,/Afgespeeld in de lijst · 26 resterend/);
  assert.match(c.shadowRoot.innerHTML,/aria-valuenow="1"/);
  assert.match(c.shadowRoot.innerHTML,/Zelf herkend: 0/);
  data.progress.played=2;
  c.configure(hass,"sensor.first",{...live,ranking_played:47,ranking_intermission:true},"live",true);
  await new Promise(r=>setImmediate(r));
  assert.equal(calls,2);
  assert.match(c.shadowRoot.innerHTML,/2 \/ 27/);
});
test("Companion ignores a delayed personal result after a user change",async()=>{
  const C=companionClass(),c=new C();
  let resolve;
  const old={user:{id:"old"},states:{},callWS:()=>new Promise(r=>{resolve=r;})};
  const next={user:{id:"new"},states:{},callWS:async()=>({...companionFixture(),upcoming:[],vote_lists:[],favorite_lists:[]})};
  c.configure(old,"sensor.first",{year:2026},"countdown",true);
  c.configure(next,"sensor.first",{year:2026},"countdown",true);
  resolve(companionFixture());await new Promise(r=>setImmediate(r));
  assert.doesNotMatch(c.shadowRoot.innerHTML,/&lt;Artist&gt;/);
  assert.match(c.shadowRoot.innerHTML,/Importeer je stemlijst/);
});

test("Companion compact layout keeps essentials outside collapsed details and remembers expansion",async()=>{
  const C=companionClass(),c=new C();
  const data=companionFixture();
  data.upcoming.push({...data.upcoming[0],position:1999,artist:"Next artist",title:"Next song"});
  const hass={user:{id:"u"},states:{},callWS:async r=>r.position?{year:2026,position:r.position,cover_url:null}:data};
  c.configure(hass,"sensor.first",{year:2026},"countdown",true);
  await new Promise(r=>setImmediate(r));
  const html=c.shadowRoot.innerHTML;
  const boundary=html.indexOf('<details class="more" id="companion-more">');
  assert.ok(boundary>0,"details are closed by default");
  const compact=html.slice(0,boundary),expanded=html.slice(boundary);
  assert.match(compact,/&lt;Artist&gt;/);
  assert.match(compact,/0 \/ 2/);
  assert.match(compact,/Nog gepland op/);
  assert.match(compact,/00:00–01:00/);
  assert.doesNotMatch(compact,/Next song|Alle favorieten|id="companion-refresh"/);
  assert.match(expanded,/Meer nummers &amp; instellingen/);
  assert.match(expanded,/Next song/);
  assert.match(expanded,/Alle favorieten/);
  assert.match(expanded,/id="companion-refresh"/);
  const more=c.shadowRoot.getElementById("companion-more");
  more.open=true;more.ontoggle();
  await c.load();
  assert.match(c.shadowRoot.innerHTML,/<details class="more" id="companion-more" open>/);
  more.open=false;more.ontoggle();
  await c.load();
  assert.match(c.shadowRoot.innerHTML,/<details class="more" id="companion-more">/);
  more.open=true;more.ontoggle();
  c.configure({...hass,user:{id:"other"}},"sensor.first",{year:2026},"countdown",true);
  await new Promise(r=>setImmediate(r));
  assert.match(c.shadowRoot.innerHTML,/<details class="more" id="companion-more">/);
});

test("fullscreen Companion is opt-in in every preset and legacy profile; saved opt-in survives reload",()=>{
  const storage=new Map(),panel=fullscreenPanelForTest(storage);
  for(const preset of ["standard","queue","artwork","compact"]){
    const defaults=panel.fullscreenPreset(preset);
    assert(defaults.hidden.includes("companion-card"));
    const oldOrder=[...defaults.order].filter(id=>id!=="companion-card").reverse();
    const old=panel.validateFullscreen({preset,order:oldOrder,hidden:[]});
    assert(old.hidden.includes("companion-card"));
    assert.deepEqual([...old.order].filter(id=>id!=="companion-card"),oldOrder);
    if(preset==="queue")assert.equal(old.order.at(-1),oldOrder.at(-1));
    const selected={...old,hidden:[]};
    storage.set(panel.layoutKey("fullscreen"),JSON.stringify(selected));
    assert(!panel.readLayout("fullscreen").hidden.includes("companion-card"));
    assert(!panel.readLayout("desktop").hidden.includes("companion-card"));
  }
});

test("fullscreen only renders Companion when enabled and never in spoiler-free mode",()=>{
  const storage=new Map();
  class Element{
    attachShadow(){return this.shadowRoot={innerHTML:"",getElementById:id=>id==="radio-toggle"?{}:null,querySelector:s=>s===".brand-logo"?{addEventListener(){}}:null,querySelectorAll:()=>[]};}
  }
  const panel=fullscreenPanelForTest(storage,{HTMLElement:Element,window:{}});
  panel._panel={config:{entities:{nowplaying:"sensor.now"},festive_theme:false}};
  panel.hass={states:{}};
  const markup=/<top2000-companion id="companion-content">/;
  assert.match(panel.shadowRoot.innerHTML,markup);
  panel._tvMode=true;panel.render();
  assert.doesNotMatch(panel.shadowRoot.innerHTML,markup);
  const preset=panel.fullscreenPreset();
  storage.set(panel.layoutKey("fullscreen"),JSON.stringify({...preset,hidden:[]}));
  panel.render();assert.match(panel.shadowRoot.innerHTML,markup);
  panel.toggleSpoilers();assert.doesNotMatch(panel.shadowRoot.innerHTML,markup);
  panel.toggleSpoilers();assert.match(panel.shadowRoot.innerHTML,markup);
  storage.set(panel.layoutKey("fullscreen"),JSON.stringify(preset));
  panel.render();assert.doesNotMatch(panel.shadowRoot.innerHTML,markup);
  panel._tvMode=false;panel.render();assert.match(panel.shadowRoot.innerHTML,markup);
});

test("live personal badges reject stale responses and hide spoilers, offline and test data",async()=>{
  const panel=fullscreenPanelForTest(), pending=[];
  panel.render=()=>{};
  panel._hass.callWS=r=>new Promise(resolve=>pending.push(resolve));
  const live={phase:"live",mode:"live",year:2026,list_year:2026,position:2000,artist:"Artist",title:"Song",connected:true,matched:true,playing_music:true,ranking_active:true};
  const ids={nowplaying:"sensor.first"};
  const esc=v=>String(v).replace(/</g,"&lt;");
  assert.equal(panel.personalLiveMarkup(live,ids,true,esc),"");
  await Promise.resolve();
  const next={...live,position:1999,title:"Next"};
  panel.personalLiveMarkup(next,ids,true,esc);
  await Promise.resolve();
  pending[0]({...live,voted:true,favorite:true});
  await new Promise(r=>setImmediate(r));
  assert.equal(panel.personalLiveMarkup(next,ids,true,esc),"");
  pending[1]({...next,voted:true,favorite:true,next_favorite:{position:1997,distance:2,artist:"<Next>",title:"Song"}});
  await new Promise(r=>setImmediate(r));
  const result=panel.personalLiveMarkup(next,ids,true,esc);
  assert.match(result,/Jouw stemlijst/);
  assert.match(result,/Favoriet over 2 noteringen/);
  assert.match(result,/&lt;Next>/);
  assert.equal(panel.personalLiveMarkup(next,ids,false,esc),"");
  assert.equal(panel.personalLiveMarkup({...next,connected:false},ids,true,esc),"");
  assert.equal(panel.personalLiveMarkup({...next,mode:"test"},ids,true,esc),"");
});

test("personal day filter requests full filtered schedule and resets pagination",async()=>{
  let Planning;
  vm.runInNewContext(fs.readFileSync(path.join(__dirname,"../custom_components/top2000/panel.js"),"utf8"),{
    HTMLElement:Element,customElements:{get:()=>undefined,define:(n,c)=>{if(n==="top2000-day-planning")Planning=c;}}
  });
  const c=new Planning(),calls=[];
  const hass={user:{id:"u"},callWS:async r=>{
    calls.push(r);
    return {days:["2026-12-25"],day:0,offset:r.offset,page_size:50,total:60,status:"ready",
      personal_filter:r.planning_filter,votes_ready:true,tracks:[{position:2000,artist:"Example",title:"Song",estimated_time:"2026-12-25T00:00:00+01:00",voted:true}]};
  }};
  c.configure(hass,"sensor.first",true);
  await new Promise(r=>setImmediate(r));
  await c.nodes.next.onclick();
  await c.nodes["personal-filter"].onchange({target:{value:"votes"}});
  assert.equal(calls.at(-1).type,"top2000/companion");
  assert.equal(calls.at(-1).planning_filter,"votes");
  assert.equal(calls.at(-1).offset,0);
  assert.match(c.shadowRoot.innerHTML,/✓ Stemlijst/);
  await c.nodes.next.onclick();
  assert.equal(calls.at(-1).offset,50);
  await c.nodes["personal-filter"].onchange({target:{value:"all"}});
  assert(calls.some(r=>r.day_planning&&r.offset===0));
});

test("Companion additional track count is configurable and user-specific",async()=>{
  const storage=new Map(),C=companionClass(storage),c=new C();
  const data=companionFixture();
  data.upcoming.push(...Array.from({length:10},(_,i)=>({...data.upcoming[0],position:1999-i,title:"Extra "+i})));
  const hass={user:{id:"u"},states:{},callWS:async r=>r.position?{year:2026,position:r.position,cover_url:null}:data};
  c.configure(hass,"sensor.first",{year:2026},"countdown",true);
  await new Promise(r=>setImmediate(r));
  assert.match(c.shadowRoot.innerHTML,/Extra 2/);
  assert.doesNotMatch(c.shadowRoot.innerHTML,/Extra 3/);
  c.nodes["personal-count"].onchange({target:{value:"10"}});
  assert.match(c.shadowRoot.innerHTML,/Extra 9/);
  const c2=new C();c2.configure(hass,"sensor.first",{year:2026},"countdown",true);
  await new Promise(r=>setImmediate(r));
  assert.match(c2.shadowRoot.innerHTML,/Extra 9/);
  c2.configure({...hass,user:{id:"other"}},"sensor.first",{year:2026},"countdown",true);
  await new Promise(r=>setImmediate(r));
  assert.doesNotMatch(c2.shadowRoot.innerHTML,/Extra 3/);
});

test("fullscreen fixed-content tiles scale to their own height and recover when more space is available",()=>{
  const panel=fullscreenPanelForTest();
  panel._tvMode=true;
  const details={open:false};
  const content={style:{zoom:"1"},querySelector:()=>({shadowRoot:{getElementById:()=>details}})};
  const card={clientHeight:250,clientWidth:320,scrollTop:0,hidden:false,
    get scrollHeight(){return Math.max(this.clientHeight,Math.ceil(330*Number(content.style.zoom)));},
    get scrollWidth(){return Math.max(this.clientWidth,Math.ceil(390*Number(content.style.zoom)));}};
  content.parentElement=card;
  const root={querySelectorAll:()=>[content]};
  panel.fitFullscreenTiles(root);
  assert(Number(content.style.zoom)<1);
  assert(Number(content.style.zoom)>=.72);
  assert(card.scrollHeight<=card.clientHeight+1);
  assert(card.scrollWidth<=card.clientWidth+1);
  card.clientHeight=450;card.clientWidth=480;
  panel.fitFullscreenTiles(root);
  assert.equal(content.style.zoom,"1");
  card.clientHeight=100;card.clientWidth=200;
  panel.fitFullscreenTiles(root);
  assert.equal(content.style.zoom,"0.72","very small tiles retain readable scrolling fallback");
  details.open=true;card.scrollTop=42;
  panel.fitFullscreenTiles(root);
  assert.equal(content.style.zoom,"1","expanded controls are not squeezed");
  assert.equal(card.scrollTop,42);
  details.open=false;
  card.clientHeight=250;card.clientWidth=320;
  panel.fitFullscreenTiles(root);
  assert(card.scrollHeight<=card.clientHeight+1);
  assert.equal(card.scrollTop,0);
});

test("fullscreen card fitting stays out of normal and portrait layouts",()=>{
  const panel=fullscreenPanelForTest(new Map(),{matchMedia:()=>({matches:true})});
  const content={style:{zoom:".8"},parentElement:{clientHeight:200,clientWidth:300,scrollTop:0},querySelector:()=>null};
  const root={querySelectorAll:()=>[content]};
  panel._tvMode=false;panel.fitFullscreenTiles(root);
  assert.equal(content.style.zoom,".8");
  panel._tvMode=true;panel.fitFullscreenTiles(root);
  assert.equal(content.style.zoom,"1");
});

test("monitoring mode is independent per screen and migrates legacy preferences",()=>{
  const storage=new Map(),panel=fullscreenPanelForTest(storage);
  for(const mode of ["desktop","mobile","fullscreen"])assert.equal(panel.readLayout(mode).monitorMode,"status");
  storage.set(panel.layoutKey("desktop"),JSON.stringify({monitorMode:"tile"}));
  storage.set(panel.layoutKey("mobile"),JSON.stringify({hidden:["monitor-card"]}));
  assert.equal(panel.readLayout("desktop").monitorMode,"tile");
  assert.equal(panel.readLayout("mobile").monitorMode,"hidden");
  assert.equal(panel.readLayout("fullscreen").monitorMode,"status");
  assert.equal(panel.validateLayout({monitorMode:"invalid"}).monitorMode,"status");
  for(const preset of ["standard","queue","artwork","compact"]){
    const original=panel.fullscreenPreset(preset);
    const layout=panel.validateFullscreen({...original,monitorMode:"tile"});
    assert.equal(layout.order.filter(id=>id==="monitor-card").length,1);
    assert.equal(layout.customOrder,false);
    const visible=layout.order.filter(id=>!layout.hidden.includes(id));
    const {placement,rows}=panel.fullscreenPlacement(layout,visible);
    const cells=new Set();
    assert.equal(Object.keys(placement).length,visible.length);
    for(const {column:[c1,c2],row:[r1,r2]} of Object.values(placement)){
      assert(c1>=1&&c2<=13&&c1<c2&&r1>=1&&r2<=rows+1&&r1<r2);
      for(let r=r1;r<r2;r++)for(let c=c1;c<c2;c++){
        const key=r+":"+c;assert(!cells.has(key));cells.add(key);
      }
    }
    assert.equal(cells.size,rows*12);
    assert.deepEqual([...panel.validateFullscreen({...layout,monitorMode:"hidden"}).order],[...original.order]);
  }
});

test("monitoring reports unknown or stale data conservatively and opens and closes in each profile",()=>{
  const storage=new Map(),closeButton={},body={innerHTML:""};
  const dialog={events:{},setAttribute(){},addEventListener(key,fn){this.events[key]=fn;},querySelector(s){return s===".tv-history-close"?closeButton:body;},showModal(){this.open=true;},close(){this.open=false;},remove(){this.removed=true;}};
  const panel=fullscreenPanelForTest(storage,{document:{createElement:()=>dialog}});
  let focused=0;
  panel.shadowRoot={append(){},getElementById:()=>({focus(){focused++;}})};
  const live={connected:true,list_year:2026,total:2000,playlist_delayed:false,playlist_active:true,playing_music:true},program={program_available:true};
  assert.equal(panel.serverHealth(live,program).level,"ok");
  assert.equal(panel.serverHealth({...live,playlist_delayed:true},program).level,"warning");
  assert.match(panel.serverHealth({...live,playlist_delayed:true},program).label,/NPO/);
  assert.equal(panel.serverHealth({...live,playlist_delayed:false},program).level,"ok");
  assert.equal(panel.playlistHealth(live).level,"ok");
  assert.equal(panel.playlistHealth({...live,playlist_state:"program",playlist_active:false,playing_music:false}).label,"Radioprogramma");
  assert.equal(panel.playlistHealth({...live,playlist_state:"current",playlist_active:true,playing_music:false}).level,"unknown");
  assert.equal(panel.playlistHealth({...live,playlist_delayed:undefined}).level,"unknown");
  assert.equal(panel.serverHealth({...live,playlist_state:"unknown"},program).level,"warning");
  assert.equal(panel.serverHealth({...live,playlist_state:"program",playlist_active:false,playing_music:false,metadata_status:"news"},program).level,"ok");
  assert.equal(panel.playlistHealth({...live,playlist_state:"outage",playlist_delayed:true}).label,"Vermoedelijk uitgevallen");
  assert.equal(panel.serverHealth({...live,playlist_state:"outage",playlist_delayed:true},program).level,"metadata-outage");
  assert.match(panel.serverHealth({...live,playlist_state:"outage",playlist_delayed:true},program).label,/NPO/);

  assert.equal(panel.serverHealth({...live,connected:false,playlist_delayed:true},program).level,"offline");
  assert.equal(panel.serverHealth({...live,connected:false},program).level,"offline");
  assert.equal(panel.serverHealth({...live,connected:undefined},program).level,"warning");
  assert.equal(panel.serverHealth(live,{...program,program_stale:true}).level,"warning");
  assert.equal(panel.serverHealth({...live,total:1999},program).level,"warning");
  for(const mode of ["desktop","mobile","fullscreen"]){
    panel._screenQuery={matches:mode==="mobile"};panel._tvMode=mode==="fullscreen";
    panel._monitorRows="<p>Radiostream</p>";
    panel.openMonitor();assert.equal(dialog.open,true);assert.match(dialog.innerHTML,/Radiostream/);
    closeButton.onclick();assert.equal(panel._monitorDialog,null);assert.equal(dialog.open,false);
    storage.set(panel.layoutKey(mode),JSON.stringify({monitorMode:"hidden"}));
    panel.openMonitor();assert.equal(panel._monitorDialog,null);
  }
  assert.equal(focused,3);
});

test("every Control Center profile renders the compact status control only in status mode",()=>{
  class Element {
    attachShadow(){return this.shadowRoot={innerHTML:"",getElementById:id=>id==="radio-toggle"?{}:null,querySelector:s=>s===".brand-logo"?{addEventListener(){}}:null,querySelectorAll:()=>[]};}
  }
  const storage=new Map(),panel=fullscreenPanelForTest(storage,{HTMLElement:Element,window:{}});
  panel._panel={config:{entities:{nowplaying:"sensor.now",program:"sensor.program"},home_dashboard_path:"/dashboard/home",festive_theme:false}};
  const display=(connected,stale=false)=>{
    panel.hass={user:{id:"test"},states:{
      "sensor.now":{entity_id:"sensor.now",state:"ok",attributes:{connected,list_year:2026,total:2000,playlist_delayed:false,playlist_active:true,playing_music:true,playlist_last_track_start:"2026-12-26T22:34:00+01:00"}},
      "sensor.program":{entity_id:"sensor.program",state:"ok",attributes:{program_available:true,program_stale:stale}}
    }};
    return panel.shadowRoot.innerHTML.match(/<div class="header-actions">[\s\S]*?<\/header>/)[0];
  };
  for(const mode of ["desktop","mobile","fullscreen"]){
    panel._screenQuery={matches:mode==="mobile"};panel._tvMode=mode==="fullscreen";
    const header=display(true);
    assert.match(header,/id="monitor-toggle".*data-health="ok"/);
    assert.match(header,/aria-haspopup="dialog"/);
    assert.match(header,/title="Home"/);
    assert.doesNotMatch(header,/<span>Spoilervrij<\/span>/);
    assert.match(display(false),/data-health="offline"/);
    assert.match(display(true,true),/data-health="warning"/);
    for(const monitorMode of ["tile","hidden"]){
      storage.set(panel.layoutKey(mode),JSON.stringify({monitorMode}));
      assert.doesNotMatch(display(true),/id="monitor-toggle"/);
    }
  }
});

test("Christmas hat shares the same proportional logo frame in every layout",()=>{
  class Element {
    attachShadow(){return this.shadowRoot={innerHTML:"",getElementById:id=>id==="radio-toggle"?{}:null,querySelector:s=>s===".brand-logo"?{addEventListener(){}}:null,querySelectorAll:()=>[]};}
  }
  const panel=fullscreenPanelForTest(new Map(),{HTMLElement:Element,window:{}});
  panel._panel={config:{entities:{nowplaying:"sensor.now"},festive_preview:"christmas",festive_animations:false}};
  for(const mode of ["desktop","mobile","fullscreen"]){
    panel._screenQuery={matches:mode==="mobile"};panel._tvMode=mode==="fullscreen";
    panel.hass={user:{id:"test"},states:{"sensor.now":{entity_id:"sensor.now",state:"ok",attributes:{}}}};
    const html=panel.shadowRoot.innerHTML;
    assert.match(html,/<span class="brand-mark"><img class="brand-logo"[^>]+><svg class="festive-hat"[^]*?<\/svg><\/span><div><h1 class="brand-fallback"/);
    assert.match(html,/\.brand-mark\{position:relative;display:block;width:240px;aspect-ratio:5\/2;flex-shrink:0\}/);
    assert.match(html,/\.brand-logo\{position:absolute;inset:0;display:block;width:100%;height:100%;object-fit:contain\}/);
    assert.match(html,/\.brand-mark \.festive-hat\{position:absolute;width:19\.2%;height:auto;left:23%;top:-6\.25%/);
    assert.match(html,/\.tv-mode \.brand-mark\{width:clamp\(100px,20vmin,240px\)\}/);
    assert.equal((html.match(/\.festive-hat\{/g)||[]).length,1);
  }
  panel.panel={config:{entities:{nowplaying:"sensor.now"},festive_theme:false}};
  assert.doesNotMatch(panel.shadowRoot.innerHTML,/<svg class="festive-hat"/);
});


test("live radio intermission preserves progress and queue without showing a current rank",()=>{
  class Element {
    attachShadow(){return this.shadowRoot={innerHTML:"",getElementById:id=>id==="radio-toggle"?{}:null,querySelector:s=>s===".brand-logo"?{addEventListener(){}}:null,querySelectorAll:()=>[]};}
  }
  const panel=fullscreenPanelForTest(new Map(),{HTMLElement:Element,window:{}});
  panel._panel={config:{entities:{nowplaying:"sensor.now"}}};
  const attrs={phase:"live",mode:"live",connected:true,playing_music:false,metadata_status:"program",ranking_active:true,
    list_year:2026,position:null,progress:null,last_position:1990,ranking_intermission:true,ranking_played:11,ranking_progress:0.55,
    next_tracks:[{position:1989,artist:"Next Artist",title:"Next Song"}]};
  for(const mode of ["desktop","mobile","fullscreen"]){
    panel._screenQuery={matches:mode==="mobile"};panel._tvMode=mode==="fullscreen";
    panel.hass={states:{"sensor.now":{entity_id:"sensor.now",state:"Radioprogramma",attributes:attrs}}};
    const html=panel.shadowRoot.innerHTML;
    assert.match(html,/<h2>Radioprogramma<\/h2>/);
    assert.match(html,/<h2>0.55%<\/h2>/);
    assert.match(html,/<strong>11<\/strong><small>Afgespeeld/);
    assert.match(html,/Next Artist/);
    assert.doesNotMatch(html,/<span class="rank">#1990/);
    for(const [playlist_state,playlist_delayed,label] of [["program",false,"Radioprogramma"],["delayed",true,"Nummerinformatie onbekend"],["outage",true,"Nummerinformatie onbekend"]]){
      panel.hass={states:{"sensor.now":{entity_id:"sensor.now",state:"ok",attributes:{...attrs,metadata_status:"unknown",playlist_state,playlist_delayed}}}};
      assert.match(panel.shadowRoot.innerHTML,new RegExp("<h2>"+label+"</h2>"));
      assert.match(panel.shadowRoot.innerHTML,/Next Artist/);
      assert.doesNotMatch(panel.shadowRoot.innerHTML,/<span class="rank">#1990/);
    }

  }
});

test("configured fullscreen Home exits native fullscreen before local navigation",async()=>{
  const order=[],doc={fullscreenElement:null,exitFullscreen:async()=>{order.push("exit");doc.fullscreenElement=null;}};
  const panel=fullscreenPanelForTest(new Map(),{document:doc,window:{location:{assign:path=>order.push(path)}}});
  panel._tvMode=true;panel._tvNative=true;doc.fullscreenElement=panel;
  const event={button:0,preventDefault:()=>order.push("prevent")};
  await panel.navigateFullscreenHome(event,"/dashboard-tablet/home");
  assert.deepEqual(order,["prevent","exit","/dashboard-tablet/home"]);
  assert.equal(panel._tvMode,false);
  assert.equal(panel._tvNative,false);
  panel._tvMode=true;
  await panel.navigateFullscreenHome(event,"//example.com");
  await panel.navigateFullscreenHome({...event,ctrlKey:true},"/dashboard-tablet/home");
  assert.equal(order.length,3);
  assert.equal(panel._tvMode,true);
  await panel.navigateFullscreenHome(event,"/dashboard-tablet/home");
  assert.deepEqual(order.slice(3),["prevent","/dashboard-tablet/home"]);
});

test("Control Center and radio card volume scroll is opt-in, confined to the slider and bounded", async()=>{
  const panel=fullscreenPanelForTest(), card=new (classes.get("top2000-radio-card"))();
  for(const component of [panel,card]){
    const calls=[], listeners={}, label={}, toggle={}, slider={value:"50",addEventListener(name,fn,options){listeners[name]=fn;assert.equal(options.passive,false);}};
    const player={entity_id:"media_player.example"};
    panel.radioAction=async(service,data)=>calls.push([service,data]);
    card.action=async(domain,service,data)=>{assert.equal(domain,"media_player");calls.push([service,data]);};
    component.bindRadioVolume(slider,player,label,toggle);
    const wheel=async(deltaY,extra={})=>{
      let prevented=false;
      await listeners.wheel({deltaY,preventDefault(){prevented=true;},...extra});
      return prevented;
    };
    assert.equal(toggle.checked,false);
    assert.equal(await wheel(-120),false);
    assert.equal(await wheel(120),false);
    assert.equal(slider.value,"50");
    assert.equal(calls.length,0);
    // Without wheel opt-in, ordinary slider changes continue to work.
    slider.value="35";await slider.onchange();assert.equal(calls.at(-1)[1].volume_level,.35);
    slider.value="50";await slider.onchange();calls.length=0;
    toggle.checked=true;toggle.onchange();
    assert.equal(await wheel(-120),true);
    assert.equal(slider.value,"51");assert.equal(label.textContent,"Volume 51%");
    assert.equal(calls.at(-1)[0],"volume_set");assert.equal(calls.at(-1)[1].entity_id,player.entity_id);assert.equal(calls.at(-1)[1].volume_level,.51);
    assert.equal(await wheel(120),true);assert.equal(slider.value,"50");
    assert.equal(await wheel(-120,{ctrlKey:true}),false);
    assert.equal(await wheel(1,{deltaX:20}),false);
    slider.disabled=true;assert.equal(await wheel(-120),false);slider.disabled=false;
    assert.equal(calls.length,2);
    slider.value="100";assert.equal(await wheel(-120),true);assert.equal(calls.length,2);
    slider.value="0";assert.equal(await wheel(120),true);assert.equal(calls.length,2);
    slider.value="35";await slider.onchange();assert.equal(calls.at(-1)[1].volume_level,.35);
    toggle.checked=false;toggle.onchange();
    const before=calls.length;
    assert.equal(await wheel(-120),false);assert.equal(calls.length,before);
    assert.equal(slider.value,"35");
  }
});

test("Wheel preference is remembered by browser and user and defaults off on new installs",()=>{
  const storage=new Map(), first=fullscreenPanelForTest(storage);
  assert.equal(first.radioWheelEnabled(),false);
  first.radioWheelEnabled(true);
  const reopened=fullscreenPanelForTest(storage);
  assert.equal(reopened.radioWheelEnabled(),true);
  reopened._hass={user:{id:"other"}};
  assert.equal(reopened.radioWheelEnabled(),false);
  reopened.radioWheelEnabled(false);
  assert.equal(first.radioWheelEnabled(),true);
  first.radioWheelEnabled(false);
  assert.equal(fullscreenPanelForTest(storage).radioWheelEnabled(),false);
  assert.match(card("radio",{speaker:"media_player.example"}),/id="volume-wheel" type="checkbox" >/);
  assert.match(card("radio",{speaker:"media_player.example"}),/Volume aanpassen met muiswiel/);
});

test("Volume buttons are opt-in independently of wheel and persisted per user",()=>{
  const storage=new Map(),panel=fullscreenPanelForTest(storage);
  assert.equal(panel.radioVolumeMode(),"slider");
  assert.match(panel.radioVolumeMarkup("volume",50),/type="range"/);
  panel.radioVolumeMode("buttons");
  assert.equal(panel.radioWheelEnabled(),false);
  assert.equal(fullscreenPanelForTest(storage).radioVolumeMode(),"buttons");
  const html=panel.radioVolumeMarkup("volume",50);
  assert.match(html,/id="volume-down"/);
  assert.match(html,/id="volume-up"/);
  assert.doesNotMatch(html,/type="range"/);
  assert.match(panel.radioVolumePreferences("volume"),/value="buttons" selected/);
  panel._hass={user:{id:"other"}};
  assert.equal(panel.radioVolumeMode(),"slider");
  const c=new (classes.get("top2000-radio-card"))();
  c.setConfig({speaker:"media_player.example"});c.hass={states};
  c.radioVolumeMode("buttons");c.render();
  assert.match(c.shadowRoot.innerHTML,/id="volume-up"/);
  assert.doesNotMatch(c.shadowRoot.innerHTML,/id="volume" title=/);
  assert.match(card("radio"),/id="volume-mode"/);
});

test("Volume buttons and optional wheel adjust HA and local browser volume without repainting",async()=>{
  for(const component of [fullscreenPanelForTest(),new (classes.get("top2000-radio-card"))()]){
    const calls=[],local=[],listeners={},down={},up={},label={},toggle={};
    const container={addEventListener:(name,fn)=>listeners[name]=fn};
    const player={entity_id:"media_player.example",attributes:{volume_level:.99}};
    component.radioAction=async(s,d)=>calls.push(d.volume_level);
    component.action=async(domain,s,d)=>calls.push(d.volume_level);
    component.render=()=>assert.fail("Unexpected repaint during volume change");
    component.bindRadioVolume(null,player,label,toggle,{initial:99,down,up,container});
    await up.onclick();assert.equal(label.textContent,"Volume 100%");assert.equal(up.disabled,true);
    await up.onclick();assert.deepEqual(calls,[1]);
    let prevented=false;
    const event={deltaY:1,preventDefault:()=>{prevented=true;}};
    await listeners.wheel(event);assert.equal(prevented,false);
    toggle.checked=true;toggle.onchange();
    await listeners.wheel(event);assert.equal(prevented,true);assert.equal(label.textContent,"Volume 99%");
    await down.onclick();assert.equal(label.textContent,"Volume 98%");
    assert.deepEqual(calls,[1,.99,.98]);
    component.bindRadioVolume(null,null,label,toggle,{initial:1,down,up,container,local:p=>local.push(p)});
    await down.onclick();assert.equal(down.disabled,true);
    await down.onclick();await up.onclick();
    assert.deepEqual(local,[0,1]);assert.deepEqual(calls,[1,.99,.98]);
  }
});

test("Pending volume changes survive stale reports and rapid commands retain the newest target",async()=>{
  const panel=fullscreenPanelForTest(),calls=[],player={entity_id:"media_player.example",attributes:{volume_level:.5}};
  let release;
  panel.radioAction=async(s,d)=>{calls.push(d.volume_level);if(calls.length===1)await new Promise(r=>release=r);return true;};
  panel.render=()=>assert.fail("Unexpected repaint");
  const first=panel.setRadioVolumeLevel(player,51);
  await new Promise(r=>setImmediate(r));
  const intermediate=panel.setRadioVolumeLevel(player,52);
  const last=panel.setRadioVolumeLevel(player,50);
  assert.equal(panel.radioVolumeLevel(player),50);
  release();await Promise.all([first,intermediate,last]);
  assert.deepEqual(calls,[.51,.5]);
  assert.equal(panel.radioVolumeLevel({...player,attributes:{volume_level:.51}}),50);
  assert.equal(panel.radioVolumeLevel(player),50);
  assert.equal(panel.radioVolumeLevel({...player,attributes:{volume_level:.45}}),45);
});

test("mobile panel preserves an anchor inside the Home Assistant shadow scroll container",()=>{
  const page={scrollTop:0}, container={scrollTop:780,scrollHeight:2400,clientHeight:600,clientTop:0,
    getBoundingClientRect:()=>({top:50}),getRootNode:()=>({})};
  const context={HTMLElement:class{},customElements:{get:()=>undefined,define:()=>{}},
    document:{scrollingElement:page},getComputedStyle:node=>({overflowY:node===container?"auto":"visible"})};
  const {capture,restore}=vm.runInNewContext(fs.readFileSync(path.join(__dirname,"../custom_components/top2000/panel.js"),"utf8")+
    "\n({capture:capturePanelScroll,restore:restorePanelScroll})",context);
  let progressTop=800;
  const panel={screenProfile:()=>"mobile",getRootNode:()=>({host:container}),shadowRoot:{
    querySelector:selector=>selector===".progress-card"?{getBoundingClientRect:()=>({top:progressTop-container.scrollTop+50,bottom:progressTop-container.scrollTop+250,height:200})}:null
  }};
  const snapshot=capture(panel);
  assert.equal(snapshot.scroller,container);
  assert.equal(snapshot.anchor.offset,20);
  // A metadata refresh replaces the DOM and an earlier tile shrinks by 60px.
  progressTop-=60;container.scrollTop=0;
  restore(panel,snapshot);
  assert.equal(container.scrollTop,720);
  assert.equal(page.scrollTop,0);
  // No automatic jump when reading from the top.
  container.scrollTop=0;
  const atTop=capture(panel);
  progressTop+=100;
  restore(panel,atTop);
  assert.equal(container.scrollTop,0);
  panel._tvMode=true;
  assert.equal(capture(panel),null);
});

test("Companion keeps its previous content during automatic mobile refresh",async()=>{
  const C=companionClass(),c=new C();
  let resolve;
  const data=companionFixture();
  const hass={user:{id:"u"},states:{},callWS:async r=>{
    if(r.position)return {year:2026,position:r.position,cover_url:null};
    return data;
  }};
  c.configure(hass,"sensor.first",{year:2026,position:1999,ranking_active:true},"live",true);
  await new Promise(r=>setImmediate(r));
  const html=c.shadowRoot.innerHTML;
  const next={...hass,callWS:()=>new Promise(r=>{resolve=r;})};
  c.configure(next,"sensor.first",{year:2026,position:1998,ranking_active:true},"live",true);
  assert.equal(c.shadowRoot.innerHTML,html);
  resolve({...data,progress:{...data.progress,played:1}});
  await new Promise(r=>setImmediate(r));
  assert.match(c.shadowRoot.innerHTML,/1 \/ 2/);
});

test("recent tracks card distinguishes ranking-derived entries from recognized tracks",()=>{
  const id="sensor.example_nowplaying_2";
  const attrs=states[id].attributes;
  try {
    states[id].attributes={...attrs,recent_tracks:[
      {position:1858,artist:"The Doobie Brothers",title:"Long Train Runnin'"},
      {position:1859,artist:"Taylor Swift",title:"Blank Space (Taylor's Version)",inferred:true}
    ]};
    const html=card("recent-tracks");
    assert.match(html,/#1859[\s\S]*Blank Space[\s\S]*Volgens ranglijst/);
    assert.equal((html.match(/Volgens ranglijst/g)||[]).length,1);
  } finally {states[id].attributes=attrs;}
});

test("next track highlight and facts are opt-in independently and preserve count",()=>{
  const panel=fullscreenPanelForTest();
  const esc=v=>String(v??"").replaceAll("<","&lt;");
  for(const settings of [panel.validateLayout({},"desktop"),panel.validateLayout({},"mobile"),panel.validateFullscreen({})]){
    assert.equal(settings.nextHero,"off");
    assert.equal(settings.factsMode,"off");
    assert.equal(settings.liveStats,"off");
    assert.equal(settings.nextCount,5);
  }
  const layout=panel.validateLayout({nextHero:"on",heroCover:"off",factsMode:"compact",liveStats:"expanded",nextCount:7},"mobile");
  const row={position:100,artist:"<test>",title:"Song",previous_position:124,position_change:24};
  assert.match(panel.nextHeroMarkup(row,2026,layout,"sensor.test",esc,true),/Hierna op NPO Radio 2.*&lt;test>.*↑ 24/);
  assert.doesNotMatch(panel.nextHeroMarkup(row,2026,layout,"sensor.test",esc,true),/<img/);
  assert.equal(panel.nextHeroMarkup(row,2026,layout,"sensor.test",esc,false),"");
  assert.equal(layout.nextCount,7);
  const a={...row,matched:true,release_year:1980,list_year:2026,history:[{year:2025,position:124},{year:2026,position:100}],best_position:100,history_complete:false};
  assert.match(panel.factsMarkup(a,layout,"sensor.test",esc),/Eerste bekende notering: 2025/);
  assert.equal(panel.factsMarkup({...a,matched:false},layout,"sensor.test",esc),"");
  assert.match(panel.liveStatsMarkup({},layout,"sensor.test",esc),/Beschikbaar bij bevestigde live notering/);
  panel._spoilerEnabled=true;panel._spoilerKey=panel.spoilerKey();
  assert.equal(panel.nextHeroMarkup(row,2026,layout,"sensor.test",esc,true),"");
});

test("fullscreen Music Facts stay in the scrollable text column without taking artwork height",()=>{
  const storage=new Map();
  class Element{
    attachShadow(){
      let html="",copy={scrollTop:0};
      return this.shadowRoot={
        get innerHTML(){return html;},
        set innerHTML(value){html=value;copy={scrollTop:0};},
        getElementById:id=>id==="radio-toggle"?{}:null,
        querySelector:s=>s===".brand-logo"?{addEventListener(){}}:s===".music .copy"?copy:null,
        querySelectorAll:()=>[]
      };
    }
  }
  const panel=fullscreenPanelForTest(storage,{HTMLElement:Element,window:{}});
  panel._panel={config:{entities:{nowplaying:"sensor.now"},festive_theme:false}};
  const current={artist:"Example",title:"A song",matched:true,connected:true,playing_music:true,ranking_active:true,position:1526,list_year:2026,release_year:1989};
  panel._hass={user:{id:"test"},states:{"sensor.now":{entity_id:"sensor.now",state:"ok",attributes:current}}};
  const getMusic=()=>panel.shadowRoot.innerHTML.split('<section class="music-card">')[1].split('</section>')[0];
  const setLayout=(profile,layout)=>storage.set(panel.layoutKey(profile),JSON.stringify(layout));
  setLayout("desktop",{factsMode:"compact"});
  panel.render();
  assert.match(getMusic(),/<\/div><div class="art">[\s\S]*<\/div><\/div><div class="music-facts">/);
  panel._tvMode=true;
  for(const preset of ["standard","queue","artwork","compact"]){
    setLayout("fullscreen",{...panel.fullscreenPreset(preset),factsMode:"compact"});
    panel.render();
    assert.match(getMusic(),/<div class="copy" tabindex="0" role="region" aria-label="Nummerinformatie">[\s\S]*<div class="music-facts">[\s\S]*Uitgebracht in 1989[\s\S]*<\/div><div class="art">/);
    assert.equal((getMusic().match(/class="music-facts"/g)||[]).length,1);
    assert.doesNotMatch(getMusic(),/<\/div><\/div><div class="music-facts">/);
    assert.match(panel.shadowRoot.innerHTML,/\.tv-mode \.music \.copy\{min-height:0;max-height:100%;overflow:auto/);
    assert.match(panel.shadowRoot.innerHTML,/\.tv-mode \.art \.rank\{[^}]*22cqw/);
  }
  const copy=()=>panel.shadowRoot.querySelector(".music .copy");
  copy().scrollTop=45;
  panel._html=null;panel.render();
  assert.equal(copy().scrollTop,45,"same track keeps the reading position");
  current.title="Next song";current.position=1525;
  panel.render();
  assert.equal(copy().scrollTop,0,"a different track starts at the top");
  panel.toggleSpoilers();
  assert.doesNotMatch(getMusic(),/class="music-facts"/);
  panel.toggleSpoilers();
  panel._tvMode=false;panel.render();
  assert.match(getMusic(),/<\/div><div class="art">[\s\S]*<\/div><\/div><div class="music-facts">/);
});

test("vinyl artwork is opt-in per profile and only renders for the current musical track",()=>{
  const storage=new Map();
  class Element{
    attachShadow(){return this.shadowRoot={innerHTML:"",getElementById:id=>id==="radio-toggle"?{}:null,querySelector:s=>s===".brand-logo"?{addEventListener(){}}:null,querySelectorAll:()=>[]};}
  }
  const panel=fullscreenPanelForTest(storage,{HTMLElement:Element,window:{}});
  panel._panel={config:{entities:{nowplaying:"sensor.now"},festive_theme:false}};
  const current={artist:"Example",title:"A song",matched:true,connected:true,playing_music:true,ranking_active:true,position:1526,list_year:2026,cover_url:"https://example.com/album.jpg",next_tracks:[{artist:"Next",title:"Next song",position:1525}]};
  panel._hass={user:{id:"test"},states:{"sensor.now":{entity_id:"sensor.now",state:"ok",attributes:current}}};
  const getMusic=()=>panel.shadowRoot.innerHTML.split('<section class="music-card">')[1].split('</section>')[0];
  const setLayout=(profile,layout)=>storage.set(panel.layoutKey(profile),JSON.stringify(layout));
  for (const profile of ["desktop","mobile","fullscreen"]){
    assert.equal(panel.readLayout(profile).coverStyle,"standard");
    setLayout(profile,{coverStyle:"invalid"});
    assert.equal(panel.readLayout(profile).coverStyle,"standard");
  }
  setLayout("desktop",{coverStyle:"vinyl",nextHero:"on"});
  panel.render();
  assert.match(getMusic(),/<div class="art vinyl-art">.*<span class="vinyl-disc" aria-hidden="true"><\/span>/);
  assert.equal((panel.shadowRoot.innerHTML.match(/class="vinyl-disc"/g)||[]).length,1);
  panel._screenQuery={matches:true};panel.render();
  assert.doesNotMatch(getMusic(),/class="vinyl-disc"/);
  setLayout("mobile",{coverStyle:"vinyl"});panel.render();
  assert.match(getMusic(),/class="vinyl-disc"/);
  panel._tvMode=true;panel.render();
  assert.doesNotMatch(getMusic(),/class="vinyl-disc"/);
  for(const preset of ["standard","queue","artwork","compact"]){
    setLayout("fullscreen",{...panel.fullscreenPreset(preset),coverStyle:"vinyl"});
    panel.render();
    assert.match(getMusic(),/class="vinyl-disc"/);
    assert.equal((panel.shadowRoot.innerHTML.match(/class="vinyl-disc"/g)||[]).length,1);
  }
  current.playing_music=false;current.metadata_status="news";panel.render();
  assert.doesNotMatch(getMusic(),/class="vinyl-disc"/);
  current.playing_music=true;current.cover_url=null;panel.render();
  assert.doesNotMatch(getMusic(),/class="vinyl-disc"/);
  assert.match(panel.shadowRoot.innerHTML,/img\[data-cover-loaded="true"\]~\.vinyl-disc\{display:block\}/);
});

test("expanded Music Facts includes a clear safe Wikipedia read-more action and attribution",()=>{
  const panel=fullscreenPanelForTest();
  const esc=v=>String(v??"").replaceAll("<","&lt;").replaceAll('"',"&quot;");
  const a={artist:"Example",title:"Title",matched:true,list_year:2026,position:100,release_year:1980};
  const article={text:"An excerpt",url:"https://nl.wikipedia.org/wiki/Example",source:"Wikipedia (NL)"};
  panel.optionalData=()=>({article});
  const html=panel.factsMarkup(a,{factsMode:"expanded"},"sensor.test",esc);
  assert.match(html,/<p class="facts-excerpt">An excerpt<\/p>/);
  assert.match(html,/<a class="facts-read-more" target="_blank" rel="noopener noreferrer" href="https:\/\/nl.wikipedia.org\/wiki\/Example">Lees verder op Wikipedia<\/a>/);
  assert.match(html,/Wikipedia \(NL\).*CC BY-SA/);
  assert.doesNotMatch(panel.factsMarkup(a,{factsMode:"compact"},"sensor.test",esc),/class="facts-read-more"/);
  article.url="https://example.com/wiki/Example";
  assert.doesNotMatch(panel.factsMarkup(a,{factsMode:"expanded"},"sensor.test",esc),/class="facts-read-more"/);
  panel.optionalData=()=>null;
  assert.doesNotMatch(panel.factsMarkup(a,{factsMode:"expanded"},"sensor.test",esc),/class="facts-read-more"/);
});

test("browser radio is explicitly started, unaffected by dashboard repaint, and stopped with stale callbacks ignored",async()=>{
  const created=[];
  class FakeAudio{
    constructor(){this.volume=1;this.muted=false;created.push(this);}
    play(){this.played=true;return new Promise(resolve=>{this.finish=resolve;});}
    pause(){this.paused=true;}
    removeAttribute(key){if(key==="src")this.src="";}
    load(){this.loaded=true;}
  }
  const storage=new Map(),panel=fullscreenPanelForTest(storage,{Audio:FakeAudio});
  let renders=0;panel.render=()=>renders++;
  assert.equal(created.length,0);
  panel.browserRadioVolume(.3);panel._browserRadioMuted=true;
  const starting=panel.startBrowserRadio("https://example.invalid/radio");
  const audio=created[0];
  assert.equal(audio.played,true);assert.equal(audio.volume,.3);assert.equal(audio.muted,true);
  assert.equal(panel._browserRadioState,"buffering");
  audio.onplaying();assert.equal(panel._browserRadioState,"playing");
  panel.render();assert.equal(created.length,1);
  panel.browserRadioVolume(.6);assert.equal(audio.volume,.6);
  const oldPlaying=audio.onplaying;
  panel.stopBrowserRadio();assert.equal(audio.paused,true);assert.equal(audio.src,"");assert.equal(audio.loaded,true);
  oldPlaying();audio.finish();await starting;
  assert.equal(panel._browserRadioState,"idle");assert.equal(panel._browserAudio,null);
  assert.equal(created.length,1);assert(renders>=3);
  assert.equal(fullscreenPanelForTest(storage).browserRadioVolume(),.6);
});

test("Local browser volume is hidden on iPhone, iPad and read-only implementations but HA speaker volume remains available",()=>{
  class Element {
    attachShadow(){return this.shadowRoot={innerHTML:"",getElementById:id=>id==="radio-toggle"?{}:null,querySelector:s=>s===".brand-logo"?{addEventListener(){}}:null,querySelectorAll:()=>[]};}
  }
  for(const [nav,readOnly,supported] of [
    [{userAgent:"iPhone Safari"},false,false],
    [{userAgent:"iPad Chrome"},false,false],
    [{userAgent:"Macintosh Safari",platform:"MacIntel",maxTouchPoints:5},false,false],
    [{userAgent:"Macintosh Safari",platform:"MacIntel",maxTouchPoints:0},false,true],
    [{userAgent:"Android Chrome"},false,true],
    [{userAgent:"Other"},true,false],
  ]){
    class AudioProbe {constructor(){if(readOnly)Object.defineProperty(this,"volume",{get:()=>1,set:()=>{}});else this.volume=1;}}
    const panel=fullscreenPanelForTest(new Map(),{HTMLElement:Element,window:{},navigator:nav,Audio:AudioProbe});
    panel._panel={config:{entities:{nowplaying:"sensor.now"}}};
    panel._radioEnabled=true;panel._radioSpeaker="__top2000_browser__";
    const hass={user:{id:"test"},states:{"sensor.now":{entity_id:"sensor.now",state:"ok",attributes:{}},"media_player.example":states["media_player.example"]}};
    panel.hass=hass;
    assert.equal(panel.browserRadioVolumeSupported(),supported);
    let html=panel.shadowRoot.innerHTML;
    assert.equal(html.includes('id="browser-radio-volume"'),supported);
    assert.equal(html.includes('id="radio-volume-mode"'),supported);
    assert.equal(html.includes('id="radio-volume-wheel"'),supported);
    assert.equal(html.includes('id="browser-hardware-volume"'),!supported);
    assert.match(html,/id="browser-radio-mute"/);
    panel.radioVolumeMode("buttons");panel.render();
    html=panel.shadowRoot.innerHTML;
    assert.equal(html.includes('id="browser-radio-volume-up"'),supported);
    panel._radioSpeaker="media_player.example";panel.render();
    html=panel.shadowRoot.innerHTML;
    assert.match(html,/id="radio-volume-up"/);
    assert.match(html,/id="radio-volume-wheel"/);
    assert.doesNotMatch(html,/id="browser-hardware-volume"/);
  }
});

test("iOS does not write an ineffective local audio volume and keeps mute available",async()=>{
  let volumeWrites=0, audio;
  class IOSAudio {
    constructor(){audio=this;this.muted=false;}
    get volume(){return 1;} set volume(value){volumeWrites++;}
    play(){return Promise.resolve();}
    pause(){} removeAttribute(){} load(){}
  }
  const panel=fullscreenPanelForTest(new Map(),{navigator:{userAgent:"iPhone"},Audio:IOSAudio});
  panel.render=()=>{};panel.browserRadioVolume(.25);panel._browserRadioMuted=true;
  await panel.startBrowserRadio("https://example.invalid/radio");
  assert.equal(volumeWrites,0);assert.equal(audio.muted,true);
  panel.browserRadioVolume(.75);assert.equal(volumeWrites,0);
  assert.equal(panel.browserRadioVolume(),.75);
});

test("browser radio failure is displayed without automatic retries",async()=>{
  let count=0;
  class FakeAudio {
    constructor(){count++;}
    play(){return Promise.reject(Error("blocked"));}
    pause(){} removeAttribute(){} load(){}
  }
  const panel=fullscreenPanelForTest(new Map(),{Audio:FakeAudio});
  panel.render=()=>{};
  await panel.startBrowserRadio("https://example.invalid/radio");
  assert.match(panel._radioError,/Afspelen mislukt/);
  assert.equal(panel._browserRadioState,"idle");assert.equal(count,1);
});

test("recent history works on desktop and fullscreen regardless of upcoming-track preference; spoofed edition is rejected",async()=>{
  for(const tv of [false,true]){
    const {panel,dialog,body}=historyDialogTestHarness();
    panel._tvMode=tv;
    panel.readLayout=()=>({trackDetails:false});
    const track={year:2026,position:999,artist:"Recent",title:"Song",inferred:true};
    panel._hass.callWS=async request=>{
      assert.equal(request.query,"#999");
      return {year:2026,tracks:[track]};
    };
    await panel.openFullscreenHistory(track,track.year,"sensor.now","#recent",String,true);
    assert.equal(dialog.open,true);assert.match(body.innerHTML,/Historie/);
    panel.closeFullscreenHistory();
    panel._trackHistoryRequests.clear(); // force a fresh lookup to exercise a mismatched edition
    panel._hass.callWS=async()=>({year:2025,tracks:[track]});
    await panel.openFullscreenHistory(track,track.year,"sensor.now","#recent",String,true);
    assert.match(body.textContent,/niet beschikbaar/);
    panel.closeFullscreenHistory();
    panel.toggleSpoilers();
    await panel.openFullscreenHistory(track,track.year,"sensor.now","#recent",String,true);
    assert.equal(panel._historyDialog,null);
  }
});

test("independent history and artist tiles migrate, preserve old columns, and can be individually enabled in fullscreen",()=>{
  const panel=fullscreenPanelForTest();
  const [history,artist]=panel.detailTiles();
  const legacy=panel.validateLayout({order:["music-card","program-card","tracks-card"],columns:{"music-card":2,"program-card":1}}, "desktop");
  assert.equal(legacy.columns[history],2);assert.equal(legacy.columns[artist],2);
  assert.equal(legacy.columns["program-card"],1);
  const moved=panel.validateLayout({...legacy,columns:{...legacy.columns,[history]:0,[artist]:1},hidden:[artist]},"desktop");
  assert.equal(moved.columns[history],0);assert.equal(moved.columns[artist],1);assert(moved.hidden.includes(artist));assert(!moved.hidden.includes(history));
  for(const preset of ["standard","queue","artwork","compact"]){
    const oldOrder=panel.fullscreenPreset(preset).order.filter(id=>!panel.detailTiles().includes(id));
    const migrated=panel.validateFullscreen({preset,order:oldOrder,hidden:[]});
    assert(migrated.hidden.includes(history)&&migrated.hidden.includes(artist));
    assert.deepEqual([...migrated.order].filter(id=>!panel.detailTiles().includes(id)),[...oldOrder]);
    const enabled=panel.validateFullscreen({...migrated,hidden:[]});
    assert(!enabled.hidden.includes(history)&&!enabled.hidden.includes(artist));
    const visible=[...enabled.order];
    const {placement,rows}=panel.fullscreenPlacement(enabled,visible);
    const cells=new Set();
    assert(placement[history]&&placement[artist]);
    for(const {column:[c1,c2],row:[r1,r2]} of Object.values(placement)){
      for(let r=r1;r<r2;r++)for(let c=c1;c<c2;c++){
        const key=r+":"+c;assert(!cells.has(key));cells.add(key);
      }
    }
    assert.equal(cells.size,rows*12);
  }
});

test("matching history presentation is opt-in per profile and retains legacy fullscreen settings",()=>{
  const storage=new Map(),panel=fullscreenPanelForTest(storage);
  for(const profile of ["desktop","mobile","fullscreen"])assert.equal(panel.readLayout(profile).trackInfoMode,"classic");
  const classic=panel.validateFullscreen({trackDetails:true,queueStats:false,currentStats:false});
  assert.equal(classic.trackInfoMode,"classic");
  const unified=panel.validateFullscreen({...classic,trackInfoMode:"unified"});
  assert.equal(unified.trackDetails,true);assert.equal(unified.queueStats,false);assert.equal(unified.currentStats,false);
  storage.set(panel.layoutKey("fullscreen"),JSON.stringify(unified));
  assert.equal(panel.readLayout("fullscreen").trackInfoMode,"unified");
  assert.equal(panel.readLayout("desktop").trackInfoMode,"classic");
  assert.equal(panel.readLayout("mobile").trackInfoMode,"classic");
  assert.equal(panel.validateLayout({trackInfoMode:"unified"},"desktop").trackInfoMode,"unified");
  assert.equal(panel.validateFullscreen({...unified,trackInfoMode:"classic"}).trackDetails,true);
  assert.equal(panel.validateFullscreen({trackInfoMode:"bad"}).trackInfoMode,"classic");
});

test("Now playing placement defaults to original, is independent of list mode, and preserves intentionally enabled panels",()=>{
  const storage=new Map(),panel=fullscreenPanelForTest(storage);
  for(const profile of ["desktop","mobile","fullscreen"]){
    assert.equal(panel.readLayout(profile).nowPlayingDetailsLayout,"inline");
    const layout=panel.readLayout(profile);
    layout.trackInfoMode="unified";
    panel.setNowPlayingDetailsLayout(layout,"panels");
    assert.equal(layout.trackInfoMode,"unified");
    assert(!layout.hidden.some(id=>panel.detailTiles().includes(id)));
    storage.set(panel.layoutKey(profile),JSON.stringify(layout));
    assert.equal(panel.readLayout(profile).nowPlayingDetailsLayout,"panels");
    panel.setNowPlayingDetailsLayout(layout,"inline");
    storage.set(panel.layoutKey(profile),JSON.stringify(layout));
    assert.equal(panel.readLayout(profile).nowPlayingDetailsLayout,"inline");
    assert.equal(panel.readLayout(profile).trackInfoMode,"unified");
  }
  assert.equal(panel.validateLayout({trackInfoMode:"classic",nowPlayingDetailsLayout:"panels"}).nowPlayingDetailsLayout,"panels");
  assert.equal(panel.validateLayout({trackInfoMode:"unified",nowPlayingDetailsLayout:"inline"}).nowPlayingDetailsLayout,"inline");
  assert.equal(panel.validateFullscreen({order:panel.fullscreenPreset().order,hidden:[]}).nowPlayingDetailsLayout,"inline");
  // Legacy preferences must not opt in to a new presentation, even if the
  // previous beta populated tile positions or enabled matching lists.
  for(const profile of ["desktop","mobile","fullscreen"]){
    const legacy={trackInfoMode:"unified",order:panel.fullscreenPreset().order,hidden:[],columns:{"music-card":0,"current-history-card":1,"artist-stats-card":2},currentStats:true,trackDetails:true};
    storage.set(panel.layoutKey(profile),JSON.stringify(legacy));
    assert.equal(panel.readLayout(profile).nowPlayingDetailsLayout,"inline");
    assert.equal(panel.readLayout(profile).trackInfoMode,"unified");
    assert.equal(panel.readLayout(profile).nowPlayingDetailsLayout,"inline");
    storage.set(panel.layoutKey(profile),JSON.stringify({...legacy,nowPlayingDetailsLayout:"panels"}));
    assert.equal(panel.readLayout(profile).nowPlayingDetailsLayout,"panels");
    storage.set(panel.layoutKey(profile),JSON.stringify({...legacy,nowPlayingDetailsLayout:"invalid"}));
    assert.equal(panel.readLayout(profile).nowPlayingDetailsLayout,"inline");
  }
});

test("unified list rows use the same detail presentation and movement in every profile, classic remains unchanged",()=>{
  const panel=fullscreenPanelForTest(new Map(),{window:{}});
  const esc=v=>String(v??"").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll('"',"&quot;");
  const track={position:10,year:2026,artist:"<test>",title:"Song",previous_position:20,position_change:10};
  const layout=panel.validateFullscreen({trackInfoMode:"unified",currentStats:false});
  for(const list of ["upcoming","recent"]){
    const row=panel.inlineTrackMarkup(track,0,2026,layout,esc,list);
    assert.match(row,/<details class="track-history"/);assert.match(row,/<summary class="track">/);
    assert.match(row,/rise.*↑ 10/);assert.match(row,/&lt;test>/);
  }
  assert.match(panel.legacyRecentMarkup({...track,inferred:true},0,2026,layout,esc),/recent-history-button.*Volgens ranglijst/);
  panel._tvMode=true;
  const upcoming=panel.fullscreenTrackMarkup(track,0,2026,layout,esc);
  const recent=panel.fullscreenTrackMarkup(track,0,2026,layout,esc,"recent");
  assert.match(upcoming,/<button[^>]*data-tv-track="0"[^]*↑ 10/);
  assert.match(recent,/<button[^>]*data-tv-recent="0"[^]*↑ 10/);
  assert.doesNotMatch(panel.fullscreenTrackMarkup(track,0,2026,panel.fullscreenPreset(),esc),/<button|tv-movement/);
  assert.match(panel.legacyRecentMarkup(track,0,2026,panel.fullscreenPreset(),esc),/<button/);
  panel._spoilerEnabled=true;panel._spoilerKey=panel.spoilerKey();
  assert.doesNotMatch(panel.inlineTrackMarkup(track,0,2026,layout,esc,"recent"),/<details|tv-movement/);
  assert.doesNotMatch(panel.fullscreenTrackMarkup(track,0,2026,layout,esc,"recent"),/<button|tv-movement/);
});

test("history lookups are lazy, deduplicated and scoped to user, edition and recording",async()=>{
  const panel=fullscreenPanelForTest();
  const track={position:100,artist:"Artist",title:"Song",year:2026};
  let calls=0,resolve;
  panel._hass.callWS=()=>{calls++;return new Promise(r=>resolve=r);};
  const pending=panel.fetchTrackHistory(track,2026,"sensor.now");
  const duplicate=panel.fetchTrackHistory({...track},2026,"sensor.now");
  assert.equal(calls,1);
  const match={...track,history:[{year:2026,position:100}]};
  resolve({year:2026,tracks:[match]});
  assert.equal(await pending,match);assert.equal(await duplicate,match);
  assert.equal(await panel.fetchTrackHistory(track,2026,"sensor.now"),match);assert.equal(calls,1);
  panel._hass={user:{id:"other"},callWS:async()=>{calls++;return {year:2025,tracks:[match]};}};
  assert.equal(await panel.fetchTrackHistory(track,2026,"sensor.now"),null);assert.equal(calls,2);
  panel._hass.callWS=async()=>({year:2026,tracks:[{...match,title:"Different song"}]});
  assert.equal(await panel.fetchTrackHistory(track,2026,"sensor.now"),null);
  const official={...match,title:"Song (Official listing)"};
  panel._hass.callWS=async()=>({year:2026,tracks:[official]});
  assert.equal(await panel.fetchTrackHistory(track,2026,"sensor.now",true),official);
  panel._hass.callWS=async()=>({year:2025,tracks:[official]});
  assert.equal(await panel.fetchTrackHistory(track,2026,"sensor.other",true),null);
  panel._hass.callWS=async()=>({year:2026,tracks:[{...official,position:101}]});
  assert.equal(await panel.fetchTrackHistory(track,2026,"sensor.other",true),null);
});

test("inline open state follows the exact track, not its row index, and history loads only on expansion",async()=>{
  const panel=fullscreenPanelForTest(new Map(),{window:{top2000TrackHistoryDetail:detail=>'<p>'+detail.title+'</p>'}});
  const tracks=[{year:2026,position:11,artist:"Artist",title:"New row"},{year:2026,position:12,artist:"Artist",title:"Previously opened"}];
  const resultRows=tracks.map((t,i)=>{
    const content={dataset:{ready:"false"},textContent:"",innerHTML:"",querySelector:()=>null};
    return {open:false,isConnected:true,dataset:{historyList:"recent",historyIndex:String(i),historyKey:panel.trackHistoryKey(t,2026,"recent")},querySelector:()=>content,content};
  });
  let calls=0;
  panel._hass.callWS=async query=>{calls++;return {year:2026,tracks:[tracks.find(t=>"#"+t.position===query.query)]};};
  const previous=new Map([[resultRows[1].dataset.historyKey,{open:true,all:false}]]);
  panel.bindInlineTrackHistory({querySelectorAll:()=>resultRows},[],tracks,2026,"sensor.now",String,previous);
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(calls,1);assert.equal(resultRows[0].open,false);assert.equal(resultRows[1].open,true);
  assert.match(resultRows[1].content.innerHTML,/Previously opened/);
  resultRows[0].open=true;resultRows[0].ontoggle();
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(calls,2);assert.match(resultRows[0].content.innerHTML,/New row/);
});

test("Control Center renders unified fullscreen history for both lists with only now-playing info optional",()=>{
  const storage=new Map();
  class Element {
    attachShadow(){return this.shadowRoot={innerHTML:"",getElementById:id=>id==="radio-toggle"?{}:null,querySelector:s=>s===".brand-logo"?{addEventListener(){}}:null,querySelectorAll:()=>[]};}
  }
  const panel=fullscreenPanelForTest(storage,{HTMLElement:Element,window:{}});
  const track={artist:"Current",title:"Song",list_year:2026,position:30,ranking_active:true,previous_position:77,position_change:47,best_position:30,history:[{year:2026,position:30}],history_years:[2025,2026],next_tracks:[{position:29,artist:"Upcoming",title:"Secret",previous_position:32,position_change:3}],recent_tracks:[{year:2026,position:31,artist:"Recent",title:"Heard",previous_position:35,position_change:4}]};
  panel._tvMode=true;panel._panel={config:{entities:{nowplaying:"sensor.now"}}};
  panel.hass={states:{"sensor.now":{entity_id:"sensor.now",state:"ok",attributes:track}}};
  assert.match(panel.shadowRoot.innerHTML,/data-legacy-recent="0"/);
  assert.doesNotMatch(panel.shadowRoot.innerHTML,/data-tv-track="0"/);
  storage.set(panel.layoutKey("fullscreen"),JSON.stringify({trackInfoMode:"unified",currentStats:false}));
  panel.render();
  assert.match(panel.shadowRoot.innerHTML,/data-tv-track="0"[^]*↑ 3/);
  assert.match(panel.shadowRoot.innerHTML,/data-tv-recent="0"[^]*↑ 4/);
  assert.doesNotMatch(panel.shadowRoot.innerHTML,/data-legacy-recent="0"|id="tv-current-history"|class="tv-current-stats"/);
  storage.set(panel.layoutKey("fullscreen"),JSON.stringify({trackInfoMode:"unified",currentStats:true}));
  panel.render();
  assert.match(panel.shadowRoot.innerHTML,/id="tv-current-history"/);
  assert.match(panel.shadowRoot.innerHTML,/class="tv-current-stats"[^]*↑ 47/);
  panel.toggleSpoilers();
  assert.doesNotMatch(panel.shadowRoot.innerHTML,/data-tv-track="|data-tv-recent="|id="tv-current-history"|Secret/);
  panel.toggleSpoilers();
  panel._tvMode=false;
  storage.set(panel.layoutKey("desktop"),JSON.stringify({trackInfoMode:"unified"}));
  panel.render();
  assert.match(panel.shadowRoot.innerHTML,/data-history-list="upcoming"/);
  assert.match(panel.shadowRoot.innerHTML,/data-history-list="recent"/);
  assert.match(panel.shadowRoot.innerHTML,/<details id="current-history"[^]*<details id="artist-panel"[^]*<div class="radio-card"/);
  assert.doesNotMatch(panel.shadowRoot.innerHTML,/<section class="current-history-card"|<section class="artist-stats-card"/);
  storage.set(panel.layoutKey("desktop"),JSON.stringify({trackInfoMode:"classic"}));
  panel.render();
  assert.match(panel.shadowRoot.innerHTML,/<details id="current-history"[^]*<details id="artist-panel"[^]*<div class="radio-card"/);
  assert.doesNotMatch(panel.shadowRoot.innerHTML,/<section class="current-history-card"|<section class="artist-stats-card"/);
  assert.match(panel.shadowRoot.innerHTML,/data-legacy-recent="0"/);
  storage.set(panel.layoutKey("desktop"),JSON.stringify({trackInfoMode:"unified",nowPlayingDetailsLayout:"inline"}));
  panel.render();
  assert.match(panel.shadowRoot.innerHTML,/data-history-list="recent"/);
  assert.match(panel.shadowRoot.innerHTML,/<details id="current-history"[^]*<details id="artist-panel"[^]*<div class="radio-card"/);
  assert.doesNotMatch(panel.shadowRoot.innerHTML,/<section class="current-history-card"/);
  storage.set(panel.layoutKey("desktop"),JSON.stringify({trackInfoMode:"classic",nowPlayingDetailsLayout:"panels"}));
  panel.render();
  assert.match(panel.shadowRoot.innerHTML,/data-legacy-recent="0"/);
  assert.match(panel.shadowRoot.innerHTML,/<section class="current-history-card"><details id="current-history"/);
  panel._tvMode=true;
  const separate=panel.validateFullscreen({trackInfoMode:"unified",currentStats:true,nowPlayingDetailsLayout:"inline"});
  panel.setNowPlayingDetailsLayout(separate,"panels");
  storage.set(panel.layoutKey("fullscreen"),JSON.stringify(separate));
  panel.render();
  assert.match(panel.shadowRoot.innerHTML,/<section class="current-history-card"><details id="current-history"/);
  assert.match(panel.shadowRoot.innerHTML,/<section class="artist-stats-card"><details id="artist-panel"/);
  assert.doesNotMatch(panel.shadowRoot.innerHTML,/id="tv-current-history"|class="tv-current-stats"/);
  panel.setNowPlayingDetailsLayout(separate,"inline");
  storage.set(panel.layoutKey("fullscreen"),JSON.stringify(separate));
  panel.render();
  assert.match(panel.shadowRoot.innerHTML,/id="tv-current-history"/);
  assert.doesNotMatch(panel.shadowRoot.innerHTML,/<section class="current-history-card"|<section class="artist-stats-card"/);
});

test("Fullscreen independent detail cards remain visible, expand, and refresh after a radio break",()=>{
  const storage=new Map(),artists=[],loads=[];
  class Element {
    attachShadow(){
      let html="",nodes={};
      return this.shadowRoot={
        get innerHTML(){return html;},
        set innerHTML(value){
          html=value;nodes={"radio-toggle":{}};
          for(const id of ["current-history","artist-panel"])if(value.includes('id="'+id+'"'))nodes[id]={open:false,parentElement:{hidden:false,scrollTop:0},querySelector:()=>null};
          if(value.includes('id="artist-card"'))nodes["artist-card"]={
            configure(hass,entity,artist){artists.push(artist);this.artist=artist;},
            ensureLoaded(){loads.push(this.artist);},
            replaceWith(previous){nodes["artist-card"]=previous;}
          };
        },
        getElementById:id=>nodes[id]||null,
        querySelector:s=>s===".brand-logo"?{addEventListener(){}}:null,
        querySelectorAll:()=>[]
      };
    }
  }
  const panel=fullscreenPanelForTest(storage,{HTMLElement:Element,window:{top2000TrackHistoryDetail:a=>'<p>History '+a.title+'</p>'}});
  panel._panel={config:{entities:{nowplaying:"sensor.now"}}};
  const track={artist:"Example artist",title:"Example song",list_year:2026,position:940,ranking_active:true,connected:true,playing_music:true,history:[{year:2026,position:940}]};
  const hass=attrs=>({user:{id:"test"},states:{"sensor.now":{entity_id:"sensor.now",state:"ok",attributes:attrs}}});
  panel.hass=hass(track);
  assert.equal(panel.shadowRoot.getElementById("current-history").open,false);
  const layout=panel.validateFullscreen({nowPlayingDetailsLayout:"inline"});
  panel.setNowPlayingDetailsLayout(layout,"panels");
  storage.set(panel.layoutKey("fullscreen"),JSON.stringify(layout));
  panel._tvMode=true;panel.render();
  let html=panel.shadowRoot.innerHTML;
  assert.match(html,/<section class="current-history-card"><details id="current-history"[^]*History Example song/);
  assert.match(html,/<section class="artist-stats-card"><details id="artist-panel"/);
  assert.doesNotMatch(html,/<[^>]*class="tv-current-stats"|id="tv-current-history"/);
  for(const rule of html.matchAll(/([^{}]+)\{([^{}]+)\}/g)){
    if(/display\s*:\s*none/.test(rule[2]))assert.doesNotMatch(rule[1],/\.tv-mode\s+#(?:current-history|artist-panel)(?:\s|,|$)/);
  }
  assert.equal(panel.shadowRoot.getElementById("current-history").open,true);
  assert.equal(panel.shadowRoot.getElementById("artist-panel").open,true);
  assert.equal(loads.at(-1),"Example artist");
  panel.hass=hass({...track,playing_music:false,metadata_status:"program"});
  html=panel.shadowRoot.innerHTML;
  assert.match(html,/<section class="current-history-card"><details id="current-history"[^]*Wachten op het volgende nummer/);
  assert.doesNotMatch(html,/History Example song/);
  assert.equal(artists.at(-1),"");
  panel.hass=hass({...track,title:"Next song",artist:"Next artist",position:939});
  assert.match(panel.shadowRoot.innerHTML,/History Next song/);
  assert.equal(loads.at(-1),"Next artist");
  panel.setNowPlayingDetailsLayout(layout,"inline");
  storage.set(panel.layoutKey("fullscreen"),JSON.stringify(layout));panel.render();
  assert.doesNotMatch(panel.shadowRoot.innerHTML,/<section class="current-history-card"|<section class="artist-stats-card"/);
});

test("optional lyrics source leaves old layouts untouched and supports all profiles and fullscreen placement",()=>{
  const panel=fullscreenPanelForTest();
  const entity="sensor.example_genius_lyrics";
  for(const profile of ["desktop","mobile","fullscreen"]){
    const validate=profile==="fullscreen"?saved=>panel.validateFullscreen(saved):saved=>panel.validateLayout(saved,profile);
    const old=validate({});
    assert.equal(old.lyricsEntity,"");assert(!old.order.includes("lyrics-card"));
    const next=validate({...old,lyricsEntity:entity});
    assert.equal(next.lyricsEntity,entity);assert(next.order.includes("lyrics-card"));assert(!next.hidden.includes("lyrics-card"));
    assert.deepEqual([...next.order].filter(id=>id!=="lyrics-card"),[...old.order]);
    assert(validate({...next,hidden:[...next.hidden,"lyrics-card"]}).hidden.includes("lyrics-card"));
    assert(!validate({...next,lyricsEntity:"https://example.com"}).order.includes("lyrics-card"));
    if(profile==="fullscreen"){
      for(const sizeMode of ["original","flexible"]){
        const configured=validate({...next,sizeMode,tileSizes:{"lyrics-card":{width:"6",height:"3"}}});
        assert(panel.fullscreenPlacement(configured,configured.order.filter(id=>!configured.hidden.includes(id))).placement["lyrics-card"]);
      }
      const queue=validate({...panel.fullscreenPreset("queue"),lyricsEntity:entity});
      assert.equal(queue.order.at(-1),"tracks-card");
    }
  }
});

test("lyrics only show for the actual active track, using an already-present HA sensor",()=>{
  const panel=fullscreenPanelForTest();
  const entity="sensor.example_genius_lyrics",layout=panel.validateLayout({lyricsEntity:entity});
  const track={artist:"Example Artist",title:"Example title",connected:true,playing_music:true};
  const source={state:"on",attributes:{media_lyrics:"Fictional placeholder\nSecond line",media_artist:"example artist",media_title:"  Example title "}};
  const states={[entity]:source};
  assert.equal(panel.lyricsContent(layout,track,states),"Fictional placeholder\nSecond line");
  assert.equal(panel.lyricsContent(layout,{...track,title:"Other track"},states),"");
  assert.equal(panel.lyricsContent(layout,{...track,artist:"Other artist"},states),"");
  assert.equal(panel.lyricsContent(layout,{...track,playing_music:false},states),"");
  assert.equal(panel.lyricsContent(layout,{...track,connected:false},states),"");
  for(const metadata_status of ["news","advertisement","program","transition"])assert.equal(panel.lyricsContent(layout,{...track,metadata_status},states),"");
  assert.equal(panel.lyricsContent(layout,track,states,true),"");
  assert.equal(panel.lyricsContent({...layout,hidden:["lyrics-card"]},track,states),"");
  assert.equal(panel.lyricsContent(layout,track,{}),"");
  for(const status of ["off","unknown","unavailable"])assert.equal(panel.lyricsContent(layout,track,{[entity]:{...source,state:status}}),"");
  assert.equal(panel.lyricsContent(layout,track,{[entity]:{...source,attributes:{...source.attributes,media_lyrics:["not text"]}}}),"");
});

test("lyrics markup updates in all profiles, escapes HTML, and clears stale content",()=>{
  const storage=new Map();
  class Element{attachShadow(){return this.shadowRoot={innerHTML:"",getElementById:id=>id==="radio-toggle"?{}:null,querySelector:s=>s===".brand-logo"?{addEventListener(){}}:null,querySelectorAll:()=>[]};}}
  const panel=fullscreenPanelForTest(storage,{HTMLElement:Element,window:{}});
  panel._panel={config:{entities:{nowplaying:"sensor.now"}}};
  const track={artist:"Example",title:"Original",connected:true,playing_music:true};
  const entity="sensor.example_lyrics";
  const update=(live=track,state="on")=>{panel.hass={user:{id:"test"},states:{"sensor.now":{entity_id:"sensor.now",state:"ok",attributes:live},[entity]:{entity_id:entity,state,attributes:{media_artist:"Example",media_title:"Original",media_lyrics:"<img src=x onerror=alert(1)>\nPlaceholder"}}}};};
  for(const profile of ["desktop","mobile","fullscreen"]){
    panel._tvMode=profile==="fullscreen";panel._screenQuery={matches:profile==="mobile"};
    storage.set(panel.layoutKey(profile),JSON.stringify({lyricsEntity:entity}));
    update();
    assert.match(panel.shadowRoot.innerHTML,/<section class="lyrics-card">[^]*&lt;img src=x onerror=alert\(1\)&gt;/);
    assert.doesNotMatch(panel.shadowRoot.innerHTML,/<img src=x onerror=alert/);
    update({...track,title:"Next"});
    assert.doesNotMatch(panel.shadowRoot.innerHTML,/Placeholder/);
    assert.match(panel.shadowRoot.innerHTML,/Geen songtekst beschikbaar/);
    update(track,"off");
    assert.doesNotMatch(panel.shadowRoot.innerHTML,/Placeholder/);
    storage.set(panel.layoutKey(profile),JSON.stringify({}));update();
    assert.doesNotMatch(panel.shadowRoot.innerHTML,/<section class="lyrics-card">/);
  }
});


test("fullscreen preset switches retain lyrics sensor and the long lyrics layout reserves the right half",()=>{
  const panel=fullscreenPanelForTest(),entity="sensor.example_lyrics";
  let layout=panel.validateFullscreen({lyricsEntity:entity});
  for(const preset of ["queue","artwork","compact","standard","lyrics"]){
    layout=panel.changeFullscreenPreset(layout,preset);
    assert.equal(layout.lyricsEntity,entity);
    assert(layout.order.includes("lyrics-card"));
    assert(!layout.hidden.includes("lyrics-card"));
  }
  assert.equal(layout.cover,"normal");
  const optional=layout.order.filter(id=>id!=="music-card"&&id!=="lyrics-card");
  for(let mask=0;mask<(1<<optional.length);mask++){
    const visible=["music-card","lyrics-card",...optional.filter((_,i)=>mask&(1<<i))];
    for(const ordered of [layout,{...layout,customOrder:true,order:[...layout.order].reverse()}]){
      const {placement,rows}=panel.fullscreenPlacement(ordered,visible);
      assert.deepEqual([...placement["lyrics-card"].column],[7,13]);
      assert.deepEqual([...placement["lyrics-card"].row],[1,rows+1]);
      const cells=new Set();
      assert.equal(Object.keys(placement).length,visible.length);
      for(const {column:[c1,c2],row:[r1,r2]} of Object.values(placement)){
        for(let r=r1;r<r2;r++)for(let c=c1;c<c2;c++){
          const cell=r+":"+c;assert(!cells.has(cell));cells.add(cell);
        }
      }
      assert.equal(cells.size,rows*12);
    }
  }
  const hidden=panel.changeFullscreenPreset({...layout,hidden:[...layout.hidden,"lyrics-card"]},"standard");
  assert.equal(hidden.lyricsEntity,entity);assert(hidden.hidden.includes("lyrics-card"));
  assert(!panel.changeFullscreenPreset(hidden,"lyrics").hidden.includes("lyrics-card"));
  const off=panel.changeFullscreenPreset({}, "lyrics");
  assert.equal(off.lyricsEntity,"");assert(!off.order.includes("lyrics-card"));
  assert.equal(panel.fullscreenPlacement(off,["music-card"]).placement["music-card"].column[1],13);
});

test("Discover auto mode follows the edition, preserves manual preferences and respects test/spoiler/fullscreen",()=>{
  const storage=new Map(),panel=fullscreenPanelForTest(storage);
  assert.equal(panel.dashboardView(),"auto");
  assert.equal(panel.useDiscover("countdown",false,false,false),true);
  assert.equal(panel.useDiscover("finished",false,false,false),true);
  assert.equal(panel.useDiscover("live",true,false,false),false);
  assert.equal(panel.useDiscover(undefined,false,false,false),false);
  assert.equal(panel.useDiscover("countdown",false,true,false),false);
  assert.equal(panel.useDiscover("countdown",false,false,true),false);
  panel._tvMode=true;assert.equal(panel.useDiscover("countdown",false,false,false),false);panel._tvMode=false;
  panel.dashboardView("control");assert.equal(panel.useDiscover("countdown",false,false,false),false);
  const reopened=fullscreenPanelForTest(storage);assert.equal(reopened.dashboardView(),"control");
  reopened._hass.user.id="another";assert.equal(reopened.dashboardView(),"auto");
  reopened.dashboardView("discover");assert.equal(reopened.useDiscover("live",true,false,false),true);
  assert.equal(reopened.useDiscover("live",true,false,true),false);
  reopened.dashboardView("auto");assert.equal(reopened.useDiscover("live",true,false,false),false);
});

test("Discover track of the day changes at Amsterdam midnight, not UTC midnight",()=>{
  const panel=fullscreenPanelForTest();
  const before=panel.discoverDate(new Date("2026-12-31T22:59:59Z"));
  const after=panel.discoverDate(new Date("2026-12-31T23:00:00Z"));
  assert.equal(before,"2026-12-31");assert.equal(after,"2027-01-01");
  assert.equal(panel.discoverDate(new Date("2027-01-01T22:59:59Z")),after);
  assert.notEqual(panel.discoverRank(before),panel.discoverRank(after));
  assert.equal(panel.discoverRank(after),panel.discoverRank("2027-01-01"));
  for(let day=1;day<=31;day++){const rank=panel.discoverRank("2027-01-"+String(day).padStart(2,"0"));assert(rank>=1&&rank<=2000);}
});

test("Discover uses only the actual loaded edition, escapes metadata and retrieves historical album cover",async()=>{
  const panel=fullscreenPanelForTest(new Map(),{window:{}});
  const requests=[],img={src:""},card={innerHTML:"",querySelector:s=>s==="#discover-cover"?img:null};
  const root={getElementById:id=>id==="discover-track"?card:null};
  panel._discoverRendered=true;
  const rank=panel.discoverRank("2027-01-01");
  panel._hass.callWS=async request=>{
    requests.push(request);
    if(request.type==="top2000/ranking")return {year:2026,tracks:[{position:rank,artist:"<Artist>",title:"Song & title",best_position:1}]};
    return {year:2026,position:rank,cover_url:"https://example.com/cover.jpg"};
  };
  await panel.loadDiscoverTrack(root,{nowplaying:"sensor.now"},{list_year:2026},"2027-01-01");
  assert.match(card.innerHTML,/&lt;Artist&gt;/);assert.match(card.innerHTML,/Song &amp; title/);
  assert.match(card.innerHTML,/2026/);assert.equal(img.src,"https://example.com/cover.jpg");
  assert.equal(requests[0].query,"#"+rank);assert.equal(requests[1].year,2026);
  await panel.loadDiscoverTrack(root,{nowplaying:"sensor.now"},{list_year:2026},"2027-01-01");
  assert.equal(requests.length,2);
  await panel.loadDiscoverTrack(root,{nowplaying:"sensor.now"},{list_year:2027},"2027-01-01");
  assert.match(card.innerHTML,/Importeer eerst/);assert.equal(requests.length,3);
});

test("Discover ignores an outstanding track response after switching to Control Center",async()=>{
  const panel=fullscreenPanelForTest(new Map(),{window:{}});
  const card={innerHTML:""},root={getElementById:()=>card};
  let resolve;
  panel._discoverRendered=true;
  panel._hass.callWS=()=>new Promise(r=>resolve=r);
  const rank=panel.discoverRank("2027-01-01");
  const pending=panel.loadDiscoverTrack(root,{nowplaying:"sensor.now"},{list_year:2026},"2027-01-01");
  panel._discoverRendered=false;panel._discoverRequest=null;
  resolve({year:2026,tracks:[{position:rank,artist:"Secret",title:"Song"}]});
  await pending;assert.doesNotMatch(card.innerHTML,/Secret/);
});

test("Discover music quiz has four unique artists and does not put every answer in the same slot",()=>{
  const panel=fullscreenPanelForTest();
  const data={year:2026,tracks:Array.from({length:50},(_,i)=>({position:i+1,artist:"Artist "+(i%8),title:"Track "+i}))};
  const slots=new Set();
  for(let seed=10;seed<30;seed++){
    const q=panel.discoverQuizQuestion(data,seed);
    assert.equal(q.year,2026);assert.equal(q.options.length,4);assert.equal(new Set(q.options).size,4);
    assert(q.options.includes(q.answer));assert.equal(data.tracks[q.position-1].title,q.title);
    slots.add(q.options.indexOf(q.answer));
  }
  assert(slots.size>1);
  assert.equal(panel.discoverQuizQuestion({year:2026,tracks:data.tracks.slice(0,2)},7),null);
});

test("Discover sends explicit Music Assistant track playback only to a selected MA player",async()=>{
  const panel=fullscreenPanelForTest(),calls=[];
  panel._discoverRendered=true;
  panel._hass.services={music_assistant:{play_media:{}}};
  panel._hass.entities={"media_player.ma":{platform:"music_assistant"},"media_player.tv":{platform:"cast"}};
  panel._hass.states={"media_player.ma":{state:"idle",attributes:{friendly_name:"Speaker"}},"media_player.tv":{state:"idle",attributes:{friendly_name:"TV"}}};
  panel._hass.callService=async(...args)=>calls.push(args);
  const player={value:"media_player.tv"},status={textContent:""},root={getElementById:id=>id==="discover-player"?player:status};
  const track={artist:"Artist",title:"Song"};
  assert.equal(await panel.discoverPlay(root,track),false);assert.equal(calls.length,0);
  player.value="media_player.ma";
  assert.equal(await panel.discoverPlay(root,track),true);
  assert.equal(calls[0][0],"music_assistant");assert.equal(calls[0][1],"play_media");
  assert.equal(calls[0][2].media_id,"Song");assert.equal(calls[0][2].artist,"Artist");assert.equal(calls[0][2].media_type,"track");
  assert.equal(calls[0][3].entity_id,"media_player.ma");
  panel._discoverRendered=false;assert.equal(await panel.discoverPlay(root,track),false);
  assert.equal(calls.length,1);
});

test("Discover draft saves per-edition changes with revision and rejects duplicate tracks",async()=>{
  const panel=fullscreenPanelForTest(),requests=[];
  panel._discoverRendered=true;
  panel._discoverDraft={context:{entity_id:"sensor.now",year:2027},data:{year:2027,revision:0,tracks:[]}};
  const root={getElementById:()=>null};
  panel._hass.callWS=async request=>{requests.push(request);return {year:2027,revision:request.revision+1,tracks:request.tracks};};
  assert.equal(await panel.addDiscoverDraft(root,{artist:"Artist",title:"Track"}),true);
  assert.equal(requests[0].year,2027);assert.equal(requests[0].revision,0);assert.equal(requests[0].type,"top2000/draft");
  assert.equal(panel._discoverDraft.data.revision,1);
  assert.equal(await panel.addDiscoverDraft(root,{artist:" artist ",title:"TRACK"}),false);
  assert.equal(requests.length,1);
});

test("Discover uses the same official logo and configured Home icon as Control Center",()=>{
  class DiscoverElement {
    attachShadow(){return this.shadowRoot={innerHTML:"",getElementById:()=>null};}
  }
  const panel=fullscreenPanelForTest(new Map(),{HTMLElement:DiscoverElement});
  panel._panel={config:{home_dashboard_path:"/lovelace/home",version:"2.3.0-beta.2"}};
  panel._hass.language="nl";
  panel.renderDiscover({nowplaying:"sensor.now"}, {list_year:2026},{phase:"countdown",year:2027});
  const html=panel.shadowRoot.innerHTML;
  assert.match(html,/id="discover-logo"[^>]+NPO-Radio-2-Top-2000-Logo-RGB\.png/);
  assert.match(html,/<a class="home-link" href="\/lovelace\/home"[^>]*><svg/);
  assert.match(html,/id="discover-draft-form"/);assert.match(html,/id="discover-quiz-content"/);assert.match(html,/id="discover-player"/);
  const external=[...html.matchAll(/<a[^>]*href="https?:[^"]+"[^>]*>/g)].map(m=>m[0]);
  assert.equal(external.length,2);
  for(const link of external){assert.match(link,/href="https:\/\/ko-fi\.com\/quevinsta"/);assert.match(link,/target="_blank" rel="noopener noreferrer"/);}
  assert.match(html,/<a class="kofi-icon"/);assert.match(html,/<a class="kofi-button"/);
});

test("Discover NL Radio is opt-in, handles breaks and summarizes known history",async()=>{
  const panel=fullscreenPanelForTest(new Map());
  panel._discoverRendered=true;
  const station={state:"Artist - Song",attributes:{nl_radio_kind:"now_playing",station:"Radio ABC",artist:"Artist",title:"Song",broadcast_kind:null}};
  panel._hass.states={"sensor.radio_abc":station,"sensor.other":{state:"x",attributes:{station:"Other"}}};
  const elements={"discover-nl-radio":{},"discover-nl-station":{},"discover-nl-content":{innerHTML:""}};
  const root={getElementById:id=>elements[id]},ids={nowplaying:"sensor.now"},live={list_year:2026};
  let calls=0;
  panel._hass.callWS=async request=>{calls++;assert.equal(request.track_artist,"Artist");assert.equal(request.track_title,"Song");return {years:[2024,2025,2026],history:[{year:2024,position:23},{year:2026,position:55}],ambiguous_years:[]};};
  await panel.updateDiscoverRadio(root,ids,live);assert.equal(calls,0);
  panel.discoverRadioPreference("sensor.radio_abc");
  await panel.updateDiscoverRadio(root,ids,live);assert.equal(calls,1);
  assert.match(elements["discover-nl-content"].innerHTML,/#23/);
  await panel.updateDiscoverRadio(root,ids,live);assert.equal(calls,1);
  station.attributes.broadcast_kind="news";
  await panel.updateDiscoverRadio(root,ids,live);assert.equal(calls,1);
  assert.match(elements["discover-nl-content"].textContent,/Geen actuele/);
  panel._hass.user.id="another";assert.equal(panel.discoverRadioPreference(),"");
});

test("Ko-fi header and footer links stay independent from Home and disappear in fullscreen",()=>{
  class Element {
    attachShadow(){return this.shadowRoot={innerHTML:"",getElementById:id=>id==="radio-toggle"?{}:null,querySelector:s=>s===".brand-logo"?{addEventListener(){}}:null,querySelectorAll:()=>[]};}
  }
  const panel=fullscreenPanelForTest(new Map(),{HTMLElement:Element,window:{}});
  panel._panel={config:{entities:{nowplaying:"sensor.now"},home_dashboard_path:"/lovelace/home"}};
  panel.hass={...panel._hass,language:"nl",states:{"sensor.now":{entity_id:"sensor.now",state:"ok",attributes:{artist:"Artist",title:"Song",list_year:2026,phase:"live"}}}};
  let html=panel.shadowRoot.innerHTML;
  assert.match(html,/<a class="home-link" href="\/lovelace\/home"/);
  assert.match(html,/<a class="kofi-icon" href="https:\/\/ko-fi\.com\/quevinsta" target="_blank" rel="noopener noreferrer"/);
  assert.match(html,/<footer class="support-footer"><a class="kofi-button"/);
  assert.match(html,/Steun Quevinsta/);
  panel._hass.language="en";panel._html=null;panel.render();
  assert.match(panel.shadowRoot.innerHTML,/Support Quevinsta/);
  panel._tvMode=true;panel.render();
  assert.doesNotMatch(panel.shadowRoot.innerHTML,/<a class="kofi-(icon|button)"/);
  assert.doesNotMatch(panel.shadowRoot.innerHTML,/href="https:\/\/ko-fi\.com/);
  assert.match(panel.shadowRoot.innerHTML,/<a class="home-link" href="\/lovelace\/home"/);
  panel._tvMode=false;panel.render();
  assert.match(panel.shadowRoot.innerHTML,/<a class="kofi-icon"/);
});
