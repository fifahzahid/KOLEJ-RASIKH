/**
 * KOLEJ RASIKH · results collector (Google Apps Script)
 * ------------------------------------------------------
 * Paste this whole file into Extensions → Apps Script of your Google Sheet,
 * press Save, run "setup" once, then Deploy → New deployment → Web app.
 *
 * What it stores (nothing private):
 *   Results  : time, first name, class, page, score, total, percent, stars, details, device
 *   Feedback : time, first name, class, who (pupil/teacher/visitor), ratings, comment
 */

const PAGES = ['intro', 'admissions', 'academic', 'campus', 'town', 'knowledge', 'screening', 'interview', 'records', 'feedback', 'archives'];
const RESULT_HEAD = ['Time', 'Name', 'Class', 'Page', 'Score', 'Total', 'Percent', 'Stars', 'Details', 'Device'];
const FEEDBACK_HEAD = ['Time', 'Name', 'Class', 'Who', 'Ratings', 'Comment'];

/* Run this ONCE (select "setup" at the top, then press ▶ Run). It makes the two tabs with headings. */
function setup() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  [['Results', RESULT_HEAD], ['Feedback', FEEDBACK_HEAD]].forEach(([name, head]) => {
    const sh = ss.getSheetByName(name) || ss.insertSheet(name);
    sh.getRange(1, 1, 1, head.length).setValues([head]).setFontWeight('bold').setBackground('#172B49').setFontColor('#E9DFC9');
    sh.setFrozenRows(1);
  });
  const first = ss.getSheetByName('Sheet1');
  if (first && first.getLastRow() === 0 && ss.getSheets().length > 2) ss.deleteSheet(first);
}

/* clean a value: text only, short, no formulas */
function clean_(v, max) {
  let s = String(v == null ? '' : v).replace(/[\r\n\t]+/g, ' ').trim().slice(0, max || 60);
  if (/^[=+\-@]/.test(s)) s = "'" + s;
  return s;
}
function num_(v) { const n = Number(v); return isFinite(n) ? Math.max(0, Math.min(100000, Math.round(n * 100) / 100)) : ''; }
function out_(obj, cb) {
  const json = JSON.stringify(obj);
  if (cb && /^[\w.$]+$/.test(cb)) return ContentService.createTextOutput(cb + '(' + json + ')').setMimeType(ContentService.MimeType.JAVASCRIPT);
  return ContentService.createTextOutput(json).setMimeType(ContentService.MimeType.JSON);
}

/* pages send results here */
function doPost(e) {
  let d = {};
  try { d = JSON.parse((e && e.postData && e.postData.contents) || '{}'); } catch (err) { return out_({ ok: false, error: 'bad data' }); }
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    if (d.type === 'feedback') {
      const sh = ss.getSheetByName('Feedback') || ss.insertSheet('Feedback');
      sh.appendRow([new Date(), clean_(d.name, 30), clean_(d.cls, 20), clean_(d.who, 20), clean_(JSON.stringify(d.ratings || {}), 500), clean_(d.comment, 500)]);
      return out_({ ok: true });
    }
    const page = clean_(d.page, 20);
    if (PAGES.indexOf(page) < 0) return out_({ ok: false, error: 'unknown page' });
    const score = num_(d.score), total = num_(d.total);
    const pct = total ? Math.round(score / total * 100) : '';
    const sh = ss.getSheetByName('Results') || ss.insertSheet('Results');
    sh.appendRow([new Date(), clean_(d.name, 30) || 'Guest', clean_(d.cls, 20), page, score, total, pct, num_(d.stars), clean_(JSON.stringify(d.extra || {}), 800), clean_(d.device, 16)]);
    return out_({ ok: true });
  } catch (err) {
    return out_({ ok: false, error: String(err) });
  } finally {
    try { lock.releaseLock(); } catch (e2) {}
  }
}

/* Student Records and the Suggestion Box read from here.
   ?action=ping      → check the link works
   ?action=results   → latest results (for the class dashboard)
   ?action=feedback  → feedback answers (for the Suggestion Box results) */
function doGet(e) {
  const p = (e && e.parameter) || {}, cb = p.callback;
  const action = p.action || 'ping';
  if (action === 'ping') return out_({ ok: true, app: 'Kolej Rasikh', time: new Date() }, cb);
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const name = action === 'feedback' ? 'Feedback' : 'Results';
  const sh = ss.getSheetByName(name);
  if (!sh || sh.getLastRow() < 2) return out_({ ok: true, rows: [] }, cb);
  const n = Math.min(sh.getLastRow() - 1, 3000);
  const vals = sh.getRange(sh.getLastRow() - n + 1, 1, n, sh.getLastColumn()).getValues();
  const head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
  const rows = vals.map(r => { const o = {}; head.forEach((h, i) => { o[h] = r[i] instanceof Date ? r[i].toISOString() : r[i]; }); delete o.Device; return o; });
  return out_({ ok: true, rows: rows }, cb);
}
