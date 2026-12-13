# Plan – Fasnachts-Bestellapp «Fliegerstaffel»

Webapp, in der jeder Fasnachtskollege seine Bestellung für das Kostüm (2.-Weltkrieg-Pilot) zusammenstellt und an den Organisator (dich) übermittelt. Du bestellst danach gesammelt.

Details zu Architektur und Entscheiden: [SDR.md](SDR.md) · Mockups: [../mockups/mockups.html](../mockups/mockups.html)

---

## Ausgangslage (aus `ref/Mappe1.xlsx`)

| Artikel | Preis (CHF) | Gruppe | Grösse nötig |
|---|---:|---|---|
| Hemd | 18.00 | Essentials | ja |
| Jacke | 55.00 | Essentials | ja |
| Hosenträger | 6.50 | Essentials | nein |
| Kappe | 15.00 | Essentials | nein |
| RAF Abzeichen | 2.00 | Essentials | nein |
| Weisser Schal | 5.00 | Essentials | nein *(nachträglich ergänzt)* |
| Schuhe | 46.00 | Optional | ja (EU) |
| Hosen | 63.00 | Optional | ja |
| **Total komplett** | **210.50** | | |

Empfohlene Grössen (rot = Empfehlung, aus der 1. Bestellung abgeleitet):

| Pilot | Hemd | Jacke | Schuhe | Hosen |
|---|---|---|---|---|
| Tilt | 4XL | M | 41 | XL |
| Geni | 4XL | XL | – | – |
| Zipf | 3XL | M | – | – |
| Roman | 4XL | XL | – | – |
| Märgi | 2XL | M | – | – |
| Tschibr | XL | M | – | – |
| Peach | 4XL | XL | – | – |
| Ivi | 3XL | L | – | – |

Für Schuhe und Hosen gibt es ausser für Tilt keine Empfehlung: Die Kollegen müssen dort selbst eine Grösse wählen.

---

## Phasen

**Bestellschluss ist Mi, 16.12.2026.** Damit die Kollegen 2 Tage Zeit haben, muss die App spätestens **Mo, 14.12. abends** online sein.

| Wann | Was | Wer |
|---|---|---|
| So, 13.12. | Go geben · Phasen 1–3 | du · ich |
| Mo, 14.12. vormittags | Google Sheet + Script einrichten (10 Min.), URL eintragen · Phase 4 | du · ich |
| Mo, 14.12. nachmittags | Test (Phase 5), Link in die WhatsApp-Gruppe | ich · du |
| Di, 15.12. | Bilder nachliefern (falls noch nicht da), Nachfassen bei Säumigen | du |
| Mi, 16.12. 23:59 | Bestellschluss, App sperrt das Senden | – |
| Do, 17.12. | Blatt `Gesamtbestellung` → Sammelbestellung beim Lieferanten | du |

### Phase 0 – Klären und Material liefern (du)
- [x] Übermittlungsweg entschieden: Google Sheet
- [x] Grössen M–4XL, je 1 Stück, Reserve und blaue Felder ignorieren, Bestellschluss 16.12.
- [ ] Mockups und SDR freigeben (**Go für die Programmierung**)
- [ ] Produktbilder liefern (1 Bild pro Artikel, quadratisch, ideal ≥ 800 px) – können auch nach dem Go-live kommen
- [ ] Annahmen in SDR Kapitel 10a bestätigen (Schuhgrössen 38–47 usw.)
- [ ] GitHub-Konto/Repo-Name festlegen

### Phase 1 – Grundgerüst (ca. ½ Tag)
- GitHub-Repo anlegen, GitHub Pages aktivieren
- Statisches Grundgerüst: `index.html`, `css/`, `js/`, `data/`, `img/`
- Schriften und Grafiken (Kokarde, Texturen) lokal einbinden

### Phase 2 – Daten (ca. 1–2 h)
- `data/artikel.json` und `data/piloten.json` aus der Excel-Liste übernehmen
- Bilder komprimieren (WebP) und in `img/` ablegen

### Phase 3 – Screens umsetzen (ca. 1 Tag)
1. Start: Pilot auswählen
2. Artikel-Schritte (einer pro Screen) mit Bild, Empfehlung, Grössenwahl, «Brauch ich nicht»
3. Zusammenfassung mit Total, Ändern-Links, Bemerkungsfeld
3a. Grössentabelle der Staffel (Vorschlagsliste aus dem Excel) und Verteilungs-Panel pro Artikel
4. Übermitteln und Bestätigung
- Zwischenstand im Browser speichern (localStorage), damit nichts verloren geht

### Phase 4 – Google Sheet (ca. ½ Tag)
- `apps-script/Code.gs`: Bestellung prüfen, in `Bestellungen` schreiben bzw. überschreiben, in `Protokoll` anhängen, Blatt `Gesamtbestellung` mit Formeln anlegen
- GET-Endpunkt «wer hat gemeldet» für die Startseite
- Senden mit Lade-Zustand, Fehlerfall mit «Nochmals senden» und «Als Text kopieren»
- Bestellschluss-Sperre in App und Script
- Kurzanleitung `docs/GOOGLE-SHEET.md` für die Einrichtung durch dich

### Phase 5 – Test (ca. ½ Tag)
- iPhone (Safari) und Android (Chrome), kleine Bildschirme ab 360 px
- Lesbarkeit und Kontrast prüfen, Daumen-Bedienung, Offline-Verhalten
- 1–2 Kollegen als Testpiloten durchklicken lassen

### Phase 6 – Go-live
- Link in die Cliquen-WhatsApp-Gruppe stellen
- Bis Bestellschluss Bestellungen einsammeln, danach gesammelt beim Lieferanten bestellen

---

## Lieferobjekte
| Was | Wo |
|---|---|
| Plan | `docs/PLAN.md` |
| SDR (Design-Entscheide) | `docs/SDR.md` |
| Mockups (statisch, nicht funktional) | `mockups/mockups.html` |
| Google-Script + Einrichtungsanleitung (nach Freigabe) | `apps-script/Code.gs`, `docs/GOOGLE-SHEET.md` |
| App (nach Freigabe) | Repo-Root → GitHub Pages |
