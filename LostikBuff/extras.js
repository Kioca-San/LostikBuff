// Цветные метки друзей, эффекты при печати, фейерверк и своя картинка на фоне.
const FRIEND_COLORS = ["#ff5964", "#ff9f43", "#f4c20d", "#2fbf71", "#22b8cf", "#4e8cff", "#a86bff", "#ff6fb5"];
const TYPING = [["off", "Нет"], ["sparks", "Искры"], ["hearts", "Сердца"], ["butterflies", "Бабочки"], ["snow", "Снежинки"]];
const VEILS = [["Слабая", 55], ["Средняя", 78], ["Плотная", 92]];

// Из "@Name", ссылки на профиль или просто логина получаем логин.
function parseLogin(value) {
  const name = value.trim().replace(/^.*\/u\//, "").replace(/^@/, "").replace(/[/?#].*$/, "");
  return /^[\p{L}\p{N}_.-]{1,40}$/u.test(name) ? name : null;
}

function friendsCss(friends) {
  return Object.entries(friends).map(([name, color]) => {
    if (!parseLogin(name) || !/^#[0-9a-f]{6}$/i.test(color)) return "";
    const link = `[href$="/u/${name}" i]`;
    return `a.author-name${link}, .rich-text a${link} { color:${color}!important; font-weight:bold!important;` +
      ` background:color-mix(in srgb, ${color} 16%, transparent)!important; box-shadow:0 0 0 2px color-mix(in srgb, ${color} 16%, transparent) }\n` +
      `a.author-name${link}::before { content:"● " }\n` +
      `article.post:has(> .post-content > .post-byline a.author-name${link}) { box-shadow:inset 3px 0 ${color} }\n`;
  }).join("");
}

// Картинка под сайтом; под самими записями — полупрозрачная плашка, чтобы текст читался.
function backgroundCss(s) {
  if (!s.bgOn || !/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(s.bgImage)) return "";
  return `\nbody { background-image:url("${s.bgImage}")!important; background-size:cover!important;` +
    ` background-position:center!important; background-attachment:fixed!important; min-height:100vh }\n` +
    `.site-wrap { background:color-mix(in srgb, var(--color-paper) ${Number(s.bgVeil) || 78}%, transparent)!important }`;
}

// Уменьшаем фото, чтобы оно помещалось в память расширения.
async function readBackground(file) {
  const bitmap = await createImageBitmap(file);
  const k = Math.min(1, 1920 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * k);
  canvas.height = Math.round(bitmap.height * k);
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.82);
}

// Верхний слой для эффектов: виден и поверх окна "Новая запись", нажатиям не мешает.
function overlay(id, tag = "div") {
  const node = document.createElement(tag);
  node.id = id;
  node.popover = "manual";
  node.setAttribute("aria-hidden", "true");
  node.style.cssText = "position:fixed;inset:0;width:100vw;height:100vh;max-width:none;max-height:none;margin:0;padding:0;" +
    "border:0;background:transparent;overflow:hidden;pointer-events:none";
  return node;
}

function createTypingEffect(get) {
  const layer = overlay("lostik-buff-typing");
  let last = 0;

  function caret(field) {
    if (field instanceof HTMLTextAreaElement) {
      // Позиция курсора в textarea: повторяем текст в невидимом блоке.
      const box = field.getBoundingClientRect(), style = getComputedStyle(field);
      const mirror = document.createElement("div");
      for (const p of ["font", "letterSpacing", "lineHeight", "padding", "borderWidth", "boxSizing", "textAlign"]) mirror.style[p] = style[p];
      Object.assign(mirror.style, { position: "fixed", visibility: "hidden", whiteSpace: "pre-wrap", overflowWrap: "break-word",
        borderStyle: "solid", left: box.left + "px", top: box.top + "px", width: box.width + "px" });
      mirror.textContent = field.value.slice(0, field.selectionStart);
      const mark = mirror.appendChild(document.createElement("span"));
      mark.textContent = "\u200b";
      document.documentElement.append(mirror);
      const r = mark.getBoundingClientRect();
      mirror.remove();
      return { x: r.left - field.scrollLeft, y: Math.min(box.bottom, r.top - field.scrollTop) };
    }
    const sel = getSelection();
    if (!sel.rangeCount) return null;
    const range = sel.getRangeAt(0);
    let r = range.getClientRects()[0];
    if (!r) {
      const node = sel.anchorNode;
      r = (node.nodeType === 1 ? node : node.parentElement).getBoundingClientRect();
    }
    return { x: r.left, y: r.top };
  }

  function burst(x, y, kind) {
    const s = get();
    const chars = { sparks: ["✦", "✧", "⋆"], hearts: ["♥", "♡"], butterflies: [s.butterfly], snow: ["❄", "❅"] }[kind];
    if (!chars) return;
    if (!layer.isConnected) document.documentElement.append(layer);
    // Перепоказываем, чтобы слой оказался поверх открытого окна.
    if (layer.matches(":popover-open") && document.querySelector("dialog:modal")) layer.hidePopover();
    if (!layer.matches(":popover-open")) layer.showPopover();
    for (let i = 0; i < 3 && layer.childElementCount < 60; i++) {
      const p = document.createElement("span");
      p.textContent = chars[Math.floor(Math.random() * chars.length)];
      const color = kind === "sparks" ? `hsl(${Math.random() * 360} 90% 62%)`
        : kind === "hearts" ? "#ff5c8a" : kind === "snow" ? "#8fc3ff" : "var(--color-accent, #713f50)";
      p.style.cssText = `position:absolute;left:${x}px;top:${y}px;font-size:${10 + Math.random() * 7}px;white-space:nowrap;color:${color}`;
      layer.append(p);
      const dx = (Math.random() - 0.5) * 60, dy = -20 - Math.random() * 40;
      p.animate([{ transform: "translate(0,0)", opacity: 1 }, { transform: `translate(${dx}px,${dy}px) rotate(${dx}deg)`, opacity: 0 }],
        { duration: 600 + Math.random() * 500, easing: "ease-out" }).onfinish = () => p.remove();
    }
  }

  addEventListener("input", (e) => {
    const kind = get().typing;
    const field = e.target;
    if (kind === "off" || !(field instanceof HTMLTextAreaElement || field.isContentEditable)) return;
    if (!e.inputType?.startsWith("insert") || performance.now() - last < 60) return;
    last = performance.now();
    requestAnimationFrame(() => {
      const at = caret(field);
      if (at) burst(at.x, at.y, kind);
    });
  }, true);
}

const Fireworks = (() => {
  let running = false;
  function launch(seconds) {
    if (running) return;
    running = true;
    const layer = overlay("lostik-buff-fireworks", "canvas");
    document.documentElement.append(layer);
    layer.showPopover();
    const width = (layer.width = innerWidth), height = (layer.height = innerHeight);
    const ctx = layer.getContext("2d");
    let sparks = [], next = 0;
    const start = performance.now();
    function frame(now) {
      const age = (now - start) / 1000;
      if (age < seconds && now > next) {
        next = now + 250 + Math.random() * 450;
        const x = width * (0.1 + Math.random() * 0.8), y = height * (0.12 + Math.random() * 0.4), hue = Math.random() * 360;
        for (let i = 0; i < 70; i++) {
          const a = Math.random() * 7, v = 1 + Math.random() * 4;
          sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, color: `hsl(${hue + Math.random() * 30} 95% 60%)` });
        }
      }
      ctx.clearRect(0, 0, width, height);
      sparks = sparks.filter((p) => p.life > 0);
      for (const p of sparks) {
        p.x += p.vx;
        p.y += p.vy;
        p.vx *= 0.97;
        p.vy = p.vy * 0.97 + 0.05;
        p.life -= 0.012;
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - p.vx * 3, p.y - p.vy * 3);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      if (age < seconds || sparks.length) return requestAnimationFrame(frame);
      layer.remove();
      running = false;
    }
    requestAnimationFrame(frame);
  }
  // Первые 10 минут 1 января, один раз в год.
  function watch(get, save) {
    setInterval(() => {
      const s = get(), now = new Date(), year = now.getFullYear();
      if (!s.fireworks || document.visibilityState !== "visible" || s.fireworksYear === year) return;
      if (now.getMonth() || now.getDate() !== 1 || now.getHours() || now.getMinutes() >= 10) return;
      save({ fireworksYear: year });
      launch(45);
    }, 1000);
  }
  return { launch, watch };
})();
