(() => {
  "use strict";

  // SOVARION Advanced Systems 1.0
  // Pure browser simulation layer: no external services, no real-world commands.
  const api = window.SOVARION_API;
  if (!api) return;

  const $ = id => document.getElementById(id);
  const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
  const round = (n, d = 1) => Number(Number(n).toFixed(d));

  const ADV = {
    version: 1,
    selectedTab: "warroom",
    doctrine: "balanced",
    tech: {},
    markets: {
      energy: 100,
      metals: 100,
      food: 100,
      electronics: 100,
      oil: 100
    },
    relations: {},
    orders: [],
    battles: [],
    intel: [],
    lastDay: 0
  };

  const techTree = [
    { id:"industry", name:"Advanced Industry", cost:8, time:4, effect:"industry", desc:"Raises industrial capacity." },
    { id:"energy", name:"Smart Energy Grid", cost:7, time:4, effect:"energy", desc:"Raises energy resilience." },
    { id:"logistics", name:"Integrated Logistics", cost:9, time:5, effect:"supply", desc:"Improves force supply and movement." },
    { id:"aerospace", name:"Aerospace Systems", cost:11, time:6, effect:"air", desc:"Improves air-force readiness." },
    { id:"naval", name:"Maritime Systems", cost:11, time:6, effect:"naval", desc:"Improves naval readiness." },
    { id:"cyber", name:"Cyber Defence", cost:10, time:5, effect:"stability", desc:"Improves stability and intelligence." },
    { id:"ai", name:"Strategic AI", cost:14, time:7, effect:"ai", desc:"Improves autonomous decision quality." },
    { id:"space", name:"Orbital Research", cost:18, time:9, effect:"prestige", desc:"Late-game strategic prestige technology." }
  ];

  const doctrineData = {
    balanced:{name:"Balanced", morale:1.00, supply:1.00, readiness:1.00},
    defense:{name:"Territorial Defense", morale:1.08, supply:1.10, readiness:1.05},
    maneuver:{name:"Rapid Maneuver", morale:1.04, supply:.88, readiness:1.12},
    economy:{name:"Economic Mobilization", morale:.94, supply:.92, readiness:1.08}
  };

  function state(){ return api.getState(); }
  function nation(){ return state()?.selected ? api.countryName(state().selected) : "Algeria"; }
  function gov(){ return api.governmentFor(nation()); }
  function sys(){ return api.systemFor(nation()); }

  function ensureNation(name) {
    if (!ADV.relations[name]) ADV.relations[name] = {};
    return ADV.relations[name];
  }

  function relationWith(other) {
    if (!other || other === nation()) return 100;
    const r = ensureNation(nation());
    if (!Number.isFinite(r[other])) {
      const seed = api.stableSeed(nation() + "::" + other);
      r[other] = clamp(20 + (seed % 61), -100, 100);
    }
    return r[other];
  }

  function setRelation(other, value) {
    if (!other || other === nation()) return;
    ensureNation(nation())[other] = clamp(Math.round(value), -100, 100);
  }

  function notify(message) {
    if (typeof api.notify === "function") api.notify(message);
  }

  function event(title, detail, type="STRATEGY") {
    if (typeof api.addWorldEvent === "function") api.addWorldEvent(title, detail, type);
  }

  function money(cost) {
    const g = gov();
    if (g.treasury < cost) {
      notify("Insufficient treasury · $" + cost + "B required");
      return false;
    }
    g.treasury -= cost;
    return true;
  }

  function selectedUnits() {
    return state().units.filter(u => u && u.domain && (!u.owner || u.owner === nation()));
  }

  function refresh() {
    renderWarRoom();
    renderTech();
    renderDiplomacy();
    renderMarket();
    renderIntel();
    renderOrders();
  }

  function panelTemplate() {
    if ($("advanced-command-panel")) return;
    const host = document.querySelector(".right-column");
    if (!host) return;

    const wrap = document.createElement("section");
    wrap.className = "panel advanced-command-panel";
    wrap.id = "advanced-command-panel";
    wrap.innerHTML = `
      <div class="panel-heading"><span>STRATEGIC COMMAND</span><span class="eyebrow" id="advanced-version">ADVANCED 1.0</span></div>
      <div class="advanced-tabs" role="tablist">
        <button data-adv-tab="warroom" class="active">WAR ROOM</button>
        <button data-adv-tab="tech">TECH</button>
        <button data-adv-tab="diplomacy">RELATIONS</button>
        <button data-adv-tab="market">MARKET</button>
        <button data-adv-tab="intel">INTEL</button>
        <button data-adv-tab="orders">ORDERS</button>
      </div>
      <div class="advanced-body">
        <div id="adv-warroom" class="adv-view"></div>
        <div id="adv-tech" class="adv-view" hidden></div>
        <div id="adv-diplomacy" class="adv-view" hidden></div>
        <div id="adv-market" class="adv-view" hidden></div>
        <div id="adv-intel" class="adv-view" hidden></div>
        <div id="adv-orders" class="adv-view" hidden></div>
      </div>
    `;
    host.appendChild(wrap);

    wrap.querySelectorAll("[data-adv-tab]").forEach(btn => {
      btn.addEventListener("click", () => {
        ADV.selectedTab = btn.dataset.advTab;
        wrap.querySelectorAll("[data-adv-tab]").forEach(b => b.classList.toggle("active", b === btn));
        wrap.querySelectorAll(".adv-view").forEach(v => v.hidden = v.id !== "adv-" + ADV.selectedTab);
        refresh();
      });
    });
  }

  function renderWarRoom() {
    const el = $("adv-warroom");
    if (!el) return;
    const g = gov(), s = sys(), units = selectedUnits();
    const active = units.filter(u => (u.supply ?? 100) < 60 || (u.strength ?? 100) < 70);
    el.innerHTML = `
      <div class="adv-grid">
        <div class="adv-stat"><small>NATIONAL READINESS</small><b>${g.readiness}/100</b></div>
        <div class="adv-stat"><small>FORCES</small><b>${units.length}</b></div>
        <div class="adv-stat"><small>LOW SUPPLY</small><b>${active.length}</b></div>
        <div class="adv-stat"><small>DOCTRINE</small><b>${doctrineData[ADV.doctrine].name}</b></div>
      </div>
      <label class="adv-field">MILITARY DOCTRINE
        <select id="adv-doctrine">
          ${Object.entries(doctrineData).map(([id,d]) => `<option value="${id}" ${id===ADV.doctrine?"selected":""}>${d.name}</option>`).join("")}
        </select>
      </label>
      <div class="adv-actions">
        <button data-war-action="readiness">READINESS DRILL <small>−$2B · +5 readiness</small></button>
        <button data-war-action="supply">SUPPLY PROGRAM <small>−$3B · restore force supply</small></button>
        <button data-war-action="reserve">STRATEGIC RESERVE <small>−$4B · +10 readiness</small></button>
        <button data-war-action="engagement">SIMULATE ENGAGEMENT <small>−$1B · resolve a fictional battle</small></button>
      </div>
      <div class="adv-subtitle">FORCE STATUS</div>
      <div class="adv-list">
        ${units.length ? units.map(u => `
          <div class="adv-row">
            <b>${u.name}</b>
            <span>${u.domain.toUpperCase()} · STR ${Math.round(u.strength??100)} · SUP ${Math.round(u.supply??100)} · MOR ${Math.round(u.morale??75)}</span>
          </div>`).join("") : "<div class='adv-empty'>No formations available. Create forces from the Military desk.</div>"}
      </div>
    `;
    $("adv-doctrine").addEventListener("change", e => {
      ADV.doctrine = e.target.value;
      event("Doctrine changed", nation() + " adopted " + doctrineData[ADV.doctrine].name + " doctrine.", "MILITARY");
      persist();
      refresh();
    });
    el.querySelectorAll("[data-war-action]").forEach(btn => btn.addEventListener("click", () => warAction(btn.dataset.warAction)));
  }

  function resolveEngagement() {
    const units = selectedUnits();
    const g = gov();
    if (!units.length) { notify("Deploy a formation before starting an engagement"); return; }
    if (!money(1)) return;
    const attacker = units.reduce((sum,u) => sum + (u.strength ?? 100) * ((u.morale ?? 75)/100) * ((u.supply ?? 100)/100), 0);
    const seed = api.stableSeed(nation() + ":battle:" + state().day + ":" + units.length);
    const defender = 45 + (seed % 75);
    const readiness = 0.65 + g.readiness/250;
    const attackScore = attacker * readiness;
    const defenseScore = defender;
    const ratio = attackScore / Math.max(1, defenseScore);
    const result = ratio >= 1.15 ? "TACTICAL VICTORY" : ratio <= .82 ? "SETBACK" : "STALEMATE";
    const loss = result === "TACTICAL VICTORY" ? 3 : result === "SETBACK" ? 8 : 5;
    units.forEach(u => {
      u.strength = clamp((u.strength ?? 100) - loss, 0, 100);
      u.supply = clamp((u.supply ?? 100) - 8, 0, 100);
      u.morale = clamp((u.morale ?? 75) + (result === "TACTICAL VICTORY" ? 3 : -2), 0, 100);
    });
    g.readiness = clamp(g.readiness - 2, 0, 100);
    ADV.battles.unshift({day:state().day,result,ratio:round(ratio,2)});
    ADV.battles = ADV.battles.slice(0,20);
    event(nation() + " resolves a simulated engagement: " + result, "Combat outcome was calculated from fictional unit strength, morale, supply and readiness.", "COMBAT");
    persist(); api.renderGovernment(); api.renderSystems(); refresh();
    notify(result);
  }

  function warAction(action) {
    const g = gov(), s = sys();
    const d = doctrineData[ADV.doctrine];
    if (action === "readiness") {
      if (!money(2)) return;
      g.readiness = clamp(g.readiness + 5 * d.readiness, 0, 100);
      event(nation() + " conducts a readiness drill", "Command readiness increased in the sandbox.", "MILITARY");
    }
    if (action === "supply") {
      if (!money(3)) return;
      selectedUnits().forEach(u => u.supply = clamp((u.supply ?? 100) + 35 * d.supply, 0, 100));
      event(nation() + " expands logistics support", "Field formations received simulated supply.", "LOGISTICS");
    }
    if (action === "engagement") { resolveEngagement(); return; }
    if (action === "reserve") {
      if (!money(4)) return;
      g.readiness = clamp(g.readiness + 10 * d.readiness, 0, 100);
      g.stability = clamp(g.stability - 1, 0, 100);
      event(nation() + " activates a strategic reserve", "A fictional reserve mobilisation increased readiness at a political cost.", "MILITARY");
    }
    persist();
    api.renderGovernment();
    api.renderSystems();
    refresh();
  }

  function renderTech() {
    const el = $("adv-tech");
    if (!el) return;
    const s = sys(), g = gov();
    const active = s.research.active;
    el.innerHTML = `
      <div class="adv-subtitle">TECHNOLOGY TREE</div>
      <div class="tech-tree">
        ${techTree.map(t => {
          const done = s.research.completed.includes(t.name);
          const activeNow = active === t.name;
          return `<article class="tech-node ${done?"done":""} ${activeNow?"active":""}">
            <div><small>${t.effect.toUpperCase()}</small><b>${t.name}</b><span>${t.desc}</span></div>
            <button data-tech="${t.id}" ${done || active ? "disabled":""}>${done?"COMPLETED":activeNow?"RUNNING":"START · $"+t.cost+"B"}</button>
          </article>`;
        }).join("")}
      </div>
      <div class="adv-note">Research uses the existing simulated-day clock. Effects are game-balance mechanics, not real engineering instructions.</div>
    `;
    el.querySelectorAll("[data-tech]").forEach(b => b.addEventListener("click", () => startTech(b.dataset.tech)));
  }

  function startTech(id) {
    const t = techTree.find(x => x.id === id), s = sys();
    if (!t || s.research.active) {
      notify("Another research programme is already active");
      return;
    }
    if (!money(t.cost)) return;
    s.research.active = t.name;
    s.research.progress = 0;
    s.research.targetDays = t.time;
    s.research.effect = t.effect;
    event(nation() + " starts " + t.name, "Research programme funded for " + t.time + " simulated days.", "RESEARCH");
    persist();
    api.renderGovernment();
    api.renderSystems();
    refresh();
  }

  function applyResearchEffect(name, s) {
    const effect = s.research.effect, g = api.governmentFor(name);
    if (effect === "industry") s.industry = clamp(s.industry + 8, 0, 100);
    if (effect === "energy") s.energy = clamp(s.energy + 10, 0, 100);
    if (effect === "supply") state().units.filter(u => u.owner === name || (!u.owner && name === nation())).forEach(u => u.supply = clamp((u.supply ?? 100) + 25, 0, 100));
    if (effect === "air" || effect === "naval") g.readiness = clamp(g.readiness + 8, 0, 100);
    if (effect === "stability") g.stability = clamp(g.stability + 8, 0, 100);
    if (effect === "ai") s.ai.initiative = clamp((s.ai.initiative || 50) + 10, 0, 100);
    if (effect === "prestige") g.approval = clamp(g.approval + 5, 0, 100);
    s.research.completed.push(name);
    s.research.active = null;
    s.research.progress = 0;
    s.research.targetDays = 0;
    s.research.effect = null;
  }

  function renderDiplomacy() {
    const el = $("adv-diplomacy");
    if (!el) return;
    const countries = state().countries.map(api.countryName).filter(n => n && n !== nation()).slice(0, 60);
    el.innerHTML = `
      <div class="adv-subtitle">FOREIGN RELATIONS · ${nation().toUpperCase()}</div>
      <div class="relation-controls">
        <select id="relation-target">${countries.map(c => `<option value="${escapeAttr(c)}">${escapeHtml(c)}</option>`).join("")}</select>
        <select id="relation-action">
          <option value="trade">Trade partnership</option>
          <option value="pact">Non-aggression pact</option>
          <option value="alliance">Strategic alliance</option>
          <option value="aid">Development aid</option>
          <option value="sanction">Economic sanction</option>
        </select>
        <button id="relation-send">EXECUTE DIPLOMACY</button>
      </div>
      <div class="relation-card">
        <small>SELECTED RELATION</small>
        <b id="relation-score">—</b>
        <span id="relation-description">Choose a country.</span>
      </div>
      <div class="adv-subtitle">ACTIVE TREATIES</div>
      <div class="adv-list">${sys().treaties.length ? sys().treaties.map(t => `<div class="adv-row"><b>${escapeHtml(t)}</b><span>ACTIVE · SANDBOX AGREEMENT</span></div>`).join("") : "<div class='adv-empty'>No advanced treaties recorded.</div>"}</div>
    `;
    const target = $("relation-target");
    const updateScore = () => {
      const score = relationWith(target.value);
      $("relation-score").textContent = score;
      $("relation-description").textContent = score >= 60 ? "Friendly" : score >= 20 ? "Cooperative" : score >= -20 ? "Neutral" : score >= -60 ? "Tense" : "Hostile";
    };
    target.addEventListener("change", updateScore);
    $("relation-send").addEventListener("click", () => diplomaticAction(target.value, $("relation-action").value));
    updateScore();
  }

  function diplomaticAction(target, action) {
    if (!target || target === nation()) return;
    let cost = action === "aid" ? 3 : action === "sanction" ? 1 : 0;
    if (cost && !money(cost)) return;
    const before = relationWith(target);
    let delta = {trade:12,pact:8,alliance:15,aid:20,sanction:-25}[action] || 0;
    if (action === "alliance" && before < 25) {
      notify("Alliance requires relations of at least +25");
      if (cost) gov().treasury += cost;
      return;
    }
    setRelation(target, before + delta);
    const label = {trade:"trade partnership",pact:"non-aggression pact",alliance:"strategic alliance",aid:"development aid",sanction:"economic sanction"}[action];
    if (action !== "sanction") sys().treaties.push(label + " · " + target);
    event(nation() + " and " + target + ": " + label, "Diplomatic state changed from " + before + " to " + relationWith(target) + ".", "DIPLOMACY");
    persist();
    api.renderGovernment();
    api.renderSystems();
    refresh();
  }

  function renderMarket() {
    const el = $("adv-market");
    if (!el) return;
    const g = gov(), s = sys();
    const goods = Object.entries(ADV.markets);
    el.innerHTML = `
      <div class="adv-grid market-grid">
        ${goods.map(([k,v]) => `<div class="adv-stat"><small>${k.toUpperCase()}</small><b>${round(v,0)}</b><span class="market-bar"><i style="width:${clamp(v,0,200)/2}%"></i></span></div>`).join("")}
      </div>
      <div class="adv-subtitle">NATIONAL BALANCE</div>
      <div class="adv-grid">
        <div class="adv-stat"><small>GDP MODEL</small><b>$${round(s.gdp)}B</b></div>
        <div class="adv-stat"><small>INDUSTRY</small><b>${round(s.industry,0)}/100</b></div>
        <div class="adv-stat"><small>ENERGY</small><b>${round(s.energy,0)}/100</b></div>
        <div class="adv-stat"><small>FOOD</small><b>${round(s.food,0)}/100</b></div>
      </div>
      <div class="adv-actions">
        <button data-market="energy">BUY ENERGY <small>−$2B · +8 energy</small></button>
        <button data-market="metals">BUY METALS <small>−$2B · +4 industry</small></button>
        <button data-market="food">BUY FOOD <small>−$1B · +7 food</small></button>
        <button data-market="export">EXPORT SURPLUS <small>+$2B · −4 food</small></button>
      </div>
      <div class="adv-note">The market is a closed gameplay economy. Prices are simulated and are not live commodity quotes.</div>
    `;
    el.querySelectorAll("[data-market]").forEach(b => b.addEventListener("click", () => marketAction(b.dataset.market)));
  }

  function marketAction(action) {
    const g = gov(), s = sys();
    if (action === "energy") {
      if (!money(2)) return;
      s.energy = clamp(s.energy + 8, 0, 100);
      ADV.markets.energy = clamp(ADV.markets.energy - 3, 20, 180);
    } else if (action === "metals") {
      if (!money(2)) return;
      s.industry = clamp(s.industry + 4, 0, 100);
      ADV.markets.metals = clamp(ADV.markets.metals - 2, 20, 180);
    } else if (action === "food") {
      if (!money(1)) return;
      s.food = clamp(s.food + 7, 0, 100);
      ADV.markets.food = clamp(ADV.markets.food - 2, 20, 180);
    } else if (action === "export") {
      if (s.food < 15) {
        notify("Food reserves too low for an export programme");
        return;
      }
      s.food -= 4;
      g.treasury += 2;
      ADV.markets.food = clamp(ADV.markets.food + 3, 20, 180);
    }
    event(nation() + " updates its strategic market position", "Closed-market transaction completed in the sandbox.", "ECONOMY");
    persist();
    api.renderGovernment();
    api.renderSystems();
    refresh();
  }

  function renderIntel() {
    const el = $("adv-intel");
    if (!el) return;
    const units = selectedUnits();
    const hostile = state().countries.map(api.countryName).filter(n => n && n !== nation()).map(n => ({n, r:relationWith(n)})).sort((a,b)=>a.r-b.r).slice(0,5);
    el.innerHTML = `
      <div class="adv-grid">
        <div class="adv-stat"><small>INTELLIGENCE LEVEL</small><b>${clamp(Math.round(40 + gov().stability/3),0,100)}/100</b></div>
        <div class="adv-stat"><small>KNOWN FORCES</small><b>${units.length}</b></div>
      </div>
      <div class="adv-subtitle">RELATION RISK MAP</div>
      <div class="adv-list">
        ${hostile.map(x => `<div class="adv-row"><b>${escapeHtml(x.n)}</b><span>RELATION ${x.r} · ${x.r < -30 ? "HIGH TENSION" : "WATCH"}</span></div>`).join("")}
      </div>
      <div class="adv-subtitle">INTELLIGENCE REPORTS</div>
      <div class="adv-list">
        ${ADV.intel.length ? ADV.intel.slice(0,8).map(i => `<div class="adv-row"><b>${escapeHtml(i.title)}</b><span>DAY ${String(i.day).padStart(3,"0")} · ${escapeHtml(i.detail)}</span></div>`).join("") : "<div class='adv-empty'>No intelligence reports yet.</div>"}
      </div>
    `;
  }

  function renderOrders() {
    const el = $("adv-orders");
    if (!el) return;
    el.innerHTML = `
      <div class="adv-subtitle">STRATEGIC ORDERS</div>
      <div class="adv-note">Orders are simulated game commands. They do not control real-world systems.</div>
      <div class="adv-list">
        ${ADV.orders.length ? ADV.orders.slice(-10).reverse().map(o => `
          <div class="adv-row">
            <b>${escapeHtml(o.title)}</b>
            <span>DAY ${String(o.day).padStart(3,"0")} · ${escapeHtml(o.status)}</span>
          </div>`).join("") : "<div class='adv-empty'>No strategic orders recorded.</div>"}
      </div>
      <div class="adv-actions">
        <button data-order="mobilize">MOBILIZATION EXERCISE <small>−$3B · readiness +6</small></button>
        <button data-order="standdown">STAND DOWN <small>−3 readiness · treasury +$1B</small></button>
      </div>
    `;
    el.querySelectorAll("[data-order]").forEach(b => b.addEventListener("click", () => orderAction(b.dataset.order)));
  }

  function orderAction(action) {
    const g = gov();
    if (action === "mobilize") {
      if (!money(3)) return;
      g.readiness = clamp(g.readiness + 6, 0, 100);
      ADV.orders.push({day:state().day,title:"Mobilization exercise",status:"COMPLETED"});
      event(nation() + " completes a mobilization exercise", "Readiness increased through a fictional command exercise.", "MILITARY");
    } else {
      g.readiness = clamp(g.readiness - 3, 0, 100);
      g.treasury += 1;
      ADV.orders.push({day:state().day,title:"Stand-down order",status:"COMPLETED"});
      event(nation() + " orders a stand-down", "Readiness reduced while treasury recovered.", "MILITARY");
    }
    persist();
    api.renderGovernment();
    api.renderSystems();
    refresh();
  }

  function simulateCombat() {
    const units = selectedUnits();
    if (units.length < 1) return;
    const d = doctrineData[ADV.doctrine];
    units.forEach(u => {
      const supplyPenalty = clamp((u.supply ?? 100) / 100, .25, 1);
      const morale = clamp((u.morale ?? 75) / 100, .35, 1);
      u.strength = clamp((u.strength ?? 100) - (0.08 + (1-supplyPenalty)*.18), 0, 100);
      u.morale = clamp((u.morale ?? 75) + (d.morale - 1)*4 - .03, 0, 100);
      u.supply = clamp((u.supply ?? 100) - .18 / d.supply, 0, 100);
      if (u.strength < 25 || morale < .35) {
        u.status = "RECOVERY";
      } else {
        u.status = "READY";
      }
    });
  }

  function onDay(day) {
    if (day === ADV.lastDay) return;
    ADV.lastDay = day;
    simulateCombat();
    Object.keys(ADV.markets).forEach(k => {
      const drift = ((api.stableSeed(k + ":" + day) % 7) - 3) * .4;
      ADV.markets[k] = clamp(round(ADV.markets[k] + drift, 2), 20, 180);
    });


    if (day % 4 === 0) {
      const report = ["Border tension changed", "Trade route outlook updated", "Public confidence report", "Industrial intelligence update"][api.stableSeed(nation()+day)%4];
      ADV.intel.unshift({day,title:report,detail:"A generated strategic report has been added to the command archive."});
      ADV.intel = ADV.intel.slice(0,20);
    }
    persist();
    refresh();
  }

  function persist() {
    const key = "sovarion-advanced-v1";
    try {
      localStorage.setItem(key, JSON.stringify({
        version:ADV.version,
        doctrine:ADV.doctrine,
        tech:ADV.tech,
        markets:ADV.markets,
        relations:ADV.relations,
        orders:ADV.orders,
        battles:ADV.battles,
        intel:ADV.intel,
        lastDay:ADV.lastDay
      }));
    } catch (e) {}
  }

  function load() {
    try {
      const raw = localStorage.getItem("sovarion-advanced-v1");
      if (!raw) return;
      const x = JSON.parse(raw);
      if (!x || typeof x !== "object") return;
      if (doctrineData[x.doctrine]) ADV.doctrine = x.doctrine;
      if (x.markets) ADV.markets = {...ADV.markets,...x.markets};
      if (x.relations) ADV.relations = x.relations;
      if (Array.isArray(x.orders)) ADV.orders = x.orders;
      if (Array.isArray(x.battles)) ADV.battles = x.battles;
      if (Array.isArray(x.intel)) ADV.intel = x.intel;
      ADV.lastDay = Number(x.lastDay)||0;
    } catch (e) {}
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  }
  function escapeAttr(s) { return escapeHtml(s); }

  panelTemplate();
  load();
  refresh();

  window.addEventListener("sovarion:day", e => onDay(Number(e.detail?.day || 0)));
  window.addEventListener("sovarion:research-completed", e => {
    const detail=e.detail||{}, country=detail.country, project=detail.project;
    if(!country||!project)return;
    const profile=api.systemFor(country);
    if(profile.research.active!==project)return;
    applyResearchEffect(project,profile);
    event(country+" completes "+project,"Research effects unlocked in the strategy sandbox.","RESEARCH");
    persist();api.persistField();
    if(country===nation()){api.renderGovernment();api.renderSystems();refresh();}
  });
  window.addEventListener("sovarion:selected", refresh);
  window.addEventListener("sovarion:refresh", refresh);

  window.SOVARION_ADVANCED = {
    version: ADV.version,
    refresh,
    onDay,
    state: ADV
  };
})();
