(() => {
  const page = document.documentElement;
  const storeKey = "db.portfolio.theme";
  let choice;
  try { choice = localStorage.getItem(storeKey); } catch { /* local files may block storage */ }
  page.dataset.theme = choice === "dark" ? "dark" : "light";

  document.addEventListener("DOMContentLoaded", () => {
    setupTheme();
    setupDiagram();
    setupBackground();
    setupMeasure();
  });

  function setupBackground() {
    const drawing = document.querySelector(".blueprint");
    const toggle = drawing?.querySelector(".signal-toggle");
    if (!toggle) return;
    const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
    const key = "db.portfolio.background-motion";
    let enabled = true;
    try { enabled = localStorage.getItem(key) !== "off"; } catch { /* optional */ }

    function sync() {
      toggle.hidden = reduceMotion.matches;
      toggle.setAttribute("aria-pressed", String(enabled && !reduceMotion.matches));
      drawing.classList.toggle("is-signaling", enabled && !reduceMotion.matches && !document.hidden);
    }

    toggle.addEventListener("click", () => {
      enabled = !enabled;
      sync();
      try { localStorage.setItem(key, enabled ? "on" : "off"); } catch { /* optional */ }
    });
    reduceMotion.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(([entry]) => {
        drawing.classList.toggle("signal-visible", entry.isIntersecting);
      }).observe(drawing);
    } else {
      drawing.classList.add("signal-visible");
    }
    sync();
  }

  function setupTheme() {
    const theme = document.querySelector("#theme");
    const sync = () => theme.setAttribute("aria-pressed", String(page.dataset.theme === "dark"));
    sync();
    theme.hidden = false;
    theme.addEventListener("click", () => {
      page.dataset.theme = page.dataset.theme === "light" ? "dark" : "light";
      sync();
      try { localStorage.setItem(storeKey, page.dataset.theme); } catch { /* optional */ }
    });
  }

  function setupDiagram() {
    const diagram = document.querySelector(".machine-wrap");
    if (!diagram) return;
    const layers = [...diagram.querySelectorAll("[data-pin]")].flatMap((pin) => {
      const id = pin.dataset.pin;
      const plane = diagram.querySelector(`[data-plane="${id}"]`);
      const leader = diagram.querySelector(`[data-leader="${id}"]`);
      const dialog = document.getElementById(pin.getAttribute("aria-controls"));
      return plane && leader && dialog?.showModal ? [{ pin, plane, leader, dialog }] : [];
    });
    let hovered, focused, opened;
    const render = () => {
      const current = opened ?? focused ?? hovered;
      diagram.classList.toggle("inspecting", Boolean(current));
      for (const layer of layers) {
        for (const element of [layer.pin, layer.plane, layer.leader]) {
          element.classList.toggle("active", current === layer);
        }
      }
    };
    for (const layer of layers) {
      const { pin, plane, dialog } = layer;
      pin.hidden = false;
      const open = () => {
        if (opened) return;
        dialog.showModal();
        opened = layer;
        render();
      };
      for (const element of [pin, plane]) {
        element.addEventListener("pointerenter", (event) => {
          if (event.pointerType !== "mouse" || opened) return;
          hovered = layer;
          render();
        });
        element.addEventListener("pointerleave", () => {
          if (hovered === layer) hovered = undefined;
          render();
        });
        element.addEventListener("click", open);
      }
      pin.addEventListener("focus", () => {
        focused = pin.matches(":focus-visible") ? layer : undefined;
        render();
      });
      pin.addEventListener("blur", () => {
        if (focused === layer) focused = undefined;
        render();
      });
      dialog.querySelector("[data-close]").addEventListener("click", () => dialog.close());
      dialog.addEventListener("click", (event) => { if (event.target === dialog) dialog.close(); });
      dialog.addEventListener("close", () => {
        opened = hovered = undefined;
        pin.focus({ preventScroll: true });
        focused = pin.matches(":focus-visible") ? layer : undefined;
        render();
      });
    }
  }

  function setupMeasure() {
    const chart = document.querySelector(".chart");
    if (!chart) return;
    const options = chart.querySelector(".measure-toggle");
    const panels = chart.querySelectorAll("[data-measure]");
    const sync = () => {
      const selected = options.querySelector("input:checked")?.value ?? "size";
      for (const panel of panels) panel.hidden = panel.dataset.measure !== selected;
    };
    sync();
    options.hidden = false;
    options.addEventListener("change", sync);
    window.addEventListener("pageshow", sync);
  }
})();