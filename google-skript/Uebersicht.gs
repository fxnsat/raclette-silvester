/**
 * Übersicht und Einkaufsliste für die Raclette-Tabelle.
 * Gehört als zweite Datei neben Code.gs in dasselbe Apps-Script-Projekt.
 * Wird bei jedem Öffnen der Tabelle neu berechnet, oder über das Menü "Raclette".
 */

const BLATT_UEBERSICHT = 'Übersicht';
const BLATT_EINKAUF = 'Einkaufsliste';
const ZELLE_PERSONEN = 'C3'; // hier kann man die Personenzahl von Hand eintragen

/**
 * So wird geschätzt:
 * Jede Person bekommt pro Kategorie eine Anzahl Portionen (portionen), verteilt auf alles,
 * was sie angekreuzt hat. Von einer Sorte höchstens "max" Portionen.
 * Artikel: [Einkaufsname, Menge pro Portion, Einheit, Packungsgröße, Packungsname]
 */
const KATEGORIEN = [
  { spalte: 'Käse', portionen: 2, max: 2, artikel: {
    'Raclettekäse klassisch': [['Raclettekäse klassisch', 110, 'g', 400, 'Packung']],
    'Raclette mit Pfeffer': [['Raclette mit Pfeffer', 110, 'g', 200, 'Packung']],
    'Raclette geräuchert': [['Raclette geräuchert', 110, 'g', 200, 'Packung']],
    'Mozzarella': [['Mozzarella', 110, 'g', 125, 'Kugel']],
    'Gouda': [['Gouda', 110, 'g', 200, 'Packung']],
    'Camembert': [['Camembert', 110, 'g', 250, 'Packung']],
    'Feta': [['Feta', 110, 'g', 200, 'Packung']],
    'Ziegenkäse': [['Ziegenkäse', 110, 'g', 150, 'Packung']],
    'Veganer Käse': [['Veganer Käse', 110, 'g', 150, 'Packung']] } },
  { spalte: 'Fleisch & Fisch', portionen: 2, max: 1.5, artikel: {
    'Kochschinken': [['Kochschinken', 75, 'g', 200, 'Packung']],
    'Salami': [['Salami', 75, 'g', 100, 'Packung']],
    'Speck': [['Speck', 75, 'g', 125, 'Packung']],
    'Hähnchen': [['Hähnchenbrust', 75, 'g', 400, 'Packung']],
    'Rind': [['Rindfleisch', 75, 'g', 300, 'Packung']],
    'Hackbällchen': [['Hackbällchen', 75, 'g', 300, 'Packung']],
    'Garnelen': [['Garnelen', 75, 'g', 225, 'Packung']],
    'Lachs': [['Lachs', 75, 'g', 200, 'Packung']],
    'Thunfisch': [['Thunfisch', 75, 'g', 150, 'Dose']] } },
  { spalte: 'Gemüse', portionen: 4, max: 1.5, artikel: {
    'Paprika': [['Paprika', 60, 'g', 500, 'Packung']],
    'Champignons': [['Champignons', 60, 'g', 250, 'Schale']],
    'Zucchini': [['Zucchini', 60, 'g', 250, 'Stück']],
    'Tomaten': [['Tomaten', 60, 'g', 500, 'Schale']],
    'Mais': [['Mais', 60, 'g', 285, 'Dose']],
    'Maiskölbchen': [['Maiskölbchen', 60, 'g', 190, 'Glas']],
    'Spargel (aus dem Glas)': [['Spargel', 60, 'g', 200, 'Glas']],
    'Kidneybohnen': [['Kidneybohnen', 60, 'g', 250, 'Dose']],
    'Zwiebeln': [['Zwiebeln', 40, 'g', 500, 'Netz']],
    'Brokkoli': [['Brokkoli', 60, 'g', 500, 'Stück']],
    'Spinat': [['Spinat', 40, 'g', 250, 'Packung']],
    'Jalapeños': [['Jalapeños', 20, 'g', 150, 'Glas']],
    'Oliven': [['Oliven', 30, 'g', 150, 'Glas']],
    'Ananas': [['Ananas', 60, 'g', 340, 'Dose']] } },
  { spalte: 'Beilagen', portionen: 2, max: 1, artikel: {
    'Kartoffeln': [['Kartoffeln', 250, 'g', 1500, 'Netz']],
    'Süßkartoffeln': [['Süßkartoffeln', 200, 'g', 1000, 'Netz']],
    'Baguette': [['Baguette', 90, 'g', 250, 'Stück']],
    'Grüner Salat': [['Grüner Salat', 50, 'g', 150, 'Beutel']],
    'Nudelsalat': [['Nudelsalat', 150, 'g', 400, 'Packung']],
    'Gewürzgurken': [['Gewürzgurken', 50, 'g', 360, 'Glas']],
    'Eier': [['Eier', 1, 'Stück', 10, 'Packung']] } },
  { spalte: 'Soßen', portionen: 3, max: 1.5, artikel: {
    'Kräuterquark': [['Kräuterquark', 60, 'g', 200, 'Becher']] },
    sonst: [30, 'ml', 250, 'Flasche'] },
  { spalte: 'Ohne Alkohol', portionen: 1, max: 1, artikel: {
    'Alkoholfreies Bier': [['Alkoholfreies Bier', 1000, 'ml', 500, 'Flasche']],
    'Alkoholfreier Sekt': [['Alkoholfreier Sekt', 750, 'ml', 750, 'Flasche']] },
    sonst: [1500, 'ml', 1500, 'Flasche'] },
  { spalte: 'Mit Alkohol', portionen: 5, max: 4, artikel: {
    'Lillet': [['Lillet', 50, 'ml', 750, 'Flasche'], ['Wild-Berry-Limo (zum Lillet)', 150, 'ml', 1000, 'Flasche']],
    'Sekt': [['Sekt', 100, 'ml', 750, 'Flasche']],
    'Aperol Spritz': [['Aperol', 40, 'ml', 700, 'Flasche'], ['Prosecco (zum Aperol)', 60, 'ml', 750, 'Flasche']],
    'Bier': [['Bier', 330, 'ml', 500, 'Flasche']],
    'Radler': [['Radler', 330, 'ml', 500, 'Flasche']],
    'Gin Tonic': [['Gin', 40, 'ml', 700, 'Flasche'], ['Tonic Water', 160, 'ml', 1000, 'Flasche']],
    'Wodka': [['Wodka', 40, 'ml', 700, 'Flasche'], ['Limo oder Energy zum Mischen', 160, 'ml', 1000, 'Flasche']],
    'Bacardi Razz': [['Bacardi Razz', 40, 'ml', 700, 'Flasche'], ['Limo oder Energy zum Mischen', 160, 'ml', 1000, 'Flasche']],
    'Berliner Luft': [['Berliner Luft', 20, 'ml', 700, 'Flasche']] } }
];

