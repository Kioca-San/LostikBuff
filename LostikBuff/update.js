// Проверка обновлений на GitHub — не чаще раза в сутки.
// Если вышла версия новее установленной, меню покажет плашку со ссылкой.
const LB_LATEST_URL = "https://api.github.com/repos/Kioca-San/LostikBuff/releases/latest";
const LB_TAGS_URL = "https://api.github.com/repos/Kioca-San/LostikBuff/tags";
const LB_REPO_PAGE = "https://github.com/Kioca-San/LostikBuff/releases";
const LB_CHECK_MS = 86400000; // одни сутки

function lbVersionGt(a, b) {
  const parts = (v) => String(v).replace(/^v/i, "").split(".").map((n) => parseInt(n, 10) || 0);
  const pa = parts(a), pb = parts(b);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) > (pb[i] || 0);
  }
  return false;
}

function lbAnnounce(version, url) {
  const current = chrome.runtime.getManifest().version;
  if (!version || !lbVersionGt(version, current)) return;
  window.__lbUpdate = { version: String(version).replace(/^v/i, ""), url: url || LB_REPO_PAGE };
  dispatchEvent(new CustomEvent("lb-update", { detail: window.__lbUpdate }));
}

function checkForUpdates() {
  const store = chrome.storage?.local;
  if (!store?.get) return;
  store.get(["lbUpdateAt", "lbUpdateVer", "lbUpdateUrl"], async (saved) => {
    if (saved.lbUpdateVer) lbAnnounce(saved.lbUpdateVer, saved.lbUpdateUrl);
    if (Date.now() - (saved.lbUpdateAt || 0) < LB_CHECK_MS) return;
    const remember = (version, url) => {
      store.set({ lbUpdateAt: Date.now(), lbUpdateVer: version, lbUpdateUrl: url });
      lbAnnounce(version, url);
    };
    try {
      const res = await fetch(LB_LATEST_URL, { headers: { Accept: "application/vnd.github+json" } });
      if (res.ok) {
        const data = await res.json();
        if (data.tag_name) remember(data.tag_name, data.html_url || LB_REPO_PAGE);
        return;
      }
      if (res.status === 404) {
        // Релизов ещё нет — смотрим теги.
        const tagsRes = await fetch(LB_TAGS_URL, { headers: { Accept: "application/vnd.github+json" } });
        if (tagsRes.ok) {
          const tags = await tagsRes.json();
          if (tags?.[0]?.name) remember(tags[0].name, LB_REPO_PAGE);
        }
      }
    } catch { /* GitHub недоступен — проверим в следующий раз */ }
  });
}
