// Кнопка-бабочка и меню в стиле сайта. Цвета берутся из текущей темы.
const AUTHOR_URL = "https://lostik.net/u/stw";

function createButton({ get, save, toggle, transformSelection, insertSymbol, preview }) {
  const host = document.createElement("div");
  host.id = "lostik-buff-ui";
  host.popover = "manual"; // верхний слой браузера
  host.style.cssText = "position:fixed;inset:auto;margin:0;padding:0;border:0;background:none;" +
    "overflow:visible;z-index:2147483646;width:52px;height:36px";
  const root = host.attachShadow({ mode: "open" });
  root.innerHTML = `
    <style>
      * { box-sizing: border-box; }
      button { font: 12px Tahoma, Arial, sans-serif; cursor: pointer; border: 0; background: none;
        color: var(--color-accent, #713f50); }
      #main { width: 52px; height: 36px; padding: 0; white-space: nowrap; font-size: 18px; touch-action: none;
        background: var(--color-paper, #fff); border: 1px solid var(--color-field, #938297);
        box-shadow: 0 2px 7px var(--color-shadow, #302b3140); }
      #main.off { color: var(--color-muted, #6c626d); opacity: .6; }
      #menu { position: absolute; width: 214px; overflow: auto; padding: 3px; font: 12px Tahoma, Arial, sans-serif;
        background: var(--color-paper, #fff); color: var(--color-ink, #302b31);
        border: 1px solid var(--color-field, #938297); box-shadow: 0 2px 7px var(--color-shadow, #302b3140); }
      #menu[hidden] { display: none; }
      .heading { display: flex; justify-content: space-between; margin: -3px -3px 0; padding: 5px 7px; font-size: 11px;
        background: var(--color-heading, #eee5ef); color: var(--color-accent, #713f50);
        border-bottom: 1px solid var(--color-rule, #d8d0d9); }
      .tabs { display: flex; margin: 0 -3px 3px; border-bottom: 1px solid var(--color-rule, #d8d0d9); }
      .tabs button { flex: 1; padding: 6px 0; }
      .tabs button[aria-selected=true] { background: var(--color-selected, #f4eef5);
        box-shadow: inset 0 -2px var(--color-accent, #713f50); }
      .item { display: flex; align-items: center; gap: 8px; width: 100%; min-height: 29px; padding: 4px 7px; text-align: left; }
      .item .icon { width: 16px; flex: none; text-align: center; }
      .item .check { margin-left: auto; }
      button:hover { background: var(--color-selected, #f4eef5); }
      button:focus-visible { outline: 1px solid var(--color-field, #938297); outline-offset: -1px; }
      .line { border-top: 1px solid var(--color-rule, #d8d0d9); margin: 3px 0; }
      .label { padding: 4px 7px; color: var(--color-muted, #6c626d); font-size: 11px; }
      .grid { display: grid; gap: 3px; padding: 3px 4px; }
      .themes { grid-template-columns: repeat(7, 1fr); }
      .themes button { aspect-ratio: 1; padding: 0; border: 1px solid var(--color-field, #938297); }
      .themes button[aria-pressed=true] { outline: 2px solid var(--color-accent, #713f50); outline-offset: 1px; }
      .symbols { grid-template-columns: repeat(6, 1fr); }
      .symbols button { min-width: 0; min-height: 27px; padding: 2px; border: 1px solid var(--color-rule, #d8d0d9);
        white-space: nowrap; font-size: 13px; }
      .symbols button.wide { grid-column: span 3; font-size: 12px; }
      .symbols.all { display: flex; flex-wrap: wrap; }
      .symbols.all button { flex: 1 0 auto; min-width: 30px; min-height: 30px; padding: 2px 5px;
        font-family: "Segoe UI Symbol", Tahoma, Arial, sans-serif; }
      #menu.wide { width: 270px; overflow-x: hidden; }
      .group { width: 100%; padding: 5px 3px 1px; font-size: 11px; color: var(--color-muted, #6c626d); }
      .slider { display: flex; align-items: center; gap: 6px; padding: 2px 7px; font-size: 11px;
        color: var(--color-muted, #6c626d); }
      .slider span { width: 46px; flex: none; }
      .slider input { flex: 1; min-width: 0; height: 10px; margin: 3px 0; appearance: none; touch-action: none;
        border: 1px solid var(--color-field, #938297); }
      .slider input::-webkit-slider-thumb { appearance: none; width: 8px; height: 16px; cursor: pointer;
        background: #fff; border: 1px solid #222; }
      .swatch { display: inline-block; width: 10px; height: 10px; margin-right: 5px; border: 1px solid #8888; }
      .footer { margin-top: 3px; padding: 6px 7px 3px; font-size: 10px; text-align: center;
        border-top: 1px solid var(--color-rule, #d8d0d9); color: var(--color-muted, #6c626d); }
      .footer a { color: var(--color-accent, #713f50); }
      .footer .donate { display: inline-block; margin: 5px 0 2px; padding: 1px 7px; text-decoration: none;
        border: 1px solid var(--color-rule, #d8d0d9); }
    </style>
    <button id="main" aria-label="LostikBuff" aria-haspopup="true"></button>
    <div id="menu" hidden></div>`;
  const main = root.getElementById("main");
  const menu = root.getElementById("menu");
  let tab = "font";
  let sliding = false; // пока тянут ползунок, меню не перерисовываем
  let hsl = null;

  function sliders(s) {
    const current = allThemes(s).find((t) => t.id === s.theme)?.colors ?? s.themeColors;
    if (!hsl || hslToHex(hsl.bg) !== current.bg || hslToHex(hsl.accent) !== current.accent) {
      hsl = { bg: hexToHsl(current.bg), accent: hexToHsl(current.accent) };
    }
    for (const [key, title] of [["bg", "Фон"], ["accent", "Второй цвет"]]) {
      const head = el("div", "label");
      const swatch = el("i", "swatch", "", head);
      el("span", "", title, head);
      const inputs = ["Цвет", "Сочность", "Яркость"].map((name, i) => {
        const row = el("label", "slider");
        el("span", "", name, row);
        const input = el("input", "", "", row);
        input.type = "range";
        input.min = 0;
        input.max = i ? 100 : 360;
        input.value = hsl[key][i];
        input.setAttribute("aria-label", title + ": " + name);
        return input;
      });
      const paint = () => {
        const [h, sat, lig] = hsl[key];
        swatch.style.background = hslToHex(hsl[key]);
        inputs[0].style.background = "linear-gradient(to right,#f00,#ff0,#0f0,#0ff,#00f,#f0f,#f00)";
        inputs[1].style.background = `linear-gradient(to right, ${hslToHex([h, 0, lig])}, ${hslToHex([h, 100, lig])})`;
        inputs[2].style.background = `linear-gradient(to right, #000, ${hslToHex([h, sat, 50])}, #fff)`;
      };
      paint();
      inputs.forEach((input, i) => {
        const data = () => ({ theme: "own", themeColors: ownColors(hsl.bg, hsl.accent) });
        input.oninput = () => {
          sliding = true;
          hsl[key][i] = Number(input.value);
          paint();
          preview(data());
        };
        input.onchange = () => {
          sliding = false;
          save(data());
        };
      });
    }
  }

  function place(pos) {
    const x = Math.max(4, Math.min(pos?.x ?? innerWidth - 64, innerWidth - 56));
    const y = Math.max(4, Math.min(pos?.y ?? innerHeight / 2, innerHeight - 40));
    host.style.left = x + "px";
    host.style.top = y + "px";
    const rightSide = x > innerWidth / 2, lower = y > innerHeight / 2;
    menu.style.left = rightSide ? "auto" : "0";
    menu.style.right = rightSide ? "0" : "auto";
    menu.style.top = lower ? "auto" : "40px";
    menu.style.bottom = lower ? "40px" : "auto";
    menu.style.maxHeight = (lower ? y : innerHeight - y - 40) - 8 + "px";
  }

  function el(tag, className, text, parent = menu) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    parent.append(node);
    return node;
  }
  function button(text, action, parent = menu, className = "") {
    const b = el("button", className, text, parent);
    b.type = "button";
    b.onclick = action;
    return b;
  }
  function item(icon, label, action, checked) {
    const b = button("", action, menu, "item");
    el("span", "icon", icon, b);
    el("span", "", label, b);
    if (checked !== undefined) {
      b.setAttribute("aria-pressed", checked);
      el("span", "check", checked ? "✓" : "", b);
    }
    return b;
  }
  const close = () => (menu.hidden = true);

  const TABS = {
    font(s) {
      item("⏻", s.enabled ? "Выключить шрифт" : "Включить шрифт", () => { close(); toggle(); });
      el("div", "line");
      for (const font of allFonts(s)) {
        item("ᴀ", font.name, () => { close(); save({ font: font.id, enabled: true }); }, font.id === currentFont(s).id);
      }
      el("div", "line");
      item("✎", "Выделенное → в шрифт", () => { close(); transformSelection("font"); });
      item("↺", "Выделенное → в обычный", () => { close(); transformSelection("normal"); });
      item("⇄", "Автозамена -- -> <3 ...", () => save({ autoreplace: !s.autoreplace }), s.autoreplace);
    },
    theme(s) {
      el("div", "label", "Тема: " + (allThemes(s).find((t) => t.id === s.theme)?.name ?? ""));
      const grid = el("div", "grid themes");
      for (const t of allThemes(s)) {
        const dot = button("", () => save({ theme: t.id }), grid);
        dot.title = t.name;
        dot.setAttribute("aria-label", "Тема: " + t.name);
        dot.setAttribute("aria-pressed", t.id === s.theme);
        dot.style.background = t.colors
          ? `linear-gradient(135deg, ${t.colors.bg} 55%, ${t.colors.accent} 55%)`
          : "linear-gradient(135deg, #fff 50%, #222 50%)";
      }
      el("div", "line");
      el("div", "label", "Своя тема — двигайте ползунки");
      sliders(s);
      el("div", "line");
      el("div", "label", "Бабочка");
      const shapes = el("div", "grid symbols");
      for (const shape of BUTTERFLIES) {
        const b = button(shape, () => save({ butterfly: shape }), shapes, "wide");
        b.setAttribute("aria-pressed", shape === s.butterfly);
        if (shape === s.butterfly) b.style.background = "var(--color-selected, #f4eef5)";
      }
      el("div", "line");
      item("✦", "Летающие бабочки", () => save({ flying: !s.flying }), s.flying);
    },
    symbols() {
      el("div", "label", "Нажмите, чтобы вставить в сообщение");
      fillSymbols(el("div", "grid symbols all"), insertSymbol);
    },
  };

  function render() {
    const s = get();
    main.textContent = s.butterfly;
    main.classList.toggle("off", !s.enabled);
    main.title = "LostikBuff · " + (s.enabled ? currentFont(s).name : "шрифт выключен");
    if (sliding) return;
    const scroll = menu.scrollTop;
    menu.replaceChildren();
    const heading = el("div", "heading");
    el("strong", "", "LostikBuff", heading);
    el("span", "", s.butterfly, heading);
    const tabs = el("div", "tabs");
    for (const [id, label] of [["font", "Шрифт"], ["theme", "Темы"], ["symbols", "Символы"]]) {
      const b = button(label, () => { tab = id; render(); menu.scrollTop = 0; }, tabs);
      b.setAttribute("aria-selected", id === tab);
    }
    menu.classList.toggle("wide", tab === "symbols");
    TABS[tab](s);
    const footer = el("div", "footer", "Автор: ");
    const link = el("a", "", "stw", footer);
    link.href = AUTHOR_URL;
    el("br", "", "", footer);
    const donate = el("a", "donate", "♡ донат", footer);
    donate.href = DONATE_URL;
    donate.target = "_blank";
    donate.rel = "noopener noreferrer";
    el("div", "", "Только если хотите. Вам деньги нужнее.", footer);
    menu.scrollTop = scroll;
    place(s.pos);
    fly(s);
  }

  // Летающие бабочки (по желанию): не мешают нажатиям.
  let swarm;
  function fly(s) {
    const key = s.flying ? s.butterfly : "";
    if ((swarm?.dataset.key ?? "") === key) return;
    swarm?.remove();
    swarm = null;
    if (!key) return;
    swarm = document.createElement("div");
    swarm.id = "lostik-buff-swarm";
    swarm.dataset.key = key;
    swarm.setAttribute("aria-hidden", "true");
    const shadow = swarm.attachShadow({ mode: "open" });
    shadow.innerHTML = `<style>
      span { position: fixed; bottom: -30px; pointer-events: none; z-index: 2147483000; white-space: nowrap;
        color: var(--color-accent, #713f50); opacity: .55; animation: fly linear infinite; }
      @keyframes fly { 25% { translate: 40px -28vh; rotate: 14deg; } 50% { translate: -30px -56vh; rotate: -12deg; }
        75% { translate: 35px -84vh; rotate: 10deg; } 100% { translate: 0 -112vh; } }
      @media (prefers-reduced-motion: reduce) { span { display: none; } }
    </style>`;
    for (let i = 0; i < 7; i++) {
      const b = document.createElement("span");
      b.textContent = key;
      b.style.cssText = `left:${6 + i * 13}vw;font-size:${13 + (i % 3) * 5}px;` +
        `animation-duration:${16 + ((i * 5) % 11)}s;animation-delay:-${i * 3.7}s`;
      shadow.append(b);
    }
    document.documentElement.append(swarm);
  }

  // Нажатия не должны сбрасывать выделение в поле.
  root.addEventListener("mousedown", (e) => {
    if (e.target.tagName !== "INPUT") e.preventDefault(); // ползунки должны тянуться
  });

  let drag = null;
  let moved = false;
  main.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    main.setPointerCapture(e.pointerId);
    drag = { x: e.clientX, y: e.clientY, left: host.offsetLeft, top: host.offsetTop };
    moved = false;
  });
  main.addEventListener("pointermove", (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!moved && Math.hypot(dx, dy) < 6) return;
    moved = true;
    close();
    place({ x: drag.left + dx, y: drag.top + dy });
  });
  main.addEventListener("pointerup", () => {
    drag = null;
    if (moved) save({ pos: { x: host.offsetLeft, y: host.offsetTop } });
  });
  main.addEventListener("click", () => {
    if (!moved) menu.hidden = !menu.hidden;
    moved = false;
  });
  // composedPath берётся в момент нажатия, поэтому перерисовка меню не мешает.
  addEventListener("pointerdown", (e) => { if (!e.composedPath().includes(host)) close(); }, true);
  addEventListener("keydown", (e) => { if (e.key === "Escape") close(); });
  addEventListener("resize", () => place(get().pos));

  // Окно "Новая запись" блокирует всё снаружи, поэтому переезжаем внутрь него.
  function attach() {
    const modals = document.querySelectorAll("dialog:modal");
    const parent = modals[modals.length - 1] ?? document.documentElement;
    if (host.parentNode !== parent) parent.append(host);
    if (!host.matches(":popover-open")) host.showPopover();
  }

  attach();
  render();
  return { render, attach };
}
