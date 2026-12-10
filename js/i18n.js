/* ==========================================================
   Tema claro/oscuro + idioma ES/EN — compartido por todo el
   sitio. Preferencias en localStorage (misma clave en todas
   las páginas), aplicadas sin esperar a window.load para que
   no haya parpadeo de tema o de idioma incorrecto.
   ========================================================== */
(function () {
  const THEME_KEY = 'jfd_theme';
  const LANG_KEY  = 'jfd_lang';

  function getTheme() { try { return localStorage.getItem(THEME_KEY) || 'dark'; } catch (e) { return 'dark'; } }
  function getLang()  { try { return localStorage.getItem(LANG_KEY)  || 'es';   } catch (e) { return 'es'; } }

  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme === 'light' ? 'light' : 'dark');
    document.querySelectorAll('[data-theme-toggle]').forEach(btn => {
      btn.textContent = theme === 'light' ? '☀ Claro' : '☾ Oscuro';
      btn.setAttribute('aria-label', theme === 'light' ? 'Cambiar a tema oscuro' : 'Cambiar a tema claro');
    });
  }

  function applyLang(lang) {
    const dict = (window.I18N && window.I18N[lang]) || {};
    document.documentElement.setAttribute('lang', lang === 'en' ? 'en' : 'es');

    document.querySelectorAll('[data-i18n]').forEach(el => {
      const key = el.getAttribute('data-i18n');
      if (dict[key] != null) el.textContent = dict[key];
    });

    document.querySelectorAll('[data-i18n-html]').forEach(el => {
      const key = el.getAttribute('data-i18n-html');
      if (dict[key] != null) el.innerHTML = dict[key];
    });

    document.querySelectorAll('[data-i18n-attr]').forEach(el => {
      el.getAttribute('data-i18n-attr').split('|').forEach(pair => {
        const [attr, key] = pair.split(':');
        if (attr && key && dict[key] != null) el.setAttribute(attr, dict[key]);
      });
    });

    document.querySelectorAll('[data-cv-link]').forEach(a => {
      a.setAttribute('href', lang === 'en' ? 'cv-juan-felipe-medina.html' : 'cv-juan-felipe-medina-es.html');
    });

    document.querySelectorAll('[data-cv-pdf]').forEach(a => {
      a.setAttribute('href', lang === 'en' ? 'assets/cv/CV_Juan_Felipe_Medina_EN.pdf' : 'assets/cv/CV_Juan_Felipe_Medina_ES.pdf');
    });

    document.querySelectorAll('[data-lang-toggle]').forEach(btn => {
      btn.textContent = lang === 'en' ? 'EN' : 'ES';
      btn.setAttribute('aria-label', lang === 'en' ? 'Switch to Spanish' : 'Cambiar a inglés');
    });
  }

  applyTheme(getTheme());
  applyLang(getLang());

  document.querySelectorAll('[data-theme-toggle]').forEach(btn => {
    btn.addEventListener('click', () => {
      const next = getTheme() === 'light' ? 'dark' : 'light';
      try { localStorage.setItem(THEME_KEY, next); } catch (e) {}
      applyTheme(next);
    });
  });

  document.querySelectorAll('[data-lang-toggle]').forEach(btn => {
    btn.addEventListener('click', () => {
      const next = getLang() === 'en' ? 'es' : 'en';
      try { localStorage.setItem(LANG_KEY, next); } catch (e) {}
      applyLang(next);
    });
  });
})();
