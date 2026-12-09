/* ===================== WEBINAR · SHUTPOINT ===================== */
(() => {
  'use strict';
  document.documentElement.classList.add('js');

  /* ---------- Configuración ---------- */
  // URL del Web App de Google Apps Script (ver docs/webinar-google-sheets.md).
  // Mientras esté vacía, el formulario funciona en modo demo (no envía nada).
  const SHEETS_ENDPOINT = 'https://script.google.com/macros/s/AKfycbzUB4yz6S6rDMtW_eL-gvEY-UE2oaQCt650oqcD7yy7Dfq9iRnAnG3ILE4b90xUiYzDTg/exec';

  const WEBINAR = {
    title: 'Webinar Shutpoint CRM: Cierra más ventas desde cualquier lugar',
    start: '2027-01-14T11:00:00-06:00',
    minutes: 60,
    description: 'Webinar gratuito en vivo de Shutpoint CRM. Te enviaremos el enlace de acceso por correo.'
  };

  /* ---------- Cuenta regresiva ---------- */
  const cd = document.getElementById('countdown');
  if (cd) {
    const target = new Date(cd.dataset.target).getTime();
    const els = Object.fromEntries([...cd.querySelectorAll('[data-unit]')].map(el => [el.dataset.unit, el]));
    const label = cd.querySelector('.cd-text');
    const pad = n => String(n).padStart(2, '0');
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const set = (el, val) => {
      if (el.textContent === val) return;
      el.textContent = val;
      if (reduce) return;
      el.classList.remove('flip');
      void el.offsetWidth; // reinicia la animación
      el.classList.add('flip');
    };
    const tick = () => {
      const diff = Math.max(0, target - Date.now());
      const s = Math.floor(diff / 1000);
      set(els.d, pad(Math.floor(s / 86400)));
      set(els.h, pad(Math.floor(s % 86400 / 3600)));
      set(els.m, pad(Math.floor(s % 3600 / 60)));
      set(els.s, pad(s % 60));
      if (!diff) {
        clearInterval(timer);
        cd.classList.add('done');
        label.textContent = 'El webinar ya comenzó';
      }
    };
    const timer = setInterval(tick, 1000);
    tick();
  }

  /* ---------- Hora local del visitante ---------- */
  const localEl = document.getElementById('localTime');
  if (localEl) {
    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
      const d = new Date(WEBINAR.start);
      const mx = new Intl.DateTimeFormat('es', { timeZone: 'America/Mexico_City', hour: 'numeric', minute: '2-digit' }).format(d);
      const loc = new Intl.DateTimeFormat('es', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZoneName: 'short' }).format(d);
      const locHour = new Intl.DateTimeFormat('es', { hour: 'numeric', minute: '2-digit' }).format(d);
      if (tz && locHour !== mx) { localEl.textContent = 'Tu hora local: ' + loc; localEl.hidden = false; }
    } catch (e) { /* sin Intl: se omite */ }
  }

  /* ---------- Modal de registro ---------- */
  const modal = document.getElementById('registerModal');
  const form = document.getElementById('registerForm');
  const errorBox = document.getElementById('formError');
  const registerView = document.getElementById('registerView');
  const successView = document.getElementById('successView');

  const openModal = () => {
    registerView.hidden = false;
    successView.hidden = true;
    errorBox.hidden = true;
    modal.showModal();
    form.elements.nombre.focus();
  };
  document.querySelectorAll('[data-open-register]').forEach(b => b.addEventListener('click', openModal));
  modal.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', () => modal.close()));
  modal.addEventListener('click', e => { if (e.target === modal) modal.close(); }); // clic en el fondo

  /* ---------- Envío del formulario (Google Sheets) ---------- */
  form.addEventListener('submit', async e => {
    e.preventDefault();
    errorBox.hidden = true;

    if (form.elements.website.value) return; // honeypot: bots
    if (!form.checkValidity()) { form.reportValidity(); return; }

    const params = new URLSearchParams(location.search);
    const data = {
      fecha_registro: new Date().toISOString(),
      nombre: form.elements.nombre.value.trim(),
      email: form.elements.email.value.trim().toLowerCase(),
      empresa: form.elements.empresa.value.trim(),
      telefono: form.elements.telefono.value.trim(),
      webinar: WEBINAR.title,
      utm_source: params.get('utm_source') || '',
      utm_medium: params.get('utm_medium') || '',
      utm_campaign: params.get('utm_campaign') || '',
      pagina: location.href.split('?')[0]
    };

    const btn = form.querySelector('button[type=submit]');
    btn.disabled = true;
    try {
      if (SHEETS_ENDPOINT) {
        // Apps Script no devuelve cabeceras CORS: no-cors envía el POST y la respuesta es opaca.
        await fetch(SHEETS_ENDPOINT, {
          method: 'POST',
          mode: 'no-cors',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify(data)
        });
      } else {
        console.info('[webinar] Modo demo: SHEETS_ENDPOINT vacío, registro no enviado.', data);
      }
      registerView.hidden = true;
      successView.hidden = false;
      form.reset();
    } catch (err) {
      errorBox.textContent = 'No pudimos guardar tu registro. Revisa tu conexión e inténtalo de nuevo.';
      errorBox.hidden = false;
    } finally {
      btn.disabled = false;
    }
  });

  /* ---------- Barra CTA móvil: aparece al pasar el CTA del hero ---------- */
  const sticky = document.getElementById('stickyCta');
  const heroCta = document.querySelector('.hero-left .cta');
  if (sticky && heroCta && 'IntersectionObserver' in window) {
    const state = { hero: true, band: false };
    const update = () => {
      const show = !state.hero && !state.band;
      sticky.classList.toggle('show', show);
      sticky.setAttribute('aria-hidden', String(!show));
      sticky.querySelector('button').tabIndex = show ? 0 : -1;
    };
    new IntersectionObserver(([e]) => { state.hero = e.isIntersecting; update(); }).observe(heroCta);
    const io2 = new IntersectionObserver(es => { state.band = es.some(e => e.isIntersecting); update(); });
    document.querySelectorAll('.cta-band, .final').forEach(el => io2.observe(el));
  }

  /* ---------- Agregar al calendario (.ics) ---------- */
  const calBtn = document.getElementById('addToCalendar');
  if (calBtn) calBtn.addEventListener('click', () => {
    const fmt = d => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
    const start = new Date(WEBINAR.start);
    const end = new Date(start.getTime() + WEBINAR.minutes * 60000);
    const ics = [
      'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Shutpoint//Webinar//ES', 'BEGIN:VEVENT',
      `UID:${fmt(start)}@shutpoint-webinar`, `DTSTAMP:${fmt(new Date())}`,
      `DTSTART:${fmt(start)}`, `DTEND:${fmt(end)}`,
      `SUMMARY:${WEBINAR.title}`, `DESCRIPTION:${WEBINAR.description}`,
      'END:VEVENT', 'END:VCALENDAR'
    ].join('\r\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }));
    a.download = 'webinar-shutpoint.ics';
    a.click();
    URL.revokeObjectURL(a.href);
  });

  /* ---------- Revelado al hacer scroll ---------- */
  const targets = document.querySelectorAll('.card, .section-head');
  targets.forEach(el => el.classList.add('reveal'));
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(entries => entries.forEach(en => {
      if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
    }), { threshold: .08 });
    targets.forEach(el => io.observe(el));
  } else targets.forEach(el => el.classList.add('in'));
})();
