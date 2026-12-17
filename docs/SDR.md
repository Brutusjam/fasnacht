# SDR – Solution Design Record «Fliegerstaffel-Bestellung»

| | |
|---|---|
| Status | **Freigegeben 13.12.2026 – umgesetzt (v1)** |
| Datum | 13.12.2026 |
| Bestellschluss | **Mi, 16.12.2026** |
| Quelle | `ref/Mappe1.xlsx` |

---

## 1. Kontext
Die Clique geht an die Fasnacht als Piloten des 2. Weltkriegs. Kleider und Accessoires werden gemeinsam bestellt. Nach einer ersten Bestellung (Tilt) gibt es für alle anderen eine Grössen-Empfehlung. Die Kollegen sollen diese Empfehlung bestätigen, anpassen oder einzelne Artikel abwählen. Der Organisator erhält danach pro Person eine saubere Bestellung.

## 2. Ziele und Nicht-Ziele
**Ziele**
- Jeder Kollege erledigt seine Bestellung in unter 2 Minuten auf dem Handy.
- Empfohlene Grösse ist vorausgewählt; ändern oder «Brauch ich nicht» geht mit einem Tipp.
- Am Ende eine klare Zusammenfassung mit Total in CHF.
- Bestellung landet strukturiert beim Organisator.
- Hosting gratis und ohne Server: GitHub Pages.

**Nicht-Ziele**
- Keine Zahlung in der App (Abrechnung läuft wie bisher unter Kollegen).
- Kein Login, keine Benutzerkonten.
- Keine automatische Bestellung beim Lieferanten.

## 3. Benutzer
| Rolle | Beschreibung |
|---|---|
| Pilot (Kollege) | Öffnet den Link aus der WhatsApp-Gruppe, meist auf dem Handy. Nicht technikaffin vorausgesetzt. |
| Organisator (du) | Pflegt Artikel, Preise, Bilder und Empfehlungen; sammelt die Bestellungen ein. |

## 4. Anforderungen

### Funktional
| ID | Anforderung |
|---|---|
| F-01 | Startseite: Liste aller Piloten (Tilt, Geni, Zipf, Roman, Märgi, Tschibr, Peach, Ivi). Auswahl per Tipp. |
| F-02 | Pro Artikel ein Schritt: Bild, Name, Preis, Fortschritt («Einsatz 2 von 7»). |
| F-03 | Artikel mit Grösse: Empfehlung vorausgewählt und als «Empfohlen» markiert; andere Grösse per Chip wählbar. Hinweistext: «Grösse **XL** haben wir anhand der Erstbestellung für dich ausgesucht. Passt sie nicht? Tipp einfach eine andere an.» Ohne Empfehlung: «Für diesen Artikel haben wir keine Empfehlung. Bitte wähl deine Grösse.» |
| F-04 | Artikel ohne Grösse (Hosenträger, Kappe, Abzeichen): Auswahl «Ja, brauch ich» / «Brauch ich nicht». |
| F-05 | Jeder Artikel kann mit «Brauch ich nicht» abgewählt werden. |
| F-06 | Gibt es keine Empfehlung (Schuhe, Hosen), muss aktiv eine Grösse gewählt oder abgewählt werden. |
| F-07 | Laufendes Total sichtbar; Zurück-Navigation zwischen Schritten. |
| F-08 | Zusammenfassung: alle Artikel mit Grösse und Preis, abgewählte durchgestrichen, Abweichungen von der Empfehlung markiert, Total, «Ändern» pro Zeile, optionales Bemerkungsfeld. |
| F-09 | Übermitteln an den Organisator: Die App schreibt die Bestellung in ein Google Sheet (E-01, Kapitel 5a). |
| F-10 | Zwischenstand bleibt beim Neuladen erhalten (localStorage); «Neu beginnen» möglich. |
| F-11 | Erneutes Senden überschreibt die bisherige Bestellung desselben Piloten (eine gültige Bestellung pro Person). |
| F-12 | Startseite zeigt pro Pilot «Gemeldet», wenn schon eine Bestellung im Sheet ist (*optional, nice to have*). |
| F-13 | ~~Ab Bestellschluss zeigt die App einen Hinweis; Senden wird gesperrt.~~ Entfernt am 17.12.2026: Bestellen bleibt ohne Frist möglich. |
| F-14 | Schlägt das Senden fehl (kein Netz), bleibt die Bestellung gespeichert, und es gibt «Nochmals senden» sowie «Als Text kopieren» als Notlösung. |
| F-15 | Pro Artikel immer genau 1 Stück; keine Mengenwahl. |
| F-16 | **Grössentabelle der Staffel** (`#/staffel`): die Vorschlagsliste aus dem Excel als Tabelle Pilot × Hemd/Jacke/Schuhe/Hosen. Erstbestellung (Tilt) mit ★ hervorgehoben, eigene Zeile markiert, oben ein kurzer Begründungstext («So haben wir entschieden», Text liefert der Organisator). Erreichbar von der Startseite und aus jedem Artikel-Schritt. |
| F-17 | **Verteilung pro Artikel**: In jedem Artikel-Schritt mit Grösse öffnet «Grössen deiner Kameraden ansehen» ein Panel, das die Vorschläge für diesen Artikel nach Grösse gruppiert zeigt (z. B. Jacke M: Tilt ★, Zipf, Märgi, Tschibr). |

