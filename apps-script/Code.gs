/**
 * Fliegerstaffel – Bestellungen ins Google Sheet schreiben.
 *
 * Einrichtung: siehe docs/GOOGLE-SHEET.md
 * Artikel, Piloten und Bestellschluss liest das Script direkt von der GitHub-Pages-Seite,
 * damit es nur eine Quelle gibt. Nach Änderungen an artikel.json: Menü «Fliegerstaffel → Blätter neu aufbauen».
 */

const APP_URL = 'https://brutusjam.github.io/fasnacht/';

const BLATT_BESTELLUNGEN = 'Bestellungen';
const BLATT_PROTOKOLL = 'Protokoll';
const BLATT_GESAMT = 'Gesamtbestellung';

// ---------- Web-App ----------

function doGet(e) {
  try {
    if (e && e.parameter && e.parameter.aktion === 'status') {
      const blatt = SpreadsheetApp.getActive().getSheetByName(BLATT_BESTELLUNGEN);
      const ids = blatt && blatt.getLastRow() > 1
        ? blatt.getRange(2, 2, blatt.getLastRow() - 1, 1).getValues().map(r => String(r[0])).filter(String)
        : [];
      return json({ ok: true, gemeldet: ids });
    }
    return json({ ok: true, info: 'Fliegerstaffel-Funkstation bereit.' });
  } catch (err) {
    return json({ ok: false, code: 'server', fehler: String(err) });
  }
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);
    const daten = ladeDaten();
    if (daten.config.bestellschluss && Date.now() > Date.parse(daten.config.bestellschluss)) {
      return json({ ok: false, code: 'bestellschluss', fehler: 'Bestellschluss vorbei.' });
    }

    const b = JSON.parse(e.postData.contents);
    const pilot = daten.piloten.find(p => p.id === b.pilot);
    if (!pilot) return json({ ok: false, code: 'ungueltig', fehler: 'Unbekannter Pilot.' });

    const werte = [];
    let total = 0;
    for (const a of daten.artikel) {
      const pos = (b.positionen || []).find(x => x.artikel === a.id);
      if (!pos) { werte.push(''); continue; }
      if (!pos.ja) { werte.push(a.gruppe === 'optional' ? 'selber' : 'hat schon'); continue; }
      if (a.groessen) {
        if (a.groessen.indexOf(pos.groesse) === -1) return json({ ok: false, code: 'ungueltig', fehler: 'Ungültige Grösse bei ' + a.name + '.' });
        werte.push(pos.groesse);
      } else {
        werte.push('Ja');
      }
      total += a.preis;
    }
    const bemerkung = sicher(String(b.bemerkung || '').slice(0, 500));
    const jetzt = new Date();
    const zeile = [jetzt, pilot.id, pilot.name].concat(werte, [Math.round(total * 100) / 100, bemerkung]);

    aufbauen(daten, false);
    const ss = SpreadsheetApp.getActive();

    // Bestellungen: eine Zeile pro Pilot (überschreiben)
    const best = ss.getSheetByName(BLATT_BESTELLUNGEN);
    const n = best.getLastRow();
    let ziel = n + 1;
    if (n > 1) {
      const ids = best.getRange(2, 2, n - 1, 1).getValues();
      const i = ids.findIndex(r => r[0] === pilot.id);
      if (i >= 0) ziel = i + 2;
    }
    best.getRange(ziel, 1, 1, zeile.length).setValues([zeile]);

    // Protokoll: jede Übermittlung
    ss.getSheetByName(BLATT_PROTOKOLL).appendRow(zeile);

    return json({ ok: true, total: total });
  } catch (err) {
    return json({ ok: false, code: 'server', fehler: 'Fehler in der Funkstation: ' + err });
  } finally {
    lock.releaseLock();
  }
}

// ---------- Blätter ----------

function onOpen() {
  SpreadsheetApp.getUi().createMenu('Fliegerstaffel')
    .addItem('Blätter neu aufbauen', 'blaetterNeuAufbauen')
    .addToUi();
}

