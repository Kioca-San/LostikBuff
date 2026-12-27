(() => {
  let settings = { ...DEFAULTS };
  let convert = converter(currentFont(settings));
  let busy = false;
  let toast, toastTimer;
  let lastField = null;
  let ui;
  let resMisc;

  const themeStyle = document.createElement("style");
  themeStyle.id = "lostik-theme";
  document.documentElement.append(themeStyle);

  const friendStyle = document.createElement("style");
  friendStyle.id = "lostik-friends";
  document.documentElement.append(friendStyle);

  const api = globalThis.chrome;
  // Тему не применяем на самой странице профиля и там, где под /u/ есть оформление автора.
  // Списки вроде /u/имя/subscriptions красятся как обычные страницы.
  function hasOwnDesign() {
    const path = location.pathname;
    if (/^\/u(\/[^/]+)?\/?$/.test(path)) return true;
    return path.startsWith("/u/") && !!document.querySelector('[style*="--color-paper:"]');
  }
  function applyTheme() {
    const css = (hasOwnDesign() ? "" : themeCss(settings) + backgroundCss(settings)) + readingCss(settings) + viewCss(settings, hasOwnDesign());
    const marks = friendsCss(settings.friends) + userNotesCss(settings.userNotes);
    if (friendStyle.textContent !== marks) friendStyle.textContent = marks;
    if (themeStyle.textContent !== css) themeStyle.textContent = css;
  }
  // Предпросмотр во время движения ползунка (без записи в память).
  function preview(data) {
    Object.assign(settings, data);
    applyTheme();
  }
  function refresh() {
    applyTheme();
    convert = converter(currentFont(settings));
    ui?.render();
    resMisc?.();  // блюр и кнопка «Наверх» — сразу по тумблеру, без обновления страницы
    renameMenuItems();
  }
  api.storage.local.get(DEFAULTS, (saved) => {
    settings = saved;
    refresh();
  });
  api.storage.onChanged.addListener((changes) => {
    for (const [key, { newValue }] of Object.entries(changes)) {
      settings[key] = newValue ?? DEFAULTS[key];
    }
    refresh();
  });
  function save(data) {
    Object.assign(settings, data);
    api.storage.local.set(data);
    refresh();
  }

  // Только поля сообщений, постов и комментариев (textarea и редактор чата).
  // Обычные input (логин, пароль, ник, поиск) не трогаем.
  function getField(target) {
    if (target instanceof HTMLTextAreaElement) return target;
    if (target instanceof HTMLElement && target.isContentEditable) return target;
    return null;
  }

  function textBeforeCaret(field) {
    if (field instanceof HTMLTextAreaElement) {
      return field.value.slice(0, field.selectionStart);
    }
    const sel = getSelection();
    const node = sel.anchorNode;
    return node?.nodeType === Node.TEXT_NODE ? node.data.slice(0, sel.anchorOffset) : "";
  }

  const isProtected = (before) => PROTECTED.test(before.split(/\s/).pop());

  function selectBack(field, length) {
    if (field instanceof HTMLTextAreaElement) {
      const end = field.selectionStart;
      field.setSelectionRange(end - length, end);
      return;
    }
    const sel = getSelection();
    const range = document.createRange();
    range.setStart(sel.anchorNode, sel.anchorOffset - length);
    range.setEnd(sel.anchorNode, sel.anchorOffset);
    sel.removeAllRanges();
    sel.addRange(range);
  }

  const REPLACEMENTS = [["--", "—"], ["->", "→"], ["<3", "♡"], ["...", "…"]];
  function autoReplace(e) {
    if (busy || !settings.autoreplace || e.isComposing || e.inputType !== "insertText") return;
    const field = getField(e.target);
    if (!field || e.data?.length !== 1) return;
    const before = textBeforeCaret(field);
    const collapsed = field instanceof HTMLTextAreaElement
      ? field.selectionStart === field.selectionEnd : getSelection().isCollapsed;
    const rule = REPLACEMENTS.find(([from]) => from.endsWith(e.data) && before.endsWith(from.slice(0, -1)));
    if (!rule || !collapsed || isProtected(before)) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    selectBack(field, rule[0].length - 1);
    insert(rule[1]);
  }
  window.addEventListener("beforeinput", autoReplace, true);

  // Вставка в конкретный редактор: туда, где стоял курсор.
  function insertInto(composer, symbol) {
    const selector = 'textarea:not(.validation-field), [contenteditable="true"]';
    const field = lastField?.isConnected && composer.contains(lastField) ? lastField : composer.querySelector(selector);
    insertSymbol(symbol, field);
  }

  function insertSymbol(symbol, target) {
    const field = target ?? getField(document.activeElement) ?? lastField;
    if (!field?.isConnected) return notify("Сначала нажмите на поле сообщения");
    field.focus();
    if (symbol.includes("{}")) frame(field, symbol);
    else if (DIVIDERS.has(symbol)) divider(field, symbol);
    else insert(symbol);
    const used = { ...settings.used, [symbol]: (settings.used[symbol] ?? 0) + 1 };
    save({ used: Object.fromEntries(Object.entries(used).sort((a, b) => b[1] - a[1]).slice(0, 60)) });
  }

  const selectedText = (field) =>
    field instanceof HTMLTextAreaElement ? field.value.slice(field.selectionStart, field.selectionEnd)
      : field.contains(getSelection().anchorNode) ? getSelection().toString() : "";

  // Рамка вокруг выделенного; без выделения курсор встаёт внутрь рамки.
  function frame(field, template) {
    const text = selectedText(field);
    const [left, right] = template.split("{}");
    insert(left + text + right);
    if (text) return;
    if (field instanceof HTMLTextAreaElement) {
      const at = field.selectionStart - right.length;
      field.setSelectionRange(at, at);
    } else {
      const steps = [...new Intl.Segmenter().segment(right)].length;
      for (let i = 0; i < steps; i++) getSelection().modify("move", "backward", "character");
    }
  }
  // Разделитель занимает отдельную строку.
  function divider(field, line) {
    const before = textBeforeCaret(field);
    insert((before && !before.endsWith("\n") ? "\n" : "") + line + "\n");
  }

  function insert(text) {
    busy = true;
    try {
      document.execCommand("insertText", false, text); // сохраняет Ctrl+Z
    } finally {
      busy = false;
    }
  }

  window.addEventListener("beforeinput", (e) => {
    if (busy || !settings.enabled || e.isComposing) return;
    if (e.inputType !== "insertText" && e.inputType !== "insertReplacementText") return;
    const field = getField(e.target);
    const text = e.data ?? e.dataTransfer?.getData("text/plain");
    if (!field || !text) return;
    const out = convert(text);
    if (out === text || isProtected(textBeforeCaret(field) + text)) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    insert(out);
  }, true);

  // Телефонные клавиатуры и IME набирают слово через "композицию":
  // меняем его после того, как оно введено.
  window.addEventListener("compositionend", (e) => {
    const field = getField(e.target);
    const text = e.data;
    if (!settings.enabled || !field || !text) return;
    setTimeout(() => {
      const before = textBeforeCaret(field);
      const out = convert(text);
      if (out === text || !before.endsWith(text) || isProtected(before)) return;
      selectBack(field, text.length);
      insert(out);
    }, 0);
  }, true);

  function notify(text) {
    toast?.remove();
    clearTimeout(toastTimer);
    toast = document.createElement("div");
    toast.textContent = text;
    toast.style.cssText =
      "position:fixed;top:12px;right:12px;z-index:2147483647;padding:8px 14px;" +
      "border-radius:8px;background:var(--color-accent,#713f50);color:var(--color-accent-ink,#fff);font:12px Tahoma,sans-serif";
    (document.querySelector("dialog:modal") ?? document.documentElement).append(toast);
    toastTimer = setTimeout(() => toast.remove(), 1800);
  }

  function toggle() {
    save({ enabled: !settings.enabled });
    notify(settings.enabled ? "Шрифт: включён" : "Шрифт: выключен");
  }

  function nextFont() {
    const fonts = allFonts(settings);
    const i = fonts.findIndex((f) => f.id === currentFont(settings).id);
    const font = fonts[(i + 1) % fonts.length];
    save({ font: font.id, enabled: true });
    notify(font.name);
  }

  // mode: "font" — в шрифт, "normal" — в обычный, "auto" — в обратную сторону
  function transformSelection(mode) {
    const field = getField(document.activeElement) ?? lastField;
    if (!field?.isConnected) return notify("Сначала выделите текст в поле сообщения");
    field.focus();
    const text = field instanceof HTMLTextAreaElement
      ? field.value.slice(field.selectionStart, field.selectionEnd)
      : field.contains(getSelection().anchorNode) ? getSelection().toString() : "";
    if (!text) return notify("Сначала выделите текст в поле сообщения");
    const plain = toNormal(text, settings);
    const toFont = mode === "font" || (mode === "auto" && plain === text);
    const out = toFont ? convertWords(plain, converter(currentFont(settings))) : plain;
    if (out !== text) insert(out);
  }

  window.addEventListener("focusin", (e) => {
    lastField = getField(e.target) ?? lastField;
  }, true);

  const HOTKEYS = { KeyF: toggle, KeyS: nextFont, KeyR: () => transformSelection("auto") };
  window.addEventListener("keydown", (e) => {
    if (!e.altKey || !e.shiftKey || e.ctrlKey || e.metaKey || !HOTKEYS[e.code]) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (!e.repeat) HOTKEYS[e.code]();
  }, true);

  // Добавляем свои пункты в меню сайта "Оформить текст".
  function extendSiteMenu() {
    for (const menu of document.querySelectorAll(".formatting-menu:not([data-lf])")) {
      const sample = menu.querySelector('button[role="menuitem"]');
      if (!sample) continue;
      menu.dataset.lf = "1";
      const footer = menu.querySelector(".formatting-native");
      for (const [label, icon, mode] of [["Мой шрифт", "ᴀ", "font"], ["Обычный текст", "A", "normal"]]) {
        const button = sample.cloneNode(true); // выглядит как родные пункты
        button.disabled = false;
        button.tabIndex = -1;
        const mark = document.createElement("span");
        mark.textContent = icon;
        mark.style.cssText = "width:16px;text-align:center;flex:none";
        const text = document.createElement("span");
        text.textContent = label;
        button.replaceChildren(mark, text);
        button.dataset.lfMode = mode;
        button.addEventListener("pointerdown", (e) => e.preventDefault());
        button.addEventListener("pointermove", () => button.focus({ preventScroll: true }));
        button.addEventListener("click", () => {
          // Escape закрывает меню сайта и возвращает фокус и выделение в поле.
          menu.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
          setTimeout(() => transformSelection(mode), 30);
        });
        menu.insertBefore(button, footer);
      }
      renameMenuItems();
    }
  }
  function renameMenuItems() {
    for (const label of document.querySelectorAll('button[data-lf-mode="font"] span:last-child')) {
      const font = currentFont(settings);
      const name = font.id === "mine" ? "Мой шрифт" : font.name;
      if (label.textContent !== name) label.textContent = name;
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    ui = createButton({ get: () => settings, save, toggle, transformSelection, insertSymbol, preview });
    extendSiteMenu();
    createTypingEffect(() => settings);
    createImageZoom(() => settings);
    createImageViewer(() => settings);
    resMisc = createResMisc(() => settings);
    checkForUpdates();
    Fireworks.watch(() => settings, save);
    // Смена дневной и ночной темы.
    let shown = activeThemeId(settings);
    setInterval(() => {
      if (activeThemeId(settings) === shown) return;
      shown = activeThemeId(settings);
      refresh();
    }, 20000);
    const updateComposers = createComposerButtons({ get: () => settings, toggle, insertInto });
    let queued = false;
    const update = () => {
      queued = false;
      applyTheme();
      extendSiteMenu();
      updateComposers();
      ui.attach();
    };
    const schedule = () => {
      if (!queued) queued = !!requestAnimationFrame(update);
    };
    new MutationObserver(schedule).observe(document.documentElement,
      { childList: true, subtree: true, attributes: true, attributeFilter: ["open", "style"] });
    addEventListener("resize", schedule);
    update();
    addEventListener("popstate", applyTheme);
  });
})();
