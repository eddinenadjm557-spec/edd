import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

const $=id=>document.getElementById(id);
let gfx,adaptiveScale=1,applyRenderResolution=()=>{};
function loadGraphicsSettings(){
 try{return {...{quality:"high",resolution:"auto",adaptive:true},...JSON.parse(localStorage.getItem("sovarion-graphics-v1")||"{}")}}
 catch{return {quality:"high",resolution:"auto",adaptive:true}}
}
function saveGraphicsSettings(){
 localStorage.setItem("sovarion-graphics-v1",JSON.stringify(gfx));
}

const state={
 country:{name:"الجزائر",flag:"🇩🇿",capital:"الجزائر",sub:"الجمهورية الجزائرية الديمقراطية الشعبية",area:"2.38 مليون كم²"},
 money:2500,population:46.2,stability:74,energy:82,food:76,science:12,month:1,year:2026,
 units:[
  {id:1,name:"مجموعة حماية العاصمة",type:"قوات برية",domain:"land",lat:36.75,lon:3.05,ready:92,status:"جاهزة"},
  {id:2,name:"جناح المراقبة الجوية",type:"وحدة جوية",domain:"air",lat:35.7,lon:-0.62,ready:88,status:"دورية"},
  {id:3,name:"مجموعة الدعم اللوجستي",type:"دعم وإمداد",domain:"support",lat:34.88,lon:-1.32,ready:95,status:"دعم"}
 ],
 buildings:[{id:1,name:"مركز القيادة الوطني",type:"مقر حكومي",level:1,lat:36.75,lon:3.05}],
 research:[],missions:[{id:1,name:"تحديث البنية التحتية",desc:"رفع كفاءة الطاقة والخدمات الأساسية.",progress:20,reward:420}],
 events:["بدأت الحملة الوطنية. تم تشكيل الحكومة ومركز القيادة.","تم تفعيل منظومة إدارة الموارد الوطنية."],
 selectedTab:"overview",selectedUnit:1,target:null,selectedMarker:null,worldPlaces:[]
};
const SAVE_SCHEMA_VERSION=2;
function normaliseCampaignSnapshot(snapshot){
 if(!snapshot||typeof snapshot!=="object"||Array.isArray(snapshot))return false;
 const finite=(v,fallback,min,max)=>{const n=Number(v);return Number.isFinite(n)?Math.max(min,Math.min(max,n)):fallback};
 const validPoint=p=>p&&Number.isFinite(Number(p.lat))&&Number.isFinite(Number(p.lon))&&Math.abs(Number(p.lat))<=90&&Math.abs(Number(p.lon))<=180;
 Object.assign(state,snapshot);
 state.schemaVersion=SAVE_SCHEMA_VERSION;
 state.country={...{name:"الجزائر",flag:"🇩🇿",capital:"الجزائر",sub:"الجمهورية الجزائرية الديمقراطية الشعبية",area:"2.38 مليون كم²"},...(snapshot.country&&typeof snapshot.country==="object"?snapshot.country:{})};
 state.money=finite(snapshot.money,2500,0,1e12);
 state.population=finite(snapshot.population,46.2,1,1e6);
 state.stability=finite(snapshot.stability,74,0,100);
 state.energy=finite(snapshot.energy,82,0,100);
 state.food=finite(snapshot.food,76,0,100);
 state.science=finite(snapshot.science,12,0,1e9);
 state.month=Math.round(finite(snapshot.month,1,1,12));
 state.year=Math.round(finite(snapshot.year,2026,1900,2200));
 state.units=(Array.isArray(snapshot.units)?snapshot.units:[]).filter(u=>u&&typeof u==="object"&&validPoint(u)).map((u,i)=>({...u,id:u.id??i+1,lat:Number(u.lat),lon:Number(u.lon),ready:finite(u.ready,100,0,100),target:validPoint(u.target)?{lat:Number(u.target.lat),lon:Number(u.target.lon)}:null}));
 state.buildings=(Array.isArray(snapshot.buildings)?snapshot.buildings:[]).filter(b=>b&&typeof b==="object"&&validPoint(b)).map((b,i)=>({...b,id:b.id??i+1,lat:Number(b.lat),lon:Number(b.lon),level:Math.round(finite(b.level,1,1,100))}));
 state.research=Array.isArray(snapshot.research)?snapshot.research.filter(x=>typeof x==="string").slice(0,100):[];
 state.missions=Array.isArray(snapshot.missions)?snapshot.missions.filter(m=>m&&typeof m==="object").map(m=>({...m,progress:finite(m.progress,0,0,100),reward:finite(m.reward,0,0,1e9)})).slice(0,100):[];
 state.events=Array.isArray(snapshot.events)?snapshot.events.filter(x=>typeof x==="string").slice(0,50):[];
 state.worldPlaces=Array.isArray(snapshot.worldPlaces)?snapshot.worldPlaces.filter(p=>p&&typeof p==="object"&&validPoint(p)).slice(0,1000):[];
 state.selectedTab=["overview","military","construction","research","missions"].includes(snapshot.selectedTab)?snapshot.selectedTab:"overview";
 state.selectedUnit=state.units.some(u=>String(u.id)===String(snapshot.selectedUnit))?snapshot.selectedUnit:(state.units[0]?.id??null);
 state.target=validPoint(snapshot.target)?{lat:Number(snapshot.target.lat),lon:Number(snapshot.target.lon)}:null;
 return true;
}
const moneyFmt=n=>Math.round(n).toLocaleString("en-US")+" M$";
function toast(s){const t=$("toast");t.textContent=s;t.classList.add("show");setTimeout(()=>t.classList.remove("show"),2200)}
function log(s){state.events.unshift(s);state.events=state.events.slice(0,7);renderEvents()}
function renderStats(){
 $("money").textContent=moneyFmt(state.money);$("resMoney").textContent=moneyFmt(state.money);
 $("population").textContent=state.population.toFixed(1)+" M";$("stability").textContent=state.stability+"%";
 $("date").textContent=new Intl.DateTimeFormat("ar",{month:"long",year:"numeric"}).format(new Date(state.year,state.month-1,1));
 $("energy").textContent=state.energy;$("food").textContent=state.food;$("science").textContent=state.science;
 $("unitCount").textContent=state.units.length+" وحدات";$("buildingCount").textContent=state.buildings.length+" منشآت";
 $("researchCount").textContent=state.research.length+" مكتمل";$("missionCount").textContent=state.missions.length+" نشطة";
 $("power").textContent=Math.min(99,Math.round(35+state.units.length*7+state.buildings.length*4))+" / 100";
}
function renderEvents(){$("eventLog").innerHTML=state.events.map((e,i)=>'<div class="event"><time>'+(i===0?"الآن":"سابقاً")+'</time>'+e+'</div>').join("")}
function render(){
 renderStats();renderEvents();
 const tabs={overview:"لوحة القيادة",military:"القوات والوحدات",construction:"البناء والمنشآت",research:"البحث والتطوير",missions:"المهام الوطنية"};
 $("tabTitle").textContent=tabs[state.selectedTab];
 document.querySelectorAll("[data-tab]").forEach(b=>b.classList.toggle("active",b.dataset.tab===state.selectedTab));
 const host=$("tabContent");
 if(state.selectedTab==="overview")host.innerHTML=`
 <div class="card"><h3>ملخص الدولة</h3><p>أدر موارد الدولة، طوّر المؤسسات، ووسّع قدراتك المدنية. كل شهر يغيّر ميزانيتك ومؤشراتك.</p><div class="card-row"><span class="muted">الإيرادات الشهرية</span><b>+185 M$</b></div><div class="card-row"><span class="muted">النفقات الشهرية</span><b>−132 M$</b></div><div class="metric"><i style="width:${state.stability}%"></i></div><small class="muted">الاستقرار الوطني · ${state.stability}%</small></div>
 <div class="card"><h3>قرارات سريعة</h3><p>اختر سياسة وطنية لتحسين الخدمات أو الاقتصاد.</p><button class="action" id="policy">برنامج دعم الخدمات · 120 M$</button></div>
 <div class="card"><h3>العالم المفتوح</h3><p>الكرة الأرضية ثلاثية الأبعاد. اسحب لتدويرها، قرّب لرؤية المناطق، وانقر لتحديد وجهة وحدة مختارة.</p></div>`;
 if(state.selectedTab==="military")host.innerHTML=`<div class="card"><h3>تشكيلات الدولة</h3><p>حدد وحدة ثم انقر على نقطة في الكرة الأرضية لإصدار أمر انتقال داخل المحاكاة.</p><div class="field"><label for="unitType">نوع التشكيل</label><select id="unitType"><option value="land">قوات برية · 220 M$</option><option value="air">وحدة جوية · 360 M$</option><option value="naval">وحدة بحرية · 420 M$</option><option value="support">دعم وإمداد · 180 M$</option><option value="recon">استطلاع ومراقبة · 260 M$</option></select></div><button class="action" id="recruit">＋ تشكيل الوحدة المختارة</button></div>`+state.units.map(u=>`<div class="unit"><div><b>${u.name}</b><small>${u.type} · جاهزية ${u.ready}% · ${u.status}</small></div><button data-unit="${u.id}" ${state.selectedUnit===u.id?'disabled':''}>تحديد</button></div>`).join("");
 if(state.selectedTab==="construction")host.innerHTML=`<div class="card"><h3>تطوير البنية الوطنية</h3><p>أنشئ منشآت مدنية ولوجستية. تظهر المنشآت على الكرة الأرضية ويمكن اختيارها.</p></div>`+[
 ["قاعدة إمداد","مركز لوجستي يرفع كفاءة الإمداد.",380,"supply"],
 ["محطة طاقة","تزيد إنتاج الطاقة الوطنية.",460,"power"],
 ["محطة طاقة متجددة","تدعم إنتاج الطاقة النظيفة.",560,"renewable"],
 ["مركز أبحاث","يرفع إنتاج نقاط البحث شهرياً.",520,"lab"],
 ["جامعة تقنية","تزيد البحث والمهارات الوطنية.",540,"university"],
 ["ميناء تجاري","يدعم النشاط التجاري والاقتصادي.",410,"port"],
 ["مطار مدني","يرفع النقل والخدمات التجارية.",620,"airport"],
 ["مستشفى وطني","يحسن الصحة والاستقرار الاجتماعي.",480,"hospital"],
 ["شبكة سكك حديدية","تحسن الربط الداخلي والبنية التحتية.",700,"rail"]
 ].map(([n,d,c,k])=>`<div class="card"><div class="card-row"><h3>${n}</h3><b>${c} M$</b></div><p>${d}</p><button class="action" data-build="${k}" data-name="${n}" data-cost="${c}">إنشاء المنشأة</button></div>`).join("")+`<div class="section-title">المنشآت الحالية</div>`+state.buildings.map(b=>`<div class="unit"><div><b>${b.name}</b><small>${b.type} · المستوى ${b.level}</small></div><span class="muted">مفعّلة</span></div>`).join("");
 if(state.selectedTab==="research")host.innerHTML=`<div class="card"><h3>مختبر التطوير الوطني</h3><p>اختر مشروعاً بحثياً. تتقدم الأبحاث مع مرور الأشهر وتستهلك نقاط البحث والميزانية.</p></div>`+[
 ["الطاقة المتجددة","رفع كفاءة الطاقة وتقليل الاعتماد على الوقود.",180],
 ["الزراعة الذكية","تحسين الإنتاج الغذائي وإدارة المياه.",160],
 ["الطب والتقنيات الحيوية","تطوير الصحة العامة والبحث الطبي.",210],
 ["الذكاء الاصطناعي المدني","رقمنة الخدمات والإنتاجية.",240]
 ].map(([n,d,c])=>`<div class="card"><h3>${n}</h3><p>${d}</p><div class="card-row"><span class="muted">تكلفة ${c} M$ · 8 نقاط بحث</span><button class="action" data-research="${n}" data-cost="${c}">بدء البحث</button></div></div>`).join("")+`<div class="section-title">المشاريع المكتملة</div>`+(state.research.map(x=>`<div class="unit"><b>${x}</b><span class="muted">مكتمل ✓</span></div>`).join("")||'<div class="empty">لا توجد مشاريع مكتملة بعد</div>');
 if(state.selectedTab==="missions")host.innerHTML=state.missions.map(m=>`<div class="card"><div class="card-row"><h3>${m.name}</h3><b>${m.progress}%</b></div><p>${m.desc}</p><div class="metric"><i style="width:${m.progress}%"></i></div><div class="card-row" style="margin-top:9px"><small class="muted">المكافأة ${m.reward} M$</small><button class="action" data-mission="${m.id}">تسليم المرحلة</button></div></div>`).join("")||'<div class="empty">أنجزت كل المهام الحالية. ستصل مهام جديدة لاحقاً.</div>';
}
function setTab(tab){state.selectedTab=tab;render()}
document.querySelectorAll("[data-tab]").forEach(b=>b.addEventListener("click",()=>setTab(b.dataset.tab)));
$("tabContent").addEventListener("click",e=>{
 const b=e.target.closest("button");if(!b)return;
 if(b.id==="policy"){if(spend(120)){state.stability=Math.min(99,state.stability+4);state.population+=.1;log("أُطلق برنامج دعم الخدمات العامة.");render()}return}
 if(b.id==="recruit"){const choice=$("unitType")?.value||"land";const specs={land:{type:"قوات برية",domain:"land",cost:220},air:{type:"وحدة جوية",domain:"air",cost:360},naval:{type:"وحدة بحرية",domain:"naval",cost:420},support:{type:"دعم وإمداد",domain:"support",cost:180},recon:{type:"استطلاع ومراقبة",domain:"recon",cost:260}};const spec=specs[choice]||specs.land;if(!spend(spec.cost))return;const u={id:Date.now(),name:spec.type+" "+(state.units.length+1),type:spec.type,domain:spec.domain,lat:33+Math.random()*5,lon:-2+Math.random()*7,ready:100,status:"جاهزة"};state.units.push(u);state.selectedUnit=u.id;log("تم تشكيل "+u.name+" بتكلفة "+spec.cost+" M$.");render();syncMarkers();return}
 if(b.dataset.unit){state.selectedUnit=Number(b.dataset.unit);toast("تم تحديد الوحدة. انقر على الخريطة لاختيار وجهة.");return}
 if(b.dataset.build){const cost=Number(b.dataset.cost);if(spend(cost)){const building={id:Date.now(),name:b.dataset.name,type:b.dataset.build,level:1,lat:29+Math.random()*12,lon:-5+Math.random()*13};state.buildings.push(building);log("بدأ إنشاء "+building.name+".");render();syncMarkers()}return}
 if(b.dataset.research){if(state.science<8){toast("تحتاج إلى 8 نقاط بحث.");return}if(spend(Number(b.dataset.cost))){state.science-=8;state.research.push(b.dataset.research);log("بدأ مشروع بحث: "+b.dataset.research+".");render()}return}
 if(b.dataset.mission){const m=state.missions.find(x=>x.id===Number(b.dataset.mission));if(m){m.progress=Math.min(100,m.progress+40);if(m.progress===100){state.money+=m.reward;state.missions=state.missions.filter(x=>x.id!==m.id);log("اكتملت المهمة: "+m.name+" · استلمت المكافأة.");}else log("تقدم العمل في مهمة "+m.name+".");render()}return}
});
function spend(n){if(state.money<n){toast("لا توجد أموال كافية.");return false}state.money-=n;return true}
window.sovarionEconomy={spend:(n)=>{const ok=spend(n);if(ok)renderStats();return ok;},add:(n)=>{state.money+=n;renderStats();save();},getMoney:()=>state.money};
function updateStrategicSimulation(){
 const domesticShock=(state.food<35?2:0)+(state.energy<35?1:0);
 state.stability=Math.max(10,Math.min(99,state.stability-domesticShock));
 state.population=Math.max(1,state.population+(state.stability>70?.08:-.02));
 state.money=Math.max(0,state.money+(state.stability>65?12:-25));
 state.energy=Math.max(0,Math.min(100,state.energy+(state.buildings.filter(b=>b.type==="power"||b.type==="renewable").length*2)));
 state.stability=Math.min(99,state.stability+state.buildings.filter(b=>b.type==="hospital").length*.5);
 state.science+=state.buildings.filter(b=>b.type==="university").length;
 state.money+=state.buildings.filter(b=>b.type==="airport"||b.type==="rail").length*8;
 state.food=Math.max(0,Math.min(100,state.food+(state.buildings.filter(b=>b.type==="supply").length*2)));
 state.missions.forEach(m=>{if(m.name.includes("البنية"))m.progress=Math.min(95,m.progress+7)});
}
function endMonth(){
 state.month++;if(state.month>12){state.month=1;state.year++}
 const income=185+state.buildings.filter(b=>b.type==="port"||b.type==="airport").length*24+state.buildings.filter(b=>b.type==="rail").length*8;
 const expense=132+state.units.length*8+state.buildings.length*5;
 state.money+=income-expense;state.energy=Math.max(0,Math.min(100,state.energy+state.buildings.filter(b=>b.type==="power"||b.type==="renewable").length*8-2));
 state.food=Math.max(0,Math.min(100,state.food+(state.research.includes("الزراعة الذكية")?3:0)-1));
 state.science+=2+state.buildings.filter(b=>b.type==="lab").length*3;
 updateStrategicSimulation();
 state.units.forEach(u=>u.ready=Math.min(100,u.ready+1));
 state.missions.forEach(m=>m.progress=Math.min(95,m.progress+5));
 if(state.food<30)state.stability=Math.max(10,state.stability-2);
 if(Math.random()<.25){const events=["أعلنت الحكومة خطة استثمار في البنية التحتية.","ارتفع النشاط التجاري هذا الشهر.","بدأت الجامعات برنامج تعاون علمي.","تحسن مؤشر الخدمات العامة.","شهدت الأسواق تقلباً محدوداً."];log(events[Math.floor(Math.random()*events.length)])}
 log("بدأ شهر جديد. صافي الميزانية: "+(income-expense)+" M$.");render();save();window.dispatchEvent(new CustomEvent("sovarion:month"));window.dispatchEvent(new CustomEvent("sovarion:modern-month"));
}
$("endTurn").addEventListener("click",endMonth);
function save(){try{state.schemaVersion=SAVE_SCHEMA_VERSION;localStorage.setItem("sovarion-save-v1",JSON.stringify(state));return true}catch(e){console.warn("Campaign save failed",e);toast("تعذر حفظ الحملة؛ تحقق من مساحة المتصفح.");return false}}
function load(){try{const raw=localStorage.getItem("sovarion-save-v1");if(!raw)return;const snapshot=JSON.parse(raw);if(!normaliseCampaignSnapshot(snapshot))console.warn("Campaign save ignored: invalid snapshot")}catch(e){console.warn("Save load failed",e)}}
load();

