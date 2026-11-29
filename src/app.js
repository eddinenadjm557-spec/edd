(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const state = { globe:null, countries:[], selected:null, rotation:true, speed:1, minutes:480, day:1, layers:{borders:true,labels:false,units:true,bases:true}, units:[], bases:[], routes:[], selectedUnitId:null, placementMode:null, nextEntityId:1, governments:{}, earthStyle:"day", quality:"high", timer:null };
  const DEMO_MARKERS = [
    {lat:36.75,lng:3.05,size:0.55,color:"#e6b96d",label:"ALGIERS · DEMO COMMAND"},
    {lat:35.70,lng:-0.63,size:0.38,color:"#62c4a0",label:"ORAN · DEMO BASE"},
    {lat:34.88,lng:-1.32,size:0.38,color:"#62c4a0",label:"TLEMCEN · DEMO BASE"},
    {lat:36.80,lng:10.18,size:0.3,color:"#e6b96d",label:"TUNIS · DEMO MARKER"},
    {lat:40.42,lng:-3.70,size:0.3,color:"#e6b96d",label:"MADRID · DEMO MARKER"}
  ];
  const countryMeta = {
    Algeria:{flag:"🇩🇿",capital:"Algiers",continent:"Africa",region:"NORTH AFRICA"},
    Morocco:{flag:"🇲🇦",capital:"Rabat",continent:"Africa",region:"NORTH AFRICA"},
    Tunisia:{flag:"🇹🇳",capital:"Tunis",continent:"Africa",region:"NORTH AFRICA"},
    Egypt:{flag:"🇪🇬",capital:"Cairo",continent:"Africa",region:"NORTH AFRICA"},
    France:{flag:"🇫🇷",capital:"Paris",continent:"Europe",region:"WESTERN EUROPE"},
    Spain:{flag:"🇪🇸",capital:"Madrid",continent:"Europe",region:"SOUTHERN EUROPE"},
    Germany:{flag:"🇩🇪",capital:"Berlin",continent:"Europe",region:"CENTRAL EUROPE"},
    Italy:{flag:"🇮🇹",capital:"Rome",continent:"Europe",region:"SOUTHERN EUROPE"},
    "United States":{flag:"🇺🇸",capital:"Washington, D.C.",continent:"North America",region:"NORTH AMERICA"},
    Canada:{flag:"🇨🇦",capital:"Ottawa",continent:"North America",region:"NORTH AMERICA"},
    Brazil:{flag:"🇧🇷",capital:"Brasília",continent:"South America",region:"SOUTH AMERICA"},
    China:{flag:"🇨🇳",capital:"Beijing",continent:"Asia",region:"EAST ASIA"},
    India:{flag:"🇮🇳",capital:"New Delhi",continent:"Asia",region:"SOUTH ASIA"},
    Russia:{flag:"🇷🇺",capital:"Moscow",continent:"Europe / Asia",region:"EURASIA"},
    Japan:{flag:"🇯🇵",capital:"Tokyo",continent:"Asia",region:"EAST ASIA"},
    Australia:{flag:"🇦🇺",capital:"Canberra",continent:"Oceania",region:"OCEANIA"},
    "United Kingdom":{flag:"🇬🇧",capital:"London",continent:"Europe",region:"WESTERN EUROPE"},
    Turkey:{flag:"🇹🇷",capital:"Ankara",continent:"Europe / Asia",region:"WESTERN ASIA"},
    Ukraine:{flag:"🇺🇦",capital:"Kyiv",continent:"Europe",region:"EASTERN EUROPE"},
    "Saudi Arabia":{flag:"🇸🇦",capital:"Riyadh",continent:"Asia",region:"WESTERN ASIA"}
  };
  function notify(message){const el=$("map-toast");el.textContent=message;el.classList.add("show");clearTimeout(notify.timer);notify.timer=setTimeout(()=>el.classList.remove("show"),2400)}
  function countryName(feature){return feature?.properties?.name || feature?.properties?.NAME || feature?.properties?.ADMIN || "Unknown territory"}
  function geometryCentroid(feature){
    const points=[];
    const walk=value=>{
      if(!Array.isArray(value))return;
      if(typeof value[0]==="number"&&typeof value[1]==="number"){points.push(value);return}
      value.forEach(walk);
    };
    walk(feature.geometry?.coordinates);
    if(!points.length)return {lat:0,lng:0};
    let lon=0,lat=0;for(const p of points){lon+=p[0];lat+=p[1]}
    return {lat:lat/points.length,lng:lon/points.length};
  }
  function metaFor(name){return countryMeta[name] || {flag:"🌐",capital:"Not connected",continent:"Not classified",region:"WORLD"}}
  function setSelected(feature){
    if(!feature)return;
    state.selected=feature;
    const name=countryName(feature), meta=metaFor(name);
    $("selected-country").textContent=name;
    $("selected-flag").textContent=meta.flag;
    $("selected-region").textContent=meta.region+(name==="Algeria"?" · PLAYER NATION":" · SELECTED");
    $("selected-capital").textContent=meta.capital;
    $("selected-continent").textContent=meta.continent;
    $("selected-status").textContent=name==="Algeria"?"Player nation":"Selected";
    renderGovernment();
    $("country-chip").querySelector(".flag").textContent=meta.flag;
    $("country-chip").querySelector("b").textContent=name.toUpperCase();
    $("map-coordinates").innerHTML=name.toUpperCase()+" <span>·</span> SELECTED";
    if(state.globe){state.globe.polygonAltitude(f=>f===feature?0.075:0.012);state.globe.polygonCapColor(f=>f===feature?"rgba(214,182,109,.42)":(state.earthStyle==="day"?"rgba(27,76,104,.20)":"rgba(30,75,103,.27)"));}
    $("mission-progress").style.width=name==="Algeria"?"45%":"30%";
    $("mission-progress-label").textContent="UPDATED · DEMO INTERACTION";
  }
  function focusSelected(){
    if(!state.globe||!state.selected)return;
    const c=state.selected.properties?.centroid;
    if(c && Number.isFinite(c[0])&&Number.isFinite(c[1])) state.globe.pointOfView({lat:c[1],lng:c[0],altitude:1.35},900);
    else state.globe.pointOfView({lat:25,lng:0,altitude:1.7},900);
  }
  function updateClock(){
    const hours=Math.floor(state.minutes/60)%24,mins=state.minutes%60;
    const clock=String(hours).padStart(2,"0")+":"+String(mins).padStart(2,"0");
    $("time-display").textContent=clock;$("world-clock").textContent="DAY "+String(state.day).padStart(3,"0")+" · "+clock;
    $("day-display").textContent="DAY "+String(state.day).padStart(3,"0");
  }
  function tick(){if(state.speed===0)return;state.minutes+=state.speed*5;if(state.minutes>=1440){state.minutes%=1440;state.day++}updateClock()}
  function setSpeed(speed){
    state.speed=speed;
    document.querySelectorAll(".time-button").forEach(b=>b.classList.toggle("active",Number(b.dataset.speed)===speed));
    clearInterval(state.timer);state.timer=setInterval(tick,1000);
  }
  function applyLayers(){
    if(!state.globe)return;
    state.globe.showPolygons(state.layers.borders);
    state.globe.polygonStrokeColor(()=>state.layers.borders?"rgba(166,198,215,.52)":"rgba(0,0,0,0)");
    state.globe.labelsData(state.layers.labels?state.countries.filter(f=>f.properties?.name).map(f=>({...geometryCentroid(f),text:countryName(f)})):[]);
    const demo=DEMO_MARKERS.filter(m=>(m.label.includes("BASE")&&state.layers.bases)||(!m.label.includes("BASE")&&state.layers.units));
    const units=state.layers.units?state.units.map(u=>({...u,size:.62,color:u.id===state.selectedUnitId?"#f5d77d":"#e78d59",label:u.name+" · "+u.kind.toUpperCase()})):[];
    const bases=state.layers.bases?state.bases.map(b=>({...b,size:.48,color:"#45c69a",label:b.name+" · PLAYER BASE"})):[];
    state.globe.pointsData([...demo,...units,...bases]);
    state.globe.arcsData(state.routes);
    renderFieldCommand();
  }
  async function initGlobe(){
    if(typeof window.Globe!=="function")throw new Error("3D globe library did not load. Check the network connection.");
    const response=await fetch("https://raw.githubusercontent.com/holtzy/D3-graph-gallery/master/DATA/world.geojson");
    if(!response.ok)throw new Error("World boundary data request failed ("+response.status+").");
    const geo=await response.json();
    if(!Array.isArray(geo.features)||!geo.features.length)throw new Error("The world boundary dataset is empty.");
    state.countries=geo.features;
    state.globe=Globe()(document.getElementById("globe"))
      .width($("globe").clientWidth).height($("globe").clientHeight)
      .backgroundColor("rgba(0,0,0,0)")
      .globeImageUrl("https://unpkg.com/three-globe/example/img/earth-blue-marble.jpg")
      .bumpImageUrl("https://unpkg.com/three-globe/example/img/earth-topology.png")
      .showAtmosphere(true).atmosphereColor("#4b91b5").atmosphereAltitude(.16)
      .polygonsData(state.countries).polygonCapColor(()=>"rgba(30,75,103,.27)")
      .polygonSideColor(()=>"rgba(12,27,42,.7)").polygonStrokeColor(()=>"rgba(166,198,215,.52)")
      .polygonAltitude(.012).polygonLabel(f=>"<b>"+countryName(f)+"</b>")
      .onPolygonClick(f=>{setSelected(f);notify(countryName(f)+" selected")})
      .labelsData([]).labelLat(d=>d.lat).labelLng(d=>d.lng).labelText(d=>d.text)
      .labelSize(.42).labelColor(() => "#d6e6ef").labelDotRadius(.12)
      .pointsData(DEMO_MARKERS).pointLat(d=>d.lat).pointLng(d=>d.lng).pointAltitude(.012)
      .pointRadius(d=>d.size).pointColor(d=>d.color).pointLabel(d=>d.label)
      .onGlobeClick(({lat,lng})=>handleGlobeClick(lat,lng))
      .arcsData([]).arcStartLat(d=>d.startLat).arcStartLng(d=>d.startLng)
      .arcEndLat(d=>d.endLat).arcEndLng(d=>d.endLng)
      .arcColor(()=>"rgba(230,185,109,.9)").arcAltitude(.12).arcStroke(0.45).arcDashLength(.45).arcDashGap(.25).arcDashAnimateTime(1800);
    state.globe.controls().autoRotate=true;
    state.globe.controls().autoRotateSpeed=.28;
    state.globe.controls().enableDamping=true;
    state.globe.pointOfView({lat:24,lng:12,altitude:2.35},0);
    applyVisualSettings();
    setSelected(state.countries.find(f=>countryName(f)==="Algeria")||state.countries[0]);
    applyLayers();
    $("data-status").textContent=state.countries.length+" geographic features loaded";
    $("loading-overlay").classList.add("hidden");
    setTimeout(()=>$("loading-overlay").remove(),500);
    resizeGlobe();
  }
  function selectedCenter(){const c=geometryCentroid(state.selected||{});return {lat:Math.max(-80,Math.min(80,c.lat)),lng:Math.max(-180,Math.min(180,c.lng))}}
  function persistField(){const snapshot={day:state.day,minutes:state.minutes,speed:state.speed,layers:state.layers,selected:state.selected?countryName(state.selected):"Algeria",units:state.units,bases:state.bases,governments:state.governments,earthStyle:state.earthStyle,quality:state.quality,nextEntityId:state.nextEntityId};localStorage.setItem("sovarion-world-command-v1",JSON.stringify(snapshot))}
  function renderFieldCommand(){
    const list=$("unit-list");if(!list)return;
    $("force-count").textContent=state.units.length+" UNITS · "+state.bases.length+" BASES";list.innerHTML="";
    if(!state.units.length){const empty=document.createElement("small");empty.className="empty-units";empty.textContent="No field units deployed";list.appendChild(empty)}
    state.units.forEach(unit=>{const button=document.createElement("button");button.className="unit-row"+(unit.id===state.selectedUnitId?" active":"");button.type="button";const title=document.createElement("b");title.textContent=unit.name;const detail=document.createElement("small");detail.textContent=unit.kind+" · "+unit.lat.toFixed(2)+", "+unit.lng.toFixed(2);button.append(title,detail);button.addEventListener("click",()=>selectUnit(unit.id));list.appendChild(button)});
    const selected=state.units.find(u=>u.id===state.selectedUnitId);$("force-selection").textContent=selected?selected.name+" selected · "+selected.kind:"No unit selected. Create a unit to begin.";$("move-unit").disabled=!selected;$("move-unit").classList.toggle("armed",state.placementMode==="move");$("move-unit").innerHTML=state.placementMode==="move"?"CLICK MAP TO SET DESTINATION <span>◎</span>":"MOVE SELECTED UNIT <span>↗</span>";
  }
  function selectUnit(id){state.selectedUnitId=id;const unit=state.units.find(u=>u.id===id);if(unit&&state.globe)state.globe.pointOfView({lat:unit.lat,lng:unit.lng,altitude:1.15},700);renderFieldCommand();applyLayers()}
  function createUnit(){const c=selectedCenter(),id="unit-"+state.nextEntityId++;const unit={id,name:"Task Force "+String(state.units.length+1).padStart(2,"0"),kind:"Motorized group",lat:c.lat,lng:c.lng};state.units.push(unit);state.selectedUnitId=id;state.placementMode=null;applyLayers();persistField();notify(unit.name+" deployed near "+countryName(state.selected))}
  function createBase(){const c=selectedCenter(),id="base-"+state.nextEntityId++;const base={id,name:"Forward Base "+String(state.bases.length+1).padStart(2,"0"),lat:c.lat,lng:c.lng};state.bases.push(base);applyLayers();persistField();notify(base.name+" established at selected nation (prototype)")}
  function handleGlobeClick(lat,lng){if(state.placementMode!=="move")return;const unit=state.units.find(u=>u.id===state.selectedUnitId);if(!unit)return;state.routes.push({startLat:unit.lat,startLng:unit.lng,endLat:lat,endLng:lng});unit.lat=lat;unit.lng=lng;state.placementMode=null;applyLayers();persistField();notify(unit.name+" relocated · route shown for demonstration")}

  function stableSeed(text){let n=2166136261;for(let i=0;i<text.length;i++){n^=text.charCodeAt(i);n=Math.imul(n,16777619)}return n>>>0}
  function governmentFor(name){if(!state.governments[name]){const seed=stableSeed(name);state.governments[name]={treasury:Math.round(35+(seed%650)/10),stability:45+(seed%46),approval:35+((seed>>>7)%56),taxRate:18+((seed>>>13)%16),readiness:20+((seed>>>19)%61),turns:0}}return state.governments[name]}
  function renderGovernment(){const name=countryName(state.selected),g=governmentFor(name);$("gov-country").textContent=name.toUpperCase();$("gov-treasury").textContent="$"+g.treasury.toFixed(1)+"B";$("gov-stability").textContent=g.stability+"/100";$("gov-approval").textContent=g.approval+"/100";$("gov-tax").textContent=g.taxRate+"%";$("gov-readiness").textContent=g.readiness+"/100";$("gov-turns").textContent="POLICY CYCLES "+g.turns}
  function enactPolicy(policy){const name=countryName(state.selected),g=governmentFor(name);if(policy==="reform"){if(g.treasury<3){notify("Insufficient treasury for reform");return}g.treasury-=3;g.stability=Math.min(100,g.stability+7);g.approval=Math.min(100,g.approval+5)}else if(policy==="tax"){g.treasury+=5;g.approval=Math.max(0,g.approval-6);g.stability=Math.max(0,g.stability-2);g.taxRate=Math.min(60,g.taxRate+2)}else if(policy==="defense"){if(g.treasury<6){notify("Insufficient treasury for defense budget");return}g.treasury-=6;g.readiness=Math.min(100,g.readiness+10);g.approval=Math.max(0,g.approval-1)}g.turns++;renderGovernment();persistField();notify(policy.toUpperCase()+" policy enacted for "+name+" · simulation values updated")}

  function applyVisualSettings(){
    if(!state.globe)return;
    const day=state.earthStyle==="day";
    state.globe.globeImageUrl(day?"https://unpkg.com/three-globe/example/img/earth-blue-marble.jpg":"https://unpkg.com/three-globe/example/img/earth-night.jpg");
    state.globe.bumpImageUrl("https://unpkg.com/three-globe/example/img/earth-topology.png");
    state.globe.backgroundImageUrl("https://unpkg.com/three-globe/example/img/night-sky.png");
    try{state.globe.globeMaterial().bumpScale=8}catch(error){console.warn("Terrain material detail unavailable",error)}
    state.globe.showAtmosphere(true).atmosphereColor(day?"#6eb9e7":"#4b91b5").atmosphereAltitude(day ? 0.13 : 0.17);
    state.globe.polygonCapColor(f=>f===state.selected?"rgba(214,182,109,.46)":(day?"rgba(27,76,104,.20)":"rgba(30,75,103,.27)"));
    const caps={balanced:1,high:1.5,ultra:2};
    try{const renderer=state.globe.renderer();renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,caps[state.quality]||1.5))}catch(error){console.warn("Graphics quality setting unavailable",error)}
    $("earth-style-toggle").textContent=day?"☀ DAY":"☾ NIGHT";
    $("earth-style-toggle").classList.toggle("selected",day);
    $("quality-toggle").textContent=state.quality.toUpperCase();
    $("quality-toggle").title="Graphics quality: "+state.quality+" (click to change)";
  }
  function cycleEarthStyle(){state.earthStyle=state.earthStyle==="day"?"night":"day";applyVisualSettings();persistField();notify("Earth imagery: "+state.earthStyle.toUpperCase())}
  function cycleQuality(){const levels=["balanced","high","ultra"];state.quality=levels[(levels.indexOf(state.quality)+1)%levels.length];applyVisualSettings();persistField();notify("Graphics quality: "+state.quality.toUpperCase()+" · GPU dependent")}

  function resizeGlobe(){if(state.globe)state.globe.width($("globe").clientWidth).height($("globe").clientHeight)}
  function saveSession(){
    const snapshot={day:state.day,minutes:state.minutes,speed:state.speed,layers:state.layers,selected:state.selected?countryName(state.selected):"Algeria"};
    localStorage.setItem("sovarion-world-command-v1",JSON.stringify(snapshot));notify("Session settings saved on this device");
  }
  function loadSession(){
    try{const saved=JSON.parse(localStorage.getItem("sovarion-world-command-v1")||"null");if(!saved)return;
      state.day=Number(saved.day)||1;state.minutes=Number(saved.minutes)||480;
      if(saved.layers)state.layers={...state.layers,...saved.layers};
      if(Array.isArray(saved.units))state.units=saved.units.filter(u=>u&&typeof u.lat==="number"&&typeof u.lng==="number");
      if(Array.isArray(saved.bases))state.bases=saved.bases.filter(b=>b&&typeof b.lat==="number"&&typeof b.lng==="number");
      if(saved.governments&&typeof saved.governments==="object")state.governments=saved.governments;
      if(saved.earthStyle==="day"||saved.earthStyle==="night")state.earthStyle=saved.earthStyle;
      if(["balanced","high","ultra"].includes(saved.quality))state.quality=saved.quality;
      state.nextEntityId=Math.max(1,Number(saved.nextEntityId)||1);
      Object.entries(state.layers).forEach(([k,v])=>{const el=$("layer-"+k);if(el)el.checked=v});
      updateClock();setSpeed(Number(saved.speed??1));state.pendingCountry=saved.selected||"Algeria";
    }catch(error){console.warn("Saved session could not be read",error)}
  }
  document.querySelectorAll(".layer-toggle input").forEach(input=>input.addEventListener("change",()=>{state.layers[input.id.replace("layer-","")]=input.checked;applyLayers()}));
  $("reset-layers").addEventListener("click",()=>{state.layers={borders:true,labels:false,units:true,bases:true};Object.entries(state.layers).forEach(([k,v])=>$("layer-"+k).checked=v);applyLayers()});
  document.querySelectorAll(".time-button").forEach(b=>b.addEventListener("click",()=>setSpeed(Number(b.dataset.speed))));
  $("zoom-in").addEventListener("click",()=>{if(state.globe){const v=state.globe.pointOfView();state.globe.pointOfView({...v,altitude:Math.max(.42,v.altitude*.72)},450)}});
  $("zoom-out").addEventListener("click",()=>{if(state.globe){const v=state.globe.pointOfView();state.globe.pointOfView({...v,altitude:Math.min(5,v.altitude*1.38)},450)}});
  $("home-view").addEventListener("click",()=>state.globe?.pointOfView({lat:24,lng:12,altitude:2.35},800));
  $("earth-style-toggle").addEventListener("click",cycleEarthStyle);
  $("quality-toggle").addEventListener("click",cycleQuality);
  $("rotation-toggle").addEventListener("click",()=>{state.rotation=!state.rotation;if(state.globe)state.globe.controls().autoRotate=state.rotation;$("rotation-toggle").classList.toggle("selected",state.rotation)});
  $("focus-country").addEventListener("click",focusSelected);
  $("save-button").addEventListener("click",()=>{persistField();notify("Campaign state saved on this device")});
  $("create-unit").addEventListener("click",createUnit);
  document.querySelectorAll("[data-policy]").forEach(button=>button.addEventListener("click",()=>enactPolicy(button.dataset.policy)));
  $("create-base").addEventListener("click",createBase);
  $("move-unit").addEventListener("click",()=>{if(!state.units.some(u=>u.id===state.selectedUnitId))return;state.placementMode=state.placementMode==="move"?null:"move";renderFieldCommand();notify(state.placementMode==="move"?"Click any point on the globe to relocate the selected unit":"Move command cancelled")});
  $("help-button").addEventListener("click",()=>$("help-dialog").showModal());
  $("country-chip").addEventListener("click",focusSelected);
  document.querySelectorAll(".nav-item").forEach((button,index)=>button.addEventListener("click",()=>{
    document.querySelectorAll(".nav-item").forEach(b=>b.classList.toggle("active",b===button));
    const names=["World map","Politics","Economy","Military","Diplomacy","Research"];
    if(index===0){$("map-coordinates").innerHTML="GLOBE VIEW <span>·</span> 3D";notify("World map view")}
    else if(index===1){renderGovernment();notify("Government policy desk · simulation values");}
    else if(index===2)notify("Economic policy effects are currently represented by the treasury and tax policy controls");
    else notify(names[index]+" systems are planned; not implemented yet");
  }));
  document.addEventListener("keydown",event=>{
    if(event.target.matches("input,textarea"))return;
    if(event.code==="Space"){event.preventDefault();setSpeed(state.speed===0?1:0)}
    const key=Number(event.key);if(key>=1&&key<=6)document.querySelectorAll(".nav-item")[key-1]?.click();
  });
  window.addEventListener("resize",resizeGlobe);
  loadSession();updateClock();setSpeed(state.speed);
  initGlobe().then(()=>{if(state.pendingCountry){const f=state.countries.find(x=>countryName(x)===state.pendingCountry);if(f)setSelected(f)}}).catch(error=>{
    console.error(error);$("loading-overlay").innerHTML="<b>WORLD MAP UNAVAILABLE</b><small>"+error.message+"</small><small>Refresh after checking your internet connection.</small>";$("data-status").textContent="Map data unavailable";
  });
})();