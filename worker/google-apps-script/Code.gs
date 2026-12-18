function doPost(e) {
  try {
    const payload = JSON.parse(e.postData.contents || "{}");
    const expectedSecret = PropertiesService.getScriptProperties().getProperty("WEBHOOK_SECRET");
    if (!expectedSecret || payload.secret !== expectedSecret) {
      return jsonResponse({ ok: false }, 403);
    }

    const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
    sheet.appendRow([
      payload.createdAt || new Date().toISOString(),
      payload.name || "",
      payload.age || "",
      payload.request || "",
      "",
      "",
      "",
      payload.verification || "",
      payload.contact || ""
    ]);
    return jsonResponse({ ok: true }, 200);
  } catch (error) {
    console.error(error);
    return jsonResponse({ ok: false }, 500);
  }
}

function jsonResponse(body, status) {
  // Apps Script Web Apps always return HTTP 200; the Worker checks the JSON body.
  return ContentService
    .createTextOutput(JSON.stringify({ ...body, status }))
    .setMimeType(ContentService.MimeType.JSON);
}
