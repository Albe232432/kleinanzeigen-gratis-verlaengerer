"use strict";
const ALARM="kleinanzeigen-check",URL="https://www.kleinanzeigen.de/m-meine-anzeigen.html",DEFAULTS={pauseMin:8,pauseMax:15,maxAds:25,maxPages:10};
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function setBackgroundStatus(patch){const current=(await chrome.storage.local.get("backgroundStatus")).backgroundStatus||{};await chrome.storage.local.set({backgroundStatus:{...current,...patch,updatedAt:Date.now()}})}
async function acquireLock(){const{launchLock}=await chrome.storage.local.get("launchLock"),now=Date.now();if(launchLock?.until>now)return false;await chrome.storage.local.set({launchLock:{until:now+20000,createdAt:now}});return true}
async function releaseLock(){await chrome.storage.local.remove("launchLock")}
async function sendWithRetry(tabId,message){let lastError="";for(let attempt=1;attempt<=12;attempt++){try{const result=await chrome.tabs.sendMessage(tabId,message);if(result)return result}catch(error){lastError=error.message}await sleep(500)}throw Error(lastError||"Inhaltsskript nicht erreichbar.")}
async function waitForTabComplete(tabId,timeoutMs=20000){
  const current=await chrome.tabs.get(tabId);
  if(current.status==="complete")return;
  await new Promise((resolve,reject)=>{
    const timeout=setTimeout(()=>{chrome.tabs.onUpdated.removeListener(listener);reject(Error("Seite wurde nicht rechtzeitig geladen."))},timeoutMs);
    const listener=(updatedId,changeInfo)=>{if(updatedId===tabId&&changeInfo.status==="complete"){clearTimeout(timeout);chrome.tabs.onUpdated.removeListener(listener);resolve()}};
    chrome.tabs.onUpdated.addListener(listener);
  });
}
async function openPage(active=true,resetToFirstPage=false){
  const tabs=await chrome.tabs.query({url:URL+"*"});
  let tab=tabs[0],reused=Boolean(tab);
  if(tab){
    if(active&&tab.windowId)await chrome.windows.update(tab.windowId,{focused:true});
    await chrome.tabs.update(tab.id,{active,url:resetToFirstPage?URL:tab.url});
    if(resetToFirstPage){
      await chrome.tabs.reload(tab.id,{bypassCache:false});
      await waitForTabComplete(tab.id);
      tab=await chrome.tabs.get(tab.id);
    }
  }else{
    tab=await chrome.tabs.create({url:URL,active});
    await waitForTabComplete(tab.id);
    tab=await chrome.tabs.get(tab.id);
  }
  return{tab,reused};
}
async function openAndStart(mode,settings){if(!await acquireLock())return{ok:false,error:"Ein Startvorgang läuft bereits."};try{await setBackgroundStatus({phase:"opening",mode,error:null});const{tab,reused}=await openPage(true,false);const type=mode==="run"?"START_RENEW_ALL":"PREVIEW_ALL";const result=await sendWithRetry(tab.id,{type,settings:settings||DEFAULTS});await setBackgroundStatus({phase:"started",mode,tabId:tab.id,error:null});return{ok:true,reused,tabId:tab.id,result}}catch(error){await setBackgroundStatus({phase:"error",error:error.message});return{ok:false,error:error.message}}finally{await releaseLock()}}
async function ensureAlarm(){const{scheduleHours,scheduleMode}=await chrome.storage.local.get(["scheduleHours","scheduleMode"]);if(!scheduleHours)return;const alarm=await chrome.alarms.get(ALARM);if(!alarm)await chrome.alarms.create(ALARM,{periodInMinutes:scheduleHours*60});await setBackgroundStatus({alarmReady:true,scheduleHours,scheduleMode:scheduleMode||"preview"})}
chrome.runtime.onInstalled.addListener(ensureAlarm);chrome.runtime.onStartup.addListener(ensureAlarm);ensureAlarm();
chrome.runtime.onMessage.addListener((message,_sender,reply)=>{(async()=>{if(message.type==="SET_SCHEDULE"){const mode=message.mode==="run"?"run":"preview";await chrome.storage.local.set({scheduleHours:message.hours,scheduleMode:mode});await chrome.alarms.create(ALARM,{delayInMinutes:1,periodInMinutes:message.hours*60});await setBackgroundStatus({alarmReady:true,scheduleHours:message.hours,scheduleMode:mode});return{ok:true}}if(message.type==="CLEAR_SCHEDULE"){await chrome.alarms.clear(ALARM);await chrome.storage.local.remove(["scheduleHours","scheduleMode"]);await setBackgroundStatus({alarmReady:false});return{ok:true}}if(message.type==="OPEN_AND_RUN")return openAndStart("run",message.settings);if(message.type==="OPEN_AND_PREVIEW")return openAndStart("preview",message.settings);return{ok:false,error:"Unbekannte Nachricht."}})().then(reply).catch(error=>reply({ok:false,error:error.message}));return true});
chrome.alarms.onAlarm.addListener(async alarm=>{if(alarm.name!==ALARM)return;const{scheduleMode,settings}=await chrome.storage.local.get(["scheduleMode","settings"]),mode=scheduleMode==="run"?"run":"preview";await openAndStart(mode,settings||DEFAULTS)});
chrome.storage.onChanged.addListener(async(changes,area)=>{if(area!=="local"||!changes.runnerState?.newValue)return;const state=changes.runnerState.newValue;if(state.running)return;if(state.finishedAt||state.error||/^Fertig|Limit|Gestoppt|Fehler/i.test(state.status||"")){await chrome.storage.local.set({lastRun:{finishedAt:state.finishedAt||Date.now(),status:state.status,renewed:state.renewed||0,errors:state.errors||0,page:state.page||1,logTail:(state.log||[]).slice(-20)}})}});
