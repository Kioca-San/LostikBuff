// Кнопка каомодзи прямо в редакторе, рядом со смайлами и стикерами.
// Панель лежит внутри редактора, поэтому работает и в окне "Новая запись".
// Кнопки всех каомодзи по разделам.
function fillSymbols(grid, insert, used = {}) {
  grid.replaceChildren();
  const favorites = favoriteSymbols(used);
  for (const [group, list] of [...(favorites.length ? [["Часто", favorites]] : []), ...SYMBOL_GROUPS]) {
    const title = document.createElement("div");
    title.className = "group";
    title.textContent = group;
    grid.append(title);
    for (const symbol of list) {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = b.title = symbol.replace("{}", "…");
      b.onclick = () => insert(symbol);
      grid.append(b);
    }
  }
}

function createComposerButtons({ get, toggle, insertInto }) {
  const hosts = new Set();

  function build(field) {
    const host = document.createElement("span");
    host.dataset.lbKaomoji = "1";
    const root = host.attachShadow({ mode: "open" });
    root.innerHTML = `
      <style>
        button { font: 13px Tahoma, Arial, sans-serif; cursor: pointer; border: 0; background: none;
          color: var(--color-accent, #713f50); }
        button:hover { background: var(--color-selected, #f4eef5); }
        #open { width: 100%; height: 100%; padding: 0; font-size: 15px; font-weight: 700; }
        #panel { position: fixed; inset: auto; margin: 0; padding: 3px; width: 260px; max-height: 280px; overflow: auto;
          background: var(--color-paper, #fff); color: var(--color-ink, #302b31);
          border: 1px solid var(--color-field, #938297); box-shadow: 0 2px 7px var(--color-shadow, #302b3140); }
        .heading { margin: -3px -3px 3px; padding: 5px 7px; font: 11px Tahoma, Arial, sans-serif;
          background: var(--color-heading, #eee5ef); color: var(--color-accent, #713f50);
          border-bottom: 1px solid var(--color-rule, #d8d0d9); }
        .grid { display: flex; flex-wrap: wrap; gap: 3px; }
        .grid button { flex: 1 0 auto; min-width: 30px; min-height: 30px; padding: 2px 5px; white-space: nowrap;
          font-family: "Segoe UI Symbol", Tahoma, Arial, sans-serif;
          border: 1px solid var(--color-rule, #d8d0d9); }
        .group { width: 100%; padding: 5px 3px 1px; font: 11px Tahoma, Arial, sans-serif;
          color: var(--color-muted, #6c626d); }
        #state { width: 100%; margin-top: 3px; padding: 6px; font-size: 11px;
          border-top: 1px solid var(--color-rule, #d8d0d9); }
      </style>
      <button type="button" id="open" aria-label="Каомодзи" title="Каомодзи и символы">ツ</button>
      <div id="panel" popover="auto">
        <div class="heading">Каомодзи и символы</div>
        <div class="grid"></div>
        <button type="button" id="state"></button>
      </div>`;
    const open = root.getElementById("open");
    const panel = root.getElementById("panel");
    const state = root.getElementById("state");
    const showState = () => {
      const s = get();
      state.textContent = s.enabled ? `Шрифт: ${currentFont(s).name} — выключить` : "Шрифт выключен — включить";
    };
    const fill = () => fillSymbols(root.querySelector(".grid"), (symbol) => insertInto(field, symbol), get().used);
    state.onclick = () => { toggle(); showState(); };
    root.addEventListener("mousedown", (e) => e.preventDefault()); // не сбивать курсор в тексте
    for (const type of ["click", "pointerdown"]) host.addEventListener(type, (e) => e.stopPropagation());
    let wasOpen = false;
    open.addEventListener("pointerdown", () => (wasOpen = panel.matches(":popover-open")));
    open.onclick = (e) => {
      e.preventDefault();
      if (wasOpen || panel.matches(":popover-open")) {
        wasOpen = false;
        if (panel.matches(":popover-open")) panel.hidePopover();
        return;
      }
      showState();
      fill();
      panel.showPopover();
      const anchor = host.getBoundingClientRect();
      const box = panel.getBoundingClientRect();
      const above = anchor.top - box.height - 4;
      panel.style.left = Math.max(6, Math.min(anchor.left, innerWidth - box.width - 6)) + "px";
      panel.style.top = (above >= 6 ? above : Math.min(anchor.bottom + 4, innerHeight - box.height - 6)) + "px";
    };
    return host;
  }

  function place(field, toolbar, host) {
    const smileys = toolbar.querySelector(":scope > .composer-smileys");
    if (getComputedStyle(toolbar).display !== "contents") {
      // Обычная строка кнопок (новая запись): встаём сразу после смайлов.
      const flow = "display:inline-block;flex:none;width:32px;height:32px";
      if (host.dataset.css !== flow) host.style.cssText = host.dataset.css = flow;
      if (smileys && smileys.nextSibling !== host) smileys.after(host);
      return;
    }
    // Комментарии и чат: кнопки лежат в углу поля — встаём левее остальных.
    const box = field.getBoundingClientRect();
    if (!box.width) return;
    const others = [...toolbar.querySelectorAll(".composer-smileys, .formatting-touch")]
      .map((n) => n.getBoundingClientRect())
      .filter((r) => r.width && r.height);
    const left = Math.min(box.right - 2, ...others.map((r) => r.left));
    const right = Math.round(box.right - left);
    const css = `position: absolute; z-index: 1; top: 4px; right: ${right}px; width: 36px; height: 36px;`;
    if (host.dataset.css !== css) host.style.cssText = host.dataset.css = css;
    const space = `${right + 40}px`;
    if (field.style.getPropertyValue("--composer-tools") !== space) field.style.setProperty("--composer-tools", space);
  }

  return function update() {
    for (const toolbar of document.querySelectorAll(".composer-field .composer-toolbar")) {
      const field = toolbar.closest(".composer-field");
      let host = toolbar.querySelector(":scope > [data-lb-kaomoji]");
      if (!host) {
        host = build(field);
        toolbar.append(host);
      }
      place(field, toolbar, host);
    }
  };
}
