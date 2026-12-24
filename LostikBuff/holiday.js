// Новый год: гирлянда сверху и отсчёт дней. Нажатиям не мешает.
function daysToNewYear(now = new Date()) {
  if (now.getMonth() === 0 && now.getDate() <= 8) return 0;
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((Date.UTC(now.getFullYear() + 1, 0, 1) - today) / 864e5);
}
function newYearText() {
  const days = daysToNewYear();
  return days ? `🎄 До Нового года дней: ${days}` : "🎄 С Новым годом!";
}

const Garland = (() => {
  let host;
  const COLORS = ["#ff5964", "#ffd23f", "#3ecf8e", "#4ea8ff", "#c77dff"];
  return {
    update(s) {
      if (!s.garland) {
        host?.remove();
        host = null;
        return;
      }
      if (host) return;
      host = document.createElement("div");
      host.id = "lostik-buff-garland";
      host.setAttribute("aria-hidden", "true");
      host.style.cssText = "position:fixed;left:0;right:0;top:0;height:24px;overflow:hidden;pointer-events:none;z-index:2147482500";
      const root = host.attachShadow({ mode: "open" });
      root.innerHTML = `<style>
        div { display: flex; width: max-content; }
        span { position: relative; width: 36px; height: 24px; }
        span::before { content: ""; position: absolute; left: 0; top: -9px; width: 36px; height: 14px;
          border-bottom: 1px solid #5d6b62; border-radius: 50%; }
        i { position: absolute; left: 14px; top: 5px; width: 7px; height: 11px; border-radius: 50%;
          background: var(--c); box-shadow: 0 0 7px var(--c); animation: blink 2.4s ease-in-out infinite; }
        @keyframes blink { 50% { opacity: .35; box-shadow: none; } }
        @media (prefers-reduced-motion: reduce) { i { animation: none; } }
      </style><div></div>`;
      const line = root.querySelector("div");
      for (let i = 0; i < 110; i++) {
        const bulb = document.createElement("span");
        bulb.innerHTML = "<i></i>";
        bulb.firstChild.style.cssText = `--c:${COLORS[i % 5]};animation-delay:-${(i % 3) * 0.8}s`;
        line.append(bulb);
      }
      document.documentElement.append(host);
    },
  };
})();