| F-18 | **Grundausrüstung vs. Optional** (`"gruppe"` in `artikel.json`). Grundausrüstung (Hemd, Jacke, Hosenträger, Kappe, RAF Abzeichen, Weisser Schal): Hinweis «bitte nehmen», Abwahl heisst «Hab ich schon». Optional (Schuhe, Hosen): Hinweis «über den Staffelchef mitbestellen oder selber schauen», Knöpfe «Schau ich selber» / «Mitbestellen». Flugbuch gruppiert nach beiden Gruppen. Im Sheet steht bei Abwahl «hat schon» bzw. «selber». |
| F-19 | Keine Produktfotos: die gezeichneten Illustrationen sind die endgültigen Bilder. |

Quelle für F-16/F-17 ist ausschliesslich `data/piloten.json` (Vorschlagsliste), nicht die übermittelten Bestellungen. Der Begründungstext steht in `data/config.json` (`"begruendung"`).

### Nicht-funktional
| ID | Anforderung |
|---|---|
| N-01 | Mobile first: optimiert für 360–430 px Breite, funktioniert auch auf Desktop. |
| N-02 | Bedienelemente mind. 44 × 44 px, Hauptaktionen im Daumenbereich unten. |
| N-03 | Lesbarkeit: Fliesstext in gut lesbarer Schrift, Kontrast mind. WCAG AA. |
| N-04 | Ladezeit < 2 s über 4G; Bilder als WebP, gesamt < 1 MB. |
| N-05 | Keine Tracker, keine Cookies. Externe Verbindungen: das eigene Google-Script und Google Fonts (Schriften; kann später lokal eingebunden werden). |
| N-06 | Pflege ohne Programmierkenntnisse: Artikel und Empfehlungen in JSON-Dateien. |

## 5. Architektur
Rein statische Single-Page-App ohne Build-Schritt.

```
GitHub Repo ──► GitHub Pages (HTTPS)
                   │
   Handy-Browser ◄─┘  lädt index.html + data/*.json + img/*
        │
        ├─ Zustand im localStorage (nur auf dem eigenen Gerät)
        └─ POST Bestellung ──► Google Apps Script (Web-App) ──► Google Sheet (privat, dein Konto)
           GET Status  ◄──────┘  (wer hat schon gemeldet, F-12)
```

| Baustein | Wahl | Begründung |
|---|---|---|
| Markup/Styles | HTML5 + CSS (Custom Properties) | Kein Build, einfach zu pflegen |
| Logik | Vanilla JavaScript (ES Modules) | Kein Framework nötig für 4 Screens |
| Daten | `data/artikel.json`, `data/piloten.json` | Direkt im GitHub-Web-Editor änderbar |
| Routing | Hash-Routing (`#/pilot/geni/schritt/2`) | Funktioniert auf GitHub Pages ohne Server-Regeln |
| Hosting | GitHub Pages | Gratis, HTTPS, Deploy per Push |
| Ablage Bestellungen | Google Sheet + Apps Script | Gratis, alles automatisch in einer Tabelle (E-01) |

### Ordnerstruktur
```
/index.html
/css/app.css
/js/app.js          Router, Zustand
/js/screens/*.js    Start, Artikel, Zusammenfassung, Senden
/data/artikel.json
/data/piloten.json
/img/artikel/*.webp
/fonts/*.woff2
/apps-script/Code.gs  Script zum Einfügen ins Google Sheet (wird nicht von Pages genutzt)
/docs/  /mockups/   (Dokumentation, nicht ausgeliefert verlinkt)
```

## 5a. Google Sheet als Ablage

**Aufbau des Sheets** (wird vom Script beim ersten Aufruf automatisch angelegt)

