// RES-мелочи: заметки к пользователям, кнопка «Наверх»
// и размытие ников с аватарками для скриншотов.

function userNotesCss(notes) {
  return Object.entries(notes || {}).map(([name, raw]) => {
    const login = parseLogin(name)?.toLowerCase();
    const note = String(raw || "").replace(/[\u0000-\u001f"]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 40);
    if (!login || !note) return "";
    const esc = note.replace(/\\/g, "\\\\");
    const link = `[href$="/u/${login}" i]`;
    return `a.author-name${link}::after { content:" ✎ ${esc}"; font-size:10px; font-weight:normal;` +
      ` color:var(--color-accent)!important; background:color-mix(in srgb, var(--color-accent) 14%, transparent)!important;` +
      ` border-radius:999px; padding:0 5px; margin-left:4px; vertical-align:1px }`;
  }).join("\n");
}

function createResMisc(get) {
  const STYLE_ID = "lostik-resmisc-style";
  if (!document.getElementById(STYLE_ID)) {
    const style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = `
.lb-backtop { position:fixed; right:14px; bottom:14px; z-index:2147483000; width:36px; height:36px;
  border-radius:999px; border:1px solid var(--color-field,#938297); background:var(--color-paper,#fff);
  color:var(--color-accent,#713f50); box-shadow:0 2px 8px var(--color-shadow,#302b3140);
  font:18px Tahoma, Arial, sans-serif; line-height:1; cursor:pointer }
.lb-backtop[hidden] { display:none }
.lb-mention-popup { position:fixed; z-index:2147483000; width:220px; max-height:264px; overflow:auto; padding:3px;
  background:var(--color-paper,#fff); color:var(--color-ink,#302b31); border:1px solid var(--color-field,#938297);
  box-shadow:0 4px 16px var(--color-shadow,#302b3140); font:12px Tahoma, Arial, sans-serif }
.lb-mention-popup[hidden] { display:none }
.lb-mention-item { display:flex; align-items:center; gap:7px; width:100%; padding:5px 7px; border:0; background:none;
  color:var(--color-accent,#713f50); font:12px Tahoma, Arial, sans-serif; text-align:left; cursor:pointer }
.lb-mention-item.active { background:var(--color-selected,#f4eef5) }
.lb-mention-dot { font-size:10px; flex:none }
html.lb-hide-names .author-name, html.lb-hide-names .profile-name, html.lb-hide-names .message-author,
html.lb-hide-names .photo-author, html.lb-hide-names .post-author-identity, html.lb-hide-names .shared-author,
html.lb-hide-names .sidebar-user, html.lb-hide-names .sidebar-user *,
html.lb-hide-names .header-account a, html.lb-hide-names .lb-blur-name,
html.lb-hide-names .person strong, html.lb-hide-names .person small,
html.lb-hide-names .management-person strong, html.lb-hide-names .management-person small {
  color:transparent!important; text-shadow:0 0 10px var(--color-muted)!important }
html.lb-hide-names .avatar, html.lb-hide-names .avatar-link img,
html.lb-hide-names .profile-avatar, html.lb-hide-names .message-avatar { filter:blur(10px) saturate(.6)!important }
`;
    document.documentElement.append(style);
  }

  const backTop = document.createElement("button");
  backTop.type = "button";
  backTop.className = "lb-backtop";
  backTop.textContent = "↑";
  backTop.title = "Наверх";
  backTop.setAttribute("aria-label", "Наверх");
  backTop.hidden = true;
  backTop.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));
  (document.body || document.documentElement).append(backTop);

  // Автоподсказка друзей: при вводе «@» в поле ввода — список друзей.
  // Стрелки ↑/↓ двигают выбор, Enter/Tab вставляют, Esc закрывает, клик выбирает.
  const mentionPopup = document.createElement("div");
  mentionPopup.className = "lb-mention-popup";
  mentionPopup.hidden = true;
  let mentionField = null;
  let mentionItems = [];
  let mentionIndex = 0;
  let mentionQuery = null;

  const mentionFieldOf = (target) => {
    if (target instanceof HTMLTextAreaElement) {
      return target.classList.contains("validation-field") ? null : target;
    }
    if (target instanceof HTMLElement) {
      const editable = target.closest?.('[contenteditable="true"]');
      if (editable) return editable;
      if (target.isContentEditable) return target;
    }
    return null;
  };

  function mentionBeforeCaret(field) {
    if (field instanceof HTMLTextAreaElement) {
      return field.value.slice(0, field.selectionStart ?? field.value.length);
    }
    const sel = getSelection();
    if (!sel.rangeCount) return "";
    const caret = sel.getRangeAt(0);
    if (!field.contains(caret.endContainer)) return "";
    const pre = caret.cloneRange();
    pre.selectNodeContents(field);
    pre.setEnd(caret.endContainer, caret.endOffset);
    return pre.toString();
  }

  function mentionCaretRect(field) {
    if (!(field instanceof HTMLTextAreaElement)) {
      const sel = getSelection();
      if (sel.rangeCount) {
        const rects = sel.getRangeAt(0).getClientRects();
        if (rects.length) return rects[rects.length - 1];
      }
    }
    return field.getBoundingClientRect();
  }

  function closeMention() {
    mentionPopup.hidden = true;
    mentionField = null;
    mentionItems = [];
    mentionQuery = null;
  }

  function renderMention() {
    mentionPopup.replaceChildren();
    mentionItems.forEach((login, i) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "lb-mention-item" + (i === mentionIndex ? " active" : "");
      const dot = document.createElement("span");
      dot.className = "lb-mention-dot";
      dot.textContent = "●";
      dot.style.color = (get().friends || {})[login] || "var(--color-accent,#713f50)";
      const label = document.createElement("span");
      label.textContent = "@" + login;
      b.append(dot, label);
      b.addEventListener("mousedown", (e) => {
        e.preventDefault();
        pickMention(login);
      });
      mentionPopup.append(b);
    });
    // В модальном окне элемент снаружи не виден — кладём попап внутрь диалога.
    (document.querySelector("dialog:modal") ?? document.documentElement).append(mentionPopup);
    mentionPopup.hidden = false;
    const rect = mentionCaretRect(mentionField);
    const height = mentionPopup.offsetHeight || 40;
    mentionPopup.style.left = Math.max(4, Math.min(rect.left, innerWidth - 224)) + "px";
    let top = rect.bottom + 2;
    if (top + height > innerHeight - 4) top = Math.max(4, rect.top - height - 2);
    mentionPopup.style.top = top + "px";
  }

  function updateMention(field) {
    const friends = Object.keys(get().friends || {});
    if (!friends.length || !field?.isConnected) return closeMention();
    const m = mentionBeforeCaret(field).match(/(^|[^\w@])@([A-Za-z0-9_.\-]*)$/);
    if (!m) return closeMention();
    const query = m[2].toLowerCase();
    let items = friends.filter((f) => f.startsWith(query));
    if (!items.length && query) items = friends.filter((f) => f.includes(query));
    items = items.slice(0, 8);
    if (!items.length) return closeMention();
    if (query !== mentionQuery) mentionIndex = 0;
    mentionField = field;
    mentionQuery = query;
    mentionItems = items;
    if (mentionIndex >= items.length) mentionIndex = 0;
    renderMention();
  }

  function moveRangeStartBack(range, root, length) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const nodes = [];
    let node;
    while ((node = walker.nextNode())) nodes.push(node);
    let idx = nodes.indexOf(range.startContainer);
    if (idx === -1) return false;
    let offset = range.startOffset;
    let remaining = length;
    while (remaining > 0 && idx >= 0) {
      if (offset >= remaining) {
        range.setStart(nodes[idx], offset - remaining);
        return true;
      }
      remaining -= offset;
      idx -= 1;
      offset = idx >= 0 ? nodes[idx].textContent.length : 0;
    }
    return false;
  }

  function pickMention(login) {
    const field = mentionField;
    closeMention();
    if (!field?.isConnected) return;
    const s = get();
    const wasEnabled = s.enabled;
    s.enabled = false; // чтобы конвертер шрифта не перекрасил @логин
    try {
      if (field instanceof HTMLTextAreaElement) {
        const end = field.selectionStart ?? field.value.length;
        const m = field.value.slice(0, end).match(/@([A-Za-z0-9_.\-]*)$/);
        field.focus();
        field.setSelectionRange(m ? end - m[0].length : end, end);
        document.execCommand("insertText", false, "@" + login + " ");
      } else {
        field.focus();
        const sel = getSelection();
        if (!sel.rangeCount) return;
        const caret = sel.getRangeAt(0).cloneRange();
        caret.collapse(false);
        const m = mentionBeforeCaret(field).match(/@([A-Za-z0-9_.\-]*)$/);
        if (m) moveRangeStartBack(caret, field, m[0].length);
        sel.removeAllRanges();
        sel.addRange(caret);
        document.execCommand("insertText", false, "@" + login + " ");
      }
    } finally {
      s.enabled = wasEnabled;
    }
  }

  document.addEventListener("input", (e) => {
    const field = mentionFieldOf(e.target);
    if (field) updateMention(field);
  });
  document.addEventListener("click", (e) => {
    if (mentionPopup.contains(e.target)) return;
    const field = mentionFieldOf(e.target);
    if (field) updateMention(field);
    else closeMention();
  });
  document.addEventListener("keydown", (e) => {
    if (mentionPopup.hidden || !mentionField) return;
    if (e.target !== mentionField && !mentionField.contains(e.target)) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      e.stopPropagation();
      const step = e.key === "ArrowDown" ? 1 : -1;
      mentionIndex = (mentionIndex + step + mentionItems.length) % mentionItems.length;
      renderMention();
    } else if (e.key === "Enter" || e.key === "Tab") {
      e.preventDefault();
      e.stopPropagation();
      pickMention(mentionItems[mentionIndex]);
    } else if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      closeMention();
    }
  }, true);
  addEventListener("scroll", () => closeMention(), true);
  addEventListener("resize", closeMention);
  document.addEventListener("focusout", (e) => {
    if (mentionField && e.target === mentionField && !mentionPopup.contains(e.relatedTarget)) closeMention();
  });

  // Имена пользователей живут не только в .author-name: шапка, сайдбар,
  // заголовок профиля, плитки подписчиков. Собираем имена со ссылок на
  // профили и помечаем листовые элементы с точно таким текстом.
  function tagNames() {
    const names = new Set();
    const add = (v) => {
      const t = String(v || "").trim().replace(/^@/, "").toLowerCase();
      if (t && t.length <= 40) names.add(t);
    };
    const pm = location.pathname.match(/^\/u\/([^/]+)/);
    if (pm) { try { add(decodeURIComponent(pm[1])); } catch { /* noop */ } }
    const tm = (document.title || "").match(/^(.+?)\s*\((@?[^)]+)\)/);
    if (tm) { add(tm[1]); add(tm[2]); }
    document.querySelectorAll('a[href*="/u/"]').forEach((a) => {
      try {
        const p = new URL(a.href, location.href).pathname;
        const m = p.match(/^\/u\/([^/]+)\/?$/);
        if (!m) return;
        add(decodeURIComponent(m[1]));
      } catch { return; }
      add(a.textContent);
      a.querySelectorAll(":scope strong, :scope span, :scope small").forEach((n) => {
        if (!n.children.length) add(n.textContent);
      });
    });
    if (!names.size) return;
    // Имя может быть прямым текстом элемента с вложенными бейджами/иконками —
    // смотрим именно прямые текстовые узлы, а не только листовые элементы.
    const directText = (el) => [...el.childNodes]
      .filter((n) => n.nodeType === Node.TEXT_NODE)
      .map((n) => n.textContent).join("").trim().replace(/^@/, "").toLowerCase();
    document.querySelectorAll("h1, h2, h3, strong, small, span, div, a, li").forEach((el) => {
      if (!el.classList.contains("lb-blur-name") && names.has(directText(el))) el.classList.add("lb-blur-name");
    });
  }

  function untagNames() {
    document.querySelectorAll(".lb-blur-name").forEach((el) => el.classList.remove("lb-blur-name"));
  }

  function sync() {
    const s = get();
    document.documentElement.classList.toggle("lb-hide-names", !!s.hideNames);
    if (s.hideNames) tagNames();
    else untagNames();
    backTop.hidden = !(s.backTop && window.scrollY > 600);
  }

  let queued = false;
  const schedule = () => {
    if (queued) return;
    queued = !!requestAnimationFrame(() => { queued = false; sync(); });
  };
  new MutationObserver(schedule).observe(document.documentElement, { childList: true, subtree: true });
  addEventListener("scroll", () => {
    backTop.hidden = !(get().backTop && window.scrollY > 600);
  }, { passive: true });
  sync();
  // content.js вызывает это при каждой смене настроек (refresh),
  // чтобы тумблеры блюра и кнопки «Наверх» срабатывали живьём.
  return sync;
}
