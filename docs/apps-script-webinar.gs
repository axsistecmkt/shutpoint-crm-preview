// Shutpoint · Registro de webinar → Google Sheets + correo de confirmación + diseño de hoja.
// Pégalo en Extensiones → Apps Script (script ligado a la hoja).

const SHEET_NAME = 'Registros';
const HEADERS = ['fecha_registro', 'nombre', 'email', 'empresa', 'telefono',
                 'webinar', 'utm_source', 'utm_medium', 'utm_campaign', 'pagina', 'correo'];

// ---- Datos del webinar (edítalos aquí) ----
const EVENT = {
  title: 'Cierra más ventas desde cualquier lugar',
  dateText: 'Jueves 14 de enero de 2027',
  timeText: '11:00 a.m. (hora CDMX) · 60 minutos',
  startUTC: '20270114T170000Z',
  endUTC:   '20270114T180000Z',
  streamUrl: '',                       // ← pega aquí el enlace de transmisión cuando lo tengas
  pageUrl: 'https://shutpoint-webinar.pages.dev/',
  replyTo: ''                          // opcional: correo al que responderán los asistentes
};
const BRAND = { navy: '#1b2b52', blue: '#2585c6', light: '#eaf4fb' };

function doGet() { return ContentService.createTextOutput('Webinar Shutpoint: endpoint activo'); }

function getSheet_(name) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  return ss.getSheetByName(name) || ss.insertSheet(name);
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const data = JSON.parse(e.postData.contents);
    if (data.website) return ContentService.createTextOutput('ok');            // honeypot
    const email = String(data.email || '').trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return ContentService.createTextOutput('email_invalido');

    const sheet = getSheet_(SHEET_NAME);
    const first = sheet.getLastRow() === 0;
    sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]);
    if (first) formatear();

    const last = sheet.getLastRow();
    const emails = last > 1 ? sheet.getRange(2, 3, last - 1, 1).getValues().flat().map(v => String(v).toLowerCase()) : [];
    if (emails.includes(email)) return ContentService.createTextOutput('duplicado');

    const clean = v => String(v ?? '').replace(/^[=+\-@]/, "'$&");              // neutraliza fórmulas
    const row = HEADERS.map(h => clean(data[h]));
    row[0] = new Date();
    row[2] = email;
    row[HEADERS.length - 1] = enviarConfirmacion_(clean(data.nombre), email) ? 'enviado' : 'error';
    sheet.appendRow(row);
    sheet.getRange(sheet.getLastRow(), 1).setNumberFormat('dd/mm/yyyy hh:mm');
    return ContentService.createTextOutput('ok');
  } catch (err) {
    getSheet_('Errores').appendRow([new Date(), String(err), e && e.postData ? e.postData.contents : '']);
    return ContentService.createTextOutput('error');
  } finally {
    lock.releaseLock();
  }
}

// ---------- Correo de confirmación ----------
function enviarConfirmacion_(nombre, email) {
  try {
    const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    const primer = esc(nombre.split(' ')[0] || 'hola');
    const acceso = EVENT.streamUrl
      ? `<a href="${EVENT.streamUrl}" style="display:inline-block;background:${BRAND.blue};color:#fff;text-decoration:none;font-weight:600;padding:14px 28px;border-radius:10px">Unirme al webinar</a>`
      : `<div style="background:${BRAND.light};border-radius:10px;padding:14px 18px;color:${BRAND.navy};font-size:14px">📩 Te enviaremos el <b>enlace de acceso</b> por este mismo correo antes del evento.</div>`;
    const html = `
<div style="background:#f3f6fa;padding:24px 12px;font-family:Poppins,Arial,sans-serif">
 <div style="max-width:560px;margin:auto;background:#fff;border-radius:16px;overflow:hidden">
  <div style="background:${BRAND.navy};padding:28px;color:#fff">
   <div style="font-size:13px;letter-spacing:.12em;text-transform:uppercase;color:#7cc1f2">Shutpoint CRM · Webinar</div>
   <div style="font-size:24px;font-weight:700;margin-top:8px">¡Tu lugar está confirmado, ${primer}!</div>
  </div>
  <div style="padding:28px;color:#33405e;font-size:15px;line-height:1.6">
   <p style="margin:0 0 16px"><b style="color:${BRAND.navy}">${esc(EVENT.title)}</b></p>
   <table style="width:100%;border-collapse:collapse;margin-bottom:20px">
    <tr><td style="padding:10px 0;border-bottom:1px solid #e6ecf3">📅 <b>${EVENT.dateText}</b></td></tr>
    <tr><td style="padding:10px 0;border-bottom:1px solid #e6ecf3">🕚 ${EVENT.timeText}</td></tr>
    <tr><td style="padding:10px 0">🎤 Con Wendy Montoya · Especialista en Shutpoint CRM</td></tr>
   </table>
   <div style="margin:22px 0">${acceso}</div>
   <p style="margin:0 0 6px"><b style="color:${BRAND.navy}">Te llevas:</b> demo guiada, plantilla de embudo, acceso al plan Freemium y la grabación.</p>
   <p style="margin:16px 0 0;font-size:13px;color:#6b7893">Adjuntamos un archivo de calendario para que lo agregues con un clic.</p>
  </div>
  <div style="background:#f3f6fa;padding:16px 28px;font-size:12px;color:#6b7893">Shutpoint CRM · Powered by Axsis Tecnología · <a href="${EVENT.pageUrl}" style="color:${BRAND.blue}">Ver página del webinar</a></div>
 </div>
</div>`;
    const ics = ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Shutpoint//Webinar//ES','BEGIN:VEVENT',
      'UID:webinar-' + EVENT.startUTC + '@shutpoint.com','DTSTAMP:' + EVENT.startUTC,
      'DTSTART:' + EVENT.startUTC,'DTEND:' + EVENT.endUTC,'SUMMARY:Webinar Shutpoint CRM',
      'DESCRIPTION:' + EVENT.title + (EVENT.streamUrl ? '\\n' + EVENT.streamUrl : ''),
      'END:VEVENT','END:VCALENDAR'].join('\r\n');
    const opts = { to: email, subject: '✅ Confirmado: Webinar Shutpoint CRM · 14 de enero, 11:00 a.m.',
      htmlBody: html, name: 'Shutpoint CRM', attachments: [Utilities.newBlob(ics, 'text/calendar', 'webinar-shutpoint.ics')] };
    if (EVENT.replyTo) opts.replyTo = EVENT.replyTo;
    MailApp.sendEmail(opts);
    return true;
  } catch (err) {
    getSheet_('Errores').appendRow([new Date(), 'correo: ' + err, email]);
    return false;
  }
}

