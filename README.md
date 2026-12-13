# Fliegerstaffel – Bestellapp Fasnacht 2027

Mobile Webapp, mit der jeder Pilot seine Kostüm-Bestellung (2.-Weltkrieg-Pilot) zusammenstellt und ans Google Sheet des Staffelchefs schickt.

**Live:** https://brutusjam.github.io/fasnacht/

## Pflege (ohne Programmieren, direkt auf GitHub editierbar)
| Was | Datei |
|---|---|
| Artikel, Preise, Grössen, Bilder | `data/artikel.json` |
| Piloten und Grössen-Vorschläge | `data/piloten.json` |
| Bestellschluss, Sheet-URL, Begründungstext | `data/config.json` |
| Produktfotos | `img/artikel/` (z. B. `jacke.webp`, dann Pfad in `artikel.json` anpassen) |

## Google Sheet
Einrichtung siehe [docs/GOOGLE-SHEET.md](docs/GOOGLE-SHEET.md), Script in [apps-script/Code.gs](apps-script/Code.gs).

## Dokumentation
[Plan](docs/PLAN.md) · [SDR](docs/SDR.md) · [Mockups](mockups/mockups.html)

Reine statische Seite (HTML/CSS/Vanilla JS), kein Build-Schritt.
