"use strict";
let executing=false;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const txt=v=>(v||"").replace(/\s+/g," ").trim();
const low=v=>txt(v).toLowerCase();
const disabled=e=>e.disabled===true||e.hasAttribute("disabled")||e.getAttribute("aria-disabled")==="true"||e.classList.contains("disabled")||getComputedStyle(e).pointerEvents==="none";
const visible=e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return r.width>0&&r.height>0&&s.display!=="none"&&s.visibility!=="hidden"};
async function getState(){return(await chrome.storage.local.get("runnerState")).runnerState||{running:false,page:1,renewed:0,skipped:0,errors:0,processed:[],log:[]}}
async function put(p){const c=await getState(),n={...c,...p,updatedAt:Date.now()};await chrome.storage.local.set({runnerState:n});return n}
async function log(m,p={}){const c=await getState();return put({...p,log:[...(c.log||[]),`[${new Date().toLocaleTimeString("de-DE")}] ${m}`].slice(-500)})}
function page(){const e=document.querySelector("[aria-current='page']"),n=parseInt(txt(e?.textContent),10);if(Number.isFinite(n))return n;for(const k of["page","seite"]){const q=parseInt(new URL(location.href).searchParams.get(k),10);if(Number.isFinite(q))return q}return 1}
function allRenewButtons(){return[...document.querySelectorAll("button,a")].filter(e=>{const t=low(e.textContent);return visible(e)&&(t==="verlängern"||t==="anzeige verlängern")})}
function renewables(){return allRenewButtons().filter(e=>!disabled(e)).map((button,i)=>({button,id:`page-${page()}-item-${i+1}`,title:"Anzeige",end:"Ablauf unbekannt"}))}
async function wait(f,timeout=15000){const end=Date.now()+timeout;while(Date.now()<end){const v=f();if(v)return v;await sleep(250)}return null}
function dialog(){return[...document.querySelectorAll("[role='dialog'],dialog,[aria-modal='true']")].find(visible)||null}
async function closeUpsell(){await sleep(500);const root=dialog();if(!root)return true;if(!low(root.textContent).includes("hochschieben"))return false;const controls=[...root.querySelectorAll("button,[role='button'],a")].filter(visible),x=controls.find(e=>{const a=low(e.getAttribute("aria-label")),t=low(e.textContent);return t==="schließen"||t==="nein danke"||a.includes("schließen")||a.includes("close")})||controls.find(e=>!txt(e.textContent)&&e.querySelector("svg"));if(x)x.click();else document.dispatchEvent(new KeyboardEvent("keydown",{key:"Escape",bubbles:true}));return!!await wait(()=>!document.body.contains(root)||!visible(root),4000)}
async function renewOne(item){item.button.scrollIntoView({block:"center"});item.button.click();const choice=await wait(()=>{const r=dialog()||document;return[...r.querySelectorAll("label")].find(e=>low(e.textContent).startsWith("nur verlängern"))});if(!choice)return{ok:false,reason:"'Nur verlängern' nicht gefunden."};const radio=choice.querySelector("input[type=radio]");(radio||choice).click();if(radio)radio.dispatchEvent(new Event("change",{bubbles:true}));const confirm=await wait(()=>{const r=dialog()||document;return[...r.querySelectorAll("button")].find(e=>low(e.textContent)==="anzeige verlängern"&&!disabled(e)&&visible(e))});if(!confirm)return{ok:false,reason:"Bestätigung blieb deaktiviert."};confirm.click();if(!await wait(()=>!document.body.contains(confirm)||!visible(confirm)))return{ok:false,reason:"Verlängerungsdialog schloss nicht."};if(!await closeUpsell())return{ok:false,reason:"Hochschieben-Hinweis schloss nicht."};await sleep(1000);return{ok:true}}
function pageSignature(){const cards=[...document.querySelectorAll("article,li,[class*=ad-listitem],[class*=card]")].filter(visible).slice(0,8).map(e=>txt(e.innerText).slice(0,180));return cards.join("|")||txt(document.body.innerText).slice(-2000)}
function safeHref(element){
  const href=element.getAttribute?.("href")||"";
  return !/m-meine-nutzer|folge-ich|follower/i.test(href);
}
function nextLink(){
  const controls=[...document.querySelectorAll("button,a,[role=button]")].filter(visible);
  const candidates=controls.filter(element=>{
    if(!safeHref(element))return false;
    const text=low(element.textContent),aria=low(element.getAttribute("aria-label")),title=low(element.getAttribute("title")),rel=low(element.getAttribute("rel"));
    return text==="nächste"||text==="weiter"||aria==="nächste"||aria.includes("nächste seite")||aria.includes("next page")||title.includes("nächste seite")||rel==="next";
  });
  return candidates.find(element=>!disabled(element))||null;
}
function paginationCandidates(){
  return [...document.querySelectorAll("button,a,[role=button]")].filter(visible).filter(element=>{
    const text=low(element.textContent),aria=low(element.getAttribute("aria-label"));
    return text.includes("nächste")||aria.includes("nächste");
  }).map(element=>{const r=element.getBoundingClientRect();return `${element.tagName}:${txt(element.textContent)||"(icon)"}, aria=${element.getAttribute("aria-label")||"-"}, disabled=${disabled(element)}, pos=${Math.round(r.left)},${Math.round(r.top)}`});
}
function previousButtonState(){
  return [...document.querySelectorAll("button,a,[role=button]")].filter(visible).find(element=>{
    const text=low(element.textContent),aria=low(element.getAttribute("aria-label")),title=low(element.getAttribute("title")),rel=low(element.getAttribute("rel"));
    return text==="vorherige"||text==="zurück"||aria==="vorherige"||aria.includes("vorherige seite")||aria.includes("previous")||title.includes("vorherige")||rel==="prev";
  })||null;
}
function nextButtonState(){
  return [...document.querySelectorAll("button,a,[role=button]")].filter(visible).find(element=>{
    const text=low(element.textContent),aria=low(element.getAttribute("aria-label"));
    return text==="nächste"||aria==="nächste"||aria.includes("nächste seite");
  })||null;
}
async function resetToFirstPage(){
  for(let step=0;step<100;step++){
    const previous=previousButtonState();
    if(!previous||disabled(previous))return{ok:true,alreadyFirst:step===0,steps:step};
    const before=pageSignature(),oldButtons=allRenewButtons();
    previous.scrollIntoView({block:"center"});
    previous.click();
    const changed=await wait(()=>pageSignature()!==before||oldButtons.some(button=>!document.body.contains(button)),12000);
    if(!changed)return{ok:false,reason:`Zurück-Navigation blieb nach Schritt ${step+1} unverändert.`};
    await sleep(500);
  }
  return{ok:false,reason:"Mehr als 100 Rückwärts-Schritte erkannt."};
}
async function pauseRandom(cfg){const seconds=Math.floor(Math.random()*(cfg.pauseMax-cfg.pauseMin+1))+cfg.pauseMin;await log(`Pause: ${seconds} Sekunden.`);for(let n=seconds;n>0;n--){if(!(await getState()).running)return false;await put({status:`Pause: noch ${n} Sekunde(n).`});await sleep(1000)}return true}
async function preview(mode="preview"){await wait(()=>allRenewButtons().length>0,12000);const items=renewables(),all=allRenewButtons();await log(`Vorschau Seite ${page()}: ${items.length} aktiv, ${all.length-items.length} deaktiviert.`,{mode,found:items.length,status:`Vorschau: ${items.length} aktive Anzeige(n).`,error:false});return{found:items.length}}
async function run(){if(executing)return;executing=true;try{let s=await getState(),cfg=s.settings;if(!s.running)return;s=await getState();const activePage=Number.isFinite(s.page)?s.page:1;await log(`Seite ${activePage} wird geladen. Warte auf Anzeigen …`,{page:activePage});await wait(()=>allRenewButtons().length>0,15000);const all=allRenewButtons();await log(`Seite ${activePage}: ${all.length} Verlängern-Schaltflächen erkannt, davon ${renewables().length} aktiv.`);while(true){s=await getState();if(!s.running)return;const item=renewables().find(x=>!(s.processed||[]).includes(x.id));if(!item)break;if(s.renewed>=cfg.maxAds){await log("Maximale Anzeigenzahl erreicht.",{running:false,canResume:true,status:"Limit erreicht."});return}const result=await renewOne(item);if(!result.ok){await log(`FEHLER: ${result.reason}`,{running:false,canResume:true,error:true,errors:(s.errors||0)+1,status:`Fehler: ${result.reason}`});return}s=await getState();await log("Anzeige erfolgreich verlängert.",{renewed:(s.renewed||0)+1,processed:[...(s.processed||[]),item.id],status:`${(s.renewed||0)+1} Anzeige(n) verlängert.`});if(!await pauseRandom(cfg))return}s=await getState();const logicalPage=Number.isFinite(s.page)?s.page:page();if(renewables().length===0){await log(`Seite ${logicalPage}: keine aktive Verlängerung gefunden. Suche nächste Seite.`)}const targetPage=logicalPage+1;const next=nextLink();if(!next){const groups=paginationCandidates();await log(`Fertig: Keine aktive Nächste-Schaltfläche vorhanden. Erkannte Nächste-Elemente: ${groups.join(" | ")||"keine"}. ${all.length} Schaltfläche(n) erkannt, ${s.renewed||0} verlängert.`,{running:false,canResume:false,finishedAt:Date.now(),status:`Fertig: ${s.renewed||0} verlängert.`});return}await log(`Seite ${logicalPage}: keine weitere aktive Anzeige. Wechsle zu Seite ${targetPage}.`,{status:`Wechsle zu Seite ${targetPage}.`});const nr=next.getBoundingClientRect();await log(`Navigationskandidat: ${next.tagName} Text=${txt(next.textContent)||"(Icon)"}, aria=${next.getAttribute("aria-label")||"-"}, href=${next.getAttribute("href")||"-"}, Position=${Math.round(nr.left)},${Math.round(nr.top)}.`);const nextHref=next.getAttribute("href")||"";if(/m-meine-nutzer|folge-ich|follower/i.test(nextHref)){await log("SICHERHEITSSTOPP: Follower-/Nutzer-Link wurde blockiert.",{running:false,canResume:true,error:true,status:"Follower-Link blockiert."});return}const beforeUrl=location.href,beforeSignature=pageSignature(),beforeButtons=allRenewButtons();next.scrollIntoView({block:"center"});for(const type of ["pointerdown","mousedown","pointerup","mouseup","click"]){next.dispatchEvent(new MouseEvent(type,{bubbles:true,cancelable:true,view:window,button:0}))}const changed=await wait(()=>location.href!==beforeUrl||pageSignature()!==beforeSignature||beforeButtons.some(b=>!document.body.contains(b)),12000);if(!changed){await log("FEHLER: Seiteninhalt blieb nach dem Klick unverändert.",{running:false,canResume:true,error:true,status:"Fehler beim Seitenwechsel."});return}await put({page:targetPage,status:`Seite ${targetPage} wurde geöffnet.`});await log(`Seitenwechsel erkannt. Verarbeite Seite ${targetPage}.`);executing=false;setTimeout(run,700);return}catch(e){const s=await getState();await log(`UNERWARTETER FEHLER: ${e.message}`,{running:false,canResume:true,error:true,errors:(s.errors||0)+1,status:`Fehler: ${e.message}`})}finally{executing=false}}
chrome.runtime.onMessage.addListener((m,_s,reply)=>{if(m.type==="PREVIEW_ALL"||m.type==="SCHEDULED_PREVIEW"){preview(m.type==="SCHEDULED_PREVIEW"?"scheduled-preview":"preview").then(reply);return true}if(m.type==="START_RENEW_ALL"){(async()=>{await put({running:false,canResume:false,mode:"renew",startedAt:Date.now(),page:1,renewed:0,skipped:0,errors:0,found:0,processed:[],log:[`[${new Date().toLocaleTimeString("de-DE")}] Setze Anzeigenübersicht auf Seite 1 zurück …`],settings:m.settings,status:"Setze auf Seite 1 zurück.",error:false});const reset=await resetToFirstPage();if(!reset.ok){await log(`FEHLER beim Zurücksetzen: ${reset.reason}`,{running:false,canResume:false,error:true,errors:1,status:`Fehler: ${reset.reason}`});return}await log(reset.alreadyFirst?"Anzeigenübersicht ist bereits auf der ersten Seite.":`Anzeigenübersicht wurde mit ${reset.steps} Rückwärts-Schritt(en) auf die erste Seite gesetzt.`,{running:true,page:1,status:"Gesamtlauf ab Seite 1 gestartet.",error:false});run()})().catch(async error=>{await log(`FEHLER beim Start: ${error.message}`,{running:false,error:true,status:`Fehler: ${error.message}`})});reply({ok:true})}else if(m.type==="RESUME_RENEW_ALL"){put({running:true,canResume:false,settings:m.settings,status:"Fortsetzung gestartet.",error:false}).then(run);reply({ok:true})}else if(m.type==="STOP_RENEW_ALL"){put({running:false,canResume:true,status:"Gestoppt."});reply({ok:true})}return true});
getState().then(s=>{if(s.running)setTimeout(run,1200)});
