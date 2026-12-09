(() => {
  const params = new URLSearchParams(window.location.search);
  const fromQuery = params.get("theme");
  const fromConfig = window.SITE && window.SITE.theme;
  const theme = fromQuery || fromConfig || "classic";
  document.documentElement.dataset.theme = theme;
  if (theme !== "sport") return;

  const font = document.getElementById("site-font");
  const style = document.getElementById("site-style");
  const base = (document.body && document.body.dataset.base) || ".";
  const prefix = base === "." || base === "" ? "" : `${base}/`;

  if (font) {
    font.href =
      "https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700&family=Oswald:wght@500;600;700&display=swap";
  }
  if (style) {
    style.href = `${prefix}css/styles-sport.css?v=40`;
  }
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", "#0a0a0a");
})();
