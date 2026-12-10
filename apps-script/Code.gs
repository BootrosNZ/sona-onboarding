/**
 * SONA Wealth fact find: receives submissions from the web form,
 * adds a row to the "SONA fact find responses" Google Sheet and
 * emails a copy to Sam.
 *
 * Deploy: Extensions > Apps Script from the sheet, paste this file,
 * then Deploy > New deployment > Web app, execute as "Me",
 * access "Anyone". Put the /exec URL in index.html (submitEndpoint).
 */

const SHEET_ID = "1iWe6BfXM2MDSbdVXf1I309ZzIDC8mBEEA6lA4BHxczg";
const NOTIFY = "sam@sona.nz";
const MAX_BYTES = 60000;

function doPost(e) {
  try {
    const raw = (e && e.postData && e.postData.contents) || "";
    if (!raw || raw.length > MAX_BYTES) return reply({ ok: false, error: "bad request" });

    const data = JSON.parse(raw);
    // Spam trap: real people never see or fill the "_hp" field.
    if (data._hp) return reply({ ok: true });

    const lock = LockService.getScriptLock();
    lock.waitLock(20000);
    try {
      appendRow(data);
    } finally {
      lock.releaseLock();
    }
    notify(data);
    return reply({ ok: true });
  } catch (err) {
    console.error(err);
    return reply({ ok: false, error: "server error" });
  }
}

function doGet() {
  return reply({ ok: true, service: "SONA fact find" });
}

function appendRow(data) {
  const sheet = SpreadsheetApp.openById(SHEET_ID).getSheets()[0];
  const lastCol = Math.max(sheet.getLastColumn(), 1);
  const headers = sheet.getRange(1, 1, 1, lastCol).getValues()[0].map(String);

  const values = {};
  Object.keys(data).forEach(function (k) {
    if (k.charAt(0) === "_" || k === "form") return;
    const header = k === "submitted_at" ? "Submitted at" : k;
    values[header] = k === "submitted_at" ? new Date(data[k]) : safe(data[k]);
  });

  // Add a column for any question that isn't in the sheet yet.
  Object.keys(values).forEach(function (h) {
    if (headers.indexOf(h) === -1) {
      headers.push(h);
      sheet.getRange(1, headers.length).setValue(h);
    }
  });

  const row = headers.map(function (h) { return h in values ? values[h] : ""; });
  sheet.appendRow(row);
}

// Store everything as text so phone numbers keep their leading 0 and
// nothing a client types is run as a formula.
function safe(v) {
  const s = String(v);
  return /^[=+\-@]/.test(s) || /^\d/.test(s) ? "'" + s : s;
}

function notify(data) {
  const name = [data["About you: First name"], data["About you: Last name"]].filter(Boolean).join(" ") || "A client";
  const rows = Object.keys(data)
    .filter(function (k) { return k.charAt(0) !== "_" && k !== "form" && k !== "submitted_at"; })
    .map(function (k) {
      return "<tr><td style=\"padding:6px 12px 6px 0;color:#8c8c99;vertical-align:top\">" + esc(k) +
        "</td><td style=\"padding:6px 0;color:#1d1d32\">" + esc(data[k]).replace(/\n/g, "<br>") + "</td></tr>";
    })
    .join("");
  const sheetUrl = "https://docs.google.com/spreadsheets/d/" + SHEET_ID + "/edit";
  const options = {
    htmlBody: "<div style=\"font-family:Poppins,Arial,sans-serif;font-size:14px\">" +
      "<p>" + esc(name) + " has sent their fact find.</p>" +
      "<p><a href=\"" + sheetUrl + "\">Open the responses sheet</a></p>" +
      "<table style=\"border-collapse:collapse\">" + rows + "</table></div>",
    name: "SONA fact find",
  };
  const replyTo = data["About you: Email"];
  if (replyTo && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(replyTo)) options.replyTo = replyTo;
  MailApp.sendEmail(NOTIFY, "Fact find: " + name, name + " has sent their fact find. " + sheetUrl, options);
}

function esc(v) {
  return String(v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function reply(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
