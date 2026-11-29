(() => {
  "use strict";
  const api=window.SOVARION_API;
  if(!api)return;
  const $=id=>document.getElementById(id);
  let filter="all", query="", activeLocation=null;
  function ensurePanel(){
    if($("national-atlas"))return;
    const countryPanel=document.querySelector(".country-panel");
    if(!countryPanel)return;
    const panel=document.createElement("section");
    panel.className="panel national-atlas";panel.id="national-atlas";panel.dataset.systemPanel="world";
    panel.innerHTML='<div class="panel-heading"><span>NATIONAL ATLAS</span><span class="eyebrow">MAP LEVELS</span></div>'+
      '<div class="atlas-breadcrumb"><button id="atlas-world">WORLD</button><span>›</span><b id="atlas-country">COUNTRY</b><span>›</span><em id="atlas-place">LOCATIONS</em></div>'+
      '<div class="atlas-levels"><button class="active" data-atlas-filter="all">ALL</button><button data-atlas-filter="city">CITIES</button><button data-atlas-filter="port">PORTS</button><button data-atlas-filter="airport">AIRPORTS</button></div>'+
      '<input id="atlas-search" class="atlas-search" type="search" placeholder="Search locations in selected country…" autocomplete="off">'+
      '<div class="atlas-list" id="atlas-list"></div>'+
      '<p class="muted-note">City, port and airport markers are curated approximate reference points. Official province and municipal boundary data has not yet been connected, so this atlas does not claim to display administrative borders.</p>';
    countryPanel.insertAdjacentElement("afterend",panel);
    panel.querySelectorAll("[data-atlas-filter]").forEach(btn=>btn.addEventListener("click",()=>{
      filter=btn.dataset.atlasFilter;
      panel.querySelectorAll("[data-atlas-filter]").forEach(b=>b.classList.toggle("active",b===btn));
      render();
    }));
    $("atlas-search").addEventListener("input",e=>{query=e.target.value.toLowerCase();render()});
    $("atlas-world").addEventListener("click",()=>{
      activeLocation=null;$("atlas-place").textContent="LOCATIONS";
      api.focusLocation(20,10,2.35);
      $("map-coordinates").innerHTML="WORLD VIEW <span>·</span> GLOBAL";
    });
  }
  function selectedCountry(){
    const s=api.getState();return s.selected?api.countryName(s.selected):"Algeria";
  }
  function typeLabel(type){return type==="city"?"CITY":type==="port"?"SEAPORT":"AIRPORT"}
  function render(){
    if(!$("atlas-list"))return;
    const country=selectedCountry();$("atlas-country").textContent=country.toUpperCase();
    const locations=api.getLocations().filter(x=>x.country===country)
      .filter(x=>filter==="all"||x.type===filter)
      .filter(x=>!query||x.name.toLowerCase().includes(query));
    $("atlas-list").innerHTML="";
    if(!locations.length){
      const empty=document.createElement("div");empty.className="atlas-empty";
      empty.textContent=query?"No matching locations.":"No curated location markers for this country yet.";
      $("atlas-list").appendChild(empty);return;
    }
    locations.forEach(item=>{
      const btn=document.createElement("button");
      btn.className="atlas-location"+(activeLocation===item.name?" active":"");
      const marker=document.createElement("i");marker.className="atlas-marker "+item.type;
      const text=document.createElement("span");text.className="atlas-location-text";
      const name=document.createElement("b");name.textContent=item.name;
      const meta=document.createElement("small");meta.textContent=country+" · "+typeLabel(item.type);
      text.append(name,meta);const arrow=document.createElement("em");arrow.textContent="↗";
      btn.append(marker,text,arrow);
      btn.addEventListener("click",()=>{
        activeLocation=item.name;$("atlas-place").textContent=item.name.toUpperCase();
        api.focusLocation(item.lat,item.lng,item.type==="city"?.22:.12);
        $("map-coordinates").innerHTML=item.name.toUpperCase()+" <span>·</span> "+typeLabel(item.type);
        render();
      });
      $("atlas-list").appendChild(btn);
    });
  }
  ensurePanel();render();
  window.addEventListener("sovarion:selected",render);
  window.addEventListener("sovarion:refresh",render);
  window.SOVARION_ATLAS={refresh:render};
})();