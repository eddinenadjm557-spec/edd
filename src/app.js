(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const state = { globe:null, countries:[], selected:null, rotation:true, speed:1, minutes:480, day:1, layers:{borders:true,labels:false,units:true,bases:true}, timer:null };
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
    $("country-chip").querySelector(".flag").textContent=meta.flag;
    $("country-chip").querySelector("b").textContent=name.toUpperCase();
    $("map-coordinates").innerHTML=name.toUpperCase()+" <span>·</span> SELECTED";
    if(state.globe){state.globe.polygonAltitude(f=>f===feature?0.075:0.012);state.globe.polygonCapColor(f=>f===feature?"rgba(214,182,109,.42)":"rgba(30,75,103,.27)");}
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
    state.globe.pointsData(state.layers.units||state.layers.bases?DEMO_MARKERS.filter(m=>(m.label.includes("BASE")&&state.layers.bases)||(!m.label.includes("BASE")&&state.layers.units)):[]);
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
      .globeImageUrl("https://unpkg.com/three-globe/example/img/earth-night.jpg")
      .bumpImageUrl("https://unpkg.com/three-globe/example/img/earth-topology.png")
      .showAtmosphere(true).atmosphereColor("#4b91b5").atmosphereAltitude(.16)
      .polygonsData(state.countries).polygonCapColor(()=>"rgba(30,75,103,.27)")
      .polygonSideColor(()=>"rgba(12,27,42,.7)").polygonStrokeColor(()=>"rgba(166,198,215,.52)")
      .polygonAltitude(.012).polygonLabel(f=>"<b>"+countryName(f)+"</b>")
      .onPolygonClick(f=>{setSelected(f);notify(countryName(f)+" selected")})
      .labelsData([]).labelLat(d=>d.lat).labelLng(d=>d.lng).labelText(d=>d.text)
      .labelSize(.42).labelColor(() => "#d6e6ef").labelDotRadius(.12)
      .pointsData(DEMO_MARKERS).pointLat(d=>d.lat).pointLng(d=>d.lng).pointAltitude(.012)
      .pointRadius(d=>d.size).pointColor(d=>d.color).pointLabel(d=>d.label);
    state.globe.controls().autoRotate=true;
    state.globe.controls().autoRotateSpeed=.28;
    state.globe.controls().enableDamping=true;
    state.globe.pointOfView({lat:24,lng:12,altitude:2.35},0);
    setSelected(state.countries.find(f=>countryName(f)==="Algeria")||state.countries[0]);
    applyLayers();
    $("data-status").textContent=state.countries.length+" geographic features loaded";
    $("loading-overlay").classList.add("hidden");
    setTimeout(()=>$("loading-overlay").remove(),500);
    resizeGlobe();
  }
  function resizeGlobe(){if(state.globe)state.globe.width($("globe").clientWidth).height($("globe").clientHeight)}
  function saveSession(){
    const snapshot={day:state.day,minutes:state.minutes,speed:state.speed,layers:state.layers,selected:state.selected?countryName(state.selected):"Algeria"};
    localStorage.setItem("sovarion-world-command-v1",JSON.stringify(snapshot));notify("Session settings saved on this device");
  }
  function loadSession(){
    try{const saved=JSON.parse(localStorage.getItem("sovarion-world-command-v1")||"null");if(!saved)return;
      state.day=Number(saved.day)||1;state.minutes=Number(saved.minutes)||480;
      if(saved.layers)state.layers={...state.layers,...saved.layers};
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
  $("rotation-toggle").addEventListener("click",()=>{state.rotation=!state.rotation;if(state.globe)state.globe.controls().autoRotate=state.rotation;$("rotation-toggle").classList.toggle("selected",state.rotation)});
  $("focus-country").addEventListener("click",focusSelected);
  $("save-button").addEventListener("click",saveSession);
  $("help-button").addEventListener("click",()=>$("help-dialog").showModal());
  $("country-chip").addEventListener("click",focusSelected);
  document.querySelectorAll(".nav-item").forEach((button,index)=>button.addEventListener("click",()=>{
    document.querySelectorAll(".nav-item").forEach(b=>b.classList.toggle("active",b===button));
    const names=["World map","Politics","Economy","Military","Diplomacy","Research"];
    if(index===0){$("map-coordinates").innerHTML="GLOBE VIEW <span>·</span> 3D";notify("World map view")}
    else notify(names[index]+" module is planned, not implemented yet");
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