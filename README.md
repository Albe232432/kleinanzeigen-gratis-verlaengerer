# Kleinanzeigen Gratis-Verlängerer

Chrome-Erweiterung (Manifest V3), die die **eigenen** Anzeigen unter *Meins > Anzeigen* auf kleinanzeigen.de nacheinander über die kostenlose Option „Nur verlängern" verlängert.

> Inoffizielles Projekt, nicht mit Kleinanzeigen bzw. der Adevinta-Gruppe verbunden. Automatisierte Interaktionen können gegen die Nutzungsbedingungen der Plattform verstoßen. Nutzung auf eigenes Risiko.

## Funktionen

- Setzt die Anzeigenübersicht vor jedem Lauf über „Vorherige" auf Seite 1 zurück und arbeitet sich dann mit „Nächste" vorwärts
- Wählt im Dialog ausschließlich „Nur verlängern" (kein kostenpflichtiges Hochschieben) und schließt den Upsell-Hinweis
- Zufällige Pause zwischen zwei Verlängerungen, Obergrenzen für Anzeigen und Seiten
- Vorschau-Modus, der nichts anklickt
- Stoppen und Fortsetzen eines unterbrochenen Laufs
- Optionaler Zeitplan (nur prüfen oder automatisch verlängern)
- Protokoll, Zusammenfassung des letzten Laufs, Diagnose-Export als JSON
- Sicherheitsstopp bei Links zu Nutzer- oder Follower-Seiten

## Installation (entpackt)

1. Repository klonen oder als ZIP herunterladen und entpacken
2. In Chrome `chrome://extensions` öffnen
3. Oben rechts den **Entwicklermodus** aktivieren
4. **Entpackte Erweiterung laden** und den Ordner `extension/` auswählen
5. Auf kleinanzeigen.de einloggen, *Meins > Anzeigen* öffnen und das Erweiterungssymbol anklicken

## Datenschutz

Kurzfassung: Die Erweiterung sendet **keine Daten** an irgendeinen Server. Details in [PRIVACY.md](PRIVACY.md).

## Projektstruktur

```
extension/          Quellcode der Erweiterung (diesen Ordner in Chrome laden)
  manifest.json
  background.js     Service Worker: Zeitplan, Tab öffnen, Start-Lock
  content.js        Läuft auf kleinanzeigen.de, klickt die Verlängerungen
  popup.html/.js/.css
tests/
  static-test.js    Statische Funktions- und Datenschutzprüfungen
scripts/
  build.sh          Erstellt dist/<name>-v<version>.zip
```

## Entwicklung

```bash
npm test          # statische Tests
npm run build     # ZIP für die Weitergabe bauen
```

Die Tests prüfen unter anderem, dass keine zusätzlichen Berechtigungen, keine externen URLs und keine Netzwerkaufrufe (`fetch`, `XMLHttpRequest`, `WebSocket`, `sendBeacon`) oder `eval` in den Code gelangen.

## Änderungen

Siehe [CHANGELOG.md](CHANGELOG.md).
