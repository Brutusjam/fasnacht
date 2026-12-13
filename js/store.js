// Zwischenstand pro Pilot im Browser (localStorage) – bleibt beim Neuladen erhalten.
const KEY = 'fliegerstaffel:v1:';

export function laden(pilotId) {
  try {
    const s = JSON.parse(localStorage.getItem(KEY + pilotId));
    if (s && typeof s === 'object' && s.auswahl) return s;
  } catch { /* defekter Eintrag → neu beginnen */ }
  return { auswahl: {}, bemerkung: '', gesendetAm: null, geaendert: false };
}

export function speichern(pilotId, stand) {
  try { localStorage.setItem(KEY + pilotId, JSON.stringify(stand)); } catch { /* privater Modus: ohne Speichern weiter */ }
}

export function loeschen(pilotId) {
  try { localStorage.removeItem(KEY + pilotId); } catch { /* egal */ }
}
