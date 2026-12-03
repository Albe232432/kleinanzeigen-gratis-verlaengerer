"use strict";
const fs=require("fs"),path=require("path"),root=path.resolve(__dirname,"..","extension");
function check(condition,message){if(!condition)throw Error(message)}
const read=f=>fs.readFileSync(path.join(root,f),"utf8");
const manifest=JSON.parse(read("manifest.json"));
const popup=read("popup.html"),popupJs=read("popup.js"),background=read("background.js"),content=read("content.js");

// Funktionsumfang
check(/^\d+\.\d+\.\d+$/.test(manifest.version),"Ungültige Version");
check(manifest.permissions.includes("downloads"),"downloads-Berechtigung fehlt");
check(popup.includes('id="scheduleRun"'),"Zeitplan-Modus fehlt");
check(popup.includes('id="lastRun"'),"Letzter-Lauf-Anzeige fehlt");
check(popup.includes('id="export"'),"Diagnoseexport fehlt");
check(popupJs.includes("actionBusy"),"Doppelklickschutz fehlt");
check(background.includes("ensureAlarm"),"Alarm-Wiederherstellung fehlt");
check(background.includes("launchLock"),"Start-Lock fehlt");
check(background.includes("lastRun"),"Letzter Lauf wird nicht gespeichert");

// Datenschutz
const allowedPermissions=["activeTab","storage","alarms","downloads"];
for(const p of manifest.permissions)check(allowedPermissions.includes(p),`Unerwartete Berechtigung: ${p}`);
check(JSON.stringify(manifest.host_permissions)===JSON.stringify(["https://www.kleinanzeigen.de/*"]),"Host-Berechtigungen dürfen nur kleinanzeigen.de umfassen");
const code=[background,content,popupJs].join("\n");
check(!/\bfetch\s*\(|XMLHttpRequest|WebSocket|sendBeacon|\beval\s*\(|new Function/.test(code),"Netzwerk- oder eval-Aufruf gefunden");
const urls=(code+popup).match(/https?:\/\/[^\s"'`)]+/g)||[];
for(const u of urls)check(u.startsWith("https://www.kleinanzeigen.de/"),`Externe URL gefunden: ${u}`);
check(!popupJs.includes("storage.local.get(null)"),"Diagnoseexport darf nicht den gesamten Speicher exportieren");

console.log("Alle statischen Tests bestanden.");
