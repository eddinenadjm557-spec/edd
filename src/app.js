(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const state = { globe:null, countries:[], selected:null, rotation:true, speed:1, minutes:480, day:1, layers:{borders:true,labels:false,units:true,bases:true,cities:true,ports:true,airports:true}, units:[], bases:[], routes:[], selectedUnitId:null, placementMode:null, nextEntityId:1, governments:{}, systems:{}, events:[], activeOrders:[], earthStyle:"day", quality:"high", timer:null };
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
    renderGovernment();renderSystems();
    $("country-chip").querySelector(".flag").textContent=meta.flag;
    $("country-chip").querySelector("b").textContent=name.toUpperCase();
    $("map-coordinates").innerHTML=name.toUpperCase()+" <span>·</span> SELECTED";
    if(state.globe){state.globe.polygonAltitude(f=>f===feature?0.075:0.012);state.globe.polygonCapColor(f=>f===feature?"rgba(214,182,109,.42)":(state.earthStyle==="day"?"rgba(27,76,104,.20)":"rgba(30,75,103,.27)"));}
    $("mission-progress").style.width=name==="Algeria"?"45%":"30%";
    $("mission-progress-label").textContent="UPDATED · DEMO INTERACTION";
    window.dispatchEvent(new CustomEvent("sovarion:selected",{detail:{name}}));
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
  function tick(){if(state.speed===0)return;state.minutes+=state.speed*5;if(state.minutes>=1440){state.minutes%=1440;state.day++;advanceWorldDay();window.dispatchEvent(new CustomEvent("sovarion:day",{detail:{day:state.day}}))}advanceOrders();updateClock()}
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
    const units=state.layers.units?state.units.map(u=>({...u,size:u.domain==="air"?.44:u.domain==="naval"?.55:.62,color:u.id===state.selectedUnitId?"#f5d77d":u.domain==="air"?"#67bde0":u.domain==="naval"?"#45c69a":"#e78d59",label:u.name+" · "+u.kind.toUpperCase(),markerType:"unit"})):[];
    const bases=state.layers.bases?state.bases.map(b=>({...b,size:.48,color:"#45c69a",label:b.name+" · PLAYER BASE",markerType:"base"})):[];
    const locations=(window.SOVARION_WORLD_DATA?.locations||[]).filter(item=>state.layers[item.type==="city"?"cities":item.type==="port"?"ports":"airports"]).map(item=>({...item,size:item.type==="city"?.20:item.type==="port"?.32:.28,color:item.type==="city"?"#9ecde1":item.type==="port"?"#45c69a":"#e6b96d",label:item.name+" · "+item.type.toUpperCase(),markerType:item.type}));
    state.globe.pointsData([...demo,...units,...bases,...locations]);
    state.globe.arcsData(state.routes);
    renderFieldCommand();
  }
  async function initGlobe(){
    if(typeof window.Globe!=="function")throw new Error("3D globe library did not load. Check the network connection.");
    const response=await fetch("https://raw.githubusercontent.com/holtzy/D3-graph-gallery/master/DATA/world.geojson");
    if(!response.ok)throw new Error("World boundary data request failed ("+response.status+").");
    const geo=await response.json();
    if(!Array.isArray(geo.features)||!geo.features.length)throw new Error("The world boundary dataset is empty.");
    state.countries=geo.features.map(feature=>({...feature,properties:{...feature.properties,sovarionId:"territory-"+stableSeed(countryName(feature)).toString(16)}}));
    $("data-status").textContent=state.countries.length+" mapped features · AI governments";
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
      .pointsData(DEMO_MARKERS).pointLat(d=>d.lat).pointLng(d=>d.lng).pointAltitude(d=>d.altitude??(d.markerType==="city"?.006:.014))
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
    applyLayers();renderSystems();
    $("data-status").textContent=state.countries.length+" geographic features loaded";
    $("loading-overlay").classList.add("hidden");
    setTimeout(()=>$("loading-overlay").remove(),500);
    resizeGlobe();
  }
  function selectedCenter(){const c=geometryCentroid(state.selected||{});return {lat:Math.max(-80,Math.min(80,c.lat)),lng:Math.max(-180,Math.min(180,c.lng))}}
  function persistField(){const snapshot={version:2,day:state.day,minutes:state.minutes,speed:state.speed,layers:state.layers,selected:state.selected?countryName(state.selected):"Algeria",units:state.units,bases:state.bases,routes:state.routes,selectedUnitId:state.selectedUnitId,governments:state.governments,systems:state.systems,events:state.events,activeOrders:state.activeOrders,earthStyle:state.earthStyle,quality:state.quality,nextEntityId:state.nextEntityId};localStorage.setItem("sovarion-world-command-v1",JSON.stringify(snapshot))}
  function renderFieldCommand(){
    const list=$("unit-list");if(!list)return;
    $("force-count").textContent=state.units.length+" UNITS · "+state.bases.length+" BASES";list.innerHTML="";
    if(!state.units.length){const empty=document.createElement("small");empty.className="empty-units";empty.textContent="No field units deployed";list.appendChild(empty)}
    state.units.forEach(unit=>{const button=document.createElement("button");button.className="unit-row"+(unit.id===state.selectedUnitId?" active":"");button.type="button";const title=document.createElement("b");title.textContent=unit.name;const detail=document.createElement("small");detail.textContent=unit.kind+" · STR "+(unit.strength??100)+" · SUP "+(unit.supply??100);button.append(title,detail);button.addEventListener("click",()=>selectUnit(unit.id));list.appendChild(button)});
    const selected=state.units.find(u=>u.id===state.selectedUnitId);$("force-selection").textContent=selected?selected.name+" selected · "+selected.kind:"No unit selected. Create a unit to begin.";$("move-unit").disabled=!selected;$("move-unit").classList.toggle("armed",state.placementMode==="move");$("move-unit").innerHTML=state.placementMode==="move"?"CLICK MAP TO SET DESTINATION <span>◎</span>":"MOVE SELECTED UNIT <span>↗</span>";
  }
  function selectUnit(id){state.selectedUnitId=id;const unit=state.units.find(u=>u.id===id);if(unit&&state.globe)state.globe.pointOfView({lat:unit.lat,lng:unit.lng,altitude:1.15},700);renderFieldCommand();applyLayers()}
  function createUnit(){const g=governmentFor(countryName(state.selected)),kind=$("unit-type").value,profiles={land:{label:"Land formation",cost:2,color:"#e78d59"},air:{label:"Air wing",cost:5,color:"#67bde0"},naval:{label:"Naval task group",cost:8,color:"#45c69a"}},profile=profiles[kind]||profiles.land;if(g.treasury<profile.cost){notify("Insufficient treasury · "+profile.label+" costs $"+profile.cost+"B");return}g.treasury-=profile.cost;const c=selectedCenter(),id="unit-"+state.nextEntityId++;const unit={id,owner:countryName(state.selected),name:profile.label+" "+String(state.units.filter(u=>u.domain===kind).length+1).padStart(2,"0"),kind:profile.label,domain:kind,strength:100,morale:75,supply:100,lat:c.lat,lng:c.lng};state.units.push(unit);state.selectedUnitId=id;state.placementMode=null;applyLayers();renderGovernment();addWorldEvent(unit.name+" recruited","$"+profile.cost+"B allocated to a "+profile.label.toLowerCase()+".","MILITARY");persistField();notify(unit.name+" deployed near "+countryName(state.selected))}
  function createBase(){const g=governmentFor(countryName(state.selected));if(g.treasury<8){notify("Insufficient treasury · base construction costs $8B");return}g.treasury-=8;const c=selectedCenter(),id="base-"+state.nextEntityId++;const base={id,name:"Forward Base "+String(state.bases.length+1).padStart(2,"0"),level:1,lat:c.lat,lng:c.lng};state.bases.push(base);applyLayers();renderGovernment();addWorldEvent(base.name+" commissioned","$8B allocated to a new strategic installation.","MILITARY");persistField();notify(base.name+" established in the simulation")}
  function handleGlobeClick(lat,lng){
    if(state.placementMode!=="move")return;
    const unit=state.units.find(u=>u.id===state.selectedUnitId);if(!unit)return;
    const distance=distanceKm(unit.lat,unit.lng,lat,lng);
    const hours=distance/ movementSpeed(unit);
    state.routes.push({startLat:unit.lat,startLng:unit.lng,endLat:lat,endLng:lng});
    state.activeOrders=state.activeOrders.filter(order=>order.unitId!==unit.id);
    state.activeOrders.push({unitId:unit.id,startLat:unit.lat,startLng:unit.lng,endLat:lat,endLng:lng,distanceKm:distance,estimatedHours:hours,progress:0,issuedDay:state.day});
    state.placementMode=null;applyLayers();persistField();
    notify(unit.name+" ordered · "+Math.round(distance)+" km · estimated "+Math.ceil(hours)+" simulated hours");
  }

  function stableSeed(text){let n=2166136261;for(let i=0;i<text.length;i++){n^=text.charCodeAt(i);n=Math.imul(n,16777619)}return n>>>0}
  function governmentFor(name){
    const seed=stableSeed(name);
    if(!state.governments[name])state.governments[name]={treasury:Math.round(35+(seed%650)/10),stability:45+(seed%46),approval:35+((seed>>>7)%56),taxRate:18+((seed>>>13)%16),readiness:20+((seed>>>19)%61),turns:0,electionCountdown:365,electionCount:0,crisisActive:false,administration:["Civic Coalition","National Development Party","Republican Alliance","Social Democratic Front"][seed%4],opposition:["National Renewal Front","Reform Movement","Unity Alliance","People's Coalition"][(seed>>>5)%4]};
    const g=state.governments[name];
    if(!Number.isFinite(g.electionCountdown))g.electionCountdown=365;
    if(!Number.isFinite(g.electionCount))g.electionCount=0;
    if(!g.administration)g.administration="Civic Coalition";
    if(!g.opposition)g.opposition="National Renewal Front";
    if(typeof g.crisisActive!=="boolean")g.crisisActive=false;
    return g;
  }
  function renderGovernment(){const name=countryName(state.selected),g=governmentFor(name);$("gov-country").textContent=name.toUpperCase();$("gov-administration").textContent=g.administration||"Current administration";$("election-status").textContent="NEXT ELECTION · "+(g.electionCountdown??365)+" DAYS · "+(g.electionCount||0)+" HELD";$("gov-treasury").textContent="$"+g.treasury.toFixed(1)+"B";$("gov-stability").textContent=g.stability+"/100";$("gov-approval").textContent=g.approval+"/100";$("gov-tax").textContent=g.taxRate+"%";$("gov-readiness").textContent=g.readiness+"/100";$("gov-turns").textContent="POLICY CYCLES "+g.turns}
  function callElection(){
    const name=countryName(state.selected),g=governmentFor(name),turnout=Math.round(48+(stableSeed(name+"-vote-"+state.day)%43)),support=Math.max(0,Math.min(100,Math.round(g.approval*.72+g.stability*.18+(stableSeed(name+"-ballot")%11)-5))),won=support>=50;
    if(!won){const former=g.administration;g.administration=g.opposition;g.opposition=former}g.electionCount=(g.electionCount||0)+1;g.electionCountdown=365;g.approval=Math.max(0,Math.min(100,g.approval+(won?2:-3)));g.stability=Math.max(0,Math.min(100,g.stability+(won?3:-6)));g.turns++;
    addWorldEvent(name+(won?" election: government re-elected":" election: change of government"),"Simulated result: "+support+"% mandate score · "+turnout+"% turnout. This is an in-game outcome, not a real election result.","ELECTION");
    renderGovernment();persistField();notify(won?"Administration wins the simulated election":"Government changes in the simulated election");
  }
  function enactPolicy(policy){const name=countryName(state.selected),g=governmentFor(name);if(policy==="reform"){if(g.treasury<3){notify("Insufficient treasury for reform");return}g.treasury-=3;g.stability=Math.min(100,g.stability+7);g.approval=Math.min(100,g.approval+5)}else if(policy==="tax"){g.treasury+=5;g.approval=Math.max(0,g.approval-6);g.stability=Math.max(0,g.stability-2);g.taxRate=Math.min(60,g.taxRate+2)}else if(policy==="defense"){if(g.treasury<6){notify("Insufficient treasury for defense budget");return}g.treasury-=6;g.readiness=Math.min(100,g.readiness+10);g.approval=Math.max(0,g.approval-1)}g.turns++;renderGovernment();persistField();notify(policy.toUpperCase()+" policy enacted for "+name+" · simulation values updated")}


  function systemFor(name){
    if(!state.systems[name]){
      const seed=stableSeed(name+"-world");
      state.systems[name]={gdp:Math.round(45+(seed%900)/10),inflation:2+(seed%70)/10,unemployment:4+(seed%95)/10,industry:35+(seed%60),energy:30+((seed>>>5)%70),food:35+((seed>>>11)%65),relations:{},research:{active:null,progress:0,completed:[]},treaties:[],sanctions:[],ai:{strategy:["industrial growth","social stability","energy security","trade development"][seed%4],initiative:35+((seed>>>8)%60),lastActionDay:0}};
    }
    const profile=state.systems[name];
    if(!profile.ai){const seed=stableSeed(name+"-world");profile.ai={strategy:["industrial growth","social stability","energy security","trade development"][seed%4],initiative:35+((seed>>>8)%60),lastActionDay:0}}
    return profile;
  }
  function addWorldEvent(title,detail,type="WORLD"){
    state.events.unshift({day:state.day,title,detail,type});
    state.events=state.events.slice(0,30);
    renderWorldEvents();
  }
  function renderWorldEvents(){
    const list=$("world-events");if(!list)return;list.innerHTML="";
    if(!state.events.length){const empty=document.createElement("small");empty.className="muted-note";empty.textContent="No events recorded yet. Advance simulation time to generate world reports.";list.appendChild(empty);return}
    state.events.slice(0,6).forEach(event=>{const item=document.createElement("article");item.className="event-row";const tag=document.createElement("small");tag.textContent="DAY "+String(event.day).padStart(3,"0")+" · "+event.type;const title=document.createElement("b");title.textContent=event.title;const detail=document.createElement("span");detail.textContent=event.detail;item.append(tag,title,detail);list.appendChild(item)});
  }
  function renderSystems(){
    if(!state.selected)return;const name=countryName(state.selected),s=systemFor(name),g=governmentFor(name);
    $("economy-country").textContent=name.toUpperCase();
    $("econ-gdp").textContent="$"+s.gdp.toFixed(1)+"B";$("econ-inflation").textContent=s.inflation.toFixed(1)+"%";$("econ-unemployment").textContent=s.unemployment.toFixed(1)+"%";
    $("econ-industry").textContent=s.industry+"/100";$("econ-energy").textContent=s.energy+"/100";$("econ-food").textContent=s.food+"/100";
    $("diplomacy-country").textContent=name.toUpperCase();$("diplomacy-status").textContent=s.treaties.length+" ACTIVE AGREEMENTS";
    $("research-country").textContent=name.toUpperCase();$("research-project").textContent=s.research.active||"No active project";$("research-progress").textContent=s.research.active?s.research.progress+"%":"—";
    $("research-bar").style.width=s.research.progress+"%";
    $("treaty-list").textContent=s.treaties.length?s.treaties.join(" · "):"No agreements signed";
    $("research-completed").textContent=s.research.completed.length?s.research.completed.join(" · "):"No completed research";
    renderWorldEvents();
  }
  function advanceWorldDay(){
    const nations=state.countries.map(countryName);
    let reports=0;
    nations.forEach(name=>{
      const s=systemFor(name),g=governmentFor(name),ai=s.ai;
      const income=Math.max(0.15,s.gdp*(g.taxRate/100)*0.012);
      g.treasury=Number(Math.max(0,g.treasury+income-1.1).toFixed(1));g.turns++;
      g.electionCountdown=Math.max(0,(g.electionCountdown??365)-1);
      if(g.electionCountdown===0){
        const won=g.approval>=50,result=won?"incumbent administration renewed its mandate":"opposition coalition wins the simulated election";
        if(!won){const former=g.administration;g.administration=g.opposition;g.opposition=former}
        g.electionCount=(g.electionCount||0)+1;g.electionCountdown=365;g.stability=Math.max(10,Math.min(100,g.stability+(won?2:-5)));
        if(name===countryName(state.selected)||stableSeed(name+"-election-"+state.day)%13===0)addWorldEvent(name+": "+result,"A sandbox election was resolved from the simulated public approval score.","ELECTION");
      }
      s.gdp=Math.max(10,Number((s.gdp*(1+(s.industry-50)/10000-(s.inflation-3)/5000)).toFixed(2)));
      s.inflation=Math.max(0.5,Math.min(25,Number((s.inflation+(s.industry<35?0.03:-0.01)+(s.energy<25?0.04:0)).toFixed(2))));
      s.unemployment=Math.max(1,Math.min(40,Number((s.unemployment+(s.industry>65?-0.03:0.02)).toFixed(2))));
      const crisis=s.inflation>=15||g.stability<=25||g.treasury<=1;
      if(crisis&&!g.crisisActive){g.crisisActive=true;g.stability=Math.max(0,g.stability-3);g.approval=Math.max(0,g.approval-4);if(name===countryName(state.selected)||reports<4){addWorldEvent(name+" enters an economic or stability crisis","Emergency conditions triggered by the sandbox economy. Government response is required.","CRISIS");reports++}}
      else if(!crisis&&g.crisisActive){g.crisisActive=false;if(name===countryName(state.selected))addWorldEvent(name+" exits its simulated crisis","Economic and stability indicators returned below crisis thresholds.","RECOVERY")}
      if(s.research.active){
        const project=s.research.active;
        const targetDays=Number(s.research.targetDays)||50;
        s.research.progress=Math.min(100,s.research.progress+(s.research.effect?100/Math.max(1,targetDays):2));
        if(s.research.progress>=100){
          if(s.research.effect){
            window.dispatchEvent(new CustomEvent("sovarion:research-completed",{detail:{country:name,project,effect:s.research.effect}}));
          }else{
            s.research.completed.push(project);s.research.active=null;s.research.progress=0;
          }
          if(s.research.active===project){s.research.completed.push(project);s.research.active=null;s.research.progress=0;s.research.targetDays=0;s.research.effect=null}
          if(name===countryName(state.selected))addWorldEvent(name+" completes "+project,"A domestic research programme reaches its target.","RESEARCH");
        }
      }
      if(name!==countryName(state.selected)&&g.treasury>5){
        const choice=stableSeed(name+"-"+state.day)%4;
        if(ai.strategy==="industrial growth"&&choice===0&&s.industry<92){g.treasury-=1.5;s.industry=Math.min(100,s.industry+1.2);ai.lastActionDay=state.day}
        else if(ai.strategy==="energy security"&&choice===1&&s.energy<92){g.treasury-=1.2;s.energy=Math.min(100,s.energy+1.5);ai.lastActionDay=state.day}
        else if(ai.strategy==="social stability"&&choice===2&&g.stability<88){g.treasury-=1;g.stability=Math.min(100,g.stability+1.4);g.approval=Math.min(100,g.approval+.5);ai.lastActionDay=state.day}
        else if(ai.strategy==="trade development"&&choice===3&&s.food<90){g.treasury-=.8;s.food=Math.min(100,s.food+1.1);ai.lastActionDay=state.day}
      }
      if(state.day%5===0&&reports<4&&stableSeed(name+"-report-"+state.day)%31===0){
        const reportsByStrategy={"industrial growth":"expanded industrial capacity","social stability":"funded a public stability programme","energy security":"invested in energy resilience","trade development":"supported food and trade capacity"};
        addWorldEvent(name+" AI government: "+reportsByStrategy[ai.strategy],"The autonomous sandbox government allocated part of its treasury. This is a simulated decision, not a real-world event.","AI GOVERNMENT");reports++;
      }
    });
    const name=countryName(state.selected),s=systemFor(name);
    if(state.day%3===0){const events=[["Industrial output report","Industrial activity changes the national growth outlook."],["Energy market briefing","Energy supply and prices influence the national economy."],["Public services review","Government performance is reflected in public confidence."],["Regional diplomacy update","Foreign relations remain subject to negotiation."]];const event=events[(state.day+stableSeed(name))%events.length];addWorldEvent(name+": "+event[0],event[1],"INTELLIGENCE")}
    renderGovernment();renderSystems();persistField();
  }
  function setSystemView(view){
    document.querySelectorAll("[data-system-panel]").forEach(panel=>panel.hidden=panel.dataset.systemPanel!==view);
    const map=$("map-stage");if(map)map.classList.toggle("map-focus",view!=="world");
    if(view==="world")$("map-coordinates").innerHTML="GLOBE VIEW <span>·</span> 3D";
    if(view==="politics")renderGovernment();
    renderSystems();
  }
  function economicAction(action){
    const name=countryName(state.selected),s=systemFor(name),g=governmentFor(name);
    if(action==="industry"){if(g.treasury<4){notify("Insufficient treasury · industry programme costs $4B");return}g.treasury-=4;s.industry=Math.min(100,s.industry+8);s.unemployment=Math.max(1,s.unemployment-1.2);addWorldEvent(name+" launches an industrial programme","$4B allocated to industrial capacity and jobs.","ECONOMY")}
    if(action==="energy"){if(g.treasury<3){notify("Insufficient treasury · energy programme costs $3B");return}g.treasury-=3;s.energy=Math.min(100,s.energy+10);addWorldEvent(name+" invests in energy infrastructure","$3B allocated to energy capacity.","ECONOMY")}
    if(action==="food"){if(g.treasury<2){notify("Insufficient treasury · agriculture programme costs $2B");return}g.treasury-=2;s.food=Math.min(100,s.food+9);addWorldEvent(name+" funds agricultural development","$2B allocated to food production.","ECONOMY")}
    renderGovernment();renderSystems();persistField();notify("National investment recorded in the simulation");
  }
  function diplomacyAction(action){
    const name=countryName(state.selected),s=systemFor(name);
    const agreement=action==="trade"?"Trade agreement":action==="pact"?"Non-aggression pact":"Climate and science accord";
    if(s.treaties.includes(agreement)){notify("Agreement already active");return}
    s.treaties.push(agreement);addWorldEvent(name+" proposes "+agreement,"A simulated diplomatic agreement has been recorded; no real country or government is contacted.","DIPLOMACY");renderSystems();persistField();notify(agreement+" recorded in sandbox diplomacy");
  }
  function startResearch(){
    const s=systemFor(countryName(state.selected)),g=governmentFor(countryName(state.selected));
    if(s.research.active){notify("A research project is already in progress");return}
    if(g.treasury<5){notify("Insufficient treasury · research costs $5B");return}
    g.treasury-=5;s.research.active="Advanced materials & infrastructure";s.research.progress=0;
    addWorldEvent(countryName(state.selected)+" begins a research programme","$5B allocated. Progress advances with each simulated day.","RESEARCH");renderGovernment();renderSystems();persistField();notify("Research programme started");
  }
  function distanceKm(aLat,aLng,bLat,bLng){
    const rad=v=>v*Math.PI/180, dLat=rad(bLat-aLat), dLng=rad(bLng-aLng);
    const q=Math.sin(dLat/2)**2+Math.cos(rad(aLat))*Math.cos(rad(bLat))*Math.sin(dLng/2)**2;
    return 6371*2*Math.atan2(Math.sqrt(q),Math.sqrt(Math.max(0,1-q)));
  }
  function greatCirclePoint(aLat,aLng,bLat,bLng,t){
    const rad=v=>v*Math.PI/180, deg=v=>v*180/Math.PI;
    const p1=rad(aLat), l1=rad(aLng), p2=rad(bLat), l2=rad(bLng);
    const d=2*Math.asin(Math.sqrt(Math.sin((p2-p1)/2)**2+Math.cos(p1)*Math.cos(p2)*Math.sin((l2-l1)/2)**2));
    if(d<1e-7)return {lat:bLat,lng:bLng};
    const A=Math.sin((1-t)*d)/Math.sin(d), B=Math.sin(t*d)/Math.sin(d);
    const x=A*Math.cos(p1)*Math.cos(l1)+B*Math.cos(p2)*Math.cos(l2);
    const y=A*Math.cos(p1)*Math.sin(l1)+B*Math.cos(p2)*Math.sin(l2);
    const z=A*Math.sin(p1)+B*Math.sin(p2);
    return {lat:deg(Math.atan2(z,Math.sqrt(x*x+y*y))),lng:((deg(Math.atan2(y,x))+540)%360)-180};
  }
  function movementSpeed(unit){return unit.domain==="air"?750:unit.domain==="naval"?35:70}
  function advanceOrders(){
    if(!state.activeOrders.length)return;
    state.activeOrders=state.activeOrders.filter(order=>{
      const unit=state.units.find(item=>item.id===order.unitId);if(!unit)return false;
      const speed=movementSpeed(unit);
      const distance=Math.max(1,order.distanceKm||distanceKm(order.startLat,order.startLng,order.endLat,order.endLng));
      const simHours=5*state.speed/60;
      const supplyUse=(speed*simHours/distance)*distance*(unit.domain==="air"?.00020:unit.domain==="naval"?.00030:.00045);
      unit.supply=Math.max(0,Number((Number(unit.supply??100)-supplyUse).toFixed(2)));
      order.progress=Math.min(1,order.progress+(speed*simHours)/distance);
      const point=greatCirclePoint(order.startLat,order.startLng,order.endLat,order.endLng,order.progress);
      unit.lat=point.lat;unit.lng=point.lng;
      if(order.progress>=1){
        unit.lat=order.endLat;unit.lng=order.endLng;
        addWorldEvent(unit.name+" reached its destination","A "+Math.round(distance)+" km movement order completed. Simulated travel time: "+Math.ceil(distance/speed)+" hours.","MILITARY");
        return false;
      }
      return true;
    });
    applyLayers();persistField();
  }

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
      if(Array.isArray(saved.routes))state.routes=saved.routes;
      if(typeof saved.selectedUnitId==="string")state.selectedUnitId=saved.selectedUnitId;
      if(saved.governments&&typeof saved.governments==="object")state.governments=saved.governments;
      if(saved.systems&&typeof saved.systems==="object")state.systems=saved.systems;
      if(Array.isArray(saved.events))state.events=saved.events.slice(0,30);
      if(Array.isArray(saved.activeOrders))state.activeOrders=saved.activeOrders;
      if(saved.earthStyle==="day"||saved.earthStyle==="night")state.earthStyle=saved.earthStyle;
      if(["balanced","high","ultra"].includes(saved.quality))state.quality=saved.quality;
      state.nextEntityId=Math.max(1,Number(saved.nextEntityId)||1);
      Object.entries(state.layers).forEach(([k,v])=>{const el=$("layer-"+k);if(el)el.checked=v});
      updateClock();setSpeed(Number(saved.speed??1));state.pendingCountry=saved.selected||"Algeria";
    }catch(error){console.warn("Saved session could not be read",error)}
  }
  document.querySelectorAll(".layer-toggle input").forEach(input=>input.addEventListener("change",()=>{state.layers[input.id.replace("layer-","")]=input.checked;applyLayers()}));
  $("reset-layers").addEventListener("click",()=>{state.layers={borders:true,labels:false,units:true,bases:true,cities:true,ports:true,airports:true};Object.entries(state.layers).forEach(([k,v])=>$("layer-"+k).checked=v);applyLayers()});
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
  document.querySelectorAll("[data-economy]").forEach(button=>button.addEventListener("click",()=>economicAction(button.dataset.economy)));
  document.querySelectorAll("[data-diplomacy]").forEach(button=>button.addEventListener("click",()=>diplomacyAction(button.dataset.diplomacy)));
  $("start-research").addEventListener("click",startResearch);
  $("call-election").addEventListener("click",callElection);
  $("create-base").addEventListener("click",createBase);
  $("move-unit").addEventListener("click",()=>{if(!state.units.some(u=>u.id===state.selectedUnitId))return;state.placementMode=state.placementMode==="move"?null:"move";renderFieldCommand();notify(state.placementMode==="move"?"Click any point on the globe to relocate the selected unit":"Move command cancelled")});
  $("help-button").addEventListener("click",()=>$("help-dialog").showModal());
  $("country-chip").addEventListener("click",focusSelected);
  document.querySelectorAll(".nav-item").forEach((button,index)=>button.addEventListener("click",()=>{
    document.querySelectorAll(".nav-item").forEach(b=>b.classList.toggle("active",b===button));
    const views=["world","politics","economy","military","diplomacy","research"];
    setSystemView(views[index]);notify(views[index].toUpperCase()+" command desk");
  }));
  document.addEventListener("keydown",event=>{
    if(event.target.matches("input,textarea"))return;
    if(event.code==="Space"){event.preventDefault();setSpeed(state.speed===0?1:0)}
    const key=Number(event.key);if(key>=1&&key<=6)document.querySelectorAll(".nav-item")[key-1]?.click();
  });
  window.addEventListener("resize",resizeGlobe);

  window.SOVARION_API = {
    getState:()=>state,
    countryName,
    stableSeed,
    governmentFor,
    systemFor,
    addWorldEvent,
    notify,
    renderGovernment,
    renderSystems,
    persistField,
    renderFieldCommand,
    focusLocation:(lat,lng,altitude=0.28)=>{if(state.globe)state.globe.pointOfView({lat,lng,altitude},900)},
    getLocations:()=>window.SOVARION_WORLD_DATA?.locations||[]
  };
  loadSession();updateClock();setSpeed(state.speed);
  initGlobe().then(()=>{if(state.pendingCountry){const f=state.countries.find(x=>countryName(x)===state.pendingCountry);if(f)setSelected(f)}}).catch(error=>{
    console.error(error);$("loading-overlay").innerHTML="<b>WORLD MAP UNAVAILABLE</b><small>"+error.message+"</small><small>Refresh after checking your internet connection.</small>";$("data-status").textContent="Map data unavailable";
  });
})();