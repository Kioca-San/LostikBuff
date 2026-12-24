// Темы: меняем цветовые переменные сайта. Цвета: фон, блоки, текст, акцент.
const T = (id, name, bg, panel, text, accent) => ({ id, name, colors: { bg, panel, text, accent } });
const THEMES = [
  { id: "site", name: "Как на сайте" },
  T("black", "Чёрная", "#000000", "#101010", "#e4e4e4", "#d8a4b6"),
  T("graphite", "Графит", "#1c1c1f", "#28282c", "#e8e8ea", "#b9bcc6"),
  T("night", "Синяя ночь", "#111827", "#1b2538", "#dfe7f5", "#86b7ff"),
  T("morpho", "Морфо", "#07131f", "#0d2236", "#def2ff", "#35c8ff"),
  T("ocean", "Океан", "#0c2024", "#123036", "#dcf1f0", "#5ed3c6"),
  T("forest", "Лес", "#17201a", "#202d24", "#dfe8dd", "#9ccf8f"),
  T("matrix", "Матрица", "#020a04", "#08170c", "#b8f5c2", "#3dff70"),
  T("grape", "Виноград", "#1f1830", "#2b2142", "#eae2f8", "#c7a6ff"),
  T("rosenight", "Розовая ночь", "#22121c", "#33192a", "#f8e2ee", "#ff8fc4"),
  T("cherry", "Вишня", "#1d0b0f", "#2e1117", "#f6e0e2", "#ff7b88"),
  T("sunset", "Закат", "#241522", "#382030", "#ffe9dd", "#ffa463"),
  T("gold", "Монарх", "#17120a", "#272012", "#f4ead5", "#ffb52e"),
  T("newyear", "Новогодняя", "#0b1f17", "#133025", "#f3f7ee", "#ff6b6b"),
  T("sakura", "Сакура", "#fff6f8", "#ffe9ee", "#3d2a31", "#a83e66"),
  T("peach", "Персик", "#fff5ee", "#ffe6d8", "#40291f", "#a84a26"),
  T("coffee", "Кофе с молоком", "#f6efe4", "#ece1d0", "#372c22", "#8a5328"),
  T("paper", "Пергамент", "#f4ecd2", "#e9deba", "#312b18", "#6b5a14"),
  T("mint", "Мята", "#f1fbf6", "#dff4e9", "#1e3329", "#176b4b"),
  T("ice", "Лёд", "#f4f9ff", "#e3effd", "#1d2b3e", "#1d5fa8"),
  T("lavender", "Лаванда", "#f8f5ff", "#ede7fc", "#2d2442", "#6840b5"),
];
const DIVIDERS = new Set();
const DONATE_URL = "https://www.donationalerts.com/r/kioca_stw";
const allThemes = (s) => [...THEMES, { id: "own", name: "Своя", colors: s.themeColors }];

