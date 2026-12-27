// Улучшения родного просмотрщика фото сайта (dialog.photo-viewer):
// зум колесом/клавишами с панорамой, листание стрелками с клавиатуры,
// скачивание оригинала и копирование прямой ссылки на фото.
function createImageViewer(get) {
  const STYLE_ID = "lostik-viewer-style";
  if (!document.getElementById(STYLE_ID)) {
    const style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = `
.lb-zoom-bar { position:absolute; right:44px; bottom:8px; z-index:3; display:flex; align-items:center; gap:2px;
  padding:2px 6px; border:1px solid var(--color-rule); border-radius:999px;
  background:color-mix(in srgb, var(--color-paper) 88%, transparent); color:var(--color-ink);
  font:12px Tahoma, Arial, sans-serif; user-select:none }
.lb-zoom-bar button { min-width:26px; height:24px; padding:0 4px; border:0; border-radius:999px;
  background:transparent; color:inherit; font:inherit; cursor:pointer }
.lb-zoom-bar button:hover { background:var(--color-selected) }
.lb-zoom-bar .lb-zoom-num { min-width:44px; text-align:center; color:var(--color-muted) }
.lb-viewer-on .photo-stage img { will-change:transform }
.lb-viewer-on .photo-arrow { z-index:4 }
`;
    document.documentElement.append(style);
  }

  let view = null; // { dialog, img, stage, scale, tx, ty, src, num }
  const enabled = () => !!get().imageViewer;

  function originalUrl(dialog) {
    const link = [...dialog.querySelectorAll(".photo-actions a[target=\"_blank\"]")]
      .find((a) => a.textContent.includes("Открыть оригинал"));
    if (link?.href) return link.href;
    const img = dialog.querySelector(".photo-stage img");
    return img ? (img.currentSrc || img.src) : "";
  }

  function fileNameOf(url) {
    try {
      const name = decodeURIComponent(new URL(url, location.href).pathname.split("/").pop() || "");
      return name && /\.[a-z0-9]{2,5}$/i.test(name) ? name : "lostik-photo.jpg";
    } catch {
      return "lostik-photo.jpg";
    }
  }

  async function downloadOriginal(dialog, button) {
    const url = originalUrl(dialog);
    if (!url) return;
    const label = button.textContent;
    button.textContent = "Скачиваю…";
    try {
      const res = await fetch(url, { credentials: "same-origin" });
      if (!res.ok) throw new Error(res.status);
      const blob = await res.blob();
      const obj = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = obj;
      a.download = fileNameOf(url);
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(obj), 5000);
      button.textContent = "Скачано ✓";
    } catch {
      window.open(url, "_blank", "noopener");
      button.textContent = "Открыл оригинал";
    }
    setTimeout(() => { if (button.isConnected) button.textContent = label; }, 1800);
  }

  async function copyImageUrl(dialog, button) {
    const url = originalUrl(dialog);
    if (!url) return;
    const label = button.textContent;
    try {
      await navigator.clipboard.writeText(url);
      button.textContent = "Ссылка скопирована ✓";
    } catch {
      const ta = document.createElement("textarea");
      ta.value = url;
      ta.style.cssText = "position:fixed;opacity:0";
      document.body.append(ta);
      ta.select();
      try { document.execCommand("copy"); button.textContent = "Ссылка скопирована ✓"; }
      catch { button.textContent = "Не удалось скопировать"; }
      ta.remove();
    }
    setTimeout(() => { if (button.isConnected) button.textContent = label; }, 1800);
  }

  function apply() {
    if (!view) return;
    const { img, stage, scale, tx, ty, num } = view;
    img.style.transform = scale > 1 ? `translate(${tx}px, ${ty}px) scale(${scale})` : "";
    img.style.cursor = scale > 1 ? "grab" : "";
    stage.style.overflow = scale > 1 ? "hidden" : "";
    stage.style.touchAction = scale > 1 ? "none" : "";
    if (num) num.textContent = Math.round(scale * 100) + "%";
  }

  function clampPan() {
    if (!view || view.scale <= 1) return;
    const { img, stage } = view;
    const r = img.getBoundingClientRect();
    const sr = stage.getBoundingClientRect();
    const maxX = Math.max(0, (r.width - sr.width) / 2) + 60;
    const maxY = Math.max(0, (r.height - sr.height) / 2) + 60;
    view.tx = Math.min(maxX, Math.max(-maxX, view.tx));
    view.ty = Math.min(maxY, Math.max(-maxY, view.ty));
  }

  function zoomAt(clientX, clientY, next) {
    if (!view) return;
    next = Math.min(6, Math.max(1, next));
    const { img, scale, tx, ty } = view;
    if (next === scale) return;
    if (next <= 1) {
      view.scale = 1; view.tx = 0; view.ty = 0; apply(); return;
    }
    const r = img.getBoundingClientRect();
    const cx = r.left + r.width / 2 - tx; // центр картинки без трансформов
    const cy = r.top + r.height / 2 - ty;
    const mx = clientX - cx, my = clientY - cy;
    const px = (mx - tx) / scale, py = (my - ty) / scale; // точка картинки под курсором
    view.scale = next;
    view.tx = mx - px * next;
    view.ty = my - py * next;
    clampPan();
    apply();
  }

  function zoomCenter(next) {
    if (!view) return;
    const r = view.img.getBoundingClientRect();
    zoomAt(r.left + r.width / 2, r.top + r.height / 2, next);
  }

  function resetZoom() {
    if (!view) return;
    view.scale = 1; view.tx = 0; view.ty = 0;
    apply();
  }

  function makeButton(label, attr, onClick) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "text-button";
    b.textContent = label;
    b.dataset[attr] = "1";
    b.addEventListener("click", (e) => { e.preventDefault(); onClick(b); });
    return b;
  }

  function enhance(dialog) {
    dialog.dataset.lfViewer = "1";
    dialog.classList.add("lb-viewer-on");
    const stage = dialog.querySelector(".photo-stage");
    const img = stage?.querySelector("img");
    if (!stage || !img) return;
    img.draggable = false;

    if (!stage.querySelector("[data-lf-zoombar]")) {
      const bar = document.createElement("div");
      bar.className = "lb-zoom-bar";
      bar.dataset.lfZoombar = "1";
      const minus = document.createElement("button");
      minus.type = "button"; minus.textContent = "−"; minus.title = "Отдалить (−)";
      const num = document.createElement("span");
      num.className = "lb-zoom-num"; num.textContent = "100%"; num.title = "Сбросить зум (0)";
      const plus = document.createElement("button");
      plus.type = "button"; plus.textContent = "+"; plus.title = "Приблизить (+)";
      num.style.cursor = "pointer";
      minus.addEventListener("click", (e) => { e.preventDefault(); zoomCenter(view.scale / 1.3); });
      plus.addEventListener("click", (e) => { e.preventDefault(); zoomCenter(view.scale * 1.3); });
      num.addEventListener("click", (e) => { e.preventDefault(); resetZoom(); });
      bar.append(minus, num, plus);
      stage.append(bar);
      if (view) view.num = num;
    } else if (view) {
      view.num = stage.querySelector(".lb-zoom-num");
    }

    const actions = dialog.querySelector(".photo-actions");
    if (actions) {
      const orig = [...actions.querySelectorAll("a")]
        .find((a) => a.textContent.includes("Открыть оригинал"));
      if (orig && !actions.querySelector("[data-lf-download]")) {
        orig.after(makeButton("Скачать оригинал", "lfDownload", (b) => downloadOriginal(dialog, b)));
      }
      if (!actions.querySelector("[data-lf-copy-img]")) {
        const siteCopy = [...actions.querySelectorAll("button")]
          .find((b) => b.textContent.includes("Скопировать ссылку"));
        const anchor = siteCopy || actions.querySelector("[data-lf-download]") || orig;
        const btn = makeButton("Копировать ссылку на фото", "lfCopyImg", (b) => copyImageUrl(dialog, b));
        if (anchor) anchor.after(btn); else actions.append(btn);
      }
    }
  }

  function cleanup(dialog) {
    dialog.querySelectorAll("[data-lf-download], [data-lf-copy-img], [data-lf-zoombar]").forEach((n) => n.remove());
    delete dialog.dataset.lfViewer;
    dialog.classList.remove("lb-viewer-on");
    const img = dialog.querySelector(".photo-stage img");
    if (img) { img.style.transform = ""; img.style.cursor = ""; }
    const stage = dialog.querySelector(".photo-stage");
    if (stage) { stage.style.overflow = ""; stage.style.touchAction = ""; }
    if (view?.dialog === dialog) view = null;
  }

  function sync() {
    // На странице несколько закрытых photo-viewer (по одному на галерею),
    // querySelector взял бы первый — нужен только открытый диалог.
    const dialog = [...document.querySelectorAll("dialog.photo-viewer")].find((d) => d.open);
    if (!dialog) {
      resetZoomSilently();
      return;
    }
    if (!enabled()) {
      if (dialog.dataset.lfViewer) cleanup(dialog);
      return;
    }
    const stage = dialog.querySelector(".photo-stage");
    const img = stage?.querySelector("img");
    if (!stage || !img) return;
    const src = img.currentSrc || img.src || "";
    if (!view || view.dialog !== dialog || view.img !== img || view.src !== src) {
      view = { dialog, img, stage, scale: 1, tx: 0, ty: 0, src, num: null };
      img.style.transform = ""; img.style.cursor = "";
      stage.style.overflow = ""; stage.style.touchAction = "";
    }
    enhance(dialog);
    if (view.num) view.num.textContent = Math.round(view.scale * 100) + "%";
  }

  function resetZoomSilently() {
    if (!view) return;
    view.scale = 1; view.tx = 0; view.ty = 0;
    apply();
  }

  let queued = false;
  const schedule = () => {
    if (queued) return;
    queued = !!requestAnimationFrame(() => { queued = false; sync(); });
  };
  new MutationObserver(schedule).observe(document.documentElement, {
    childList: true, subtree: true, attributes: true, attributeFilter: ["src", "open"],
  });

  // Колесо над областью фото: зум к курсору сразу с 100%, без кнопок +/−.
  // Вне фото (колонка комментариев) и у нижней границы (100% вниз) колесо
  // остаётся обычным скроллом страницы.
  document.addEventListener("wheel", (e) => {
    if (!enabled() || !view) return;
    if (!view.stage.contains(e.target) || e.target.closest(".lb-zoom-bar")) return;
    const factor = e.deltaY < 0 ? 1.12 : 1 / 1.12;
    const next = Math.min(6, Math.max(1, view.scale * factor));
    if (next === view.scale) return;
    e.preventDefault();
    e.stopPropagation();
    zoomAt(e.clientX, e.clientY, next);
  }, { capture: true, passive: false });

  // Перетаскивание увеличенной картинки и двойной клик туда-сюда.
  let drag = null;
  document.addEventListener("pointerdown", (e) => {
    if (!enabled() || !view || e.target !== view.img || view.scale <= 1 || e.button !== 0) return;
    drag = { x: e.clientX, y: e.clientY, tx: view.tx, ty: view.ty };
    view.img.setPointerCapture?.(e.pointerId);
    view.img.style.cursor = "grabbing";
    e.preventDefault();
  }, true);
  document.addEventListener("pointermove", (e) => {
    if (!drag || !view) return;
    view.tx = drag.tx + (e.clientX - drag.x);
    view.ty = drag.ty + (e.clientY - drag.y);
    clampPan();
    apply();
  }, true);
  const endDrag = () => { if (drag && view) { drag = null; view.img.style.cursor = view.scale > 1 ? "grab" : ""; } };
  document.addEventListener("pointerup", endDrag, true);
  document.addEventListener("pointercancel", endDrag, true);
  document.addEventListener("dblclick", (e) => {
    if (!enabled() || !view || e.target !== view.img) return;
    e.preventDefault();
    if (view.scale > 1) resetZoom();
    else zoomAt(e.clientX, e.clientY, 2.5);
  }, true);

  // Клавиатура, пока открыт просмотрщик и мы не печатаем комментарий.
  document.addEventListener("keydown", (e) => {
    if (!enabled() || !view?.dialog.open || e.altKey || e.ctrlKey || e.metaKey) return;
    const field = getFieldSafe(e.target);
    if (field) return;
    const dialog = view.dialog;
    const clickArrow = (sel) => dialog.querySelector(sel)?.click();
    if (e.key === "ArrowRight") { e.preventDefault(); clickArrow(".photo-arrow.next"); }
    else if (e.key === "ArrowLeft") { e.preventDefault(); clickArrow(".photo-arrow.previous"); }
    else if (e.key === "+" || e.key === "=") { e.preventDefault(); zoomCenter(view.scale * 1.3); }
    else if (e.key === "-" || e.key === "_") { e.preventDefault(); zoomCenter(view.scale / 1.3); }
    else if (e.key === "0") { e.preventDefault(); resetZoom(); }
    else if (e.key === "f" || e.key === "F") {
      e.preventDefault();
      if (document.fullscreenElement) document.exitFullscreen?.().catch?.(() => {});
      else dialog.requestFullscreen?.()?.catch?.(() => {});
    }
  }, true);

  function getFieldSafe(target) {
    if (target instanceof HTMLTextAreaElement || target instanceof HTMLInputElement) return target;
    if (target instanceof HTMLElement && target.isContentEditable) return target;
    return null;
  }
}
