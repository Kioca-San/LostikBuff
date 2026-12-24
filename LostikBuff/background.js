// Значок расширения на панели браузера: бабочка в цветах выбранной темы.
if (typeof importScripts === "function") importScripts("font.js", "theme.js");

function paint() {
  chrome.storage.local.get(DEFAULTS, (s) => {
    const colors = allThemes(s).find((t) => t.id === activeThemeId(s))?.colors ?? { bg: "#ffffff", accent: "#713f50" };
    const imageData = {};
    for (const size of [16, 32]) {
      const ctx = new OffscreenCanvas(size, size).getContext("2d");
      ctx.fillStyle = colors.bg;
      ctx.fillRect(0, 0, size, size);
      ctx.fillStyle = colors.accent;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = `bold ${size}px sans-serif`;
      ctx.fillText(s.butterfly, size / 2, size / 2, size);
      imageData[size] = ctx.getImageData(0, 0, size, size);
    }
    chrome.action.setIcon({ imageData });
  });
}
chrome.runtime.onInstalled.addListener(paint);
chrome.runtime.onStartup.addListener(paint);
chrome.storage.onChanged.addListener((c) => (c.theme || c.themeColors || c.butterfly || c.autoTheme || c.dayTheme || c.nightTheme) && paint());
paint();