/** Läuft automatisch beim Öffnen der Tabelle. */
function onOpen() {
  SpreadsheetApp.getUi().createMenu('Raclette')
    .addItem('Übersicht aktualisieren', 'uebersichtAktualisieren').addToUi();
  uebersichtAktualisieren();
}

/** Rechnet neu, sobald die Personenzahl geändert wird. */
function onEdit(e) {
  if (e && e.range.getSheet().getName() === BLATT_EINKAUF && e.range.getA1Notation() === ZELLE_PERSONEN) {
    uebersichtAktualisieren();
  }
}

/** Diese Funktion von Hand ausführen, um beide Blätter anzulegen. */
function uebersichtAktualisieren() {
  const leute = leseAntworten_();
  schreibeUebersicht_(leute);
  schreibeEinkauf_(leute);
}

function leseAntworten_() {
  const blatt = holeBlatt_();
  const n = blatt.getLastRow() - 1;
  if (n < 1) return [];
  return blatt.getRange(2, 1, n, SPALTEN.length).getValues()
    .filter(function (r) { return String(r[1]).trim(); })
    .map(function (r) {
      const p = {};
      SPALTEN.forEach(function (s, i) { p[s] = String(r[i]).trim(); });
      return p;
    });
}

function auswahl_(person, spalte) {
  return person[spalte] ? person[spalte].split(',').map(function (x) { return x.trim(); }).filter(Boolean) : [];
}

