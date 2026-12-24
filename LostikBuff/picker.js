// Палитра своей темы: цветовой круг, яркость, HEX и RGB.
const PICK_TARGETS = [["bg", "Фон"], ["panel", "Блоки"], ["text", "Текст"], ["accent", "Ссылки"]];

// "#13a", "13a424", "#13A424" → "#13a424"; всё остальное → null
function parseHex(value) {
  let v = value.trim().replace(/^#/, "").toLowerCase();
  if (/^[0-9a-f]{3}$/.test(v)) v = v.replace(/./g, "$&$&");
  return /^[0-9a-f]{6}$/.test(v) ? "#" + v : null;
}
const hexToRgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const rgbToHex = (rgb) => "#" + rgb.map((n) => Math.max(0, Math.min(255, Math.round(n) || 0)).toString(16).padStart(2, "0")).join("");
function hsvToRgb(h, s, v) {
  const f = (n) => {
    const k = (n + h / 60) % 6;
    return 255 * v * (1 - s * Math.max(0, Math.min(k, 4 - k, 1)));
  };
  return [f(5), f(3), f(1)];
}
function rgbToHsv([r, g, b]) {
  const max = Math.max(r, g, b), d = max - Math.min(r, g, b);
  const h = !d ? 0 : max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, max ? d / max : 0, max / 255];
}

