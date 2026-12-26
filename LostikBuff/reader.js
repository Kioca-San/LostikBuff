// Чтение ленты: крупный шрифт, компактный вид, увеличение картинок,
// автообновление ленты, перенос настроек в файл.
const TEXT_SIZES = [0, 14, 16, 18, 20, 22]; // 0 — как на сайте

function readingCss(s) {
  let css = "";
  const size = Number(s.textSize);
  if (size >= 12 && size <= 24) {
    css += `\n:root:root, .phone.phone { --text-body:${size}px!important; --text-small:${size - 2}px!important }`;
  }
  if (s.compact) {
    css += `\n:root:root { --space-1:2px!important; --space-2:4px!important; --space-3:7px!important; --space-4:9px!important }\n` +
      `body { line-height:1.35 }\n` +
      `article.post > .avatar-link .avatar { --avatar-size:34px!important; width:34px!important; height:34px!important }\n` +
      `.post-image:not(.comment-image) img { max-height:260px!important }`;
  }
  return css;
}

// Наведите мышь на картинку в записи — она покажется крупно.
function createImageZoom(get) {
  const layer = overlay("lostik-buff-zoom");
  const picture = document.createElement("img");
  picture.alt = "";
  picture.style.cssText = "position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);max-width:92vw;max-height:92vh;" +
    "box-shadow:0 0 0 100vmax #000a;border-radius:4px";
  layer.append(picture);
  let timer, current;
  const hide = () => {
    clearTimeout(timer);
    current = null;
    if (layer.isConnected) layer.remove();
  };
  addEventListener("pointerover", (e) => {
    const img = e.target;
    if (!get().zoomImages || e.pointerType === "touch" || !(img instanceof HTMLImageElement) || img === current) return;
    if (!img.closest(".post-image, .gallery, article .rich-text") || img.closest(".avatar, .smiley-image")) return;
    const box = img.getBoundingClientRect();
    // Маленькие значки и картинки, которые уже показаны целиком, не трогаем.
    if (box.width < 60 || img.naturalWidth < box.width * 1.2) return;
    current = img;
    timer = setTimeout(() => {
      picture.src = img.currentSrc || img.src;
      document.documentElement.append(layer);
      layer.showPopover();
    }, 400);
  }, true);
  addEventListener("pointerout", (e) => e.target === current && hide(), true);
  for (const type of ["pointerdown", "keydown", "wheel"]) addEventListener(type, hide, { capture: true, passive: true });
}

// Настройки в файл и обратно.
const NOT_EXPORTED = ["fireworksYear"];
function exportSettings(s) {
  const data = Object.fromEntries(Object.keys(DEFAULTS).filter((k) => !NOT_EXPORTED.includes(k)).map((k) => [k, s[k]]));
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([JSON.stringify({ app: "LostikBuff", settings: data }, null, 1)], { type: "application/json" }));
  link.download = "LostikBuff-настройки.json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10000);
}

// Берём только известные настройки с правильным типом.
function parseSettings(text) {
  const file = JSON.parse(text);
  if (file?.app !== "LostikBuff" || typeof file.settings !== "object") throw new Error("not ours");
  const kind = (v) => (Array.isArray(v) ? "array" : v === null ? "null" : typeof v);
  const out = {};
  for (const [key, value] of Object.entries(file.settings)) {
    if (!(key in DEFAULTS) || NOT_EXPORTED.includes(key)) continue;
    if (key === "pos") {
      if (value === null || (Number.isFinite(value?.x) && Number.isFinite(value?.y))) out.pos = value;
    } else if (kind(value) === kind(DEFAULTS[key])) out[key] = value;
  }
  if (out.custom) out.custom = out.custom.filter((f) => f && typeof f.id === "string" && typeof f.name === "string");
  if (out.themeColors) out.themeColors = { ...DEFAULTS.themeColors, ...out.themeColors };
  return out;
}

