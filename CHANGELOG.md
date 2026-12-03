# Changelog

## 0.7.21

- Berechtigung `tabs` entfernt (Host-Berechtigung für kleinanzeigen.de genügt), keine Chrome-Warnung „Browserverlauf lesen" mehr
- Ungenutzte Berechtigung `notifications` entfernt
- Diagnose-Export exportiert nur noch bekannte Schlüssel statt des gesamten Speichers
- Tests um Datenschutzprüfungen erweitert (Berechtigungen, externe URLs, Netzwerkaufrufe, eval)
- Projektstruktur mit `extension/`, README, PRIVACY, Build-Skript und CI

## 0.7.20

- Die Seitennummer 1 wird nicht mehr gesucht. Vor einem neuen Gesamtlauf klickt die Erweiterung stattdessen wiederholt auf „Vorherige", bis diese Schaltfläche deaktiviert ist. Danach startet der Lauf und verwendet ausschließlich „Nächste" für die Vorwärtsnavigation.