// get() → настройки; preview(data) — пока тянут; save(data) — когда отпустили.
function createPicker({ get, preview, save }) {
  const SIZE = 150;
  const box = document.createElement("div");
  box.className = "lb-picker";
  box.innerHTML = `
    <style>
      .lb-picker { padding: 2px 6px 4px; font: 11px Tahoma, Arial, sans-serif; }
      .lb-picker .lb-row { display: flex; gap: 3px; margin: 4px 0; align-items: center; }
      .lb-picker button { flex: 1; min-width: 0; margin: 0; padding: 4px 0; font: 11px Tahoma, Arial, sans-serif; cursor: pointer;
        background: var(--color-paper, #fff); color: var(--color-ink, #302b31); border: 1px solid var(--color-rule, #d8d0d9); }
      .lb-picker button[aria-pressed=true] { border-color: var(--color-accent, #713f50); box-shadow: inset 0 -3px var(--color-accent, #713f50); }
      .lb-picker i { display: block; width: 14px; height: 14px; margin: 0 auto 2px; border: 1px solid #8888; }
      .lb-picker .lb-wheel { position: relative; width: ${SIZE}px; height: ${SIZE}px; margin: 6px auto; cursor: crosshair; touch-action: none; }
      .lb-picker canvas { display: block; }
      .lb-picker .lb-dot { position: absolute; width: 10px; height: 10px; margin: -6px; border: 2px solid #fff;
        border-radius: 50%; box-shadow: 0 0 0 1px #000; pointer-events: none; }
      .lb-picker input[type=range] { flex: 1; min-width: 0; height: 12px; margin: 0; appearance: none; touch-action: none;
        border: 1px solid var(--color-field, #938297); }
      .lb-picker input[type=range]::-webkit-slider-thumb { appearance: none; width: 8px; height: 18px; background: #fff; border: 1px solid #222; cursor: pointer; }
      .lb-picker label { display: flex; flex: 1; min-width: 0; gap: 3px; align-items: center; margin: 0; }
      .lb-picker input[type=text], .lb-picker input[type=number] { box-sizing: border-box; width: 100%; min-width: 0; margin: 0; padding: 4px;
        font: 12px Consolas, monospace; background: var(--color-paper, #fff); color: var(--color-ink, #302b31);
        border: 1px solid var(--color-field, #938297); }
      .lb-picker input[aria-invalid=true] { border-color: #d33; outline: 1px solid #d33; }
      .lb-picker .lb-error { color: #d33; }
    </style>
    <div class="lb-row lb-targets"></div>
    <div class="lb-wheel"><canvas width="${SIZE}" height="${SIZE}" aria-label="Цветовой круг"></canvas><span class="lb-dot"></span></div>
    <div class="lb-row"><label>Яркость <input type="range" class="lb-value" min="0" max="100"></label></div>
    <div class="lb-row"><label>HEX <input type="text" class="lb-hex" maxlength="7" spellcheck="false"></label></div>
    <div class="lb-row">${["R", "G", "B"].map((c) => `<label>${c} <input type="number" class="lb-rgb" min="0" max="255"></label>`).join("")}</div>
    <div class="lb-error" role="alert"></div>
    <div class="lb-row"><label><input type="checkbox" class="lb-auto"> Подбирать блоки и текст к фону</label></div>`;
  const q = (selector) => box.querySelector(selector);
  const wheel = q(".lb-wheel"), ctx = q("canvas").getContext("2d"), dot = q(".lb-dot");
  const value = q(".lb-value"), hex = q(".lb-hex"), error = q(".lb-error"), auto = q(".lb-auto");
  const rgb = [...box.querySelectorAll(".lb-rgb")];
  let target = "bg";
  let hsv = [0, 0, 0];
  let color = "";
  let drawn = -1;

  // Берём цвета выбранной темы: свою можно начать с любой готовой.
  const colors = () => allThemes(get()).find((t) => t.id === activeThemeId(get()))?.colors ?? get().themeColors;

  const tabs = PICK_TARGETS.map(([key, title]) => {
    const b = document.createElement("button");
    b.type = "button";
    b.append(document.createElement("i"), title);
    b.onclick = () => { target = key; color = ""; sync(); };
    q(".lb-targets").append(b);
    return b;
  });

  function draw(v) {
    if (v === drawn) return;
    drawn = v;
    const image = ctx.createImageData(SIZE, SIZE), r = SIZE / 2;
    for (let y = 0; y < SIZE; y++) {
      for (let x = 0; x < SIZE; x++) {
        const dx = x + 0.5 - r, dy = y + 0.5 - r, d = Math.hypot(dx, dy);
        if (d > r) continue;
        const h = (Math.atan2(dy, dx) * 180 / Math.PI + 360) % 360;
        image.data.set([...hsvToRgb(h, d / r, v), 255 * Math.min(1, r - d)], (y * SIZE + x) * 4);
      }
    }
    ctx.putImageData(image, 0, 0);
  }

  function paint(keepHex) {
    const [h, s, v] = hsv, r = SIZE / 2;
    draw(v);
    dot.style.left = r + Math.cos(h * Math.PI / 180) * s * r + "px";
    dot.style.top = r + Math.sin(h * Math.PI / 180) * s * r + "px";
    value.value = Math.round(v * 100);
    value.style.background = `linear-gradient(to right, #000, ${rgbToHex(hsvToRgb(h, s, 1))})`;
    if (!keepHex) hex.value = color;
    hexToRgb(color).forEach((n, i) => (rgb[i].value = n));
    error.textContent = "";
    hex.removeAttribute("aria-invalid");
    const all = colors();
    tabs.forEach((b, i) => {
      const [key] = PICK_TARGETS[i];
      b.setAttribute("aria-pressed", key === target);
      b.firstChild.style.background = key === target ? color : all[key];
    });
  }

  function sync() {
    const next = colors()[target];
    auto.checked = get().ownAuto;
    if (next !== color) {
      color = next;
      hsv = rgbToHsv(hexToRgb(color));
    }
    paint();
  }

  function data() {
    const own = { ...colors(), [target]: color };
    if (get().ownAuto && target === "bg") {
      const { panel, text } = ownColors(hexToHsl(color), hexToHsl(own.accent));
      Object.assign(own, { panel, text });
    }
    return { theme: "own", autoTheme: false, themeColors: own };
  }
  function set(next, fromHsv, done, keepHex) {
    color = fromHsv ? rgbToHex(hsvToRgb(...next)) : next;
    hsv = fromHsv ? next : rgbToHsv(hexToRgb(color));
    const result = data();
    (done ? save : preview)(result);
    paint(keepHex);
  }

  let dragging = false;
  function pick(e) {
    const rect = wheel.getBoundingClientRect(), r = rect.width / 2;
    const dx = e.clientX - rect.left - r, dy = e.clientY - rect.top - r;
    // На чёрном круг не виден: поднимаем яркость, чтобы выбор был заметен.
    set([(Math.atan2(dy, dx) * 180 / Math.PI + 360) % 360, Math.min(1, Math.hypot(dx, dy) / r), hsv[2] < 0.05 ? 1 : hsv[2]], true);
  }
  wheel.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    wheel.setPointerCapture(e.pointerId);
    dragging = true;
    pick(e);
  });
  wheel.addEventListener("pointermove", (e) => dragging && pick(e));
  const drop = () => {
    if (!dragging) return;
    dragging = false;
    save(data());
  };
  wheel.addEventListener("pointerup", drop);
  wheel.addEventListener("pointercancel", drop);

  value.oninput = () => set([hsv[0], hsv[1], value.value / 100], true);
  value.onchange = () => save(data());
  hex.onchange = () => {
    const parsed = parseHex(hex.value);
    if (parsed) return set(parsed, false, true);
    hex.setAttribute("aria-invalid", "true");
    error.textContent = "Нужно 6 (или 3) символов: 0–9 и A–F, например #13A424";
  };
  for (const input of rgb) input.onchange = () => set(rgbToHex(rgb.map((i) => Number(i.value))), false, true);
  auto.onchange = () => save({ ownAuto: auto.checked });
  box.addEventListener("keydown", (e) => {
    if (e.key === "Escape") return;
    e.stopPropagation(); // горячие клавиши сайта не должны мешать вводу
    if (e.key === "Enter" && e.target.tagName === "INPUT") e.target.dispatchEvent(new Event("change"));
  });

  return { node: box, sync };
}