| Blatt | Inhalt |
|---|---|
| `Bestellungen` | Eine Zeile pro Pilot, wird bei erneutem Senden überschrieben: Zeitstempel · Pilot · Hemd · Jacke · Hosenträger · Kappe · Abzeichen · Schuhe · Hosen · Total · Bemerkung |
| `Protokoll` | Jede Übermittlung als neue Zeile (nichts geht verloren, auch wenn jemand zweimal sendet) |
| `Gesamtbestellung` | Formeln: Anzahl pro Artikel und Grösse über alle Piloten → deine Bestellvorlage für den Lieferanten, plus Summe CHF |

Zellwerte: Grösse (z. B. `XL`), `Ja` bei Artikeln ohne Grösse, leer bei «Brauch ich nicht».

**Ablauf technisch**
1. Die App sendet die Bestellung als JSON per `fetch` POST (Content-Type `text/plain`, damit der Browser keine CORS-Vorabfrage macht) an die Web-App-URL des Scripts.
2. Das Script prüft: bekannter Pilot, bekannte Artikel, gültige Grösse, Bestellschluss noch nicht vorbei. Ungültiges wird abgelehnt.
3. Das Script schreibt die Zeile (mit `LockService`, damit zwei gleichzeitige Bestellungen sich nicht überschreiben) und antwortet `{ "ok": true }`.
4. GET auf dieselbe URL liefert nur die Liste der Piloten, die schon gemeldet haben – keine Grössen, keine Preise (F-12).

**Einrichtung durch dich (einmalig, ca. 10 Min., Anleitung liefere ich mit)**
1. Neues Google Sheet anlegen → Erweiterungen → Apps Script → `Code.gs` einfügen.
2. Bereitstellen → Neue Bereitstellung → Web-App · Ausführen als: *Ich* · Zugriff: *Jeder*.
3. Google-Berechtigung bestätigen und die Web-App-URL in `data/config.json` eintragen.

**Sicherheit**
- Das Sheet selbst bleibt privat; nur das Script (unter deinem Konto) schreibt hinein.
- Die Web-App-URL steht im öffentlichen Code. Jemand Fremdes könnte theoretisch Bestellungen schicken; das Script akzeptiert aber nur bekannte Piloten und gültige Werte, und im `Protokoll` ist jede Übermittlung nachvollziehbar. Für eine Clique ist das ausreichend.

## 6. Datenmodell

`data/artikel.json`
```json
[
  { "id": "hemd",  "name": "Hemd",  "preis": 18.00, "gruppe": "Essentials",
    "bild": "img/artikel/hemd.webp", "groessen": ["M","L","XL","2XL","3XL","4XL"],
    "hinweis": "Fällt sehr klein aus" },
  { "id": "kappe", "name": "Kappe", "preis": 15.00, "gruppe": "Essentials",
    "bild": "img/artikel/kappe.webp", "groessen": null }
]
```
`groessen: null` = Artikel ohne Grösse (nur Ja/Nein).

Grössen: Hemd, Jacke, Hosen **M–4XL** · Schuhe **EU 38–47** *(Annahme, bitte bestätigen)*.

`data/config.json`
```json
{ "sheetUrl": "https://script.google.com/macros/s/…/exec", "bestellschluss": "2026-12-16T23:59:00+01:00" }
```

`data/piloten.json`
```json
[
  { "id": "geni", "name": "Geni",
    "empfehlung": { "hemd": "4XL", "jacke": "XL", "hosentraeger": true, "kappe": true, "abzeichen": true } }
]
```
Fehlt ein Artikel in `empfehlung`, wird keine Grösse vorausgewählt (F-06).

Bestellung (im localStorage und in der Nachricht)
```json
{ "pilot": "geni", "positionen": [ { "artikel": "jacke", "groesse": "L", "empfohlen": "XL" },
  { "artikel": "schuhe", "abgewaehlt": true } ], "bemerkung": "", "total": 98.50 }
```

## 7. Ablauf (User Flow)
```
[Start: Pilot wählen] → [Hemd] → [Jacke] → [Hosenträger] → [Kappe] → [Abzeichen]
      → [Schuhe] → [Hosen] → [Zusammenfassung] → [Funkspruch senden] → [Bestätigung]
                     ▲                                  │
                     └────────── «Ändern» ──────────────┘
```

