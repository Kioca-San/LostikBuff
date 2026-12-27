// Алфавиты по порядку. Каждый символ шрифта стоит на месте обычной буквы.
const NORMAL = {
  ru: "АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ",
  enUp: "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
  enLow: "abcdefghijklmnopqrstuvwxyz",
};
const MINE = "ᴀбʙᴦдᴇёжɜийᴋᴧʍнᴏᴨᴩᴄᴛуɸхцчɯщъыь϶юя";
// ru/enUp/enLow без префикса — это "Мой шрифт" (так сохранялось в версии 1.0).
const DEFAULTS = {
  enabled: true,
  font: "mine",
  ru: MINE,
  enUp: NORMAL.enUp,
  enLow: NORMAL.enLow,
  ruLowOn: false, // отдельные маленькие русские буквы
  ruLow: "",
  custom: [],
  pos: null,
  theme: "site",
  butterfly: "Ƹ̵̡Ӝ̵̨̄Ʒ",
  flying: false,
  autoreplace: false,
  snow: false,
  snowAlpha: 0.5,
  garland: false,
  friends: {}, // логин -> цвет метки
  userNotes: {}, // логин -> заметка рядом с ником
  typing: "off",
  autoTheme: false, // темы по времени суток
  dayTheme: "sakura",
  nightTheme: "night",
  dayStart: 8,
  nightStart: 20,
  fireworks: true,
  fireworksYear: 0,
  bgOn: false,
  bgImage: "",
  bgVeil: 78,
  textSize: 0, // размер текста сайта, 0 — не менять
  compact: false,
  zoomImages: false,
  imageViewer: true, // улучшения просмотрщика фото: зум, клавиши, скачать/копировать оригинал
  backTop: false, // плавающая кнопка «Наверх»
  hideNames: false, // размывать ники и аватарки (для скриншотов)
  viewBubbles: false, viewDots: false, viewRounded: false, // вид интерфейса: пузыри, точки, скругления
  viewNavPill: false, viewNavBar: false, viewTabs: false, viewGradient: false, // плашка/полоска меню, табы, градиент
  viewCardBg: false, viewShadows: false, viewLift: false, viewAvatarRound: false, viewUnderline: false, // плашка, тени, подъём, круглые аватарки, подчёркивания
  collapsedGroups: ["view"], // свёрнутые группы меню: по умолчанию закрыт только «Вид интерфейса»
  used: {}, // сколько раз вставляли символ
  ownAuto: true, // в своей теме блоки и текст подбираются к фону
  themeColors: { bg: "#1b1d2a", panel: "#25283a", text: "#e6e8f5", accent: "#9db4ff" },
};

const range = (start) => Array.from({ length: 26 }, (_, i) => String.fromCodePoint(start + i)).join("");
const BUILTIN = [
  { id: "strike", name: "З̶а̶ч̶ё̶р̶к̶н̶у̶т̶ы̶й̶", mark: "\u0336" },
  { id: "under", name: "П̲о̲д̲ч̲ё̲р̲к̲н̲у̲т̲ы̲й̲", mark: "\u0332" },
  { id: "bold", name: "𝗕𝗼𝗹𝗱 (только английский)", enUp: range(0x1d5d4), enLow: range(0x1d5ee) },
  { id: "script", name: "𝓢𝓬𝓻𝓲𝓹𝓽 (только английский)", enUp: range(0x1d4d0), enLow: range(0x1d4ea) },
];

function allFonts(s) {
  return [
    { id: "mine", name: "Мой шрифт", ru: s.ru, enUp: s.enUp, enLow: s.enLow, ruLowOn: s.ruLowOn, ruLow: s.ruLow },
    ...BUILTIN,
    ...s.custom,
  ];
}
const currentFont = (s) => allFonts(s).find((f) => f.id === s.font) ?? allFonts(s)[0];

// Пары [обычная буква, буква шрифта]
function pairs(font) {
  const out = [];
  const add = (from, to) => {
    if (!to) return;
    const target = Array.from(to);
    Array.from(from).forEach((ch, i) => target[i] && out.push([ch, target[i]]));
  };
  add(NORMAL.ru, font.ru);
  add(NORMAL.ru.toLowerCase(), font.ruLowOn && font.ruLow ? font.ruLow : font.ru);
  add(NORMAL.enUp, font.enUp);
  add(NORMAL.enLow, font.enLow);
  return out;
}

function converter(font) {
  if (font.mark) {
    return (text) => text.replace(/[\p{L}\p{N}]\p{M}*/gu, (c) => c + font.mark);
  }
  const map = new Map(pairs(font));
  return (text) => Array.from(text, (ch) => map.get(ch) ?? ch).join("");
}

// Обратно в обычные буквы, из любого шрифта. Регистр русского "Моего шрифта"
// восстановить нельзя, поэтому получаются маленькие буквы.
function toNormal(text, s) {
  const map = new Map();
  for (const font of allFonts(s)) {
    for (const [from, to] of pairs(font)) {
      if (from !== to && to.codePointAt(0) !== from.toLowerCase().codePointAt(0)) map.set(to, from);
    }
  }
  return Array.from(text.replace(/[\u0332\u0336]/g, ""), (ch) => map.get(ch) ?? ch).join("");
}

// Ссылки, @упоминания, #теги и /команды не меняем.
const PROTECTED = /^(@|#|\/|https?:|www\.)/i;
const convertWords = (text, fn) =>
  text.split(/(\s+)/).map((w) => (PROTECTED.test(w) ? w : fn(w))).join("");
