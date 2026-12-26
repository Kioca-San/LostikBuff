// Вид интерфейса (бета): независимые визуальные тумблеры поверх темы.
// Каждый пункт включается/выключается отдельно, цвета берутся от текущей
// темы (--color-*), на страницах профилей с авторским оформлением не работает.
const VIEW_LIST = [
  { key: "viewBubbles", icon: "❝", name: "Пузыри записей" },
  { key: "viewDots", icon: "⁚", name: "Точечный фон чата" },
  { key: "viewRounded", icon: "▢", name: "Скруглённые карточки" },
  { key: "viewNavPill", icon: "▣", name: "Пункт меню — плашка" },
  { key: "viewNavBar", icon: "▎", name: "Полоска у пункта меню" },
  { key: "viewTabs", icon: "▭", name: "Вкладки ленты плашками" },
  { key: "viewGradient", icon: "◐", name: "Градиентный акцент" },
];

function viewCss(s, ownDesign) {
  if (ownDesign) return ""; // на профилях с авторским оформлением не трогаем
  const acc = "var(--color-accent)", accInk = "var(--color-accent-ink)";
  const grad = `linear-gradient(135deg, ${acc}, color-mix(in srgb, ${acc} 55%, #ffffff))`;
  let css = "";
  if (s.viewRounded) {
    css += `.panel,article.post{border-radius:16px!important;box-shadow:0 1px 3px rgba(0,0,0,.10)!important}`;
  }
  if (s.viewBubbles) {
    // фон «чата» — второй тон темы, пузырь — основной тон бумаги
    css += `body{background-color:var(--color-paper-2)!important}
.panel{background:transparent!important;border-color:transparent!important;box-shadow:none!important}
article.post{background:transparent!important;border-color:transparent!important;box-shadow:none!important}
.post-content{background:var(--color-paper)!important;border-radius:18px 18px 18px 6px!important;padding:10px 14px!important;box-shadow:0 1px 2px rgba(0,0,0,.15)!important;max-width:92%!important}`;
  }
  if (s.viewDots) {
    // со своей картинкой точки ложатся поверх плашки .site-wrap, иначе затрут картинку на body
    const hasBg = s.bgOn && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(s.bgImage || "");
    css += hasBg
      ? `.site-wrap{background-image:radial-gradient(color-mix(in srgb, var(--color-ink) 8%, transparent) 1px, transparent 1.5px)!important;background-size:22px 22px!important}`
      : `body{background-image:radial-gradient(color-mix(in srgb, var(--color-ink) 8%, transparent) 1px, transparent 1.5px)!important;background-size:22px 22px!important}`;
  }
  if (s.viewNavPill) {
    css += `.side-nav a[aria-current=page],.side-nav a.active{background:${s.viewGradient ? grad : acc}!important;color:${accInk}!important;border-radius:12px!important}`;
  }
  if (s.viewNavBar) {
    css += `.side-nav a[aria-current=page],.side-nav a.active{box-shadow:inset 3px 0 0 ${acc}!important}`;
  }
  if (s.viewTabs) {
    css += `.feed-tabs :is(a,.search-tab){border-radius:999px!important}
.feed-tabs :is(a,.search-tab)[aria-current=page]{background:${s.viewGradient ? grad : acc}!important;color:${accInk}!important;border-color:${acc}!important}`;
  }
  if (s.viewGradient) {
    css += `.feed-update{background:${grad}!important;color:${accInk}!important;border-color:transparent!important;border-radius:999px!important}`;
  }
  return css ? "\n" + css : "";
}
