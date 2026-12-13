// Fliegerstaffel – Bestellapp. Hash-Routing, keine Abhängigkeiten.
import { laden, speichern, loeschen } from './store.js';
import { bestellungSenden, gemeldetLaden } from './api.js';

const $app = document.getElementById('app');
let D = null;                 // { artikel, piloten, config }
let gemeldet = [];            // IDs aus dem Google Sheet
let entwurf = {};             // Auswahl im aktuellen Schritt, noch nicht bestätigt
let panelOffen = false;
let sendung = null;           // { p, zustand: 'laeuft' | 'fehler', fehler }
let letzteRoute = '';
let innerhalbNavigiert = false;

// ---------- Hilfsfunktionen ----------
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const chf = n => n.toFixed(2);
const pilotVon = id => D.piloten.find(p => p.id === id);
const N = () => D.artikel.length;
const abgelaufen = () => D.config.bestellschluss && Date.now() > Date.parse(D.config.bestellschluss);

function schlussText() {
  if (!D.config.bestellschluss) return '';
  return new Date(D.config.bestellschluss).toLocaleString('de-CH', {
    weekday: 'short', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Zurich'
  });
}
function zeitText(iso) {
  return new Date(iso).toLocaleString('de-CH', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Zurich' });
}

function summe(stand) {
  return D.artikel.reduce((s, a) => s + (stand.auswahl[a.id]?.ja ? a.preis : 0), 0);
}
function offeneArtikel(stand) {
  return D.artikel.filter(a => !stand.auswahl[a.id]);
}

// Grundausrüstung (essentials) soll jeder nehmen; Optionales kann man mitbestellen oder selber besorgen.
const istOptional = a => a.gruppe === 'optional';
const GRUPPE = { essentials: 'Grundausrüstung', optional: 'Optional' };
const neinText = a => istOptional(a) ? 'Schau ich selber' : 'Hab ich schon';

function erstbesteller() {
  return D.piloten.filter(p => p.erstbestellung).map(p => p.name);
}

// ---------- Routing ----------
function route() {
  const roh = location.hash.replace(/^#\/?/, '');
  const [pfad, query] = roh.split('?');
  const teile = pfad.split('/').filter(Boolean);
  const q = new URLSearchParams(query || '');
  if (teile[0] === 'staffel') return { name: 'staffel', p: pilotVon(q.get('p')) ? q.get('p') : null };
  if (teile[0] === 'p' && pilotVon(teile[1])) {
    const p = teile[1];
    if (teile[2] === 'flugbuch') return { name: 'flugbuch', p };
    if (teile[2] === 'senden') return { name: 'senden', p };
    if (teile[2] === 'roger') return { name: 'roger', p };
    const n = parseInt(teile[2] || '1', 10);
    if (n >= 1 && n <= N()) return { name: 'artikel', p, n, zurueck: q.get('r') };
  }
  return { name: 'start' };
}
const go = h => { location.hash = h; };
const ersetze = h => { location.replace(h); };

// Wohin beim Tippen auf den Namen? Angefangene Bestellungen dort fortsetzen.
function startZiel(p) {
  const stand = laden(p);
  if (stand.gesendetAm && !stand.geaendert) return `#/p/${p}/roger`;
  const offen = D.artikel.findIndex(a => !stand.auswahl[a.id]);
  if (offen === -1) return `#/p/${p}/flugbuch`;
  return `#/p/${p}/${offen + 1}`;
}

// ---------- Bausteine ----------
function kopf({ zurueck, klein, titel, schritt, roundel }) {
  const links = roundel
    ? '<div class="roundel" aria-hidden="true"></div>'
    : `<button class="back" data-act="zurueck" data-ziel="${esc(zurueck || '')}" aria-label="Zurück">‹</button>`;
  let balken = '';
  if (schritt) {
    balken = '<div class="progress" aria-hidden="true">' +
      D.artikel.map((_, i) => `<i class="${i + 1 < schritt ? 'done' : i + 1 === schritt ? 'now' : schritt > N() ? 'done' : ''}"></i>`).join('') +
      '</div>';
  }
  return `<header class="head"><div class="row">${links}<div><small>${esc(klein).split(' · ').map(t => `<span class="nw">${t}</span>`).join(' · ')}</small><h1 tabindex="-1">${esc(titel)}</h1></div></div>${balken}</header>`;
}

function bild(a) {
  const platzhalter = /\.svg$/i.test(a.bild || '');
  return `<div class="photo">
    <span class="corner c1"></span><span class="corner c2"></span><span class="corner c3"></span><span class="corner c4"></span>
    ${a.bild ? `<img src="${esc(a.bild)}" alt="${esc(a.name)}" class="${platzhalter ? 'platzhalter' : ''}">` : ''}
  </div>`;
}

function schlussBanner() {
  return abgelaufen()
    ? `<div class="banner" role="alert"><b>BESTELLSCHLUSS VORBEI</b>Seit ${esc(schlussText())} können keine Bestellungen mehr gesendet werden. Melde dich direkt beim Staffelchef.</div>`
    : '';
}

// ---------- Screens ----------
function screenStart() {
  const c = D.config;
  const plates = D.piloten.map(p => {
    const lokal = laden(p.id).gesendetAm;
    const ist = gemeldet.includes(p.id) || lokal;
    return `<button class="plate" data-go="${startZiel(p.id)}">${esc(p.name)}${ist ? '<span class="stamp mini">Gemeldet</span>' : ''}</button>`;
  }).join('');
  return `<div class="screen">
    ${kopf({ roundel: true, klein: `${c.titel} · ${c.untertitel}`, titel: 'Einsatzbefehl' })}
    <main class="content">
      ${schlussBanner()}
      <div class="doc">
        <span class="stamp" style="position:absolute;right:10px;top:-12px">Streng geheim</span>
        <p class="label">Befehl Nr. 1</p>
        <p><b>Pilot, melde dich zum Dienst!</b><br>Wähle deinen Namen. Wir haben deine Grössen aus der Erstbestellung vorbereitet – du musst nur noch bestätigen.</p>
      </div>
      <p class="label" style="margin-top:22px">Wer bist du?</p>
      <div class="pilots">${plates}</div>
      <button class="linkbtn" data-go="#/staffel">Grössentabelle der Staffel ▸</button>
    </main>
    <footer class="bar"><div class="sum" style="margin:0"><span>Bestellschluss</span><b>${esc(schlussText())}</b></div></footer>
  </div>`;
}

function screenStaffel(r) {
  const spalten = D.artikel.filter(a => a.groessen);
  const ohne = D.artikel.filter(a => !a.groessen).map(a => a.name);
  const optionale = D.artikel.filter(istOptional).map(a => a.name);
  const zeilen = D.piloten.map(p => {
    const cls = [p.erstbestellung ? 'first' : '', p.id === r.p ? 'you' : ''].join(' ').trim();
    const zellen = spalten.map(a => {
      const v = p.empfehlung?.[a.id];
      return typeof v === 'string' ? `<td>${esc(v)}</td>` : '<td class="na">–</td>';
    }).join('');
    return `<tr class="${cls}"><td>${esc(p.name)}${p.erstbestellung ? ' ★' : ''}</td>${zellen}</tr>`;
  }).join('');
  const erst = erstbesteller();
  return `<div class="screen">
    ${kopf({ zurueck: r.p ? `#/p/${r.p}/1` : '#/', klein: `${D.config.titel} · alle Piloten`, titel: 'Grössentabelle' })}
    <main class="content">
      ${D.config.begruendung ? `<div class="doc"><p class="label">So haben wir entschieden</p><p>${esc(D.config.begruendung)}</p></div>` : ''}
      <table class="tbl">
        <thead><tr><th>Pilot</th>${spalten.map(a => `<th>${esc(a.name)}</th>`).join('')}</tr></thead>
        <tbody>${zeilen}</tbody>
      </table>
      <p class="legend">${erst.length ? `<b>★ Erstbestellung</b> (${esc(erst.join(', '))}) · ` : ''}übrige = Vorschlag · – = selbst wählen${ohne.length ? ` · Ohne Grösse: ${esc(ohne.join(', '))}` : ''}${optionale.length ? ` · Optional: ${esc(optionale.join(', '))}` : ''}</p>
    </main>
  </div>`;
}

function auswahlImSchritt(p, a, stand) {
  const key = p + ':' + a.id;
  if (key in entwurf) return entwurf[key];
  const s = stand.auswahl[a.id];
  const rec = pilotVon(p).empfehlung?.[a.id];
  if (a.groessen) {
    if (s) return s.ja ? s.groesse : null;
    return typeof rec === 'string' && a.groessen.includes(rec) ? rec : null;
  }
  if (s) return s.ja ? 'ja' : 'nein';
  return rec === true ? 'ja' : null;
}

function screenArtikel(r) {
  const a = D.artikel[r.n - 1];
  const pil = pilotVon(r.p);
  const stand = laden(r.p);
  const rec = pil.empfehlung?.[a.id];
  const wahl = auswahlImSchritt(r.p, a, stand);
  const zurueck = r.zurueck === 'fb' ? `#/p/${r.p}/flugbuch` : r.n > 1 ? `#/p/${r.p}/${r.n - 1}` : '#/';

  const opt = istOptional(a);
  const gruppenHinweis = opt
    ? '<div class="gruppe opt"><b>Optional</b>Kannst du über den Staffelchef mitbestellen – oder selber schauen.</div>'
    : '<div class="gruppe"><b>Grundausrüstung</b>Gehört zum Kostüm – bitte nehmen, ausser du hast es schon.</div>';
  const artikelHinweis = a.hinweis
    ? `<div class="banner info" style="margin:12px 0 0"><b>ACHTUNG</b>${esc(a.hinweis)}</div>`
    : '';

  let mitte, knoepfe;
  if (a.groessen) {
    let hint;
    if (pil.erstbestellung && typeof rec === 'string') hint = `Grösse <b>${esc(rec)}</b> ist deine Grösse aus der Erstbestellung.`;
    else if (typeof rec === 'string') hint = `Grösse <b>${esc(rec)}</b> haben wir anhand der Erstbestellung für dich ausgesucht. Passt sie nicht? Tipp einfach eine andere an.`;
    else hint = opt ? 'Wenn du mitbestellst, wähl bitte deine Grösse.' : 'Für diesen Artikel haben wir keine Empfehlung. Bitte wähl deine Grösse.';
    const abgewaehlt = stand.auswahl[a.id] && !stand.auswahl[a.id].ja && !((r.p + ':' + a.id) in entwurf);
    mitte = `${gruppenHinweis}<p class="hint">${hint}</p>${artikelHinweis}
      ${abgewaehlt ? `<div class="banner info" style="margin:12px 0 0"><b>AKTUELL: ${esc(neinText(a).toUpperCase())}</b>Tipp eine Grösse an, falls du es doch ${opt ? 'mitbestellen willst' : 'brauchst'}.</div>` : ''}
      <p class="label" style="margin-top:16px" id="lbl-gr">Grösse wählen</p>
      <div class="chips" role="radiogroup" aria-labelledby="lbl-gr">
        ${a.groessen.map(g => `<button class="chip" role="radio" aria-checked="${g === wahl}" data-act="groesse" data-wert="${esc(g)}">${esc(g)}${g === rec ? '<span class="badge">EMPFOHLEN</span>' : ''}</button>`).join('')}
      </div>
      <div class="center"><button class="minilink" data-act="panel" style="margin-top:8px">Grössen deiner Kameraden ansehen</button></div>`;
    knoepfe = `<button class="btn sec" data-act="nein">${esc(neinText(a))}</button>
      <button class="btn pri" data-act="ja" ${wahl ? '' : 'disabled'}>${!wahl ? 'Grösse wählen' : opt ? 'Mitbestellen ▸' : 'Passt ▸'}</button>`;
  } else {
    mitte = `${gruppenHinweis}<p class="hint">Einheitsgrösse – kein Grössenentscheid nötig.</p>${artikelHinweis}
      <div role="radiogroup" aria-label="${esc(a.name)} bestellen?">
        <button class="choice" role="radio" aria-checked="${wahl === 'ja'}" data-act="wahl" data-wert="ja"><span class="box">${wahl === 'ja' ? '✓' : ''}</span>${opt ? 'Ja, mitbestellen' : 'Ja, brauch ich'}</button>
        <button class="choice" role="radio" aria-checked="${wahl === 'nein'}" data-act="wahl" data-wert="nein"><span class="box">${wahl === 'nein' ? '✓' : ''}</span>${esc(neinText(a))}</button>
      </div>`;
    knoepfe = `<button class="btn pri" data-act="weiter" ${wahl ? '' : 'disabled'}>Weiter ▸</button>`;
  }

  return `<div class="screen">
    ${kopf({ zurueck, klein: `Pilot ${pil.name} · Einsatz ${r.n} / ${N()}`, titel: GRUPPE[a.gruppe] || 'Ausrüstung', schritt: r.n })}
    <main class="content">
      ${bild(a)}
      <div class="item-title"><h2>${esc(a.name)}</h2><span class="price">CHF ${chf(a.preis)}</span></div>
      ${mitte}
    </main>
    <footer class="bar">
      <div class="sum"><span>Bisher im Gepäck</span><b>CHF ${chf(summe(stand))}</b></div>
      <div class="btns">${knoepfe}</div>
    </footer>
    ${panelOffen && a.groessen ? staffelPanel(r.p, a, wahl) : ''}
  </div>`;
}

function staffelPanel(p, a, wahl) {
  const gruppen = new Map(a.groessen.map(g => [g, []]));
  const ohne = [];
  for (const pil of D.piloten) {
    const v = pil.empfehlung?.[a.id];
    if (typeof v === 'string' && gruppen.has(v)) gruppen.get(v).push(pil); else ohne.push(pil);
  }
  const kurz = a.groessen.length > 6;
  const name = pil => `<i class="${pil.id === p ? 'you' : pil.erstbestellung ? 'first' : ''}">${esc(pil.name)}${pil.erstbestellung ? ' ★' : ''}${pil.id === p ? ' (du)' : ''}</i>`;
  const zeilen = [...gruppen].filter(([, l]) => !kurz || l.length).map(([g, l]) =>
    `<div class="dist ${g === wahl ? 'me' : ''} ${l.length ? '' : 'empty'}"><span class="sz">${esc(g)}</span><span class="names">${l.length ? l.map(name).join('') : '–'}</span></div>`
  ).join('');
  const erst = erstbesteller();
  return `<div class="dim" data-act="panel-zu"></div>
  <section class="panel" role="dialog" aria-modal="true" aria-label="${esc(a.name)} – Grössen der Staffel">
    <div class="grip"></div>
    <div style="display:flex;justify-content:space-between;align-items:center">
      <h3>${esc(a.name)} · Staffel</h3><button class="minilink" data-act="panel-zu">✕ Schliessen</button></div>
    <p class="hint" style="margin:0 0 10px">So sind die vorgeschlagenen Grössen in der Staffel verteilt.</p>
    ${zeilen}
    ${ohne.length ? `<div class="dist empty"><span class="sz">?</span><span class="names">Ohne Vorschlag: ${ohne.map(x => esc(x.name) + (x.id === p ? ' (du)' : '')).join(', ')}</span></div>` : ''}
    <p class="legend">${erst.length ? `<b>★ Erstbestellung</b> – ${esc(erst.join(', '))}. ` : ''}Alle anderen Grössen sind Vorschläge, die wir daraus abgeleitet haben.${a.hinweis ? ` <b>${esc(a.hinweis)}</b>` : ''}</p>
    <button class="linkbtn" data-go="#/staffel?p=${esc(p)}">Ganze Grössentabelle ▸</button>
  </section>`;
}

function screenFlugbuch(r) {
  const pil = pilotVon(r.p);
  const stand = laden(r.p);
  const offen = offeneArtikel(stand);
  let letzteGruppe = null;
  const zeilen = D.artikel.map((a, i) => {
    const s = stand.auswahl[a.id];
    const rec = pil.empfehlung?.[a.id];
    const ziel = `#/p/${r.p}/${i + 1}?r=fb`;
    let titel = '';
    if (a.gruppe && a.gruppe !== letzteGruppe) {
      letzteGruppe = a.gruppe;
      titel = `<p class="gruppen-titel">${esc(GRUPPE[a.gruppe] || a.gruppe)}</p>`;
    }
    if (!s) return titel + `<button class="line open" data-go="${ziel}"><span class="nm">${esc(a.name)}</span><span class="sz">offen</span><span class="pr">–</span></button>`;
    if (!s.ja) return titel + `<button class="line off" data-go="${ziel}"><span class="nm">${esc(a.name)}</span><span class="sz">${esc(neinText(a).toLowerCase())}</span><span class="pr">${chf(a.preis)}</span></button>`;
    const abw = a.groessen && typeof rec === 'string' && s.groesse !== rec ? `<span class="dev">Vorgeschlagen war ${esc(rec)}</span>` : '';
    return titel + `<button class="line" data-go="${ziel}"><span class="nm">${esc(a.name)}${abw}</span><span class="sz">${a.groessen ? esc(s.groesse) : '✓'}</span><span class="pr">${chf(a.preis)}</span></button>`;
  }).join('');
  const schonGesendet = stand.gesendetAm
    ? `<div class="banner info"><b>${stand.geaendert ? 'ÄNDERUNG NOCH NICHT GESENDET' : 'BEREITS GESENDET'}</b>Gesendet am ${esc(zeitText(stand.gesendetAm))}. ${stand.geaendert ? 'Sende nochmals, damit deine Änderung ankommt.' : 'Wenn du etwas änderst, sende einfach nochmals – die alte Bestellung wird ersetzt.'}</div>`
    : '';
  const sperre = offen.length > 0 || abgelaufen();
  return `<div class="screen">
    ${kopf({ zurueck: `#/p/${r.p}/${N()}`, klein: `Pilot ${pil.name} · Kontrolle`, titel: 'Flugbuch', schritt: N() + 1 })}
    <main class="content">
      ${schlussBanner()}${schonGesendet}
      <p class="label">Deine Bestellung · Zeile antippen zum Ändern</p>
      <div class="log">${zeilen}</div>
      <div class="total"><span>TOTAL CHF</span><b>${chf(summe(stand))}</b></div>
      <label class="label" for="bemerkung" style="display:block;margin-top:16px">Funknotiz an den Staffelchef (optional)</label>
      <textarea id="bemerkung" maxlength="500" placeholder="z. B. «Hose lieber eine Nummer grösser, falls knapp»">${esc(stand.bemerkung)}</textarea>
      <div class="center"><button class="minilink" data-act="reset" style="margin-top:14px">Alles zurücksetzen</button></div>
    </main>
    <footer class="bar">
      ${offen.length ? `<div class="sum"><span>Noch offen</span><b>${offen.length} Artikel</b></div>` : ''}
      <button class="btn pri" style="width:100%" data-act="absenden" ${sperre ? 'disabled' : ''}>Funkspruch absetzen</button>
    </footer>
  </div>`;
}

function bestellText(p) {
  const pil = pilotVon(p);
  const stand = laden(p);
  const zeilen = D.artikel.map(a => {
    const s = stand.auswahl[a.id];
    if (!s || !s.ja) return `${a.name}: ${neinText(a).toLowerCase()}`;
    const rec = pil.empfehlung?.[a.id];
    const abw = a.groessen && typeof rec === 'string' && s.groesse !== rec ? ` (Vorschlag ${rec})` : '';
    return `${a.name}: ${a.groessen ? s.groesse : 'Ja'} – ${chf(a.preis)}${abw}`;
  });
  return [`${D.config.titel.toUpperCase()} – BESTELLUNG`, `Pilot: ${pil.name}`, '', ...zeilen, '', `TOTAL CHF ${chf(summe(stand))}`,
    stand.bemerkung ? `Notiz: ${stand.bemerkung}` : ''].filter((z, i, l) => z !== '' || l[i - 1] !== '').join('\n').trim();
}

const FEHLERTEXT = {
  'nicht-eingerichtet': 'Die Funkstation (Google Sheet) ist noch nicht eingerichtet.',
  'netz': 'Keine Verbindung. Prüf deinen Empfang und versuch es nochmals.',
  'antwort': 'Die Funkstation hat unverständlich geantwortet.',
  'bestellschluss': 'Der Bestellschluss ist vorbei.'
};

function screenSenden(r) {
  const pil = pilotVon(r.p);
  if (!sendung || sendung.p !== r.p) { ersetze(`#/p/${r.p}/flugbuch`); return ''; }
  if (sendung.zustand === 'laeuft') {
    return `<div class="screen">
      ${kopf({ roundel: true, klein: `Pilot ${pil.name} · Übermittlung`, titel: 'Funkspruch' })}
      <main class="content center"><div class="spinner" role="status" aria-label="Wird gesendet"></div>
        <p class="label" style="margin-top:16px">Funkspruch wird gesendet …</p></main>
    </div>`;
  }
  const f = sendung.fehler;
  const text = FEHLERTEXT[f.code] || f.message || 'Unbekannter Fehler.';
  return `<div class="screen">
    ${kopf({ zurueck: `#/p/${r.p}/flugbuch`, klein: `Pilot ${pil.name} · Übermittlung`, titel: 'Funkspruch' })}
    <main class="content">
      <div class="banner" role="alert"><b>FUNKVERBINDUNG GESTÖRT</b>${esc(text)} Deine Bestellung ist auf dem Handy gespeichert.</div>
      <p class="hint">Notlösung: Text kopieren und per WhatsApp an den Staffelchef schicken.</p>
      <div class="telex">${esc(bestellText(r.p))}</div>
    </main>
    <footer class="bar"><div class="stack">
      <button class="btn pri" data-act="absenden" ${abgelaufen() ? 'disabled' : ''}>Nochmals senden</button>
      <button class="btn sec" data-act="kopieren">Als Text kopieren</button>
    </div></footer>
  </div>`;
}

function screenRoger(r) {
  const pil = pilotVon(r.p);
  const stand = laden(r.p);
  if (!stand.gesendetAm) { ersetze(`#/p/${r.p}/flugbuch`); return ''; }
  const anzahl = D.artikel.filter(a => stand.auswahl[a.id]?.ja).length;
  return `<div class="screen">
    ${kopf({ roundel: true, klein: `${D.config.titel} · ${D.config.untertitel}`, titel: 'Meldung erhalten' })}
    <main class="content center roger">
      <div style="margin-top:30px;display:flex;justify-content:center;position:relative">
        <div class="roundel big" aria-hidden="true"></div>
        <span class="stamp" style="position:absolute;bottom:-14px;font-size:22px;background:rgba(241,232,204,.85)">Genehmigt</span>
      </div>
      <h2>ROGER, ${esc(pil.name.toUpperCase())}!</h2>
      <p style="font-size:16px;line-height:1.5;margin:8px 10px 0">Deine Bestellung ist im Staffelbuch eingetragen. Der Staffelchef bestellt nach dem Bestellschluss für alle gemeinsam.</p>
      <div class="doc" style="margin-top:22px;text-align:left">
        <p class="label">Dein Anteil</p>
        <p style="display:flex;justify-content:space-between;align-items:baseline;margin-top:4px">
          <span>${anzahl} Artikel</span><b style="font-family:var(--f-titel);font-weight:400;font-size:24px;color:var(--oliv-dk)">CHF ${chf(summe(stand))}</b></p>
        <p class="hint">Gesendet am ${esc(zeitText(stand.gesendetAm))}</p>
      </div>
    </main>
    <footer class="bar"><div class="btns">
      <button class="btn sec" data-go="#/p/${r.p}/flugbuch">Ändern</button>
      <button class="btn sec" data-go="#/">Startseite</button>
    </div></footer>
  </div>`;
}

// ---------- Rendern ----------
function render() {
  const r = route();
  const schluessel = location.hash;
  const neueSeite = schluessel !== letzteRoute;
  if (neueSeite) { panelOffen = false; letzteRoute = schluessel; }
  const html = {
    start: screenStart, staffel: screenStaffel, artikel: screenArtikel,
    flugbuch: screenFlugbuch, senden: screenSenden, roger: screenRoger
  }[r.name](r);
  if (html === '') return; // Weiterleitung läuft
  $app.innerHTML = html;
  document.body.style.overflow = panelOffen ? 'hidden' : '';
  if (neueSeite) {
    window.scrollTo(0, 0);
    $app.querySelector('h1')?.focus({ preventScroll: true });
  }
}

function toast(text) {
  const t = document.createElement('div');
  t.className = 'toast'; t.setAttribute('role', 'status'); t.textContent = text;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 3200);
}

async function kopieren(text) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); } finally { ta.remove(); }
  }
  toast('Kopiert – jetzt per WhatsApp an den Staffelchef schicken.');
}

