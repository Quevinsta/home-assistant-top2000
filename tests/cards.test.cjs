const { test } = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const fs = require("node:fs");
const path = require("node:path");
const classes = new Map();
class Element {
  attachShadow() {
    return this.shadowRoot = {innerHTML:"", getElementById: () => null};
  }
}
const window = {};
vm.runInNewContext(fs.readFileSync(path.join(__dirname,"../custom_components/top2000/cards.js"),"utf8"), {
  HTMLElement:Element, URL, window, customElements:{get:k=>classes.get(k),define:(k,v)=>classes.set(k,v)}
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
test("all eight cards register and render",()=>{
  assert.equal(classes.size,8);assert.equal(window.customCards.length,8);
  for(const kind of ["now-playing","countdown","program","progress","next-tracks","status","test","radio"])assert.match(card(kind),/<ha-card>/);
});
test("automatic role detection and escaping",()=>assert.match(card("now-playing"),/Example &amp; &lt;artist&gt;/));
test("explicit entity selection",()=>assert.match(card("now-playing",{nowplaying:"sensor.nonexistent"}),/Geen gegevens beschikbaar/));
test("radio recognizes Music Assistant",()=>assert.match(card("radio",{speaker:"media_player.example"}),/NPO Radio 2 speelt/));
test("test mode locked during live",()=>assert.match(card("test"),/niet beschikbaar tijdens de uitzending/));
test("next tracks",()=>assert.match(card("next-tracks"),/#11/));
