/**
 * Raclette an Silvester: nimmt die Antworten aus dem Formular entgegen
 * und schreibt sie in diese Google-Tabelle.
 *
 * @OnlyCurrentDoc  (das Skript darf nur auf diese eine Tabelle zugreifen)
 */

// Einsendeschluss: 28.12.2026, 17:00 Uhr deutsche Zeit.
// Wenn du ihn änderst, ändere ihn auch in index.html.
const FRIST = new Date('2026-12-28T17:00:00+01:00');

const BLATT = 'Antworten';
const MAX_ANTWORTEN = 200; // Schutz gegen Spam

const SPALTEN = ['Zeit', 'Name', 'Ernährung', 'Allergien', 'Käse', 'Fleisch & Fisch',
  'Gemüse', 'Beilagen', 'Soßen', 'Ohne Alkohol', 'Mit Alkohol', 'Bringt mit', 'Wünsche', 'ID'];

/** Einmal von Hand ausführen: legt das Blatt "Antworten" an. */
function einrichten() {
  holeBlatt_();
}

/** Die Seite fragt hier nach der genauen Uhrzeit. Gibt keine Antworten heraus. */
function doGet() {
  return json_({ ok: true, jetzt: Date.now(), offen: Date.now() < FRIST.getTime() });
}

/** Nimmt eine Antwort an. */
function doPost(e) {
  if (Date.now() >= FRIST.getTime()) return json_({ ok: false, grund: 'geschlossen' });

  let d;
  try {
    d = JSON.parse(e.postData.contents);
  } catch (err) {
    return json_({ ok: false, grund: 'ungueltig' });
  }
  if (!d || !String(d.name || '').trim() || !/^[a-z0-9-]{8,64}$/.test(String(d.id || ''))) {
    return json_({ ok: false, grund: 'ungueltig' });
  }

  const zeile = [
    Utilities.formatDate(new Date(), 'Europe/Berlin', 'dd.MM.yyyy HH:mm'),
    text_(d.name, 60), text_(d.ernaehrung, 30), text_(d.allergien, 400),
    liste_(d.kaese), liste_(d.fleisch), liste_(d.gemuese), liste_(d.beilagen), liste_(d.sossen),
    liste_(d.ohneAlkohol), liste_(d.mitAlkohol),
    text_(d.bringtMit, 400), text_(d.wuensche, 1000), String(d.id)
  ];

  // Falls zwei Leute gleichzeitig absenden: schön nacheinander.
  const sperre = LockService.getScriptLock();
  try {
    sperre.waitLock(15000);
  } catch (err) {
    return json_({ ok: false, grund: 'beschaeftigt' });
  }
  try {
    const blatt = holeBlatt_();
    const letzte = blatt.getLastRow();
    const ids = letzte > 1
      ? blatt.getRange(2, SPALTEN.length, letzte - 1, 1).getValues().map(function (r) { return String(r[0]); })
      : [];
    // Gleiche ID = dieselbe Person ändert ihre Antwort: Zeile ersetzen.
    const stelle = ids.indexOf(String(d.id));
    if (stelle < 0 && ids.length >= MAX_ANTWORTEN) return json_({ ok: false, grund: 'voll' });
    const ziel = stelle >= 0 ? stelle + 2 : letzte + 1;
    blatt.getRange(ziel, 1, 1, SPALTEN.length).setNumberFormat('@').setValues([zeile]);
    SpreadsheetApp.flush();
    return json_({ ok: true });
  } finally {
    sperre.releaseLock();
  }
}

function holeBlatt_() {
  const datei = SpreadsheetApp.getActiveSpreadsheet();
  let blatt = datei.getSheetByName(BLATT);
  if (!blatt) blatt = datei.insertSheet(BLATT);
  if (blatt.getLastRow() === 0) {
    blatt.getRange(1, 1, 1, SPALTEN.length).setValues([SPALTEN]).setFontWeight('bold');
    blatt.setFrozenRows(1);
  }
  return blatt;
}

/** Kürzt Text und verhindert, dass eine Eingabe als Formel ausgeführt wird. */
function text_(wert, max) {
  const t = String(wert == null ? '' : wert).trim().slice(0, max);
  return /^[=+\-@']/.test(t) ? "'" + t : t;
}

function liste_(werte) {
  if (!Array.isArray(werte)) return '';
  return text_(werte.slice(0, 30).map(function (w) {
    return String(w).replace(/,/g, ' ').slice(0, 60);
  }).join(', '), 1000);
}

function json_(objekt) {
  return ContentService.createTextOutput(JSON.stringify(objekt))
    .setMimeType(ContentService.MimeType.JSON);
}