// ---------- Diseño de la hoja (ejecútala una vez con ▶ para dar formato) ----------
function formatear() {
  const sh = getSheet_(SHEET_NAME);
  const n = HEADERS.length;
  sh.getRange(1, 1, 1, n).setValues([HEADERS.map(h => h.replace(/_/g, ' ').toUpperCase())])
    .setBackground(BRAND.navy).setFontColor('#ffffff').setFontWeight('bold').setFontSize(10)
    .setVerticalAlignment('middle').setHorizontalAlignment('left');
  sh.setRowHeight(1, 36);
  sh.setFrozenRows(1);
  const widths = [150, 170, 240, 180, 120, 260, 110, 110, 130, 260, 90];
  widths.forEach((w, i) => sh.setColumnWidth(i + 1, w));
  const body = sh.getRange(2, 1, Math.max(sh.getMaxRows() - 1, 1), n);
  body.setFontFamily('Poppins').setFontSize(10).setVerticalAlignment('middle').setWrap(false);
  sh.getRange(2, 1, Math.max(sh.getMaxRows() - 1, 1), 1).setNumberFormat('dd/mm/yyyy hh:mm');
  sh.getBandings().forEach(b => b.remove());
  sh.getRange(1, 1, Math.max(sh.getMaxRows(), 2), n)
    .applyRowBanding(SpreadsheetApp.BandingTheme.LIGHT_GREY, true, false)
    .setHeaderRowColor(BRAND.navy).setFirstRowColor('#ffffff').setSecondRowColor(BRAND.light);
  if (!sh.getFilter()) sh.getRange(1, 1, Math.max(sh.getLastRow(), 2), n).createFilter();
  const rules = [
    SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo('enviado').setBackground('#d9f2e3').setFontColor('#176b3a').setRanges([sh.getRange(2, n, sh.getMaxRows() - 1, 1)]).build(),
    SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo('error').setBackground('#fde0e0').setFontColor('#a11d1d').setRanges([sh.getRange(2, n, sh.getMaxRows() - 1, 1)]).build()
  ];
  sh.setConditionalFormatRules(rules);
  sh.setTabColor(BRAND.blue);
}

// Menú en la hoja: «Shutpoint» → Aplicar diseño / Prueba
function onOpen() {
  SpreadsheetApp.getUi().createMenu('Shutpoint')
    .addItem('Aplicar diseño a la hoja', 'formatear')
    .addItem('Enviar registro de prueba', 'prueba').addToUi();
}

// Registro de prueba: usa tu propio correo (también autoriza permisos de correo).
function prueba() {
  const mi = Session.getEffectiveUser().getEmail();
  doPost({ postData: { contents: JSON.stringify({ nombre: 'Prueba ' + new Date().getTime(), email: mi.replace('@', '+t' + Date.now() + '@'),
    empresa: 'Axsis', telefono: '', webinar: 'test', pagina: 'manual' }) } });
}
