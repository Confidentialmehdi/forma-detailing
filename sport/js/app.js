(() => {
  const SITE = window.SITE || {};
  const menuBtn = document.querySelector(".menu-btn");
  const mobileMenu = document.getElementById("mobile-menu");
  const heroVideo = document.querySelector(".hero-video");
  const dock = document.querySelector(".mobile-dock");
  const header = document.querySelector(".site-header");
  const successPanel = document.getElementById("success-panel");

  document.querySelectorAll("[data-site]").forEach((el) => {
    const key = el.getAttribute("data-site");
    if (!key || !(key in SITE)) return;
    el.textContent = String(SITE[key]);
  });

  document.querySelectorAll("[data-site-tel]").forEach((el) => {
    if (SITE.phoneTel) el.setAttribute("href", `tel:${SITE.phoneTel}`);
  });

  if (dock) {
    const syncDock = () => {
      const threshold = (header?.offsetHeight || 64) + 8;
      dock.classList.toggle("is-visible", window.scrollY > threshold);
    };
    syncDock();
    window.addEventListener("scroll", syncDock, { passive: true });
  }

  if (heroVideo) {
    heroVideo.muted = true;
    const tryPlay = () => heroVideo.play().catch(() => {});
    tryPlay();
    document.addEventListener("touchstart", tryPlay, { once: true, passive: true });
    const hero = document.querySelector(".hero");
    const armZoom = () => hero?.classList.add("is-ready");
    if (heroVideo.readyState >= 2) armZoom();
    else heroVideo.addEventListener("loadeddata", armZoom, { once: true });
  }

  function setMenu(open) {
    if (!menuBtn || !mobileMenu) return;
    menuBtn.setAttribute("aria-expanded", String(open));
    menuBtn.setAttribute("aria-label", open ? "Закрыть меню" : "Открыть меню");
    mobileMenu.hidden = !open;
    document.body.classList.toggle("menu-open", open);
  }

  menuBtn?.addEventListener("click", () => {
    setMenu(menuBtn.getAttribute("aria-expanded") !== "true");
  });

  mobileMenu?.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => setMenu(false));
  });

  function formatRuPhone(value) {
    let digits = String(value).replace(/\D/g, "");
    if (!digits) return "";
    if (digits[0] === "8") digits = "7" + digits.slice(1);
    if (digits[0] !== "7") digits = "7" + digits;
    digits = digits.slice(0, 11);
    const rest = digits.slice(1);
    let out = "+7";
    if (rest.length === 0) return "+7 (";
    out += " (" + rest.slice(0, Math.min(3, rest.length));
    if (rest.length >= 3) out += ")";
    if (rest.length > 3) out += " " + rest.slice(3, 6);
    if (rest.length > 6) out += "-" + rest.slice(6, 8);
    if (rest.length > 8) out += "-" + rest.slice(8, 10);
    return out;
  }

  function isCompleteRuPhone(value) {
    return /^\+7 \(\d{3}\) \d{3}-\d{2}-\d{2}$/.test(value);
  }

  function capitalizeWords(value, strict) {
    const clean = String(value).replace(/\s+/g, " ");
    return clean.replace(/(^|[\s-])(\S)(\S*)/g, (_, sep, first, rest) => {
      const head = first.toLocaleUpperCase("ru-RU");
      const tail = strict ? rest.toLocaleLowerCase("ru-RU") : rest;
      return sep + head + tail;
    });
  }

  function bindNameField(input) {
    if (!input || input.dataset.boundName) return;
    input.dataset.boundName = "1";
    input.addEventListener("input", () => {
      const start = input.selectionStart;
      const next = capitalizeWords(input.value, false);
      if (input.value === next) return;
      input.value = next;
      if (typeof start === "number") input.setSelectionRange(start, start);
    });
    input.addEventListener("blur", () => {
      input.value = capitalizeWords(input.value.trim(), true);
    });
  }

  function bindPhoneField(input) {
    if (!input || input.dataset.boundPhone) return;
    input.dataset.boundPhone = "1";
    input.addEventListener("focus", () => {
      if (!input.value) input.value = "+7 (";
    });
    input.addEventListener("input", () => {
      input.value = formatRuPhone(input.value);
    });
    input.addEventListener("keydown", (e) => {
      if (e.key !== "Backspace") return;
      const digits = input.value.replace(/\D/g, "");
      if (digits.length <= 1) {
        e.preventDefault();
        input.value = "+7 (";
      }
    });
  }

  bindNameField(document.getElementById("sport-name"));
  bindPhoneField(document.getElementById("sport-phone"));

  const form = document.getElementById("sport-contact-form");
  const submitBtn = form?.querySelector('button[type="button"]');

  form?.addEventListener("submit", (e) => e.preventDefault());

  submitBtn?.addEventListener("click", () => {
    if (submitBtn.classList.contains("is-loading")) return;
    const nameInput = form.querySelector('input[name="name"]');
    const phoneInput = form.querySelector('input[name="phone"]');
    if (nameInput) nameInput.value = capitalizeWords(nameInput.value.trim(), true);
    if (phoneInput) phoneInput.value = formatRuPhone(phoneInput.value);

    const nameOk = Boolean(nameInput?.value.trim());
    const phoneOk = isCompleteRuPhone(phoneInput?.value || "");
    form.querySelectorAll(".field").forEach((f) => f.classList.remove("has-error"));
    if (!nameOk) nameInput?.closest(".field")?.classList.add("has-error");
    if (!phoneOk) phoneInput?.closest(".field")?.classList.add("has-error");
    if (!nameOk || !phoneOk) {
      (nameOk ? phoneInput : nameInput)?.focus();
      return;
    }

    submitBtn.classList.add("is-loading");
    submitBtn.setAttribute("disabled", "true");

    window.setTimeout(() => {
      submitBtn.classList.remove("is-loading");
      submitBtn.removeAttribute("disabled");
      if (successPanel) successPanel.hidden = false;
    }, 3000);
  });

  document.querySelectorAll(".js-close-success").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (successPanel) successPanel.hidden = true;
    });
  });

  successPanel?.addEventListener("click", (e) => {
    if (e.target === successPanel) successPanel.hidden = true;
  });

  let demoToastTimer = 0;
  const showDemoToast = () => {
    let toast = document.getElementById("demo-toast");
    if (!toast) {
      toast = document.createElement("div");
      toast.id = "demo-toast";
      toast.className = "demo-toast";
      toast.setAttribute("role", "status");
      toast.textContent = SITE.demoNote || "Только демо-версия";
      document.body.appendChild(toast);
    }
    toast.classList.add("is-visible");
    window.clearTimeout(demoToastTimer);
    demoToastTimer = window.setTimeout(() => toast.classList.remove("is-visible"), 2200);
  };

  document.addEventListener("click", (e) => {
    const demo = e.target.closest(".js-demo-link");
    if (!demo) return;
    e.preventDefault();
    showDemoToast();
  });

  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    if (successPanel && !successPanel.hidden) successPanel.hidden = true;
    else setMenu(false);
  });
})();
