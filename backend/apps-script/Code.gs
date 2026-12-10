/**
 * Google Apps Script Web App for The Daily Intelligence Desk — Suggestion Box
 * Deploy as Web App (Execute as: Me, Who has access: Anyone) and set the resulting URL
 * in the server environment variable SUGGESTIONS_WEBHOOK_URL.
 */
function doPost(e) {
  try {
    var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Suggestions')
      || SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];

    if (sheet.getLastRow() === 0) {
      sheet.appendRow(['ID', 'Submitted At', 'Category', 'Message', 'Page', 'Status']);
    }

    var body = JSON.parse(e.postData.contents || '{}');
    var msg = String(body.message || '').trim().slice(0, 2000);
    if (msg.length < 5) {
      return ContentService
        .createTextOutput(JSON.stringify({ ok: false, error: 'Message too short' }))
        .setMimeType(ContentService.MimeType.JSON);
    }

    var id = body.id || sheet.getLastRow();
    sheet.appendRow([
      id,
      body.submittedAt || new Date().toISOString(),
      String(body.category || 'General improvements').slice(0, 80),
      msg,
      String(body.page || '/').slice(0, 120),
      'new'
    ]);

    return ContentService
      .createTextOutput(JSON.stringify({ ok: true, id: id }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService
      .createTextOutput(JSON.stringify({ ok: false, error: err.message }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}
