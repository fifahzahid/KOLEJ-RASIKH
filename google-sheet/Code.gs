/**
 * KOLEJ RASIKH — results collector (Google Apps Script)
 * Paste this into: your Google Sheet → Extensions → Apps Script.
 * Then Deploy → New deployment → Web app
 *   Execute as: Me      Who has access: Anyone
 * Copy the web app URL into shared/rasikh.js → SETTINGS.sheetUrl
 *
 * Each finished game adds one row. Only name, class, card number
 * and scores arrive here — never photos or private details.
 */
const SHEET_NAME = 'Results';
const HEADERS = ['Time', 'Name', 'Class', 'Card no.', 'Page', 'Skill', 'Score', 'Total', 'Percent', 'Finished'];

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const d = JSON.parse(e.postData.contents || '{}');
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    let sh = ss.getSheetByName(SHEET_NAME);
    if (!sh) { sh = ss.insertSheet(SHEET_NAME); }
    if (sh.getLastRow() === 0) { sh.appendRow(HEADERS); sh.setFrozenRows(1); sh.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold'); }
    const clean = v => String(v == null ? '' : v).slice(0, 80).replace(/^[=+\-@]/, "'$&"); // stops formula tricks
    sh.appendRow([
      d.time ? new Date(d.time) : new Date(),
      clean(d.name), clean(d.class), clean(d.cardNo), clean(d.page), clean(d.skill),
      d.score === '' ? '' : Number(d.score), d.total === '' ? '' : Number(d.total),
      d.percent === '' ? '' : Number(d.percent), d.done ? 'Yes' : 'No'
    ]);
    return ContentService.createTextOutput('ok');
  } catch (err) {
    return ContentService.createTextOutput('error: ' + err);
  } finally {
    lock.releaseLock();
  }
}

function doGet() {
  return ContentService.createTextOutput('Kolej Rasikh results collector is running.');
}
