/**
 * SeedData.gs  ―  テストデータ投入（デモ・動作確認用）
 * ------------------------------------------------------------------
 * seedSampleData を1回実行すると、「予約一覧」シートを作成し、
 * 本日・明日の予約サンプルを入れます。
 * （メールは届かないダミーなので、自分のアドレスに変えると受信テスト可能）
 * ------------------------------------------------------------------
 */
function seedSampleData() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(CONFIG.SHEET_NAME);
  if (sheet) ss.deleteSheet(sheet);
  sheet = ss.insertSheet(CONFIG.SHEET_NAME);

  const headers = ['予約日', '時間', '顧客名', '顧客メール', 'メニュー', 'ステータス', '前日通知済み'];
  sheet.appendRow(headers);
  sheet.setFrozenRows(1);

  const today = new Date();
  const day = function (offset) {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() + offset);
    return Utilities.formatDate(d, 'Asia/Tokyo', 'yyyy/MM/dd');
  };

  const rows = [
    // 本日の予約（スタッフ向け当日一覧に出る）
    [day(0), '10:00', '佐藤 花子', 'hanako@example.com', 'カット', '予約', ''],
    [day(0), '13:30', '鈴木 一郎', 'ichiro@example.com', 'カラー', '予約', ''],
    [day(0), '16:00', '高橋 美咲', 'misaki@example.com', 'パーマ', 'キャンセル', ''], // 対象外
    // 明日の予約（前日リマインドの対象）
    [day(1), '11:00', '田中 太郎', 'taro@example.com', 'カット＋シャンプー', '予約', ''],
    [day(1), '15:00', '伊藤 結衣', 'yui@example.com', 'トリートメント', '予約', ''],
    // 明後日（まだリマインド対象外）
    [day(2), '14:00', '渡辺 健', 'ken@example.com', 'カット', '予約', ''],
  ];
  sheet.getRange(2, 1, rows.length, headers.length).setValues(rows);
  sheet.setColumnWidth(3, 140);
  sheet.setColumnWidth(4, 200);
  sheet.setColumnWidth(5, 180);

  Logger.log('サンプル投入完了。sendTomorrowReminders で明日分にリマインド、sendTodayDigest で本日一覧を配信します。');
}