const BUTTERFLIES = ["Ƹ̵̡Ӝ̵̨̄Ʒ", "εїз", "ʚɞ", "ƸӜƷ"];
const SYMBOL_GROUPS = [
  // "{}" — место для текста: выделите его и нажмите на рамку.
  ["Рамки", ["୨♡୧ {} ୨♡୧", "✦ {} ✦", "⋆｡°✩ {} ✩°｡⋆", "꒰ {} ꒱", "『{}』", "【{}】", "✿ {} ✿", "❄ {} ❄", "Ƹ̵̡Ӝ̵̨̄Ʒ {} Ƹ̵̡Ӝ̵̨̄Ʒ", "━━ {} ━━"]],
  ["Разделители", ["─── ⋆⋅☆⋅⋆ ───", "୨୧ · · · ୨୧", "✧･ﾟ: *✧･ﾟ:*", "⸻ ♡ ⸻", "❄ ⋅ ❄ ⋅ ❄", "•───•°•❀•°•───•", "┈┈┈┈┈┈┈┈"]],
  ["Радость", ["(◕‿◕)", "(｡•́‿•̀｡)", "(≧▽≦)", "(＾▽＾)", "(⌒‿⌒)", "(* ^ ω ^)", "ヽ(・∀・)ﾉ", "(ﾉ◕ヮ◕)ﾉ*:･ﾟ✧",
    "(☆▽☆)", "٩(◕‿◕｡)۶", "(´｡• ω •｡`)", "(๑˃ᴗ˂)ﻭ", "＼(≧▽≦)／", "(─‿‿─)"]],
  ["Любовь", ["(♡˙︶˙♡)", "(´♡‿♡`)", "(っ˘з(˘⌣˘ )", "(づ｡◕‿‿◕｡)づ", "(つ≧▽≦)つ", "(◍•ᴗ•◍)❤", "( ˘ ³˘)♥",
    "(*♡∀♡)", "(ღ˘⌣˘ღ)", "♡(｡- ω -)", "(人´∀`)♡", "( づ ♡ )づ"]],
  ["Смущение", ["(⁄ ⁄>⁄ ▽ ⁄<⁄ ⁄)", "(〃▽〃)", "(*ﾉωﾉ)", "(//ω//)", "(⸝⸝⸝´꒳`⸝⸝⸝)", "(˶ᵔ ᵕ ᵔ˶)", "(>///<)", "(.❛ ᴗ ❛.)"]],
  ["Грусть", ["(╥﹏╥)", "(ಥ﹏ಥ)", "(｡•́︿•̀｡)", "(っ˘̩╭╮˘̩)っ", "(T_T)", "(ノ_<。)", "｡ﾟ(ﾟ´Д｀ﾟ)ﾟ｡", "(´-ω-`)", "( ._.)", "(｡╯︵╰｡)"]],
  ["Злость", ["(╬ Ò﹏Ó)", "(ಠ_ಠ)", "(¬_¬)", "(｀ε´)", "ヽ(`Д´)ﾉ", "(╯°□°)╯︵ ┻━┻", "┬─┬ノ( º _ ºノ)", "(눈_눈)", "(￣ヘ￣)"]],
  ["Удивление", ["(⊙_⊙)", "(O_O)", "Σ(°ロ°)", "(⊙ˍ⊙)", "w(°ｏ°)w", "(・・ ) ?", "(￣ω￣;)", "¯\\_(ツ)_/¯", "┐(￣ヘ￣)┌"]],
  ["Звери", ["(=^･ω･^=)", "(=①ω①=)", "ฅ^•ﻌ•^ฅ", "/ᐠ｡ꞈ｡ᐟ\\", "ʕ•ᴥ•ʔ", "ʕっ•ᴥ•ʔっ", "(ᵔᴥᵔ)", "U・ᴥ・U", "(・⊝・)",
    ">°))))彡", "(\\(•ᴗ•)/)", "꒰ᐢ. .ᐢ꒱"]],
  ["Дела", ["( ^_^)／", "(￣▽￣)ノ", "(-_-) zzz", "(￣o￣) zZ", "( ˘▽˘)っ♨", "(っ˘ڡ˘ς)", "♪(┌・。・)┌", "ᕙ(⇀‸↼)ᕗ",
    "( •_•)>⌐■-■", "(⌐■_■)", "(￣^￣)ゞ", "φ(．．)"]],
  ["Новый год", ["🎄", "❄", "☃", "⛄", "🎁", "✨", "🎆", "🥂", "🍊", "🦌", "(*＾▽＾)ﾉ🎄", "ヽ(⌒▽⌒)ﾉ❄"]],
  ["Символы", ["Ƹ̵̡Ӝ̵̨̄Ʒ", "εїз", "ʚɞ", "♡", "♥", "ღ", "❥", "✦", "✧", "★", "☆", "⋆", "☾", "☼", "✿", "❀", "❁", "❄", "☁", "☂",
    "♪", "♫", "∞", "☯", "✞", "→", "←", "↳", "•", "·", "—", "…", "✓", "✗", "｡ﾟ•┈୨♡୧┈•ﾟ｡", "⋆｡°✩"]],
];

