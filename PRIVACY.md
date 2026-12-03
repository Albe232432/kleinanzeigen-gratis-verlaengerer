# Datenschutz

## Welche Daten verarbeitet werden

Die Erweiterung speichert ausschließlich lokal im Browser (`chrome.storage.local`):

| Schlüssel | Inhalt |
|---|---|
| `settings` | Pausen und Obergrenzen aus dem Popup |
| `scheduleHours`, `scheduleMode` | Zeitplan-Einstellungen |
| `runnerState` | Status des aktuellen Laufs, Zähler, Protokoll (max. 500 Zeilen) |
| `lastRun` | Zusammenfassung des letzten Laufs |
| `backgroundStatus`, `launchLock` | Interner Status des Service Workers |

Es werden **keine** Anzeigentitel, Nachrichten, Kontaktdaten oder Zugangsdaten gespeichert. Das Protokoll enthält nur Zeitstempel, Seitenzahlen, Zähler und technische Angaben zu Navigationsschaltflächen.

## Keine Übertragung an Dritte

- Kein Tracking, keine Analyse, keine Werbung
- Keine Netzwerkanfragen durch die Erweiterung selbst (kein `fetch`, `XMLHttpRequest`, `WebSocket`, `sendBeacon`)
- Kein nachgeladener oder per `eval` ausgeführter Code
- Die einzigen Seitenzugriffe sind Klicks auf kleinanzeigen.de, die du auch selbst ausführen würdest

## Berechtigungen

| Berechtigung | Zweck |
|---|---|
| `host_permissions: https://www.kleinanzeigen.de/*` | Inhaltsskript auf Kleinanzeigen ausführen, Tab mit *Meine Anzeigen* finden |
| `activeTab` | Prüfen, ob der aktive Tab Kleinanzeigen ist, wenn du das Popup nutzt |
| `storage` | Einstellungen und Laufstatus lokal speichern |
| `alarms` | Optionaler Zeitplan |
| `downloads` | Diagnose-Export als JSON (nur auf Klick, mit Speichern-Dialog) |

Gegenüber der ursprünglichen Version 0.7.20 wurden `tabs` (Chrome-Warnung „Browserverlauf lesen") und das ungenutzte `notifications` entfernt.

## Diagnose-Export

Der Export enthält nur die oben genannten Schlüssel sowie Name, Version und Berechtigungen der Erweiterung. Prüfe die Datei trotzdem, bevor du sie weitergibst.

## Daten löschen

Im Popup **Gespeicherte Laufdaten löschen** klicken oder die Erweiterung entfernen. Beim Entfernen löscht Chrome alle lokal gespeicherten Daten der Erweiterung.