## 8. Gestaltung – «Fliegerass»-Stil
| Element | Umsetzung |
|---|---|
| Farben | Oliv-Drab `#4B5320`, Khaki-Papier `#E8DCB8`, Leder `#6B4226`, Messing `#B08D3C`, Kokarden-Blau `#1F3A68`, Kokarden-Rot `#B22222` |
| Schriften | Titel: *Black Ops One* (Schablonenschrift) · Stempel/Labels: *Special Elite* (Schreibmaschine) · Text: *Courier Prime* (gut lesbar) – alle lokal eingebunden |
| Motive | Einsatzbefehl-Dokument, Nieten-Leisten, Stempel «EMPFOHLEN» / «GENEHMIGT», Kokarde, Foto mit Fotoecken |
| Sprache | Augenzwinkernder Fliegerjargon: «Pilot wählen», «Einsatz 2 von 7», «Flugbuch», «Funkspruch absetzen», «Roger!» |
| Tabu | Keine Hoheitszeichen der Achsenmächte, keine NS-Symbolik. Nur alliierte/RAF-Motive (passt zum RAF-Abzeichen). |

## 9. Entscheide

### E-01 – Wie gelangt die Bestellung zum Organisator? **Entschieden: B – Google Sheet** (13.12.2026)
| Option | Beschreibung | Pro | Contra |
|---|---|---|---|
| **A – Teilen (empfohlen)** | Fertiger Text wird via Share-Sheet / WhatsApp / E-Mail gesendet, zusätzlich «Kopieren» | Null Infrastruktur, passt zur WhatsApp-Gruppe, keine Daten im Netz | Du sammelst 8 Nachrichten selbst ein |
| B – Google Sheet | App sendet Bestellung an ein Google-Apps-Script, das eine Zeile ins Sheet schreibt | Alles automatisch in einer Tabelle, Übersicht wer fehlt | Setup mit deinem Google-Konto, Endpoint-URL ist öffentlich |
| C – Formulardienst (z. B. Formspree) | Formular-Versand an deine E-Mail | Einfach, E-Mail-Adresse nicht im Code | Drittanbieter, Gratis-Kontingent |

**Entscheid:** B. Die Bestellungen landen automatisch in einer Tabelle, und das Blatt `Gesamtbestellung` ist direkt die Vorlage für die Sammelbestellung. Die Option «Als Text kopieren» aus A bleibt nur als Notlösung, falls das Senden fehlschlägt (F-14). Die Sammel-Ansicht `#/admin` entfällt.

### E-02 – Framework: keines
Vanilla JS statt React/Vue: 4 Screens, kein Build, GitHub Pages direkt aus dem Repo.

### E-03 – Kein Login
Name wird nur ausgewählt. Missbrauch (jemand bestellt für einen anderen) ist im Freundeskreis kein Risiko; die Nachricht kommt ohnehin vom Handy des Absenders.

## 10. Geklärte Punkte (13.12.2026)
| Frage | Antwort |
|---|---|
| Übermittlungsweg | B – Google Sheet |
| Verfügbare Grössen | M–4XL (Hemd, Jacke, Hosen) |
| Excel-Farben | Blaue Felder ignorieren; massgebend sind die eingetragenen Grössen |
| Mengen | Immer genau 1 Stück pro Artikel |
| Spalte «Reserve» | Ignorieren, nicht in der App |
| Bestellschluss | Mi, 16.12.2026 |
| Namen/Grössen öffentlich lesbar | Ok |

## 10a. Noch offen (mit Annahme, falls keine Antwort)
| Frage | Annahme |
|---|---|
| Schuhgrössen-Bereich | EU 38–47 |
| Schuhe und Hosen als «Zusatz» kennzeichnen? | Nein, normale Schritte wie die anderen Artikel |
| Tilt in der Namensliste? | Ja, mit seinen Grössen vorausgefüllt |
| Titel der App | «Fliegerstaffel – Einsatzbefehl Fasnacht 2027» |
| Produktbilder | Bis sie da sind, zeigt die App gezeichnete Platzhalter wie in den Mockups |

## 11. Risiken
| Risiko | Massnahme |
|---|---|
| Grössen fallen anders aus als erwartet | Hinweistext pro Artikel («fällt klein aus»), Empfehlung klar als Empfehlung kennzeichnen |
| Kollege vergisst abzuschicken | Bestätigungs-Screen, Zwischenstand bleibt gespeichert; im Sheet und auf der Startseite sieht man, wer fehlt |
| Sehr knappe Zeit bis Bestellschluss (3 Tage) | Go-live spätestens Mo, 14.12. abends; Bilder können nachgeliefert werden, ohne die App neu zu bauen |
| Senden ans Sheet schlägt fehl | Fehlermeldung, «Nochmals senden», Notlösung «Als Text kopieren» (F-14) |
| Google-Freigabe der Web-App falsch eingestellt | Schritt-für-Schritt-Anleitung; Test-Bestellung vor dem Go-live |
| Themen-Schriften schlecht lesbar | Dekorative Schriften nur für Titel, Fliesstext in Courier Prime, Kontrast geprüft |
