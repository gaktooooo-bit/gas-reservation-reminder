/**
 * Notify.gs  ―  通知（顧客リマインド / スタッフ一覧）
 * ------------------------------------------------------------------
 * 文面・宛先・店舗名は Config.gs 側で調整できます。
 * ------------------------------------------------------------------
 */

/** 顧客へリマインドメールを送る。成功でtrue。 */
function sendCustomerReminder_(r, dateLabel) {
  if (!r.EMAIL || !isValidEmail_(r.EMAIL)) {
    Logger.log('顧客メール不正のためスキップ: ' + r.NAME);
    return false;
  }
  const subject = fill_(CONFIG.CUSTOMER_REMINDER.SUBJECT, r, dateLabel);
  const body = fill_(CONFIG.CUSTOMER_REMINDER.BODY, r, dateLabel);
  MailApp.sendEmail({ to: r.EMAIL, subject: subject, body: body, name: CONFIG.SENDER_NAME || undefined });
  return true;
}

/** スタッフへ当日予約一覧を配信。 */
function sendStaffDigest_(dateLabel, list) {
  const lines = list.length === 0
    ? ['本日の予約はありません。']
    : list.map(function (r) {
        return '・' + String(r.TIME) + '　' + r.NAME + '　' + (r.MENU || '') + '　[' + (r.STATUS || '') + ']';
      });

  const text = ['■ 本日の予約一覧（' + dateLabel + '）', '', '件数: ' + list.length + ' 件', ''].concat(lines).join('\n');

  // メール
  const subject = CONFIG.STAFF_DIGEST.SUBJECT
    .replace(/\{\{date\}\}/g, dateLabel).replace(/\{\{count\}\}/g, String(list.length));
  MailApp.sendEmail({ to: CONFIG.STAFF_DIGEST.TO, subject: subject, body: text });

  // Slack（任意）
  if (CONFIG.STAFF_DIGEST.SLACK_ENABLED) {
    const url = getSlackWebhookUrl_();
    if (url) {
      UrlFetchApp.fetch(url, {
        method: 'post', contentType: 'application/json',
        payload: JSON.stringify({ text: ':calendar: ' + text }), muteHttpExceptions: true,
      });
    }
  }
}

/** テンプレートの {{...}} を予約データで置換。 */
function fill_(template, r, dateLabel) {
  return String(template)
    .replace(/\{\{shop\}\}/g, CONFIG.SHOP_NAME)
    .replace(/\{\{name\}\}/g, r.NAME || '')
    .replace(/\{\{date\}\}/g, dateLabel)
    .replace(/\{\{time\}\}/g, String(r.TIME || ''))
    .replace(/\{\{menu\}\}/g, r.MENU || '');
}

function isValidEmail_(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email).trim());
}