async function absenden(p) {
  const stand = laden(p);
  const bestellung = {
    pilot: p,
    positionen: D.artikel.map(a => {
      const s = stand.auswahl[a.id];
      return { artikel: a.id, ja: !!s?.ja, groesse: s?.ja && a.groessen ? s.groesse : null };
    }),
    bemerkung: stand.bemerkung || '',
    total: summe(stand)
  };
  sendung = { p, zustand: 'laeuft' };
  if (location.hash.startsWith(`#/p/${p}/senden`)) render(); else go(`#/p/${p}/senden`);
  try {
    await bestellungSenden(D.config.sheetUrl, bestellung);
    const neu = laden(p);
    neu.gesendetAm = new Date().toISOString();
    neu.geaendert = false;
    speichern(p, neu);
    if (!gemeldet.includes(p)) gemeldet.push(p);
    sendung = null;
    ersetze(`#/p/${p}/roger`);
  } catch (e) {
    sendung = { p, zustand: 'fehler', fehler: e };
    render();
  }
}

function aktion(el) {
  const r = route();
  const act = el.dataset.act;

  if (act === 'zurueck') {
    if (innerhalbNavigiert && r.name === 'staffel') { history.back(); return; }
    go(el.dataset.ziel || '#/');
    return;
  }
  if (act === 'panel') { panelOffen = true; render(); $app.querySelector('.panel button')?.focus(); return; }
  if (act === 'panel-zu') { panelOffen = false; render(); return; }
  if (act === 'kopieren') { kopieren(bestellText(r.p)); return; }
  if (act === 'absenden') { if (!abgelaufen()) absenden(r.p); return; }
  if (act === 'reset') {
    if (confirm('Deine Auswahl auf diesem Handy zurücksetzen? Eine bereits gesendete Bestellung bleibt beim Staffelchef bestehen.')) {
      loeschen(r.p);
      Object.keys(entwurf).filter(k => k.startsWith(r.p + ':')).forEach(k => delete entwurf[k]);
      go(`#/p/${r.p}/1`);
    }
    return;
  }

  if (r.name !== 'artikel') return;
  const a = D.artikel[r.n - 1];
  const key = r.p + ':' + a.id;

  if (act === 'groesse' || act === 'wahl') { entwurf[key] = el.dataset.wert; render(); return; }

  const stand = laden(r.p);
  let neu;
  if (act === 'nein') neu = { ja: false, groesse: null };
  if (act === 'ja') {
    const g = auswahlImSchritt(r.p, a, stand);
    if (!g) return;
    neu = { ja: true, groesse: g };
  }
  if (act === 'weiter') {
    const w = auswahlImSchritt(r.p, a, stand);
    if (!w) return;
    neu = { ja: w === 'ja', groesse: null };
  }
  if (!neu) return;
  const alt = stand.auswahl[a.id];
  if (stand.gesendetAm && JSON.stringify(alt) !== JSON.stringify(neu)) stand.geaendert = true;
  stand.auswahl[a.id] = neu;
  speichern(r.p, stand);
  delete entwurf[key];
  const naechstes = r.zurueck === 'fb' || r.n >= N() ? `#/p/${r.p}/flugbuch` : `#/p/${r.p}/${r.n + 1}`;
  go(naechstes);
}

