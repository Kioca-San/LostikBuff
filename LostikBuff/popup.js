const $ = (id) => document.getElementById(id);
const status = (text) => ($("status").textContent = text);
let s;
const picker = createPicker({
  get: () => s,
  preview: (data) => { Object.assign(s, data); $("themeStyle").textContent = themeCss(s); },
  save: (data) => store(data),
});
$("colors").append(picker.node);

function render() {
  $("themeStyle").textContent = themeCss(s);
  $("logo").textContent = s.butterfly;
  const font = currentFont(s);
  const custom = s.custom.some((f) => f.id === font.id);
  $("enabled").checked = s.enabled;
  $("font").replaceChildren(...allFonts(s).map((f) => new Option(f.name, f.id, false, f.id === font.id)));
  $("editor").hidden = !(custom || font.id === "mine");
  $("nameRow").hidden = $("remove").hidden = !custom;
  $("reset").hidden = custom;
  $("name").value = font.name;
  for (const key of Object.keys(NORMAL)) $(key).value = font[key] ?? "";
  const low = !!font.ruLowOn;
  $("ruLowOn").checked = low;
  $("ruLowRow").hidden = !low;
  $("ruLabel").textContent = low ? "Русские большие, А–Я (33)" : "Русские, от А до Я (33)";
  $("ruLow").value = font.ruLow || font.ru || "";
  $("theme").replaceChildren(...allThemes(s).map((t) => new Option(t.name, t.id, false, t.id === activeThemeId(s))));
  $("colors").hidden = activeThemeId(s) !== "own";
  if (activeThemeId(s) === "own") picker.sync();
  $("snow").checked = s.snow;
  $("alphaRow").hidden = !s.snow;
  $("snowAlpha").replaceChildren(...SNOW_ALPHAS.map(([name, value]) => new Option(name, value, false, value === s.snowAlpha)));
  $("garland").checked = s.garland;
  $("newYear").textContent = newYearText();
}
function store(data, message = "") {
  Object.assign(s, data);
  chrome.storage.local.set(data, () => status(message));
  render();
}
chrome.storage.local.get(DEFAULTS, (saved) => { s = saved; render(); });

$("enabled").onchange = () => store({ enabled: $("enabled").checked });
$("font").onchange = () => store({ font: $("font").value });

$("save").onclick = () => {
  const data = {};
  const alphabets = Object.entries(NORMAL);
  if (currentFont(s).ruLowOn) alphabets.push(["ruLow", NORMAL.ru]);
  for (const [key, normal] of alphabets) {
    const value = $(key).value.replace(/\s/g, "");
    const need = Array.from(normal).length;
    const got = Array.from(value).length;
    if (got !== need) return status(`Нужно ${need} символов, а сейчас ${got}. Не сохранено.`);
    data[key] = value;
  }
  const id = currentFont(s).id;
  if (id === "mine") return store(data, "Сохранено");
  const name = $("name").value.trim() || "Без названия";
  store({ custom: s.custom.map((f) => (f.id === id ? { ...f, name, ...data } : f)) }, "Сохранено");
};
$("reset").onclick = () => store({ ru: MINE, enUp: NORMAL.enUp, enLow: NORMAL.enLow, ruLowOn: false, ruLow: "" }, "Сброшено");
$("add").onclick = () => {
  const font = { id: "c" + Date.now(), name: "Новый шрифт", ...NORMAL, ru: NORMAL.ru.toLowerCase() };
  store({ custom: [...s.custom, font], font: font.id }, "Замените буквы и нажмите «Сохранить»");
};
$("remove").onclick = () =>
  store({ custom: s.custom.filter((f) => f.id !== currentFont(s).id), font: "mine" }, "Удалено");

$("theme").onchange = () => store({ theme: $("theme").value, autoTheme: false });
$("snowAlpha").onchange = () => store({ snowAlpha: Number($("snowAlpha").value) });
$("garland").onchange = () => store({ garland: $("garland").checked });
$("snow").onchange = () => store({ snow: $("snow").checked });

// Включается для того шрифта, который сейчас выбран.
$("ruLowOn").onchange = () => {
  const ruLowOn = $("ruLowOn").checked;
  const id = currentFont(s).id;
  if (id === "mine") return store({ ruLowOn });
  store({ custom: s.custom.map((f) => (f.id === id ? { ...f, ruLowOn } : f)) });
};
