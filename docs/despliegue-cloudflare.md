# Publicar la landing del webinar en Cloudflare Pages

La landing es estática. El script `scripts/build-webinar.sh` arma `dist-webinar/` con **solo** la landing
(`webinar.html` pasa a ser `index.html`), así que en Cloudflare la URL raíz ya es el webinar.

## Opción A (recomendada): conectar el repo de GitHub

1. Entra a <https://dash.cloudflare.com> → **Workers & Pages** → **Create** → pestaña **Pages** → **Connect to Git**.
2. Autoriza GitHub y elige el repo `axsistecmkt/shutpoint-crm-preview`.
3. Configura el proyecto:
   - **Production branch:** `main`
   - **Framework preset:** None
   - **Build command:** `bash scripts/build-webinar.sh`
   - **Build output directory:** `dist-webinar`
4. **Save and Deploy**. En ~1 minuto queda en `https://<proyecto>.pages.dev`.
5. Cada `git push` a `main` vuelve a publicar solo.

## Opción B: subir la carpeta a mano (sin Git)

```bash
bash scripts/build-webinar.sh
npx wrangler pages deploy dist-webinar --project-name shutpoint-webinar
```

(la primera vez pide iniciar sesión en Cloudflare)

## Dominio propio (opcional)

En el proyecto: **Custom domains** → **Set up a custom domain** → p. ej. `webinar.shutpoint.com`.
Si el DNS ya está en Cloudflare, el registro se crea solo.

## Notas

- `_headers` agrega cabeceras de seguridad y caché; GitHub Pages lo ignora.
- El formulario envía a Google Sheets desde el navegador, así que no depende del hosting.
