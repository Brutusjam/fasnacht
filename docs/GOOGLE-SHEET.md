# Google Sheet einrichten (einmalig, ca. 10 Minuten)

Die App schickt jede Bestellung an ein kleines Google-Script, das sie in dein Google Sheet schreibt.
Das Sheet bleibt privat – nur das Script (unter deinem Konto) schreibt hinein.

> **Voraussetzung:** Die App ist bereits auf GitHub Pages online (https://brutusjam.github.io/fasnacht/).
> Das Script liest Artikel, Piloten und Bestellschluss direkt von dort.

## 1. Sheet anlegen
1. Im Browser **https://sheets.new** öffnen (mit deinem Google-Konto).
2. Oben links den Namen setzen, z. B. **Fasnacht 2027 – Bestellungen**.

## 2. Script einfügen
1. Menü **Erweiterungen → Apps Script**.
2. Im Editor den gesamten Inhalt von `Code.gs` löschen.
3. Den Inhalt der Datei [`apps-script/Code.gs`](../apps-script/Code.gs) hineinkopieren.
4. Speichern (Disketten-Symbol oder Ctrl+S).

## 3. Blätter anlegen und Zugriff erlauben
1. Oben in der Funktionsauswahl **`blaetterNeuAufbauen`** wählen → **Ausführen**.
2. Google fragt nach Berechtigungen → **Berechtigungen prüfen** → dein Konto wählen.
3. Erscheint «Google hat diese App nicht überprüft»: **Erweitert → Zu … wechseln (unsicher)**. Das ist normal bei eigenen Scripts.
4. **Zulassen**. Im Sheet gibt es jetzt die Blätter *Bestellungen*, *Protokoll* und *Gesamtbestellung*.

## 4. Als Web-App bereitstellen
1. Oben rechts **Bereitstellen → Neue Bereitstellung**.
2. Zahnrad bei «Typ auswählen» → **Web-App**.
3. Ausführen als: **Ich** · Zugriff: **Jeder**.
4. **Bereitstellen** → die **Web-App-URL** kopieren (endet auf `/exec`).

## 5. URL in die App eintragen
Schick mir die URL – ich trage sie in `data/config.json` (`"sheetUrl"`) ein und lade die App neu hoch.

## 6. Testen
1. Die URL mit `?aktion=status` am Ende im Browser öffnen → Antwort `{"ok":true,"gemeldet":[]}`.
2. In der App eine Test-Bestellung absenden → Zeile erscheint in *Bestellungen* und *Protokoll*.
3. Test-Zeilen danach in beiden Blättern löschen.

## Gut zu wissen
- **Zellwerte in *Bestellungen*:** Grösse (z. B. `XL`) oder `Ja` = bestellt · `hat schon` = Grundausrüstung abgewählt · `selber` = optionaler Artikel, besorgt er selbst.
- **Erneut senden** überschreibt die Zeile des Piloten in *Bestellungen*; *Protokoll* behält jede Übermittlung.
- **Gesamtbestellung** zählt automatisch pro Artikel und Grösse – das ist deine Vorlage für die Sammelbestellung.
- **Bestellschluss** gibt es nicht mehr. Das Script prüft nur noch, wenn in `config.json` ein Feld `bestellschluss` steht – im Moment fehlt es, also nimmt das Script jederzeit Bestellungen an.
- **Artikel geändert?** Menü **Fliegerstaffel → Blätter neu aufbauen** im Sheet. (Achtung: Spalten in *Bestellungen* folgen der Reihenfolge in `artikel.json`.)
- **Script geändert?** Bereitstellen → Bereitstellungen verwalten → Bearbeiten (Stift) → Version: *Neue Version* → Bereitstellen. Die URL bleibt gleich.
