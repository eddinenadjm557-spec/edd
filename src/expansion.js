// SOVARION expansion pack: government, diplomacy, trade and Algerian provinces.
// All values and counterparties are fictional gameplay data, not live geopolitical intelligence.
(()=>{
"use strict";
const $=id=>document.getElementById(id);
const KEY="sovarion-expansion-v1";
const initial={
 stability:68, legitimacy:61, treasury:0, policy:"التنمية المتوازنة",
 cabinet:[
  {name:"وزارة المالية",level:1,focus:"الميزانية والضرائب"},
  {name:"وزارة الطاقة",level:1,focus:"الكهرباء والطاقة المتجددة"},
  {name:"وزارة الصحة",level:1,focus:"المستشفيات والخدمات"},
  {name:"وزارة التعليم",level:1,focus:"المدارس والجامعات"},
  {name:"وزارة النقل",level:1,focus:"الطرق والسكك والموانئ"}
 ],
 nations:[
  {id:"auria",name:"اتحاد أوريا",flag:"🏳️",relation:12,trade:false,alliance:false,stance:"محايد"},
  {id:"velkar",name:"جمهورية فيلكار",flag:"🟦",relation:34,trade:false,alliance:false,stance:"ودي"},
  {id:"norvia",name:"مملكة نورفيا",flag:"🟩",relation:-18,trade:false,alliance:false,stance:"متوتر"},
  {id:"sahra",name:"اتحاد الساحل",flag:"🟨",relation:48,trade:false,alliance:false,stance:"شريك"},
  {id:"tavros",name:"دولة تافروس",flag:"🟥",relation:4,trade:false,alliance:false,stance:"محايد"},
  {id:"meridia",name:"جمهورية ميريديا",flag:"🟪",relation:25,trade:false,alliance:false,stance:"ودي"}
 ],
 provinces:[
 "أدرار","الشلف","الأغواط","أم البواقي","باتنة","بجاية","بسكرة","بشار","البليدة","البويرة","تمنراست","تبسة","تلمسان","تيارت","تيزي وزو","الجزائر","الجلفة","جيجل","سطيف","سعيدة","سكيكدة","سيدي بلعباس","عنابة","قالمة","قسنطينة","المدية","مستغانم","المسيلة","معسكر","ورقلة","وهران","البيض","إليزي","برج بوعريريج","بومرداس","الطارف","تندوف","تيسمسيلت","الوادي","خنشلة","سوق أهراس","تيبازة","ميلة","عين الدفلى","النعامة","عين تموشنت","غرداية","غليزان","تيميمون","برج باجي مختار","أولاد جلال","بني عباس","عين صالح","عين قزام","تقرت","جانت","المغير","المنيعة"
 ],
 provinceProjects:{}, month:1,year:2026,tradeIncome:0,policyCost:0,events:["تم تشكيل مجلس الحكومة وفتح قنوات الاتصال الدبلوماسي."]
};
let s;
try{s={...initial,...JSON.parse(localStorage.getItem(KEY)||"{}")};s.cabinet=s.cabinet||initial.cabinet;s.nations=s.nations||initial.nations;s.provinces=initial.provinces;s.provinceProjects=s.provinceProjects||{};s.events=s.events||initial.events}catch(e){s=initial}
const money=n=>Math.round(n).toLocaleString("en-US")+" M$";
const save=()=>localStorage.setItem(KEY,JSON.stringify(s));
const note=t=>{s.events.unshift(t);s.events=s.events.slice(0,8);save()};
const panel=$("tabContent");
const title=$("tabTitle");
const nav=$(".left-panel .disclaimer");
const navHost=document.createElement("div");
navHost.innerHTML='<div class="section-title">الحكم والعلاقات الدولية</div><button class="nav-item" data-extra-tab="government">♙ الحكومة والوزارات</button><button class="nav-item" data-extra-tab="diplomacy">◎ الدبلوماسية والتحالفات</button><button class="nav-item" data-extra-tab="trade">⇄ التجارة والاتفاقيات</button><button class="nav-item" data-extra-tab="provinces">⌖ الولايات الجزائرية</button>';
nav.parentNode.insertBefore(navHost,nav);
let active="";
function shell(t,html){active=t;title.textContent=t;panel.innerHTML=html;document.querySelectorAll("[data-tab]").forEach(x=>x.classList.remove("active"));document.querySelectorAll("[data-extra-tab]").forEach(x=>x.classList.toggle("active",x.dataset.extraTab===t));}
function government(){
 shell("الحكومة والوزارات",'<div class="card"><h3>مجلس الوزراء</h3><p>طوّر المؤسسات المدنية لرفع الاستقرار والشرعية وتحسين الخدمات. كل ترقية لها كلفة افتراضية داخل اللعبة.</p><div class="card-row"><span class="muted">الاستقرار الحكومي</span><b>'+s.stability+'%</b></div><div class="metric"><i style="width:'+s.stability+'%"></i></div><div class="card-row"><span class="muted">الشرعية الشعبية</span><b>'+s.legitimacy+'%</b></div><div class="metric"><i style="width:'+s.legitimacy+'%"></i></div></div><div class="card"><h3>التوجه الوطني</h3><p>اختر برنامجاً سياسياً يوجّه أولويات الدولة.</p><select id="policyChoice" class="field-select"><option>التنمية المتوازنة</option><option>التصنيع والبنية التحتية</option><option>الصحة والتعليم</option><option>التحول الرقمي والابتكار</option><option>الأمن الغذائي والمائي</option></select><button class="action" id="applyPolicy">اعتماد البرنامج · 90 M$</button></div>'+s.cabinet.map((m,i)=>'<div class="unit"><div><b>'+m.name+'</b><small>'+m.focus+' · المستوى '+m.level+'</small></div><button class="action" data-ministry="'+i+'">ترقية · '+(180*m.level)+' M$</button></div>').join(""));
 const sel=$("policyChoice");if(sel)sel.value=s.policy;
}
function diplomacy(){
 shell("الدبلوماسية والتحالفات",'<div class="card"><h3>وزارة الخارجية</h3><p>ابنِ العلاقات، افتح سفارات، تفاوض على اتفاقيات، واطلب شراكات. الدول المعروضة خيالية ومخصصة للمحاكاة.</p><div class="card-row"><span class="muted">اتفاقيات نشطة</span><b>'+s.nations.filter(n=>n.trade).length+'</b></div><div class="card-row"><span class="muted">شراكات استراتيجية</span><b>'+s.nations.filter(n=>n.alliance).length+'</b></div></div>'+s.nations.map(n=>'<div class="card"><div class="card-row"><h3>'+n.flag+' '+n.name+'</h3><b>'+n.relation+'/100</b></div><p>الموقف: '+n.stance+' · '+(n.relation>=40?"علاقة قوية":n.relation>=15?"علاقة إيجابية":n.relation<0?"توتر دبلوماسي":"علاقة حذرة")+'</p><div class="metric"><i style="width:'+Math.max(0,n.relation)+'%"></i></div><div class="card-row" style="margin-top:9px"><button class="secondary" data-diplomacy="talk" data-id="'+n.id+'">محادثات · 35 M$</button><button class="secondary" data-diplomacy="trade" data-id="'+n.id+'">'+(n.trade?"إلغاء التجارة":"اتفاق تجاري")+'</button><button class="action" data-diplomacy="alliance" data-id="'+n.id+'">'+(n.alliance?"إنهاء التحالف":"اقتراح تحالف")+'</button></div></div>').join(""));
}
function trade(){
 shell("التجارة والاتفاقيات",'<div class="card"><h3>مركز التجارة الدولية</h3><p>الاتفاقيات التجارية تمنح دخلاً شهرياً افتراضياً، لكنها تتطلب علاقات دبلوماسية مستقرة.</p><div class="card-row"><span class="muted">دخل التجارة المتوقع</span><b>+'+money(s.tradeIncome)+'/شهر</b></div></div>'+s.nations.map(n=>'<div class="unit"><div><b>'+n.flag+' '+n.name+'</b><small>'+(n.trade?"اتفاقية تجارية مفعّلة · دخل 35 M$/شهر":"لا توجد اتفاقية تجارية")+'</small></div><button data-diplomacy="trade" data-id="'+n.id+'">'+(n.trade?"إلغاء":"تفاوض")+'</button></div>').join("")+'<div class="card"><h3>قاعدة التجارة</h3><p>كل اتفاقية نشطة تضيف 35 مليوناً افتراضياً إلى دخل الشهر القادم. تحسين العلاقات يفتح فرصاً أفضل.</p></div>');
}
function provinces(){
 shell("الولايات الجزائرية",'<div class="card"><h3>الإدارة الإقليمية · 58 ولاية</h3><p>اختر ولاية لعرض لوحة تنمية محلية. هذه قائمة إدارية داخل اللعبة؛ ربطها بحدود جغرافية دقيقة على الكرة الأرضية سيكون مرحلة لاحقة.</p><input id="provinceSearch" placeholder="ابحث عن ولاية..." class="province-search"><div class="card-row"><span class="muted">عدد الولايات</span><b>'+s.provinces.length+'</b></div></div><div id="provinceList">'+s.provinces.map((p,i)=>provinceRow(p,i)).join("")+'</div>');
}
function provinceRow(p,i){const level=s.provinceProjects[p]||0;return '<div class="unit province-row" data-province-name="'+p+'"><div><b>'+String(i+1).padStart(2,"0")+' · '+p+'</b><small>مؤشر التنمية '+(48+level*8)+'% · مشاريع '+level+'</small></div><button data-province="'+i+'">تطوير · 75 M$</button></div>'}
function render(t){if(t==="government")government();if(t==="diplomacy")diplomacy();if(t==="trade")trade();if(t==="provinces")provinces()}
document.addEventListener("click",e=>{
 const tab=e.target.closest("[data-extra-tab]");if(tab){render(tab.dataset.extraTab);return}
 const b=e.target.closest("button");if(!b)return;
 if(b.id==="applyPolicy"){const value=$("policyChoice").value;if(!window.confirm("اعتماد برنامج "+value+" مقابل 90 M$؟"))return;note("اعتمدت الحكومة برنامج "+value+".");s.policy=value;s.legitimacy=Math.min(100,s.legitimacy+3);save();government();return}
 if(b.dataset.ministry!==undefined){const m=s.cabinet[Number(b.dataset.ministry)],cost=180*m.level;if(!spend(cost))return;m.level++;s.stability=Math.min(100,s.stability+2);note("تمت ترقية "+m.name+" إلى المستوى "+m.level+".");government();return}
 if(b.dataset.diplomacy){const n=s.nations.find(x=>x.id===b.dataset.id);if(!n)return;const act=b.dataset.diplomacy;
  if(act==="talk"){if(!spend(35))return;n.relation=Math.min(100,n.relation+12);n.stance=n.relation>=40?"شريك": "ودي";note("انتهت جولة محادثات ناجحة مع "+n.name+".")}
  if(act==="trade"){if(n.trade){n.trade=false;s.tradeIncome=Math.max(0,s.tradeIncome-35);note("تم تعليق الاتفاق التجاري مع "+n.name+".")}else if(n.relation<0){toast("حسّن العلاقات قبل توقيع الاتفاق.");return}else{if(!spend(70))return;n.trade=true;s.tradeIncome+=35;n.relation=Math.min(100,n.relation+5);note("دخل اتفاق تجاري مع "+n.name+" حيز التنفيذ.")}}
  if(act==="alliance"){if(n.alliance){n.alliance=false;note("انتهى التحالف مع "+n.name+".")}else if(n.relation<35){toast("تحتاج إلى علاقة دبلوماسية لا تقل عن 35.");return}else{n.alliance=true;n.relation=Math.min(100,n.relation+8);note("تم توقيع اتفاق شراكة استراتيجية مع "+n.name+".")}}
  save();render(active);return;
 }
 if(b.dataset.province!==undefined){const p=s.provinces[Number(b.dataset.province)];if(!spend(75))return;s.provinceProjects[p]=(s.provinceProjects[p]||0)+1;s.stability=Math.min(100,s.stability+1);note("بدأ مشروع تنمية محلية في ولاية "+p+".");provinces();return}
});
document.addEventListener("input",e=>{if(e.target.id==="provinceSearch"){const q=e.target.value.trim();document.querySelectorAll(".province-row").forEach(r=>r.style.display=r.dataset.provinceName.includes(q)?"flex":"none") }});
function spend(n){if(window.sovarionEconomy)return window.sovarionEconomy.spend(n);toast("نظام الاقتصاد الأساسي غير جاهز.");return false}
window.addEventListener("sovarion:month",()=>{const core=window.sovarionWorld?.getState?.();if(core){s.month=core.month;s.year=core.year;}s.legitimacy=Math.min(100,s.legitimacy+(s.policy==="الصحة والتعليم"?1:0));s.stability=Math.max(10,Math.min(100,s.stability+(s.policy==="التنمية المتوازنة"?1:0)));if(s.tradeIncome&&window.sovarionEconomy){window.sovarionEconomy.add(s.tradeIncome);note("حققت الاتفاقيات التجارية دخلاً إضافياً قدره "+money(s.tradeIncome)+".");}note("تقرير الحكومة: "+s.policy+" · الاستقرار "+s.stability+"% · الشرعية "+s.legitimacy+"%.");save();if(active)render(active)});
window.sovarionExpansion={getState:()=>JSON.parse(JSON.stringify(s)),loadState:(snapshot)=>{if(!snapshot||typeof snapshot!=="object")return false;s={...initial,...snapshot};s.cabinet=Array.isArray(snapshot.cabinet)?snapshot.cabinet:initial.cabinet;s.nations=Array.isArray(snapshot.nations)?snapshot.nations:initial.nations;s.provinces=initial.provinces;s.provinceProjects=snapshot.provinceProjects||{};save();if(active)render(active);return true;}};
window.addEventListener("beforeunload",save);
function toast(msg){const el=$("toast");if(el){el.textContent=msg;el.classList.add("show");setTimeout(()=>el.classList.remove("show"),2200)}}
})();