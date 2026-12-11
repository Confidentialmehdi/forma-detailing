(() => {
  const SITE = window.SITE || {};
  const base = document.body.dataset.base || ".";
  const page = document.body.dataset.page || "";
  const p = (path) => (base === "." || base === "" ? path : `${base}/${path}`);
  const is = (name) => (page === name ? ' aria-current="page"' : "");
  const brand = SITE.brand || "FORMA";
  const brandSub = SITE.brandSub || "Детейлинг";
  const phoneDisplay = SITE.phoneDisplay || "";
  const phoneTel = SITE.phoneTel || "";
  const addressShort = SITE.addressShort || "";
  const hours = SITE.hours || "";
  const tagline = SITE.tagline || "";
  const telegramUrl = SITE.telegramUrl || "#";
  const demoNote = SITE.demoNote || "Только демо-версия";
  const year = SITE.year || new Date().getFullYear();
  const footerNote = SITE.footerNote || "демо-прототип";
  const ctaLabel = SITE.ctaLabel || "Связаться";
  const ctaDockLabel = SITE.ctaDockLabel || "Связаться с нами";
  const addressHours = [addressShort, hours].filter(Boolean).join(" · ");

  const header = `
  <a class="skip" href="#main">К содержимому</a>
  <header class="site-header" id="top">
    <div class="header-inner">
      <a class="logo" href="${p("index.html")}" aria-label="${brand} — на главную">
        <span class="logo-mark">${brand}</span>
        <span class="logo-sub">${brandSub}</span>
      </a>
      <nav class="nav-desktop" aria-label="Основное меню">
        <a href="${p("uslugi.html")}"${is("uslugi")}>Услуги</a>
        <a href="${p("kompleksy.html")}"${is("kompleksy")}>Комплексы</a>
        <a href="${p("raboty.html")}"${is("raboty")}>Работы</a>
        <a href="${p("otzyvy.html")}"${is("otzyvy")}>Отзывы</a>
        <a href="${p("kontakty.html")}"${is("kontakty")}>Контакты</a>
      </nav>
      <div class="header-actions">
        <a class="header-phone" href="tel:${phoneTel}">${phoneDisplay}</a>
        <a class="header-cta js-open-contact" href="#contact">${ctaLabel}</a>
        <button class="menu-btn" type="button" aria-expanded="false" aria-controls="mobile-menu" aria-label="Открыть меню">
          <span></span><span></span>
        </button>
      </div>
    </div>
  </header>
  <div class="mobile-menu" id="mobile-menu" hidden>
    <nav aria-label="Мобильное меню">
      <a href="${p("index.html")}">Главная</a>
      <a href="${p("uslugi.html")}">Услуги</a>
      <a href="${p("kompleksy.html")}">Комплексы</a>
      <a href="${p("raboty.html")}">Работы</a>
      <a href="${p("otzyvy.html")}">Отзывы</a>
      <a href="${p("o-nas.html")}">О нас</a>
      <a href="${p("kontakty.html")}">Контакты</a>
      <a class="js-open-contact" href="#contact">${ctaDockLabel}</a>
    </nav>
    <div class="mobile-menu-meta">
      <a href="tel:${phoneTel}">${phoneDisplay}</a>
      <a href="${telegramUrl}" target="_blank" rel="noopener">Telegram</a>
      <p>${addressShort}<br />${hours}</p>
    </div>
  </div>`;

  const after = `
  <div class="contact-modal" id="contact-modal" hidden>
    <div class="contact-modal-backdrop js-close-contact" tabindex="-1"></div>
    <div class="contact-modal-panel" role="dialog" aria-modal="true" aria-labelledby="contact-modal-title">
      <button class="contact-modal-close js-close-contact" type="button" aria-label="Закрыть">×</button>
      <div class="modal-view" data-view="form">
        <p class="eyebrow">Расчёт</p>
        <h2 id="contact-modal-title">Получить консультацию</h2>
        <p class="section-lede">Имя и телефон — перезвоним в рабочее время и назовём ориентир. Без обязательств.</p>
        <form class="book-form modal-form" id="modal-contact-form" novalidate>
          <div class="field">
            <label for="modal-name">Ваше имя</label>
            <input id="modal-name" name="name" type="text" placeholder="Как к вам обращаться" autocomplete="name" />
          </div>
          <div class="field">
            <label for="modal-phone">Телефон</label>
            <input id="modal-phone" name="phone" type="tel" placeholder="+7 (999) 000-00-00" autocomplete="tel" inputmode="tel" maxlength="18" />
          </div>
          <div class="field">
            <label for="modal-car">Марка и модель</label>
            <input id="modal-car" name="car" type="text" placeholder="Например, BMW X5 2021" autocomplete="off" />
          </div>
          <div class="field">
            <label for="modal-service">Что нужно</label>
            <select id="modal-service" name="service">
              <option value="">Выберите услугу</option>
              <option>Оклейка плёнкой</option>
              <option>Тонировка</option>
              <option>Полировка</option>
              <option>Керамика и защитные покрытия</option>
              <option>Детейлинг-уход</option>
              <option>Химчистка и защита салона</option>
              <option>Шумоизоляция</option>
              <option>Дооснащение</option>
              <option>Другое</option>
            </select>
          </div>
          <label class="check">
            <input type="checkbox" name="consent" checked />
            <span>Согласие на обработку данных для ответа на заявку</span>
          </label>
          <button class="btn btn-primary btn-block js-modal-submit" type="button">
            <span class="btn-label">Получить консультацию</span>
            <span class="btn-spinner" aria-hidden="true"></span>
          </button>
        </form>
      </div>
      <div class="modal-view modal-success" data-view="success" hidden>
        <p class="eyebrow">Готово</p>
        <h2 id="contact-modal-success-title">Заявка принята</h2>
        <p class="section-lede">Перезвоним в рабочее время и назовём ориентир по цене.</p>
        <button class="btn btn-primary btn-block js-close-contact" type="button">Закрыть</button>
      </div>
    </div>
  </div>

  <footer class="site-footer">
    <div class="footer-inner">
      <div class="footer-brand">
        <span class="logo-mark">${brand}</span>
        <p>${tagline}<br />${addressHours}</p>
      </div>
      <div class="footer-cols">
        <div>
          <h3>Услуги</h3>
          <a href="${p("uslugi.html")}">Каталог</a>
          <a href="${p("uslugi-okleyka.html")}">Плёнка</a>
          <a href="${p("uslugi-polirovka.html")}">Полировка</a>
          <a href="${p("uslugi-keramika.html")}">Керамика</a>
          <a href="${p("uslugi-himchistka.html")}">Химчистка</a>
          <a href="${p("kompleksy.html")}">Комплексы</a>
        </div>
        <div>
          <h3>Студия</h3>
          <a href="${p("raboty.html")}">Работы</a>
          <a href="${p("otzyvy.html")}">Отзывы</a>
          <a href="${p("o-nas.html")}">О нас</a>
          <a href="${p("kontakty.html")}">Контакты</a>
        </div>
        <div class="footer-connect">
          <h3>Связь</h3>
          <a class="footer-phone" href="tel:${phoneTel}">${phoneDisplay}</a>
          <p class="footer-demo-note">${demoNote}</p>
        </div>
      </div>
      <div class="footer-bottom">
        <span>© ${year} ${brand} · ${footerNote}</span>
        <a href="tel:${phoneTel}">${phoneDisplay}</a>
      </div>
    </div>
  </footer>

  <div class="mobile-dock" role="navigation" aria-label="${ctaDockLabel}">
    <button class="dock-cta js-open-contact" type="button">${ctaDockLabel}</button>
  </div>`;

  const mountTop = document.getElementById("chrome-top");
  const mountBottom = document.getElementById("chrome-bottom");
  if (mountTop) mountTop.outerHTML = header;
  if (mountBottom) mountBottom.outerHTML = after;

  const setText = (el, value) => {
    if (!el || value == null || value === "") return;
    el.textContent = value;
  };

  document.querySelectorAll("[data-site]").forEach((el) => {
    const key = el.getAttribute("data-site");
    if (!key || !(key in SITE)) return;
    const value = SITE[key];
    if (el.tagName === "META") {
      if (el.getAttribute("name") === "description") el.setAttribute("content", String(value));
      return;
    }
    if (el.tagName === "TITLE") {
      el.textContent = String(value);
      return;
    }
    setText(el, value);
  });

  document.querySelectorAll("[data-site-href]").forEach((el) => {
    const key = el.getAttribute("data-site-href");
    if (!key || !(key in SITE)) return;
    el.setAttribute("href", String(SITE[key]));
  });

  document.querySelectorAll("[data-site-tel]").forEach((el) => {
    el.setAttribute("href", `tel:${SITE.phoneTel || ""}`);
  });

  if (SITE.metaDescription) {
    const meta = document.querySelector('meta[name="description"]');
    if (meta) meta.setAttribute("content", SITE.metaDescription);
  }
  if (SITE.brand && document.title.includes("FORMA")) {
    document.title = document.title.replaceAll("FORMA", SITE.brand);
  }
})();
