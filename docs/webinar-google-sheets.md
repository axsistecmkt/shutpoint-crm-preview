# Webinar → Google Sheets

El formulario de `webinar.html` envía cada registro (POST JSON) a un **Web App de Google Apps Script** que agrega una fila a una hoja de cálculo. No requiere backend propio.

## Configuración (una sola vez)

1. Crea una hoja de Google Sheets (p. ej. "Registros Webinar Shutpoint").
2. En esa misma hoja: **Extensiones → Apps Script**, pega el código de abajo (no requiere ID).
3. **Implementar → Nueva implementación → Aplicación web**
   - Ejecutar como: **Yo**
   - Quién tiene acceso: **Cualquier persona**
4. Autoriza los permisos y copia la **URL del Web App** (termina en `/exec`).
5. Abre la URL en el navegador: debe decir "Webinar Shutpoint: endpoint activo".
6. Pégala en `webinar.js`, constante `SHEETS_ENDPOINT`.

> Cada vez que cambies el script debes crear una **nueva versión** de la implementación (o la URL seguirá ejecutando el código anterior).

## Código de Apps Script

```javascript
// Script ligado a la hoja (Extensiones → Apps Script desde la propia hoja): no necesita ID.
const SHEET_NAME = 'Registros';
const HEADERS = ['fecha_registro', 'nombre', 'email', 'empresa', 'telefono',
                 'webinar', 'utm_source', 'utm_medium', 'utm_campaign', 'pagina'];

function doGet() {
  return ContentService.createTextOutput('Webinar Shutpoint: endpoint activo');
}

function getSheet_(name) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  return ss.getSheetByName(name) || ss.insertSheet(name);
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const data = JSON.parse(e.postData.contents);
    if (data.website) return ContentService.createTextOutput('ok'); // honeypot
    const sheet = getSheet_(SHEET_NAME);
    if (sheet.getLastRow() === 0) sheet.appendRow(HEADERS);

    const emails = sheet.getLastRow() > 1
      ? sheet.getRange(2, 3, sheet.getLastRow() - 1, 1).getValues().flat() : [];
    if (emails.includes(data.email)) return ContentService.createTextOutput('duplicado');

    sheet.appendRow(HEADERS.map(h => String(data[h] ?? '').replace(/^[=+\-@]/, "'$&")));
    return ContentService.createTextOutput('ok');
  } catch (err) {
    const log = getSheet_('Errores');           // si algo falla, queda registrado aquí
    log.appendRow([new Date(), String(err), e && e.postData ? e.postData.contents : '']);
    return ContentService.createTextOutput('error');
  } finally {
    lock.releaseLock();
  }
}

// Ejecútala una vez desde el editor (▶) para autorizar permisos y probar la escritura.
function prueba() {
  doPost({ postData: { contents: JSON.stringify({
    fecha_registro: new Date().toISOString(), nombre: 'Prueba', email: 'prueba@ejemplo.com',
    empresa: 'Axsis', telefono: '', webinar: 'test', pagina: 'manual' }) } });
}
```

## Notas

- El navegador envía con `mode: 'no-cors'` (Apps Script no expone cabeceras CORS), por lo que la página no puede leer la respuesta: muestra éxito si la petición salió.
- El formulario tiene un campo trampa (`website`) para filtrar bots; el script añade bloqueo de concurrencia, deduplicación por correo y neutralización de fórmulas.
- Se guardan también `utm_source`, `utm_medium` y `utm_campaign` si la URL los trae (`webinar.html?utm_source=linkedin`).

## Versión completa (correo de confirmación + diseño de hoja)

El archivo [`apps-script-webinar.gs`](apps-script-webinar.gs) reemplaza al script de arriba: además de guardar el registro,
envía un correo HTML de confirmación (con `.ics` de calendario) y da diseño a la hoja.

- Edita la constante `EVENT` (fecha, hora y `streamUrl`) cuando tengas el enlace de transmisión.
- Cambios de código → **Implementar → Administrar implementaciones → ✏️ → Nueva versión**.
- Cuota de envío: ~100 correos/día con Gmail personal, ~1,500 con Google Workspace.
- Columna `correo` de la hoja: `enviado` / `error` (los errores quedan en la pestaña «Errores»).
