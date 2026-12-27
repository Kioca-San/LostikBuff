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
  { key: "viewCardBg", icon: "▦", name: "Записи на отдельной плашке" },
  { key: "viewShadows", icon: "☁", name: "Мягкие тени у карточек" },
  { key: "viewLift", icon: "⇑", name: "Карточки приподнимаются при наведении" },
  { key: "viewAvatarRound", icon: "◯", name: "Круглые аватарки" },
  { key: "viewUnderline", icon: "🔗", name: "Подчёркивания ссылок в записях" },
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
  if (s.viewCardBg) {
    css += `article.post{background:var(--color-paper-2)!important}`;
  }
  if (s.viewShadows) {
    // Тень слоёная, как у настоящих карточек: контактная + далёкая ambient.
    // mix() приглушает фирменный --color-shadow по слоям.
    const sh = (pc) => `color-mix(in srgb, var(--color-shadow) ${pc}%, transparent)`;
    if (s.viewBubbles) {
      // Как в чатах: тень облегает сам пузырь по кругу, у article тени нет.
      css += `.post-content{box-shadow:0 0 0 1px ${sh(20)},0 1px 2px ${sh(45)},0 4px 10px ${sh(26)}!important}`;
    } else {
      css += `article.post{box-shadow:0 1px 2px ${sh(55)},0 6px 16px ${sh(38)},0 18px 36px ${sh(24)}!important}`;
      css += `.panel{box-shadow:0 1px 2px ${sh(45)},0 10px 28px ${sh(24)}!important}`;
    }
  }
  if (s.viewLift) {
    const sh = (pc) => `color-mix(in srgb, var(--color-shadow) ${pc}%, transparent)`;
    const liftShadow = `0 2px 4px ${sh(50)},0 14px 28px ${sh(36)},0 28px 56px ${sh(26)}`;
    css += `article.post{transition:transform .15s ease,box-shadow .15s ease!important}.post-content{transition:box-shadow .15s ease!important}`;
    css += s.viewBubbles
      ? `article.post:hover{transform:translateY(-2px)}article.post:hover .post-content{box-shadow:${liftShadow}!important}`
      : `article.post:hover{transform:translateY(-2px);box-shadow:${liftShadow}!important}`;
  }
  if (s.viewAvatarRound) {
    css += `.avatar,.avatar-link img,.profile-avatar,.message-avatar{border-radius:50%!important}`;
  }
  if (s.viewUnderline) {
    css += `.post-content a,.rich-text a{text-decoration:underline!important}`;
  }
  return css ? "\n" + css : "";
}
