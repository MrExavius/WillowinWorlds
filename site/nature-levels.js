(() => {
  const gallery = document.getElementById("levels");
  const viewer = gallery.querySelector(".level-viewer");
  const original = viewer.querySelector(".level-original");
  const full = viewer.querySelector(".level-full");
  const retry = viewer.querySelector(".level-retry");
  const previous = viewer.querySelector("[data-previous]");
  const next = viewer.querySelector("[data-next]");
  const status = viewer.querySelector("strong");
  const picker = gallery.querySelector(".level-picker");
  const levels = [...picker.querySelectorAll("a")];
  const template = original.querySelector("template");
  const images = [...template.content.querySelectorAll("img")];
  const rtl = document.documentElement.dir === "rtl";
  let current = -1;

  // Expose the whole gallery on render. Keep inactive files inert without native lazy loading.
  const lazy = "loading" in HTMLImageElement.prototype;
  if (lazy) template.replaceWith(template.content);
  original.addEventListener("error", event => {
    if (event.target === images[current]) retry.hidden = false;
  }, true);
  retry.addEventListener("click", () => {
    retry.hidden = true;
    images[current].src = levels[current].href;
    original.focus();
  });

  function show(index) {
    if (!levels[index] || current === index) return;
    if (current >= 0) {
      levels[current].removeAttribute("aria-current");
      levels[current].tabIndex = -1;
      images[current].hidden = true;
    }
    current = index;
    const link = levels[index];
    link.setAttribute("aria-current", "true");
    link.tabIndex = 0;
    const image = images[index];
    if (!lazy) original.replaceChildren(image);
    image.hidden = false;
    original.href = full.href = link.href;
    status.textContent = `${image.alt} / ${levels.length}`;
    previous.disabled = index === 0;
    next.disabled = index === levels.length - 1;
    retry.hidden = !image.complete || image.naturalWidth > 0;
    viewer.hidden = false;
  }

  previous.addEventListener("click", () => show(current - 1));
  next.addEventListener("click", () => show(current + 1));

  // Direct links work without JavaScript and for modified clicks.
  levels.forEach((link, index) => {
    link.tabIndex = -1;
    link.addEventListener("click", event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      show(index);
    });
  });

  picker.addEventListener("keydown", event => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const index = levels.indexOf(event.target);
    const target = {
      ArrowLeft: index + (rtl ? 1 : -1),
      ArrowRight: index + (rtl ? -1 : 1),
      ArrowUp: index - 10,
      ArrowDown: index + 10,
      Home: 0,
      End: levels.length - 1
    }[event.key];
    if (!Number.isInteger(target)) return;
    event.preventDefault();
    if (levels[target]) {
      show(target);
      levels[target].focus();
    }
  });

  gallery.addEventListener("toggle", () => {
    if (gallery.open && current < 0) show(0);
    if (!gallery.open && location.hash === "#levels") {
      history.replaceState(history.state, "", location.href.split("#")[0]);
    }
  });
  function openFromLink() {
    if (location.hash === "#levels") gallery.open = true;
  }
  window.addEventListener("hashchange", openFromLink);
  openFromLink();
})();
