(() => {
  // Prototype only: UI chrome, no real backend.
  const menuBtn = document.querySelector(".menu-btn");
  const mobileMenu = document.getElementById("mobile-menu");
  const heroVideo = document.querySelector(".hero-video");
  const dock = document.querySelector(".mobile-dock");
  const header = document.querySelector(".site-header");

  // Mobile dock: show only after scrolling past the header.
  if (dock) {
    const syncDock = () => {
      const threshold = (header?.offsetHeight || 52) + 8;
      dock.classList.toggle("is-visible", window.scrollY > threshold);
    };
    syncDock();
    window.addEventListener("scroll", syncDock, { passive: true });
  }

  // Ensure muted hero loop starts (iOS / strict autoplay policies).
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

  function resetModalView() {
    const modal = document.getElementById("contact-modal");
    if (!modal) return;
    const formView = modal.querySelector('[data-view="form"]');
    const successView = modal.querySelector('[data-view="success"]');
    const form = modal.querySelector("#modal-contact-form");
    const submit = modal.querySelector(".js-modal-submit");
    formView?.removeAttribute("hidden");
    if (successView) successView.hidden = true;
    form?.classList.remove("is-submitting");
    submit?.classList.remove("is-loading");
    submit?.removeAttribute("disabled");
    if (form && !form.dataset.keepValues) form.reset();
  }

  let modalCloseTimer = 0;

  function setModal(open) {
    const modal = document.getElementById("contact-modal");
    if (!modal) return;
    window.clearTimeout(modalCloseTimer);

    if (open) {
      setMenu(false);
      resetModalView();
      modal.hidden = false;
      document.body.classList.add("modal-open");
      // Next frame so the enter transition actually runs
      requestAnimationFrame(() => {
        requestAnimationFrame(() => modal.classList.add("is-open"));
      });
      const input = modal.querySelector("#modal-name, input");
      window.setTimeout(() => input?.focus(), 180);
      return;
    }

    modal.classList.remove("is-open");
    document.body.classList.remove("modal-open");
    const finishClose = () => {
      if (modal.classList.contains("is-open")) return;
      modal.hidden = true;
    };
    modalCloseTimer = window.setTimeout(finishClose, 260);
  }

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
    input.placeholder = "+7 (999) 000-00-00";
    input.maxLength = 18;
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

  function showModalSuccess() {
    const modal = document.getElementById("contact-modal");
    if (!modal) return;
    const formView = modal.querySelector('[data-view="form"]');
    const successView = modal.querySelector('[data-view="success"]');
    if (formView) formView.hidden = true;
    if (successView) successView.hidden = false;
  }

  menuBtn?.addEventListener("click", () => {
    setMenu(menuBtn.getAttribute("aria-expanded") !== "true");
  });

  mobileMenu?.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      if (!link.classList.contains("js-open-contact")) setMenu(false);
    });
  });

  document.addEventListener("click", (e) => {
    const opener = e.target.closest(".js-open-contact");
    if (opener) {
      e.preventDefault();
      setModal(true);
      return;
    }
    if (e.target.closest(".js-close-contact")) setModal(false);
  });

  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    const modal = document.getElementById("contact-modal");
    if (modal && (modal.classList.contains("is-open") || !modal.hidden)) setModal(false);
    else setMenu(false);
  });

  window.matchMedia("(min-width: 640px)").addEventListener?.("change", (e) => {
    if (e.matches) setMenu(false);
  });

  bindNameField(document.getElementById("modal-name"));
  bindNameField(document.getElementById("name"));
  bindPhoneField(document.getElementById("modal-phone"));
  bindPhoneField(document.getElementById("phone"));

  document.querySelectorAll("#contact-form, #modal-contact-form").forEach((form) => {
    form.addEventListener("submit", (e) => e.preventDefault());

    const submitBtn =
      form.querySelector(".js-modal-submit") ||
      form.querySelector('button[type="button"].btn-primary');
    if (!submitBtn || submitBtn.dataset.boundSubmit) return;
    submitBtn.dataset.boundSubmit = "1";

    submitBtn.addEventListener("click", () => {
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
      form.classList.add("is-submitting");

      window.setTimeout(() => {
        submitBtn.classList.remove("is-loading");
        submitBtn.removeAttribute("disabled");
        form.classList.remove("is-submitting");
        if (form.id === "modal-contact-form") {
          showModalSuccess();
        } else {
          setModal(true);
          showModalSuccess();
        }
      }, 3000);
    });
  });

  document.querySelectorAll(".path-card.js-open-contact").forEach((card) => {
    card.addEventListener("click", () => {
      const select = document.querySelector("#modal-service, #service");
      if (!select) return;
      const path = card.dataset.path;
      if (path === "new") select.value = "Оклейка плёнкой";
      if (path === "used") select.value = "Полировка";
    });
  });

  document.querySelectorAll(".page-filters").forEach((row) => {
    row.addEventListener("click", (e) => {
      const chip = e.target.closest(".filter-chip");
      if (!chip) return;
      row.querySelectorAll(".filter-chip").forEach((c) => c.classList.remove("is-active"));
      chip.classList.add("is-active");
    });
  });

  let demoToastTimer = 0;
  const showDemoToast = () => {
    let toast = document.getElementById("demo-toast");
    if (!toast) {
      toast = document.createElement("div");
      toast.id = "demo-toast";
      toast.className = "demo-toast";
      toast.setAttribute("role", "status");
      toast.textContent = (window.SITE && window.SITE.demoNote) || "Только демо-версия";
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



  const reveals = [...document.querySelectorAll(
    ".section-head, .path-cards, .complex, .project-card, .steps li, .stat-row, .review-card, .book-form, .messenger-row, .page-card, .cta-band, .detail-layout, .dir-card, .home-dir, .path-card, .complex-link"
  )];

  const show = (el) => el.classList.add("is-in");
  const inView = (el) => {
    const r = el.getBoundingClientRect();
    return r.bottom > 40 && r.top < window.innerHeight + 80;
  };

  reveals.forEach((el) => {
    el.classList.add("reveal");
    if (inView(el)) show(el);
  });

  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            show(entry.target);
            io.unobserve(entry.target);
          }
        });
      },
      { rootMargin: "100px 0px 100px 0px", threshold: 0 }
    );
    reveals.forEach((el) => {
      if (!el.classList.contains("is-in")) io.observe(el);
    });
  } else {
    reveals.forEach(show);
  }

  window.addEventListener(
    "scroll",
    () => reveals.forEach((el) => { if (!el.classList.contains("is-in") && inView(el)) show(el); }),
    { passive: true }
  );
})();