for (const [group, list] of SYMBOL_GROUPS) if (group === "Разделители") list.forEach((d) => DIVIDERS.add(d));
// Самые частые символы — для раздела "Часто".
const favoriteSymbols = (used) => Object.entries(used).sort((a, b) => b[1] - a[1]).slice(0, 12).map(([symbol]) => symbol);

// Ползунки своей темы: цвет задаётся тоном, насыщенностью и яркостью.
function hslToHex([h, s, l]) {
  const a = (s / 100) * Math.min(l / 100, 1 - l / 100);
  const channel = (n) => {
    const k = (n + h / 30) % 12;
    const v = l / 100 - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    return Math.round(v * 255).toString(16).padStart(2, "0");
  };
  return "#" + channel(0) + channel(8) + channel(4);
}
function hexToHsl(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min, l = (max + min) / 2;
  const s = d ? d / (1 - Math.abs(2 * l - 1)) : 0;
  const h = !d ? 0 : max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [Math.round(h * 60), Math.round(s * 100), Math.round(l * 100)];
}
// Из фона и второго цвета получаем блоки и читаемый текст.
function ownColors(bgHsl, accentHsl) {
  const bg = hslToHex(bgHsl), [h, s, l] = bgHsl;
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(bg.slice(i, i + 2), 16));
  // Тёмный или светлый текст — тот, что контрастнее с фоном.
  const [lr, lg, lb] = [r, g, b].map((v) => (v / 255 <= 0.04045 ? v / 3294.6 : ((v / 255 + 0.055) / 1.055) ** 2.4));
  const dark = 0.2126 * lr + 0.7152 * lg + 0.0722 * lb < 0.18;
  return {
    bg,
    panel: hslToHex([h, s, Math.max(0, Math.min(100, l + (dark ? 6 : -6)))]),
    text: hslToHex([h, Math.min(s, 30), dark ? 95 : 8]),
    accent: hslToHex(accentHsl),
  };
}

// Какая тема действует сейчас: выбранная вручную или дневная/ночная.
function activeThemeId(s, now = new Date()) {
  if (!s.autoTheme) return s.theme;
  const h = now.getHours(), day = s.dayStart, night = s.nightStart;
  const isDay = day < night ? h >= day && h < night : h >= day || h < night;
  return isDay ? s.dayTheme : s.nightTheme;
}

function themeCss(s) {
  const colors = allThemes(s).find((t) => t.id === activeThemeId(s))?.colors;
  if (!colors) return "";
  const { bg, panel, text, accent } = colors;
  if (![bg, panel, text, accent].every((c) => /^#[0-9a-f]{6}$/i.test(c))) return "";
  const mix = (a, b, p) => `color-mix(in srgb, ${a} ${p}%, ${b})`;
  const light = (hex) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
    return 0.299 * r + 0.587 * g + 0.114 * b > 140;
  };
  const vars = {
    paper: bg, "paper-2": panel, "paper-3": mix(panel, text, 92),
    ink: text, "ink-2": mix(text, bg, 85), muted: mix(text, bg, 70),
    rule: mix(text, bg, 22), field: mix(text, bg, 45),
    accent, "accent-hover": mix(accent, text, 70), "accent-ink": light(accent) ? "#111111" : "#ffffff",
    control: accent, "control-hover": mix(accent, text, 80),
    mast: panel, heading: mix(panel, accent, 85), "heading-ink": text,
    selected: mix(panel, accent, 80), focus: accent,
    "notice-paper": panel, disabled: mix(text, bg, 55), "disabled-paper": panel,
    "brand-mark": accent, badge: mix(accent, bg, 45), "badge-ink": text,
  };
  const body = Object.entries(vars).map(([k, v]) => `--color-${k}:${v}!important`).join(";") +
    `;--avatar-paper:${panel}!important;--avatar-ink:${accent}!important` +
    `;--link:${accent}!important;color-scheme:${light(bg) ? "light" : "dark"}!important`;
  return `:root:root, .phone.phone { ${body} }\nbody { background-color:${bg}!important; color:${text}!important }`;
}