// Three.js globe: generated cartographic texture, interactive orbit camera and clickable strategic markers.
let scene,camera,renderer,controls,earth,raycaster,mouse,markerGroup,routeLine=null,selectedHalo=null;
const markerMeshes=new Map(),unitMeshes=new Map(),earthRadius=2.15;
function latLon(lat,lon,r=earthRadius){const phi=(90-lat)*Math.PI/180,theta=(lon+180)*Math.PI/180;return new THREE.Vector3(-r*Math.sin(phi)*Math.cos(theta),r*Math.cos(phi),r*Math.sin(phi)*Math.sin(theta))}
const EARTH_ASSETS="https://cdn.jsdelivr.net/npm/three@0.170.0/examples/textures/planets/";
const textureLoader=new THREE.TextureLoader();
function loadTexture(name,colorSpace=false){
 const t=textureLoader.load(EARTH_ASSETS+name,()=>{},undefined,()=>console.warn("Earth texture unavailable:",name));
 if(colorSpace)t.colorSpace=THREE.SRGBColorSpace;
 return t;
}
function makeFallbackTexture(){
 const c=document.createElement("canvas");c.width=1024;c.height=512;const x=c.getContext("2d");
 x.fillStyle="#123d56";x.fillRect(0,0,c.width,c.height);
 x.fillStyle="#788c70";
 const blobs=[[[80,110],[180,60],[240,130],[200,210],[130,250],[95,180]],[[190,260],[250,275],[270,360],[220,450],[180,370]],[[420,90],[520,65],[570,130],[510,180],[450,150]],[[480,180],[570,170],[610,250],[560,350],[500,330],[460,240]],[[570,100],[700,70],[810,120],[780,190],[670,200],[610,160]],[[700,260],[770,280],[800,360],[740,390],[700,330]]];
 blobs.forEach(p=>{x.beginPath();p.forEach(([a,b],i)=>i?x.lineTo(a,b):x.moveTo(a,b));x.closePath();x.fill()});
 return new THREE.CanvasTexture(c);
}
function init3D(){
 const host=$("globeHost");scene=new THREE.Scene();scene.fog=new THREE.FogExp2(0x071522,.025);
 camera=new THREE.PerspectiveCamera(42,host.clientWidth/host.clientHeight,.1,100);camera.position.set(0,1.3,7.5);
 renderer=new THREE.WebGLRenderer({antialias:true,alpha:true,powerPreference:"high-performance"});
 gfx=loadGraphicsSettings();
 let renderScale=1,frameSamples=0,frameAverage=16.7,lastFrame=performance.now();
 applyRenderResolution=()=>{
  const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;
  const mode=gfx.resolution||"auto";
  const targetWidth=mode==="4k"?3840:mode==="fhd"?1920:Math.min(3840,Math.max(1280,Math.round(w*devicePixelRatio)));
  const qualityCap={low:1,medium:1.25,high:2,ultra:2.5}[gfx.quality]||2;
  const scale=(mode==="auto"?Math.min(targetWidth/w,qualityCap,2):targetWidth/w)*adaptiveScale;
  renderScale=Math.max(.65,scale);
  renderer.setPixelRatio(renderScale);
  renderer.setSize(w,h,false);
  renderer.domElement.style.width="100%";renderer.domElement.style.height="100%";
  renderer.domElement.dataset.renderWidth=String(Math.round(w*renderScale));
  renderer.domElement.dataset.renderHeight=String(Math.round(h*renderScale));
  const label=$("graphicsStatus");if(label)label.textContent=Math.round(w*renderScale)+" × "+Math.round(h*renderScale);
 };
 renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.08;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;host.prepend(renderer.domElement);applyRenderResolution();
 controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.dampingFactor=.06;controls.minDistance=3.1;controls.maxDistance=12;controls.autoRotate=true;controls.autoRotateSpeed=.28;
 scene.add(new THREE.AmbientLight(0x8bbbd0,1.5));const sun=new THREE.DirectionalLight(0xffe5bd,2.5);sun.position.set(-4,3,5);scene.add(sun);
 const dayMap=loadTexture("earth_atmos_2048.jpg",true);
 const normalMap=loadTexture("earth_normal_2048.jpg");
 const specularMap=loadTexture("earth_specular_2048.jpg");
 const lightsMap=loadTexture("earth_lights_2048.png",true);
 const earthMaterial=new THREE.MeshStandardMaterial({map:dayMap,normalMap,normalScale:new THREE.Vector2(.48,.48),roughnessMap:specularMap,roughness:.94,metalness:.02,emissiveMap:lightsMap,emissive:new THREE.Color(0x283448),emissiveIntensity:.28});
 earth=new THREE.Mesh(new THREE.SphereGeometry(earthRadius,160,112),earthMaterial);scene.add(earth);
 const cloudMap=loadTexture("earth_clouds_1024.png",true);
 const clouds=new THREE.Mesh(new THREE.SphereGeometry(earthRadius*1.006,128,80),new THREE.MeshStandardMaterial({map:cloudMap,transparent:true,opacity:.22,depthWrite:false,roughness:1}));
 scene.add(clouds);
 const atmosphere=new THREE.Mesh(new THREE.SphereGeometry(earthRadius*1.035,96,64),new THREE.MeshBasicMaterial({color:0x4cafe0,transparent:true,opacity:.095,side:THREE.BackSide,blending:THREE.AdditiveBlending}));scene.add(atmosphere);
 const stars=new THREE.BufferGeometry(),positions=[];for(let i=0;i<1700;i++){const v=new THREE.Vector3().randomDirection().multiplyScalar(18+Math.random()*24);positions.push(v.x,v.y,v.z)}stars.setAttribute("position",new THREE.Float32BufferAttribute(positions,3));scene.add(new THREE.Points(stars,new THREE.PointsMaterial({color:0x9bc9df,size:.045,transparent:true,opacity:.75})));
 markerGroup=new THREE.Group();scene.add(markerGroup);raycaster=new THREE.Raycaster();mouse=new THREE.Vector2();syncMarkers();
 $("loading").style.display="none";
 const resize=new ResizeObserver(()=>{const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;camera.aspect=w/h;camera.updateProjectionMatrix();applyRenderResolution()});resize.observe(host);
 renderer.domElement.addEventListener("pointerdown",onGlobeClick);
 renderer.domElement.addEventListener("pointermove",onGlobeMove);
 function animate(now=performance.now()){requestAnimationFrame(animate);const dt=Math.min(100,now-lastFrame);lastFrame=now;frameAverage=frameAverage*.92+dt*.08;frameSamples++;
  if(gfx.resolution==="auto"&&gfx.adaptive!==false&&frameSamples%90===0){
   const next=frameAverage>23?Math.max(.65,adaptiveScale-.08):frameAverage<15?Math.min(1,adaptiveScale+.04):adaptiveScale;
   if(Math.abs(next-adaptiveScale)>.015){adaptiveScale=next;applyRenderResolution()}
  }
  controls.update();clouds.rotation.y+=.000035;renderer.render(scene,camera)
 }animate();
}
function makeVehicleModel(kind,color){
 const g=new THREE.Group(),paint=new THREE.MeshStandardMaterial({color,roughness:.78,metalness:.22}),dark=new THREE.MeshStandardMaterial({color:0x18242b,roughness:.9}),glass=new THREE.MeshStandardMaterial({color:0x5e9aa8,metalness:.35,roughness:.25});
 const box=(w,h,d,mat,x,y,z)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);g.add(m);return m};
 if(kind==="unit"){
  box(.12,.09,.23,paint,0,0,0);box(.105,.055,.13,paint,0,.065,-.01);box(.025,.025,.12,dark,0,.09,-.09);
  for(const side of [-1,1])for(let i=0;i<3;i++){const wheel=new THREE.Mesh(new THREE.CylinderGeometry(.025,.025,.018,10),dark);wheel.rotation.z=Math.PI/2;wheel.position.set(side*.067,-.035,-.07+i*.065);g.add(wheel)}
 }else if(kind==="building"){
  box(.17,.12,.17,paint,0,.05,0);box(.19,.025,.19,dark,0,.12,0);
  const mast=new THREE.Mesh(new THREE.CylinderGeometry(.004,.004,.1,6),dark);mast.position.set(0,.19,0);g.add(mast);
 }else if(kind==="naval-unit"){
  box(.075,.055,.27,paint,0,0,0);box(.13,.035,.12,dark,0,.04,-.025);box(.045,.045,.07,glass,0,.07,-.045);box(.018,.07,.018,dark,0,.095,.045);
 }else if(kind==="support-unit"){
  box(.13,.085,.23,paint,0,0,0);box(.12,.055,.11,paint,0,.065,-.015);box(.14,.018,.08,dark,0,.045,.08);
  for(const side of [-1,1])for(let i=0;i<2;i++){const wheel=new THREE.Mesh(new THREE.CylinderGeometry(.025,.025,.018,10),dark);wheel.rotation.z=Math.PI/2;wheel.position.set(side*.07,-.035,-.055+i*.1);g.add(wheel)}
 }else if(kind==="world-place"){
  const stem=new THREE.Mesh(new THREE.CylinderGeometry(.012,.018,.15,8),paint);stem.position.y=.075;g.add(stem);const head=new THREE.Mesh(new THREE.SphereGeometry(.055,12,10),glass);head.position.y=.17;g.add(head);
 }else{
  box(.055,.035,.2,paint,0,0,0);box(.28,.012,.075,paint,0,.005,0);box(.11,.012,.055,paint,0,.005,-.09);
  const tail=box(.12,.01,.045,paint,0,.018,.085);tail.rotation.y=0;
  const canopy=new THREE.Mesh(new THREE.SphereGeometry(.025,10,8),glass);canopy.scale.set(.7,.55,1.4);canopy.position.set(0,.025,-.025);g.add(canopy);
 }
 return g;
}
function addPin(id,lat,lon,color,radius,label,kind){
 const pos=latLon(lat,lon,earthRadius*1.012),model=makeVehicleModel(kind,color);
 model.position.copy(pos);model.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),pos.clone().normalize());
 model.scale.setScalar(kind==="building"?.8:kind==="unit"?1.05:.9);
 model.userData={id,kind,label,lat,lon};model.traverse(o=>{if(o.isMesh)o.userData=model.userData});
 markerGroup.add(model);markerMeshes.set(id,model);
 const glow=new THREE.Mesh(new THREE.SphereGeometry(radius*2.5,12,10),new THREE.MeshBasicMaterial({color,transparent:true,opacity:.10,depthWrite:false}));
 glow.position.copy(pos);glow.userData={id,kind,label,lat,lon};markerGroup.add(glow);markerMeshes.set(id+":glow",glow);
}
function syncMarkers(){
 if(!markerGroup)return;while(markerGroup.children.length)markerGroup.remove(markerGroup.children[0]);markerMeshes.clear();unitMeshes.clear();
 state.units.forEach(u=>{const kind=u.domain==="air"?"air-unit":u.domain==="naval"?"naval-unit":u.domain==="support"||u.domain==="recon"?"support-unit":"unit";const color=u.domain==="air"?0x83c9ff:u.domain==="naval"?0x72b9e9:u.domain==="support"||u.domain==="recon"?0xe7c878:0x5ce6c9;addPin("unit:"+u.id,u.lat,u.lon,color,.045,u.name,kind);unitMeshes.set(u.id,markerMeshes.get("unit:"+u.id))});
 state.buildings.forEach(b=>addPin("building:"+b.id,b.lat,b.lon,0xe9bd67,.055,b.name,"building"));
 (state.worldPlaces||[]).forEach(p=>addPin("world:"+p.id,p.lat,p.lon,p.color||0x6bd8e7,.045,p.name,"world-place"));
 if(state.target)addPin("target",state.target.lat,state.target.lon,0xff7777,.05,"الوجهة المحددة","target");
}
function onGlobeMove(e){const rect=renderer.domElement.getBoundingClientRect();mouse.x=((e.clientX-rect.left)/rect.width)*2-1;mouse.y=-((e.clientY-rect.top)/rect.height)*2+1;raycaster.setFromCamera(mouse,camera);const hits=raycaster.intersectObjects([...markerMeshes.values()]);const tip=$("hoverTip");if(hits.length){const d=hits[0].object.userData;tip.style.display="block";tip.style.left=(e.clientX-rect.left+12)+"px";tip.style.top=(e.clientY-rect.top+12)+"px";tip.textContent=d.label}else tip.style.display="none"}
function onGlobeClick(e){
 const rect=renderer.domElement.getBoundingClientRect();mouse.x=((e.clientX-rect.left)/rect.width)*2-1;mouse.y=-((e.clientY-rect.top)/rect.height)*2+1;raycaster.setFromCamera(mouse,camera);
 const objects=[...markerMeshes.values()];const markerHit=raycaster.intersectObjects(objects);
 if(markerHit.length){const d=markerHit[0].object.userData;if(d.kind==="world-place"){window.dispatchEvent(new CustomEvent("sovarion:place-selected",{detail:d}));return}if(["unit","air-unit","naval-unit","support-unit"].includes(d.kind)){state.selectedUnit=Number(d.id.split(":")[1]);setTab("military");toast("تم تحديد "+d.label);return}if(d.kind==="building"){toast(d.label+" · منشأة وطنية");return}}
 const hit=raycaster.intersectObject(earth);if(!hit.length)return;
 const p=hit[0].point.clone().normalize();const lat=90-Math.acos(THREE.MathUtils.clamp(p.y,-1,1))*180/Math.PI;const lon=((Math.atan2(p.z,-p.x)*180/Math.PI+540)%360)-180;
 const u=state.units.find(x=>x.id===state.selectedUnit);if(!u){toast("حدد وحدة أولاً من لوحة القوات.");return}
 state.target={lat,lon};u.target={lat,lon};u.status="في طريقها إلى الوجهة";log("تم إصدار أمر انتقال تجريبي للوحدة "+u.name+".");syncMarkers();toast("تم تحديد وجهة الحركة على الكرة الأرضية.");
}
function focusAlgeria(){if(!camera)return;const p=latLon(28,2.5,7.2);camera.position.copy(p);controls.target.set(0,0,0);controls.update()}
$("focusHome").addEventListener("click",focusAlgeria);
$("zoomIn").addEventListener("click",()=>{if(!camera||!controls)return;camera.position.multiplyScalar(.82);controls.update()});
$("zoomOut").addEventListener("click",()=>{if(!camera||!controls)return;camera.position.multiplyScalar(1.2);controls.update()});
$("resetView").addEventListener("click",()=>{if(!camera||!controls)return;camera.position.set(0,1.3,7.5);controls.target.set(0,0,0);controls.update()});
const resolutionSelect=$("resolutionMode"),qualitySelect=$("qualityMode"),adaptiveToggle=$("adaptiveMode");
if(resolutionSelect)resolutionSelect.value=gfx.resolution||"auto";
if(qualitySelect)qualitySelect.value=gfx.quality||"high";
if(adaptiveToggle)adaptiveToggle.checked=gfx.adaptive!==false;
function updateGraphicsSettings(){
 gfx.resolution=resolutionSelect?.value||"auto";gfx.quality=qualitySelect?.value||"high";gfx.adaptive=adaptiveToggle?.checked??true;
 adaptiveScale=1;saveGraphicsSettings();if(renderer)applyRenderResolution();toast("تم تطبيق إعدادات الرسومات.");
}
resolutionSelect?.addEventListener("change",updateGraphicsSettings);
qualitySelect?.addEventListener("change",updateGraphicsSettings);
adaptiveToggle?.addEventListener("change",updateGraphicsSettings);
function moveUnits(){state.units.forEach(u=>{if(!u.target)return;const a=latLon(u.lat,u.lon,1),b=latLon(u.target.lat,u.target.lon,1);const speed=u.domain==="air"?.34:u.domain==="naval"?.18:u.domain==="recon"?.28:.22;const next=a.lerp(b,speed).normalize();u.lat=90-Math.acos(THREE.MathUtils.clamp(next.y,-1,1))*180/Math.PI;u.lon=((Math.atan2(next.z,-next.x)*180/Math.PI+540)%360)-180;if(a.distanceTo(b)<.025){u.lat=u.target.lat;u.lon=u.target.lon;u.target=null;u.status="وصلت إلى الوجهة";log("وصلت الوحدة إلى الوجهة المحددة.")}});syncMarkers()}
function tickMovement(){let moving=state.units.some(u=>u.target);if(moving){moveUnits();save()}}

