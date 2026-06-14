/**
 * Code.gs  ―  メイン処理（予約リマインド）
 * ------------------------------------------------------------------
 * 日次トリガーで dailyReservationJob が動き、
 *   1. 翌日の予約者へリマインドメールを送信（前日通知）
 *   2. 本日の予約一覧をスタッフへ配信
 * を行います。
 * ------------------------------------------------------------------
 */

/**
 * 【初回のみ実行】毎朝9時台に走る日次トリガーを登録します。
 */
function setupTriggers() {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'dailyReservationJob') ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('dailyReservationJob')
    .timeBased().atHour(9).everyDays(1).create();
  Logger.log('日次トリガーを登録しました（毎朝9時台）。');
}

/** メイン：翌日リマインド ＋ 当日一覧配信。 */
function dailyReservationJob() {
  try {
    sendTomorrowReminders();
    sendTodayDigest();
  } catch (err) {
    handleError_('dailyReservationJob', err);
  }
}

/**
 * 翌日の予約者へリマインドメールを送る（前日通知済みは除く）。
 */
function sendTomorrowReminders() {
  const sheet = getSheet_();
  const map = headerMap_(sheet);
  const rows = readRows_(sheet, map);
  const target = labelOf_(addDays_(new Date(), 1)); // 明日

  let sent = 0;
  rows.forEach(function (r) {
    if (isSkip_(r.STATUS)) return;
    if (labelOf_(new Date(r.DATE)) !== target) return;
    if (r.REMINDED) return; // 二重送信防止
    if (!CONFIG.CUSTOMER_REMINDER.ENABLED) return;

    if (sendCustomerReminder_(r, target)) {
      setCell_(sheet, r._row, map, 'REMINDED', Utilities.formatDate(new Date(), 'Asia/Tokyo', 'yyyy/MM/dd HH:mm'));
      sent += 1;
    }
  });
  Logger.log('翌日リマインド送信: ' + sent + ' 件');
}

/**
 * 本日の予約一覧をスタッフへ配信。
 */
function sendTodayDigest() {
  if (!CONFIG.STAFF_DIGEST.ENABLED) return;
  const sheet = getSheet_();
  const map = headerMap_(sheet);
  const rows = readRows_(sheet, map);
  const today = labelOf_(new Date());

  const list = rows
    .filter(function (r) { return !isSkip_(r.STATUS) && labelOf_(new Date(r.DATE)) === today; })
    .sort(function (a, b) { return String(a.TIME).localeCompare(String(b.TIME)); });

  sendStaffDigest_(today, list);
  Logger.log('当日予約一覧を配信: ' + list.length + ' 件');
}

/* ── シート読み取り ─────────────────────────────────────── */

function getSheet_() {
  const s = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(CONFIG.SHEET_NAME);
  if (!s) throw new Error('シート「' + CONFIG.SHEET_NAME + '」が見つかりません。');
  return s;
}

function headerMap_(sheet) {
  const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  const map = {};
  Object.keys(CONFIG.COLUMNS).forEach(function (key) {
    const idx = headers.indexOf(CONFIG.COLUMNS[key]);
    if (idx >= 0) map[key] = idx + 1;
  });
  return map;
}

/** 全データ行を {KEY:値, _row:行番号} の配列で返す。 */
function readRows_(sheet, map) {
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return [];
  const out = [];
  for (var row = 2; row <= lastRow; row++) {
    const obj = { _row: row };
    Object.keys(map).forEach(function (key) {
      obj[key] = sheet.getRange(row, map[key]).getValue();
    });
    out.push(obj);
  }
  return out;
}

function setCell_(sheet, row, map, key, value) {
  if (!map[key]) return;
  sheet.getRange(row, map[key]).setValue(value);
}

function isSkip_(status) {
  return CONFIG.SKIP_STATUSES.indexOf(String(status).trim()) >= 0;
}
function addDays_(d, n) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
}
function labelOf_(d) {
  return Utilities.formatDate(d, 'Asia/Tokyo', 'yyyy/MM/dd');
}