function blaetterNeuAufbauen() {
  aufbauen(ladeDaten(), true);
}

/** Legt fehlende Blätter an. Mit neu=true werden Kopfzeilen und Gesamtbestellung neu geschrieben. */
function aufbauen(daten, neu) {
  const ss = SpreadsheetApp.getActive();
  const kopf = ['Zeitstempel', 'Pilot-ID', 'Pilot'].concat(daten.artikel.map(a => a.name), ['Total CHF', 'Bemerkung']);

  [BLATT_BESTELLUNGEN, BLATT_PROTOKOLL].forEach(name => {
    let blatt = ss.getSheetByName(name);
    const fehlt = !blatt;
    if (fehlt) blatt = ss.insertSheet(name);
    if (fehlt || neu) {
      blatt.getRange(1, 1, 1, kopf.length).setValues([kopf]).setFontWeight('bold').setBackground('#e6ead6');
      blatt.setFrozenRows(1);
      blatt.getRange('A:A').setNumberFormat('dd.mm.yyyy hh:mm');
    }
  });

  let gesamt = ss.getSheetByName(BLATT_GESAMT);
  if (gesamt && !neu) return;
  if (!gesamt) gesamt = ss.insertSheet(BLATT_GESAMT);
  gesamt.clear();

  const zeilen = [['Artikel', 'Grösse', 'Anzahl', 'Preis CHF', 'Summe CHF']];
  daten.artikel.forEach((a, i) => {
    const spalte = spaltenBuchstabe(4 + i); // Artikel ab Spalte D in «Bestellungen»
    const bereich = BLATT_BESTELLUNGEN + '!' + spalte + '2:' + spalte;
    const varianten = a.groessen || ['Ja'];
    varianten.forEach(g => {
      const r = zeilen.length + 1;
      // Formeln über Apps Script immer in englischer Schreibweise (Komma), unabhängig von der Sprache des Sheets
      zeilen.push([a.name, a.groessen ? g : '–', '=COUNTIF(' + bereich + ',"' + g + '")', a.preis, '=C' + r + '*D' + r]);
    });
  });
  const letzte = zeilen.length;
  zeilen.push(['Total', '', '=SUM(C2:C' + letzte + ')', '', '=SUM(E2:E' + letzte + ')']);
  const fertig = zeilen;
  gesamt.getRange(1, 1, fertig.length, 5).setValues(fertig);
  gesamt.getRange(1, 1, 1, 5).setFontWeight('bold').setBackground('#e6ead6');
  gesamt.getRange(fertig.length, 1, 1, 5).setFontWeight('bold').setBackground('#f1e8cc');
  gesamt.getRange(2, 4, fertig.length - 1, 2).setNumberFormat('0.00');
  gesamt.setFrozenRows(1);
  gesamt.autoResizeColumns(1, 5);
}

// ---------- Hilfen ----------

function ladeDaten() {
  const cache = CacheService.getScriptCache();
  const gecacht = cache.get('daten');
  if (gecacht) return JSON.parse(gecacht);
  const holen = name => {
    const res = UrlFetchApp.fetch(APP_URL + 'data/' + name + '.json?t=' + Date.now(), { muteHttpExceptions: true });
    if (res.getResponseCode() !== 200) throw new Error(name + '.json nicht erreichbar (' + res.getResponseCode() + ')');
    return JSON.parse(res.getContentText('UTF-8'));
  };
  const daten = { artikel: holen('artikel'), piloten: holen('piloten'), config: holen('config') };
  cache.put('daten', JSON.stringify(daten), 300); // 5 Minuten
  return daten;
}

function sicher(text) {
  // Verhindert, dass Text als Formel interpretiert wird
  return /^[=+\-@]/.test(text) ? "'" + text : text;
}

function spaltenBuchstabe(n) {
  let s = '';
  while (n > 0) { const m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); }
  return s;
}

function json(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