window.sovarionWorld={
 setPlaces:(places)=>{state.worldPlaces=places;syncMarkers();save();},
 selectCountry:(c)=>{state.country={name:c.name,flag:c.flag,capital:c.capital,sub:c.sub||("محاكاة استراتيجية · "+c.continent),area:c.area||"بيانات اللعبة"};$("countryName").textContent=c.name;$("countryFlag").textContent=c.flag;$("countrySub").textContent=state.country.sub;$("capital").textContent=c.capital;$("area").textContent=c.area||"—";log("تم اختيار الدولة: "+c.name+".");save();},
 focusPlace:(lat,lon)=>{if(!camera||!controls)return;const p=latLon(lat,lon,7.2);camera.position.copy(p);controls.target.set(0,0,0);controls.update();},
 event:(message)=>{log(message);save();},
 getState:()=>JSON.parse(JSON.stringify(state)),
 loadState:(snapshot)=>{if(!normaliseCampaignSnapshot(snapshot))return false;if(state.country){$("countryName").textContent=state.country.name||"الجزائر";$("countryFlag").textContent=state.country.flag||"🇩🇿";$("countrySub").textContent=state.country.sub||"";$("capital").textContent=state.country.capital||"—";$("area").textContent=state.country.area||"—";}render();syncMarkers();save();return true;},
 applyEffects:(delta)=>{Object.assign(state,delta);render();save();},
 save
};

try{init3D()}catch(error){console.error("SOVARION 3D initialization failed",error);const loading=$("loading");if(loading)loading.textContent="تعذر تشغيل العرض ثلاثي الأبعاد على هذا الجهاز. يمكنك تجربة متصفح حديث وتفعيل تسريع الرسوميات.";toast("تعذر تشغيل الكرة الأرضية ثلاثية الأبعاد.");}setInterval(tickMovement,1100);render();
window.addEventListener("beforeunload",()=>localStorage.setItem("sovarion-save-v1",JSON.stringify(state)));
