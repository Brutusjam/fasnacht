// Verbindung zum Google Apps Script (Web-App), das ins Google Sheet schreibt.
// Content-Type text/plain, damit der Browser keine CORS-Vorabfrage schickt.

async function mitTimeout(ms, fn) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), ms);
  try { return await fn(ctrl.signal); } finally { clearTimeout(t); }
}

export class SendeFehler extends Error {
  constructor(code, text) { super(text || code); this.code = code; }
}

export async function bestellungSenden(url, bestellung) {
  if (!url) throw new SendeFehler('nicht-eingerichtet');
  let antwort;
  try {
    antwort = await mitTimeout(25000, signal => fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(bestellung),
      redirect: 'follow',
      signal
    }));
  } catch {
    throw new SendeFehler('netz');
  }
  let daten;
  try { daten = await antwort.json(); } catch { throw new SendeFehler('antwort'); }
  if (!daten || !daten.ok) throw new SendeFehler(daten && daten.code || 'server', daten && daten.fehler);
  return daten;
}

// Liefert die IDs der Piloten, die schon gemeldet haben. Fehler werden still ignoriert.
// Liefert die gemeldeten Pilot-IDs – oder null, wenn das Sheet nicht erreichbar ist.
export async function gemeldetLaden(url) {
  if (!url) return null;
  try {
    const antwort = await mitTimeout(10000, signal => fetch(url + (url.includes('?') ? '&' : '?') + 'aktion=status', { signal }));
    const daten = await antwort.json();
    return daten.ok && Array.isArray(daten.gemeldet) ? daten.gemeldet : null;
  } catch {
    return null;
  }
}
