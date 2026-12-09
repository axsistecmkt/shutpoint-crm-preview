# Webinar → Google Sheets

El formulario de `webinar.html` envía cada registro (POST JSON) a un **Web App de Google Apps Script** que agrega una fila a una hoja de cálculo. No requiere backend propio.

## Configuración (una sola vez)

1. Crea una hoja de Google Sheets (p. ej. "Registros Webinar Shutpoint") y copia su ID desde la URL
   (`https://docs.google.com/spreadsheets/d/<ID>/edit`).
2. En la hoja: **Extensiones → Apps Script**, pega el código de abajo y reemplaza `SHEET_ID`.
3. **Implementar → Nueva implementación → Aplicación web**
   - Ejecutar como: **Yo**
   - Quién tiene acceso: **Cualquier persona**
4. Autoriza los permisos y copia la **URL del Web App** (termina en `/exec`).
5. Abre la URL en el navegador: debe decir "Webinar Shutpoint: endpoint activo".
6. Pégala en `webinar.js`, constante `SHEETS_ENDPOINT`.

> Cada vez que cambies el script debes crear una **nueva versión** de la implementación (o la URL seguirá ejecutando el código anterior).

## Código de Apps Script

```javascript
const SHEET_ID = 'PEGA_AQUI_EL_ID_DE_TU_HOJA';
const SHEET_NAME = 'Registros';
const HEADERS = ['fecha_registro', 'nombre', 'email', 'empresa', 'telefono',
                 'webinar', 'utm_source', 'utm_medium', 'utm_campaign', 'pagina'];

// Sirve para comprobar en el navegador que la URL /exec está activa
function doGet() {
  return ContentService.createTextOutput('Webinar Shutpoint: endpoint activo');
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000); // evita filas pisadas con registros simultáneos
  try {
    const data = JSON.parse(e.postData.contents);
    const ss = SpreadsheetApp.openById(SHEET_ID);
    const sheet = ss.getSheetByName(SHEET_NAME) || ss.insertSheet(SHEET_NAME);
    if (sheet.getLastRow() === 0) sheet.appendRow(HEADERS);

    // Evita duplicados por correo
    const emails = sheet.getLastRow() > 1
      ? sheet.getRange(2, 3, sheet.getLastRow() - 1, 1).getValues().flat() : [];
    if (emails.includes(data.email)) {
      return ContentService.createTextOutput('duplicado');
    }

    sheet.appendRow(HEADERS.map(h => String(data[h] ?? '').replace(/^[=+\-@]/, "'$&"))); // neutraliza fórmulas
    return ContentService.createTextOutput('ok');
  } finally {
    lock.releaseLock();
  }
}
```

## Notas

- El navegador envía con `mode: 'no-cors'` (Apps Script no expone cabeceras CORS), por lo que la página no puede leer la respuesta: muestra éxito si la petición salió.
- El formulario tiene un campo trampa (`website`) para filtrar bots; el script añade bloqueo de concurrencia, deduplicación por correo y neutralización de fórmulas.
- Se guardan también `utm_source`, `utm_medium` y `utm_campaign` si la URL los trae (`webinar.html?utm_source=linkedin`).