function schreibeUebersicht_(leute) {
  const z = [], titel = [], kopf = [];
  const T = function (t) { titel.push(z.length + 1); z.push([t, '', '', '', '']); };
  const K = function (r) { kopf.push(z.length + 1); z.push(r); };
  const leer = function () { z.push(['', '', '', '', '']); };
  const essen = function (art) { return leute.filter(function (p) { return p['Ernährung'] === art; }).length; };

  T('Raclette an Silvester');
  z.push(['Antworten', String(leute.length), '', '', '']);
  z.push(['Alles / Vegetarisch / Vegan', essen('Alles') + ' / ' + essen('Vegetarisch') + ' / ' + essen('Vegan'), '', '', '']);
  leer();

  T('Wer hat ausgefüllt?');
  K(['Name', 'Isst', 'Bringt mit', 'Wünsche', 'Zeit']);
  const namen = leute.map(function (p) { return p.Name.toLowerCase(); });
  leute.forEach(function (p) {
    const doppelt = namen.filter(function (n) { return n === p.Name.toLowerCase(); }).length > 1;
    z.push([text_(p.Name, 60) + (doppelt ? ' (Name doppelt!)' : ''), p['Ernährung'],
      text_(p['Bringt mit'], 400), text_(p['Wünsche'], 1000), p.Zeit]);
  });
  leer();

  KATEGORIEN.forEach(function (k) {
    const wer = {};
    leute.forEach(function (p) {
      auswahl_(p, k.spalte).forEach(function (a) { (wer[a] = wer[a] || []).push(p.Name); });
    });
    T(k.spalte);
    K(['Auswahl', 'Stimmen', 'Von wem', '', '']);
    const sortiert = Object.keys(wer).sort(function (a, b) { return wer[b].length - wer[a].length || a.localeCompare(b); });
    if (!sortiert.length) z.push(['Noch nichts gewählt', '', '', '', '']);
    sortiert.forEach(function (a) { z.push([text_(a, 60), String(wer[a].length), text_(wer[a].join(', '), 2000), '', '']); });
    leer();
  });

  const blatt = leeresBlatt_(BLATT_UEBERSICHT, 0);
  gestalte_(blatt, z, titel, kopf, [230, 90, 300, 300, 130]);
}

