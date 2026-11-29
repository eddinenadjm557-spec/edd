/* SOVARION Mega World Systems — campaign layer */
(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const host = $("tabContent"), title = $("tabTitle");
  if (!host || !title) return;
  const KEY = "sovarion-mega-world-v1";
  const defaults = {
    treasury: 0, legitimacy: 62, approval: 58, corruption: 24,
    inflation: 6.2, unemployment: 11.4, industry: 48, infrastructure: 52,
    diplomacy: 55, intelligence: 30, research: 18, foodSecurity: 70,
    ministries: [
      {name:"الداخلية", efficiency:68, budget:90, focus:"الخدمات المحلية"},
      {name:"الخارجية", efficiency:61, budget:75, focus:"العلاقات الدولية"},
      {name:"المالية", efficiency:72, budget:110, focus:"الميزانية والضرائب"},
      {name:"الصناعة", efficiency:54, budget:100, focus:"الإنتاج والتوظيف"},
      {name:"الصحة", efficiency:66, budget:95, focus:"المستشفيات والوقاية"},
      {name:"التعليم", efficiency:70, budget:85, focus:"المدارس والجامعات"},
      {name:"الطاقة", efficiency:63, budget:105, focus:"الكهرباء والموارد"},
      {name:"النقل", efficiency:57, budget:80, focus:"الطرق والموانئ"}
    ],
    treaties: [], projects: [], trade: [], headlines: [
      "افتتاح دورة حكومية جديدة مع مراجعة الأولويات الوطنية.",
      "الأسواق الدولية تراقب مؤشرات الاقتصاد والطاقة."
    ],
    worldTension: 34, turn: 0
  };
  let s;
  try { s = {...defaults, ...JSON.parse(localStorage.getItem(KEY) || "{}")}; }
  catch { s = {...defaults}; }
  s.ministries = Array.isArray(s.ministries) && s.ministries.length ? s.ministries : defaults.ministries;
  s.treaties = Array.isArray(s.treaties) ? s.treaties : [];
  s.projects = Array.isArray(s.projects) ? s.projects : [];
  s.trade = Array.isArray(s.trade) ? s.trade : [];
  s.headlines = Array.isArray(s.headlines) ? s.headlines : defaults.headlines;
  const esc = v => String(v).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const clamp = (v,a=0,b=100) => Math.max(a,Math.min(b,Number(v)||0));
  const save = () => { try { localStorage.setItem(KEY,JSON.stringify(s)); } catch(e) { console.warn("Mega systems save failed",e); } };
  const toast = msg => { const t=$("toast"); if(t){t.textContent=msg;t.classList.add("show");setTimeout(()=>t.classList.remove("show"),2200);} };
  const note = msg => { s.headlines.unshift(msg); s.headlines=s.headlines.slice(0,12); save(); };
  const money = () => window.sovarionEconomy?.getMoney?.() ?? 0;
  const spend = n => window.sovarionEconomy?.spend?.(n) ?? false;
  const bar = n => '<div class="metric"><i style="width:'+clamp(n)+'%"></i></div>';
  const card = (heading,body,foot="") => '<div class="card"><h3>'+heading+'</h3>'+body+foot+'</div>';
  const nav = [
    ["state","🏛","الحكومة"],["economy","📈","الاقتصاد"],["diplomacy","🌐","الدبلوماسية"],
    ["world","📰","العالم والأزمات"],["projects","🏗","المشاريع"]
  ];
  const style = document.createElement("style");
  style.textContent = `
  .mega-nav{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;margin:12px 0}
  .mega-nav button{border:1px solid #284557;background:#0b1c29;color:#dceaf2;border-radius:9px;padding:9px 6px;font:inherit;cursor:pointer;text-align:right}
  .mega-nav button.active{border-color:#49c6b2;background:#123a40}
  .mega-kpis{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
  .mega-kpi{padding:10px;background:#0a1a26;border:1px solid #1c3545;border-radius:9px}
  .mega-kpi small{display:block;color:#91a9b8;font-size:11px}.mega-kpi b{font-size:19px}
  .mega-row{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:9px 0;border-bottom:1px solid #203443}
  .mega-row small{display:block;color:#9bb0bd}.mega-action{border:1px solid #3c8e8b;background:#123d40;color:#e6fffa;border-radius:8px;padding:7px 10px;cursor:pointer;font:inherit}
  .mega-action:disabled{opacity:.45;cursor:not-allowed}.mega-tag{font-size:11px;color:#9fc9c5}
  .mega-list{display:grid;gap:8px}.mega-headline{padding:10px;border-right:3px solid #45b6a5;background:#0b1a26;border-radius:6px;font-size:13px}
  `;
  document.head.appendChild(style);
  const navHost = document.createElement("div");
  navHost.className = "mega-nav";
  navHost.innerHTML = nav.map(([id,ico,label])=>'<button type="button" data-mega="'+id+'">'+ico+' '+label+'</button>').join("");
  const panel = document.querySelector(".left-panel .disclaimer");
  if(panel) panel.parentNode.insertBefore(navHost,panel);
  let active = "state";
  const setActive = id => { active=id; navHost.querySelectorAll("button").forEach(b=>b.classList.toggle("active",b.dataset.mega===id)); render(); };
  navHost.addEventListener("click",e=>{const b=e.target.closest("[data-mega]");if(b)setActive(b.dataset.mega);});
  function render(){
    navHost.querySelectorAll("button").forEach(b=>b.classList.toggle("active",b.dataset.mega===active));
    const views = {
      state: () => {
        title.textContent="الحكومة وإدارة الدولة";
        host.innerHTML = card("مؤشرات الحكم",'<div class="mega-kpis">'+[
          ["شرعية الحكومة",s.legitimacy+"%"],["رضا المواطنين",s.approval+"%"],["الفساد الإداري",s.corruption+"%"],["كفاءة البنية",s.infrastructure+"%"]
        ].map(([a,b])=>'<div class="mega-kpi"><small>'+a+'</small><b>'+b+'</b></div>').join("")+'</div>')+
        card("مجلس الوزراء","<p>وازن بين كفاءة الوزارات والميزانية. الإصلاحات تكلف أموالاً لكنها تحسن الأداء تدريجياً.</p>"+
        s.ministries.map((m,i)=>'<div class="mega-row"><div><b>'+esc(m.name)+'</b><small>'+esc(m.focus)+' · كفاءة '+m.efficiency+'%</small>'+bar(m.efficiency)+'</div><button class="mega-action" data-ministry="'+i+'">إصلاح · 85 M$</button></div>').join(""))+
        card("قرارات وطنية",'<div class="mega-list"><button class="mega-action" data-policy="anti">حملة نزاهة ومكافحة فساد · 160 M$</button><button class="mega-action" data-policy="jobs">برنامج تشغيل الشباب · 190 M$</button><button class="mega-action" data-policy="health">خطة رعاية صحية · 140 M$</button></div>');
      },
      economy: () => {
        title.textContent="الاقتصاد والأسواق";
        host.innerHTML=card("لوحة الاقتصاد",'<div class="mega-kpis">'+[
          ["التضخم",s.inflation.toFixed(1)+"%"],["البطالة",s.unemployment.toFixed(1)+"%"],["الصناعة",s.industry+"%"],["الأمن الغذائي",s.foodSecurity+"%"]
        ].map(([a,b])=>'<div class="mega-kpi"><small>'+a+'</small><b>'+b+'</b></div>').join("")+'</div>')+
        card("خيارات اقتصادية",'<p>قرارات استراتيجية ذات آثار تدريجية على الاقتصاد والميزانية.</p><div class="mega-list"><button class="mega-action" data-economy="industry">حوافز المصانع المحلية · 210 M$</button><button class="mega-action" data-economy="agri">دعم الزراعة والمياه · 170 M$</button><button class="mega-action" data-economy="export">برنامج تنويع الصادرات · 230 M$</button><button class="mega-action" data-economy="tax">إصلاح ضريبي تدريجي · 90 M$</button></div>')+
        card("التجارة الخارجية",'<p>أنشئ اتفاقيات تجارية افتراضية مع شركاء دوليين. الاتفاقيات تمنح دخلاً دورياً داخل المحاكاة.</p>'+
        ["إسبانيا","إيطاليا","تركيا","تونس","موريتانيا","الصين"].map(c=>'<div class="mega-row"><b>'+c+'</b><button class="mega-action" data-trade="'+c+'">اتفاق تجاري · 120 M$</button></div>').join("")+
        '<p class="mega-tag">الاتفاقيات النشطة: '+s.trade.length+'</p>');
      },
      diplomacy: () => {
        title.textContent="الدبلوماسية والتحالفات";
        const partners=["تونس","موريتانيا","إيطاليا","إسبانيا","تركيا","مصر","السنغال","الصين"];
        host.innerHTML=card("العلاقات الدولية",'<div class="mega-kpis"><div class="mega-kpi"><small>مؤشر العلاقات</small><b>'+s.diplomacy+'/100</b></div><div class="mega-kpi"><small>التوتر العالمي</small><b>'+s.worldTension+'/100</b></div></div><p>ابنِ علاقات واتفاقيات في عالم اللعبة. هذه دول وشخصيات محاكاة وليست قنوات اتصال حكومية حقيقية.</p>')+
        card("مبادرات دبلوماسية",partners.map(c=>'<div class="mega-row"><div><b>'+c+'</b><small>شريك دبلوماسي محتمل</small></div><button class="mega-action" data-diplo="'+c+'">مبادرة · 75 M$</button></div>').join(""))+
        card("الاتفاقيات الحالية",s.treaties.length?s.treaties.map(t=>'<div class="mega-row"><b>'+esc(t.name)+'</b><span class="mega-tag">'+esc(t.type)+'</span></div>').join(""):'<p>لا توجد اتفاقيات بعد.</p>');
      },
      world: () => {
        title.textContent="الأخبار والأزمات العالمية";
        host.innerHTML=card("مركز متابعة العالم",'<div class="mega-kpis"><div class="mega-kpi"><small>التوتر الدولي</small><b>'+s.worldTension+'/100</b></div><div class="mega-kpi"><small>جاهزية الاستجابة</small><b>'+s.intelligence+'/100</b></div></div><p>تظهر أحداث المحاكاة وتتغير آثارها حسب قراراتك واستقرار الدولة.</p><button class="mega-action" data-world="summit">دعوة لقمة دولية · 100 M$</button> <button class="mega-action" data-world="relief">إرسال مساعدات إنسانية · 130 M$</button>')+
        card("نشرة الأخبار",'<div class="mega-list">'+s.headlines.map(h=>'<div class="mega-headline">'+esc(h)+'</div>').join("")+'</div>');
      },
      projects: () => {
        title.textContent="المشاريع الوطنية الكبرى";
        const options=[["شبكة قطارات عابرة للولايات",520,"البنية التحتية"],["مجمع صناعات دوائية",430,"الصناعة"],["محطة تحلية مياه كبرى",390,"المياه"],["مركز أبحاث وابتكار",350,"التكنولوجيا"],["ميناء تجاري حديث",610,"التجارة"],["برنامج سكن وتهيئة حضرية",470,"الإسكان"]];
        host.innerHTML=card("مشاريع استراتيجية",'<p>اختر مشروعاً وطنياً. يحتاج المشروع إلى عدة أشهر ليكتمل وتظهر آثاره في المؤشرات.</p>')+
        options.map(([n,c,k])=>'<div class="card"><div class="mega-row"><div><b>'+n+'</b><small>'+k+'</small></div><b>'+c+' M$</b></div><button class="mega-action" data-project="'+esc(n)+'" data-cost="'+c+'">إطلاق المشروع</button></div>').join("")+
        card("المشاريع قيد التنفيذ",s.projects.length?s.projects.map(p=>'<div class="mega-row"><div><b>'+esc(p.name)+'</b><small>'+esc(p.sector)+' · تقدم '+p.progress+'%</small>'+bar(p.progress)+'</div></div>').join(""):'<p>لا توجد مشاريع قيد التنفيذ.</p>');
      }
    };
    (views[active]||views.state)();
  }
  host.addEventListener("click",e=>{
    const b=e.target.closest("button"); if(!b)return;
    const idx=b.dataset.ministry;
    if(idx!==undefined){if(!spend(85))return;const m=s.ministries[Number(idx)];m.efficiency=clamp(m.efficiency+12);s.legitimacy=clamp(s.legitimacy+2);note("أُقرت خطة إصلاح في وزارة "+m.name+".");toast("بدأ إصلاح الوزارة.");render();return;}
    if(b.dataset.policy){const cost={anti:160,jobs:190,health:140}[b.dataset.policy];if(!spend(cost))return;
      if(b.dataset.policy==="anti"){s.corruption=clamp(s.corruption-9);s.legitimacy=clamp(s.legitimacy+4);}
      if(b.dataset.policy==="jobs"){s.unemployment=Math.max(2,s.unemployment-2.1);s.approval=clamp(s.approval+4);}
      if(b.dataset.policy==="health"){s.approval=clamp(s.approval+5);s.infrastructure=clamp(s.infrastructure+2);}
      note("أطلقت الحكومة برنامجاً وطنياً جديداً.");toast("تم اعتماد البرنامج.");render();return;}
    if(b.dataset.economy){const cost={industry:210,agri:170,export:230,tax:90}[b.dataset.economy];if(!spend(cost))return;
      if(b.dataset.economy==="industry")s.industry=clamp(s.industry+8);
      if(b.dataset.economy==="agri")s.foodSecurity=clamp(s.foodSecurity+9);
      if(b.dataset.economy==="export")s.diplomacy=clamp(s.diplomacy+3);
      if(b.dataset.economy==="tax")s.inflation=Math.max(1,s.inflation-.7);
      note("دخل إصلاح اقتصادي جديد حيز التنفيذ.");render();return;}
    if(b.dataset.trade){if(!spend(120))return;s.trade.push(b.dataset.trade);s.diplomacy=clamp(s.diplomacy+3);note("تم توقيع اتفاق تجاري افتراضي مع "+b.dataset.trade+".");render();return;}
    if(b.dataset.diplo){if(!spend(75))return;s.treaties.push({name:"اتفاق تعاون مع "+b.dataset.diplo,type:"تعاون ثنائي"});s.diplomacy=clamp(s.diplomacy+5);s.worldTension=clamp(s.worldTension-1);note("أُبرمت مبادرة تعاون دبلوماسي مع "+b.dataset.diplo+".");render();return;}
    if(b.dataset.world){if(!spend(b.dataset.world==="summit"?100:130))return;
      if(b.dataset.world==="summit"){s.diplomacy=clamp(s.diplomacy+7);s.worldTension=clamp(s.worldTension-5);note("اختتمت قمة دولية افتراضية بخطوات لخفض التوتر.");}
      else{s.legitimacy=clamp(s.legitimacy+3);s.approval=clamp(s.approval+4);note("وصلت مساعدات إنسانية ضمن استجابة دولية افتراضية.");}
      render();return;}
    if(b.dataset.project){if(!spend(Number(b.dataset.cost)))return;s.projects.push({name:b.dataset.project,sector:b.parentElement.querySelector("small")?.textContent||"وطني",progress:0});note("بدأ تنفيذ مشروع "+b.dataset.project+".");render();return;}
  });
  window.addEventListener("sovarion:month",()=>{
    s.turn++;
    s.projects.forEach(p=>p.progress=clamp(p.progress+18));
    const done=s.projects.filter(p=>p.progress>=100);
    done.forEach(p=>{s.infrastructure=clamp(s.infrastructure+5);s.industry=clamp(s.industry+3);note("اكتمل المشروع الوطني: "+p.name+".");});
    s.projects=s.projects.filter(p=>p.progress<100);
    s.ministries.forEach(m=>{m.efficiency=clamp(m.efficiency+(Math.random()>.5?1:0));});
    s.corruption=clamp(s.corruption+(Math.random()>.82?1:0));
    s.approval=clamp(s.approval+(s.legitimacy>60?1:-1));
    s.worldTension=clamp(s.worldTension+(Math.random()>.72?2:-1));
    s.inflation=Math.max(1,Math.min(30,s.inflation+(Math.random()-.52)*.35));
    const events=[
      "تقرير اقتصادي: تفاوت أداء القطاعات بين المناطق.",
      "مؤتمر إقليمي يناقش أمن الغذاء والطاقة.",
      "موجة استثمار افتراضية تفتح فرصاً للصناعة المحلية.",
      "تحديات مناخية تضغط على إدارة المياه والزراعة.",
      "مبادرة علمية دولية تعرض شراكات بحثية جديدة.",
      "تقلبات الأسواق ترفع أهمية تنويع مصادر الدخل.",
      "مطالب اجتماعية تدعو لتحسين الخدمات وفرص العمل."
    ];
    if(Math.random()<.72)note(events[Math.floor(Math.random()*events.length)]);
    save(); if(active!=="state"||host.dataset.megaOpen==="1")render();
  });
  save();
  render();
  window.sovarionMega={getState:()=>JSON.parse(JSON.stringify(s)),open:setActive};
})();