// ---------- Start ----------
async function init() {
  try {
    const [artikel, piloten, config] = await Promise.all(['artikel', 'piloten', 'config'].map(n =>
      fetch(`data/${n}.json`, { cache: 'no-cache' }).then(res => { if (!res.ok) throw new Error(n); return res.json(); })));
    D = { artikel, piloten, config };
  } catch {
    $app.innerHTML = '<div class="screen"><main class="content"><div class="banner" role="alert"><b>FUNKSTILLE</b>Die Daten konnten nicht geladen werden. Bitte Seite neu laden.</div></main></div>';
    return;
  }
  document.title = `${D.config.titel} – Einsatzbefehl`;

  $app.addEventListener('click', e => {
    const el = e.target.closest('[data-go],[data-act]');
    if (!el || el.disabled) return;
    if (el.dataset.go) { go(el.dataset.go); return; }
    aktion(el);
  });
  $app.addEventListener('input', e => {
    if (e.target.id !== 'bemerkung') return;
    const p = route().p;
    const stand = laden(p);
    stand.bemerkung = e.target.value.slice(0, 500);
    if (stand.gesendetAm) stand.geaendert = true;
    speichern(p, stand);
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && panelOffen) { panelOffen = false; render(); }
  });
  window.addEventListener('hashchange', () => { innerhalbNavigiert = true; render(); });

  render();
  const vomSheet = await gemeldetLaden(D.config.sheetUrl);
  if (!vomSheet) return;      // Sheet nicht erreichbar: lokalen Stand behalten
  gemeldet = vomSheet;
  // Das Sheet ist massgebend: Wurde eine Bestellung dort gelöscht, gilt sie
  // auch auf diesem Handy als nicht gesendet. Die Auswahl bleibt erhalten.
  let geaendert = false;
  for (const pil of D.piloten) {
    const stand = laden(pil.id);
    if (stand.gesendetAm && !gemeldet.includes(pil.id)) {
      stand.gesendetAm = null;
      stand.geaendert = false;
      speichern(pil.id, stand);
      geaendert = true;
    }
  }
  if (geaendert || gemeldet.length) render();
}

init();
