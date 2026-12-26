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
      .tabs button { flex: auto; padding: 6px 2px; font-size: 11px; }
      .add { display: flex; padding: 0 4px; }
      .add input { flex: 1; min-width: 0; }
      input:not([type]), select { font: 12px Tahoma, Arial, sans-serif; padding: 3px; background: var(--color-paper, #fff);
        color: var(--color-ink, #302b31); border: 1px solid var(--color-field, #938297); }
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
      #menu.wide { width: 300px; overflow-x: hidden; }
      .slider { display: flex; align-items: center; gap: 8px; padding: 2px 7px; }
      .slider input { flex: 1; accent-color: var(--color-accent, #713f50); }
      .slider span { width: 52px; flex: none; }
      .group { width: 100%; padding: 5px 3px 1px; font-size: 11px; color: var(--color-muted, #6c626d); }
      .footer { margin-top: 3px; padding: 6px 7px 3px; font-size: 10px; text-align: center;
        border-top: 1px solid var(--color-rule, #d8d0d9); color: var(--color-muted, #6c626d); }
      .footer a { color: var(--color-accent, #713f50); }
      .update-note { margin: 3px 0; padding: 6px 7px; background: var(--color-selected, #f4eef5);
        border: 1px solid var(--color-field, #938297); font-size: 11px; }
    </style>
    <button id="main" aria-label="LostikBuff" aria-haspopup="true"></button>
    <div id="menu" hidden></div>`;
  const main = root.getElementById("main");
  const menu = root.getElementById("menu");
  let tab = "font";
  let sliding = false; // пока тянут ползунок, меню не перерисовываем
  const picker = createPicker({
    get,
    preview: (data) => { sliding = true; preview(data); },
    save: (data) => { sliding = false; save(data); },
  });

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

  let fileMessage = "", bgMessage = "", friendMessage = "", friendDraft = "";
  let updateInfo = window.__lbUpdate || null;
  addEventListener("lb-update", (e) => { updateInfo = e.detail; render(); });
  function pressed(b, on) {
    b.setAttribute("aria-pressed", on);
    if (on) b.style.background = "var(--color-selected, #f4eef5)";
  }
  function choices(list, current, pick) {
    const grid = el("div", "grid symbols");
    for (const [name, value] of list) {
      const b = button(name, () => pick(value), grid);
      b.style.gridColumn = "span 2";
      pressed(b, value === current);
    }
  }
  function dots(current, pick) {
    const grid = el("div", "grid themes");
    for (const t of allThemes(get())) {
      const dot = button("", () => pick(t.id), grid);
      dot.title = t.name;
      dot.setAttribute("aria-label", "Тема: " + t.name);
      dot.setAttribute("aria-pressed", t.id === current);
      dot.style.background = t.colors
        ? `linear-gradient(135deg, ${t.colors.bg} 55%, ${t.colors.accent} 55%)`
        : "linear-gradient(135deg, #fff 50%, #222 50%)";
    }
  }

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
      const now = activeThemeId(s);
      el("div", "label", "Тема: " + (allThemes(s).find((t) => t.id === now)?.name ?? ""));
      dots(now, (id) => save({ theme: id, autoTheme: false }));
      el("div", "label", "Вид интерфейса");
      for (const v of VIEW_LIST) item(v.icon, v.name, () => save({ [v.key]: !s[v.key] }), !!s[v.key]);
      el("div", "label", "Цвета берутся от темы, на профилях не работает");
      el("div", "line");
      item("◐", "Темы по времени суток", () => save({ autoTheme: !s.autoTheme }), s.autoTheme);
      if (s.autoTheme) {
        for (const [title, key, hourKey] of [["Днём", "dayTheme", "dayStart"], ["Ночью", "nightTheme", "nightStart"]]) {
          el("div", "label", `${title}: ${allThemes(s).find((t) => t.id === s[key])?.name ?? ""}`);
          dots(s[key], (id) => save({ [key]: id }));
          const row = el("label", "label", `${title} с `);
          const hours = el("select", "", "", row);
          hours.setAttribute("aria-label", title + " с какого часа");
          for (let h = 0; h < 24; h++) hours.append(new Option(h + ":00", h, false, h === s[hourKey]));
          hours.onchange = () => save({ [hourKey]: Number(hours.value) });
        }
      }
      el("div", "line");
      item("▣", "Своя картинка на фоне", () => save({ bgOn: !s.bgOn }), s.bgOn);
      if (s.bgOn) {
        const row = el("label", "label", s.bgImage ? "Заменить картинку: " : "Выберите картинку: ");
        const file = el("input", "", "", row);
        file.type = "file";
        file.accept = "image/*";
        file.style.width = "100%";
        file.onchange = async () => {
          try {
            bgMessage = "";
            save({ bgImage: await readBackground(file.files[0]) });
          } catch {
            bgMessage = "Не получилось открыть картинку";
            render();
          }
        };
        if (bgMessage) el("div", "label", bgMessage);
        el("div", "label", "Плашка под текстом");
        choices(VEILS, s.bgVeil, (bgVeil) => save({ bgVeil }));
        if (s.bgImage) item("✕", "Убрать картинку", () => save({ bgImage: "" }));
      }
      el("div", "line");
      el("div", "label", "Своя тема — палитра");
      menu.append(picker.node);
      picker.sync();
    },
    effects(s) {
      el("div", "label", "При печати из-под курсора летят");
      const kinds = el("div", "grid symbols all");
      for (const [id, name] of TYPING) pressed(button(name, () => save({ typing: id }), kinds), s.typing === id);
      el("div", "line");
      el("div", "label", "Бабочка");
      const shapes = el("div", "grid symbols");
      for (const shape of BUTTERFLIES) pressed(button(shape, () => save({ butterfly: shape }), shapes, "wide"), shape === s.butterfly);
      item("✦", "Летающие бабочки", () => save({ flying: !s.flying }), s.flying);
      el("div", "line");
      item("❄", "Снег", () => save({ snow: !s.snow }), s.snow);
      if (s.snow) choices(SNOW_ALPHAS, s.snowAlpha, (snowAlpha) => save({ snowAlpha }));
      item("🎄", "Гирлянда", () => save({ garland: !s.garland }), s.garland);
      item("🎆", "Фейерверк в новогоднюю полночь", () => save({ fireworks: !s.fireworks }), s.fireworks);
      item("▷", "Посмотреть фейерверк", () => { close(); Fireworks.launch(6); });
      el("div", "label", newYearText());
    },
    friends(s) {
      const profile = location.pathname.match(/^\/u\/([^/]+)/)?.[1];
      el("div", "label", "Логин или ссылка на профиль");
      const name = el("input", "", "", el("div", "add"));
      name.value = friendDraft || (profile ? decodeURIComponent(profile) : "");
      name.setAttribute("aria-label", "Логин друга");
      name.oninput = () => (friendDraft = name.value);
      name.onkeydown = (e) => e.stopPropagation();
      el("div", "label", friendMessage || "Нажмите на цвет, чтобы поставить метку");
      const grid = el("div", "grid themes");
      for (const color of FRIEND_COLORS) {
        const dot = button("", () => {
          const login = parseLogin(name.value);
          friendMessage = login ? "" : "Сначала впишите логин";
          if (!login) return render();
          friendDraft = "";
          save({ friends: { ...s.friends, [login.toLowerCase()]: color } });
        }, grid);
        dot.style.background = color;
        dot.setAttribute("aria-label", "Цвет " + color);
      }
      el("div", "line");
      for (const [login, color] of Object.entries(s.friends)) {
        const row = item("●", login, () => {
          const friends = { ...s.friends };
          delete friends[login];
          save({ friends });
        });
        row.title = "Убрать метку";
        row.firstChild.style.color = color;
        el("span", "check", "✕", row);
      }
    },
    feed(s) {
      el("div", "label", "Размер текста на сайте");
      const row = el("label", "slider");
      const range = el("input", "", "", row);
      range.type = "range";
      range.min = 0;
      range.max = TEXT_SIZES.length - 1;
      range.value = Math.max(0, TEXT_SIZES.indexOf(s.textSize));
      range.setAttribute("aria-label", "Размер текста");
      const value = el("span", "", s.textSize ? s.textSize + " px" : "обычный", row);
      range.oninput = () => (value.textContent = TEXT_SIZES[range.value] ? TEXT_SIZES[range.value] + " px" : "обычный");
      range.onchange = () => save({ textSize: TEXT_SIZES[range.value] });
      item("≡", "Компактная лента", () => save({ compact: !s.compact }), s.compact);
      item("⤢", "Увеличивать картинки при наведении", () => save({ zoomImages: !s.zoomImages }), s.zoomImages);
      el("div", "line");
      el("div", "label", "Перенос настроек");
      item("⇩", "Сохранить в файл", () => exportSettings(get()));
      const pick = el("label", "label", "Загрузить из файла: ");
      const file = el("input", "", "", pick);
      file.type = "file";
      file.accept = ".json,application/json";
      file.style.width = "100%";
      file.onchange = async () => {
        try {
          const data = parseSettings(await file.files[0].text());
          fileMessage = "Настройки загружены";
          save(data);
        } catch {
          fileMessage = "Это не файл настроек LostikBuff";
          render();
        }
      };
      if (fileMessage) el("div", "label", fileMessage);
    },
    symbols() {
      el("div", "label", "Нажмите, чтобы вставить. Для рамки сначала выделите текст");
      fillSymbols(el("div", "grid symbols all"), (symbol) => insertSymbol(symbol), get().used);
    },
  };

  function render() {
    const s = get();
    main.textContent = s.butterfly;
    main.classList.toggle("off", !s.enabled);
    main.title = "LostikBuff · " + (s.enabled ? currentFont(s).name : "шрифт выключен") +
      (updateInfo ? " · доступно обновление " + updateInfo.version : "");
    Snow.update(s);
    Garland.update(s);
    if (sliding) return;
    const focused = root.activeElement;
    const scroll = menu.scrollTop;
    menu.replaceChildren();
    const heading = el("div", "heading");
    el("strong", "", "LostikBuff", heading);
    el("span", "", s.butterfly, heading);
    if (updateInfo) {
      const note = el("div", "update-note", "", menu);
      note.append("Вышла версия " + updateInfo.version + " — ");
      const a = el("a", "", "обновить с GitHub", note);
      a.href = updateInfo.url;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
    }
    const tabs = el("div", "tabs");
    for (const [id, label] of [["font", "Шрифт"], ["theme", "Темы"], ["effects", "Эффекты"], ["friends", "Друзья"], ["feed", "Лента"], ["symbols", "Символы"]]) {
      const b = button(label, () => { tab = id; render(); menu.scrollTop = 0; }, tabs);
      b.setAttribute("aria-selected", id === tab);
    }
    menu.classList.add("wide");
    TABS[tab](s);
    const footer = el("div", "footer", "Автор: ");
    const link = el("a", "", "stw", footer);
    link.href = AUTHOR_URL;
    if (focused?.isConnected) focused.focus({ preventScroll: true });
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
    if (!e.target.closest("input, label, select")) e.preventDefault(); // ползунки и поля палитры должны работать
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
