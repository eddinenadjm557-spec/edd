// SOVARION modern gameplay layer — functional single-player systems.
// All values are fictional simulation data. No real-world operational guidance.
(()=>{"use strict";
const $=id=>document.getElementById(id);
const KEY="sovarion-modern-v1";
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const load=()=>{try{return JSON.parse(localStorage.getItem(KEY)||"null")}catch{return null}};
const save=value=>{try{localStorage.setItem(KEY,JSON.stringify(value));return true}catch(error){console.warn("Modern simulation save failed",error);return false}};
const defaults={
  treasury:0,turn:0,legitimacy:68,industry:54,trade:48,infrastructure:51,
  intelligence:35,diplomacy:50,foodReserve:64,energyReserve:61,
  relations:{France:52,Spain:45,Italy:49,Turkey:43,Egypt:58,Morocco:34,Germany:50,China:47,UnitedStates:44},
  ai:{France:0,Spain:0,Italy:0,Turkey:0,Egypt:0,Morocco:0,Germany:0,China:0,UnitedStates:0},
  policies:[],activeCrisis:null,news:[],lastTick:Date.now()
};
const stored=load();
let s=stored&&typeof stored==="object"&&!Array.isArray(stored)?{...defaults,...stored,relations:{...defaults.relations,...(stored.relations&&typeof stored.relations==="object"?stored.relations:{})},ai:{...defaults.ai,...(stored.ai&&typeof stored.ai==="object"?stored.ai:{})},policies:Array.isArray(stored.policies)?stored.policies:[],news:Array.isArray(stored.news)?stored.news.slice(0,12):[]}:defaults;
s.turn=clamp(Number(s.turn)||0,0,1e9);["legitimacy","industry","trade","infrastructure","intelligence","diplomacy","foodReserve","energyReserve"].forEach(k=>s[k]=clamp(Number(s[k])||0,0,100));

function core(){return window.sovarionWorld?.getState?.()||null}
function mutate(delta,msg){
  if(window.sovarionWorld?.applyEffects) window.sovarionWorld.applyEffects(delta);
  if(msg) window.sovarionWorld?.event?.(msg);
}
function news(msg){s.news.unshift({t:Date.now(),m:msg});s.news=s.news.slice(0,12);save(s);window.sovarionWorld?.event?.(msg)}

function ensurePanel(){
  const host=$("tabContent"); if(!host)return;
  if($("modernSystems"))return;
  const box=document.createElement("div");box.id="modernSystems";
  box.innerHTML=`
  <div class="modern-head"><div><b>مركز الأنظمة المتقدمة</b><small>محاكاة مستمرة · قراراتك تغيّر المؤشرات</small></div><span id="simClock">—</span></div>
  <div class="modern-grid">
    <button data-ms="budget">💰 الميزانية</button>
    <button data-ms="policy">🏛️ سياسة وطنية</button>
    <button data-ms="trade">🚢 التجارة</button>
    <button data-ms="diplomacy">🤝 الدبلوماسية</button>
    <button data-ms="industry">🏭 الصناعة</button>
    <button data-ms="election">🗳️ الانتخابات</button>
  </div>
  <div class="modern-stats">
    <div><small>الشرعية</small><b id="msLeg">—</b></div>
    <div><small>الصناعة</small><b id="msInd">—</b></div>
    <div><small>التجارة</small><b id="msTrade">—</b></div>
    <div><small>البنية</small><b id="msInfra">—</b></div>
  </div>
  <div id="modernFeed" class="modern-feed"></div>`;
  host.prepend(box);
  box.addEventListener("click",e=>{
    const b=e.target.closest("[data-ms]");if(!b)return;
    action(b.dataset.ms);
  });
}
function render(){
  ensurePanel();
  const c=core()||{};
  const leg=$("msLeg"),ind=$("msInd"),tr=$("msTrade"),infra=$("msInfra"),clock=$("simClock");
  if(leg)leg.textContent=Math.round(s.legitimacy)+"%";
  if(ind)ind.textContent=Math.round(s.industry)+"%";
  if(tr)tr.textContent=Math.round(s.trade)+"%";
  if(infra)infra.textContent=Math.round(s.infrastructure)+"%";
  if(clock)clock.textContent="الدورة "+s.turn;
  const feed=$("modernFeed");
  if(feed)feed.innerHTML=s.news.slice(0,5).map(x=>`<div><time>${new Date(x.t).toLocaleTimeString("ar",{hour:"2-digit",minute:"2-digit"})}</time>${x.m}</div>`).join("")||"<div>لا توجد قرارات حديثة.</div>";
}
function action(type){
  const c=core()||{};
  if(type==="budget"){
    if((c.money||0)<120){news("فشلت خطة الاستثمار: الخزينة غير كافية.");return}
    mutate({money:(c.money||0)-120,stability:clamp((c.stability||0)+2,0,99),energy:clamp((c.energy||0)+2,0,100)},"تم تمويل برنامج استثمار عام بقيمة 120 M$.");
    s.infrastructure=clamp(s.infrastructure+4,0,100);s.industry=clamp(s.industry+2,0,100);news("استثمرت الحكومة في الخدمات والبنية التحتية.");
  }
  if(type==="policy"){
    if(s.policies.includes("digital")){news("السياسة الرقمية مفعّلة بالفعل.");return}
    s.policies.push("digital");s.industry=clamp(s.industry+5,0,100);s.infrastructure=clamp(s.infrastructure+3,0,100);
    mutate({science:(c.science||0)+3},"تم اعتماد برنامج الإدارة الرقمية.");
  }
  if(type==="trade"){
    if((c.money||0)<80){news("تعذر فتح مسار تجاري جديد بسبب ضعف السيولة.");return}
    mutate({money:(c.money||0)+155,food:clamp((c.food||0)+3,0,100),stability:clamp((c.stability||0)+1,0,99)},"تم توقيع اتفاق تجاري محاكي بقيمة 155 M$.");
    s.trade=clamp(s.trade+6,0,100);news("تحسنت حركة التجارة وارتفعت الإيرادات.");
  }
  if(type==="diplomacy"){
    const k=Object.keys(s.relations)[Math.floor(Math.random()*Object.keys(s.relations).length)];
    s.relations[k]=clamp((s.relations[k]||50)+7,0,100);s.diplomacy=clamp(s.diplomacy+3,0,100);
    news("نجحت قناة دبلوماسية مع "+k+" في خفض التوتر داخل المحاكاة.");
  }
  if(type==="industry"){
    if((c.money||0)<200){news("الاستثمار الصناعي يحتاج 200 M$.");return}
    mutate({money:(c.money||0)-200,science:(c.science||0)+2},"بدأ مشروع توسعة صناعية مدنية.");
    s.industry=clamp(s.industry+9,0,100);news("ارتفعت القدرة الصناعية بعد إطلاق مشروع إنتاج مدني.");
  }
  if(type==="election"){
    const score=clamp(Math.round((s.legitimacy+s.infrastructure+s.trade)/3),0,100);
    const delta=score>65?4:-5;s.legitimacy=clamp(s.legitimacy+delta,0,100);
    mutate({stability:clamp((c.stability||0)+Math.sign(delta)*2,10,99)},delta>0?"أظهرت الانتخابات المحاكية ثقة مؤسسية مرتفعة.":"أظهرت الانتخابات المحاكية ضغطاً سياسياً متزايداً.");
    news(delta>0?"تحسن الدعم الشعبي بعد دورة انتخابية مستقرة.":"ظهرت مطالب سياسية جديدة بعد دورة انتخابية صعبة.");
  }
  save(s);render();
}
function aiTick(){
  const names=Object.keys(s.relations);
  names.forEach(n=>{
    const r=s.relations[n]||50;
    const swing=Math.random()<.5?-1:1;
    s.ai[n]=(s.ai[n]||0)+swing;
    s.relations[n]=clamp(r+swing,0,100);
  });
  const c=core()||{};
  const pressure=(s.industry<35?1:0)+(s.trade<30?1:0)+(s.infrastructure<30?1:0);
  if(pressure){
    s.legitimacy=clamp(s.legitimacy-1,0,100);
    if(c.stability!==undefined)mutate({stability:clamp(c.stability-1,10,99)});
  }
  if(Math.random()<.18){
    const choices=[
      "مؤشر التجارة العالمية في اللعبة دخل مرحلة تقلب.",
      "تقرير محاكي: تحسن الإنتاج الصناعي في عدة دول.",
      "أزمة مياه محلية رفعت الضغط على الخدمات.",
      "برنامج بحثي دولي فتح فرص تعاون جديدة.",
      "تراجع الطلب الخارجي أثّر في بعض الاقتصادات."
    ];
    news(choices[Math.floor(Math.random()*choices.length)]);
  }
}
function monthly(){
  s.turn++;
  const c=core()||{};
  s.treasury=c.money||0;
  s.industry=clamp(s.industry+(c.buildings?.length||0)*.3-0.5,0,100);
  s.trade=clamp(s.trade+(c.buildings?.some?.(b=>b.type==="port")?1.5:0)-0.4,0,100);
  s.infrastructure=clamp(s.infrastructure+(c.missions?.length||0)*.5-0.2,0,100);
  aiTick();
  save(s);render();
}
window.sovarionModern={getState:()=>JSON.parse(JSON.stringify(s)),loadState:(snapshot)=>{if(!snapshot||typeof snapshot!=="object")return false;s={...s,...snapshot,relations:{...s.relations,...(snapshot.relations||{})},ai:{...s.ai,...(snapshot.ai||{})}};save(s);render();return true;},monthly,action,save:()=>save(s)};
document.addEventListener("DOMContentLoaded",()=>{ensurePanel();render()});
setInterval(()=>{if(document.hidden)return;render()},3000);
window.addEventListener("sovarion:modern-month",monthly);
})();