function schreibeEinkauf_(leute) {
  const datei = SpreadsheetApp.getActiveSpreadsheet();
  const alt = datei.getSheetByName(BLATT_EINKAUF);
  // Eingetragene Personenzahl und Häkchen merken
  let eingabe = '';
  const gekauft = {};
  if (alt) {
    eingabe = alt.getRange(ZELLE_PERSONEN).getValue();
    if (alt.getLastRow() > 0) {
      alt.getRange(1, 1, alt.getLastRow(), 2).getValues().forEach(function (r) { if (r[0] === true) gekauft[r[1]] = true; });
    }
  }
  const wunschzahl = Number(eingabe);
  const personen = wunschzahl > 0 ? wunschzahl : leute.length;
  const faktor = leute.length ? personen / leute.length : 1;

  const z = [], titel = [], kopf = [], haken = [];
  const T = function (t) { titel.push(z.length + 1); z.push([t, '', '', '', '']); };
  T('Einkaufsliste');
  z.push(['', 'Antworten', String(leute.length), '', '']);
  z.push(['', 'Personen insgesamt', wunschzahl > 0 ? String(wunschzahl) : '', 'Kommen mehr Leute als Antworten da sind? Zahl ins gelbe Feld eintragen.', '']);
  z.push(['', 'Gerechnet für', personen + ' Personen', 'Mengen sind Schätzungen, aufgerundet auf ganze Packungen.', '']);
  z.push(['', '', '', '', '']);

  KATEGORIEN.forEach(function (k) {
    const kauf = {};
    leute.forEach(function (p, i) {
      const gewaehlt = auswahl_(p, k.spalte);
      const anteil = Math.min(k.max, k.portionen / gewaehlt.length);
      gewaehlt.forEach(function (a) {
        const teile = k.artikel[a] || [[a].concat(k.sonst || [1, 'Portionen', 1, ''])];
        teile.forEach(function (t) {
          const e = kauf[t[0]] = kauf[t[0]] || { menge: 0, wer: {}, t: t };
          e.menge += t[1] * anteil * faktor;
          e.wer[i] = true;
        });
      });
    });
    const namen = Object.keys(kauf);
    if (!namen.length) return;
    T(k.spalte);
    kopf.push(z.length + 1);
    z.push(['', 'Was', 'Bedarf', 'Einkaufen', 'Stimmen']);
    namen.sort(function (a, b) { return Object.keys(kauf[b].wer).length - Object.keys(kauf[a].wer).length; });
    namen.forEach(function (n) {
      const e = kauf[n], t = e.t;
      haken.push(z.length + 1);
      z.push([gekauft[n] === true, text_(n, 60), menge_(e.menge, t[2]),
        t[4] ? Math.ceil(e.menge / t[3] - 0.001) + ' × ' + t[4] + ' (' + (t[3] < 1000 ? t[3] + ' ' + t[2] : menge_(t[3], t[2])) + ')' : '',
        String(Object.keys(e.wer).length)]);
    });
    z.push(['', '', '', '', '']);
  });

  [['Bringen Gäste mit (vom Einkauf abziehen)', 'Bringt mit'], ['Sonstige Wünsche', 'Wünsche']].forEach(function (x) {
    const mit = leute.filter(function (p) { return p[x[1]]; });
    if (!mit.length) return;
    T(x[0]);
    mit.forEach(function (p) { z.push(['', text_(p.Name, 60), text_(p[x[1]], 1000), '', '']); });
    z.push(['', '', '', '', '']);
  });

  const blatt = leeresBlatt_(BLATT_EINKAUF, 1);
  gestalte_(blatt, z, titel, kopf, [40, 240, 260, 260, 80]);
  haken.forEach(function (r) { blatt.getRange(r, 1).setNumberFormat('General').insertCheckboxes().setValue(z[r - 1][0]); });
  blatt.getRange(ZELLE_PERSONEN).setBackground('#ffe9a8').setFontWeight('bold');
}

function menge_(m, einheit) {
  const komma = function (x) { return String(Math.round(x * 100) / 100).replace('.', ','); };
  if (einheit === 'Stück' || einheit === 'Portionen') return Math.ceil(m - 0.001) + ' ' + einheit;
  if (m >= 1000) return komma(m / 1000) + (einheit === 'g' ? ' kg' : ' l');
  return (m % 10 ? Math.ceil(m / 10 - 0.001) * 10 : m) + ' ' + einheit;
}

function leeresBlatt_(name, stelle) {
  const datei = SpreadsheetApp.getActiveSpreadsheet();
  const blatt = datei.getSheetByName(name) || datei.insertSheet(name, stelle);
  blatt.clear();
  blatt.getRange(1, 1, blatt.getMaxRows(), blatt.getMaxColumns()).clearDataValidations();
  return blatt;
}

function gestalte_(blatt, z, titel, kopf, breiten) {
  if (blatt.getMaxRows() < z.length) blatt.insertRowsAfter(blatt.getMaxRows(), z.length - blatt.getMaxRows());
  blatt.getRange(1, 1, z.length, 5).setNumberFormat('@').setValues(z).setVerticalAlignment('top').setWrap(true);
  titel.forEach(function (r) {
    blatt.getRange(r, 1, 1, 5).setWrap(false).setBackground('#18214d').setFontColor('#ffc94d').setFontWeight('bold').setFontSize(12);
  });
  kopf.forEach(function (r) { blatt.getRange(r, 1, 1, 5).setFontWeight('bold').setBackground('#eceffa'); });
  breiten.forEach(function (b, i) { blatt.setColumnWidth(i + 1, b); });
}
