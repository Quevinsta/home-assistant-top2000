class Top2000Panel extends HTMLElement {
  set panel(value) { this._panel = value; this.render(); }
  set hass(value) { this._hass = value; this.render(); }
  connectedCallback() { this.render(); }
  render() {
    if (!this._hass || !this._panel) return;
    const ids = this._panel.config.entities;
    const states = this._hass.states;
    const live = states[ids.nowplaying]?.attributes || {};
    const test = states[ids.testmodus]?.state === "on" && !live.ranking_active;
    const a = test ? states[ids.test]?.attributes || {} : live;
    const p = states[ids.program]?.attributes || {};
    const c = states[ids.countdown]?.state || "Onbekend";
    const esc = v => String(v ?? "").replace(/[&<>"']/g, x => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[x]));
    const image = v => typeof v === "string" && v.startsWith("https://") ? '<img alt="" src="'+esc(v)+'">' : "";
    const rank = a.position ?? a.historical_position;
    const root = this.shadowRoot || this.attachShadow({mode:"open"});
    const html = `<style>:host{display:block;color:white;background:#04131f;min-height:100%;font:16px system-ui}main{max-width:1100px;margin:auto;padding:24px}header{background:linear-gradient(125deg,#901c20,#e50914 48%,#06434b 49%);padding:24px;border-radius:16px;margin-bottom:16px}h1,h2,p{margin:0 0 12px}h2{font-size:20px}section{background:#06434b;border-radius:16px;padding:20px;min-width:0}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,290px),1fr));gap:16px}img{width:120px;height:120px;object-fit:cover;border-radius:8px;float:right;margin:0 0 12px 12px}.rank{color:white;background:#e50914;padding:6px 12px;border-radius:6px;display:inline-block;font-size:26px;font-weight:900}button{background:#e50914;color:white;border:0;border-radius:8px;padding:12px;cursor:pointer;font:inherit}li{margin:12px 0;overflow-wrap:anywhere}small{opacity:.8}.clear{clear:both}</style><main><header><h1>TOP 2000</h1>NPO Radio 2 · Control Center</header><div class="grid"><section><h2>${test?"Testmodus":"Nu op de radio"}</h2>${image(a.cover_url)}<h2>${esc(a.artist || "Radioprogramma")}</h2><p>${esc(a.title || "")}</p>${rank != null?'<span class="rank">#'+esc(rank)+'</span>':""}<p class="clear"><small>${test?"Testgegevens":live.ranking_active?"Live ranglijst":"Historische ranglijst"}</small></p></section><section><h2>Radioprogramma</h2>${image(p.program_image)}<h2>${esc(p.dj_name || "Onbekend")}</h2><p>${esc(p.program_name || "")}</p><p>Hierna: ${esc(p.next_dj || "Onbekend")}</p></section><section><h2>Countdown</h2><h1>${esc(c)}</h1><button id="test">${test?"Testmodus uitschakelen":"Testmodus inschakelen"}</button></section><section><h2>Volgende nummers in de lijst</h2><ol style="list-style:none;padding:0">${(a.next_tracks || []).map(n=>'<li><b>#'+esc(n.position)+'</b> '+esc(n.artist)+' — '+esc(n.title)+'</li>').join("") || "<li>Geen gegevens</li>"}</ol><small>Geen voorspelling van de radio buiten de live Top 2000.</small></section><section><h2>Serverstatus</h2><p>Radio: ${live.connected?"Verbonden":"Niet verbonden"}</p><p>Ranglijst: ${esc(live.list_year || "Niet geladen")}</p></section></div></main>`;
    if (html === this._html) return;
    this._html = html;
    root.innerHTML = html;
    root.getElementById("test").onclick = () => this._hass.callService("switch", states[ids.testmodus]?.state === "on" ? "turn_off":"turn_on", {entity_id:ids.testmodus});
  }
}
if (!customElements.get("top2000-panel")) customElements.define("top2000-panel", Top2000Panel);
