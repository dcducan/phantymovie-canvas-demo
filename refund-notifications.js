/* Frontend prototype. Feed confirmed server refunds through RefundNotifications.receive.
 * Production must load unread refunds and persist dismissals on the authenticated
 * account server-side; localStorage only preserves this preview in this browser.
 */
(() => {
  const prefix = "phanty-adaptive-refunds-v1:";
  let userId = "preview-user";
  let records = [];
  const region = document.createElement("aside");
  region.className = "refund-notifications";
  region.setAttribute("aria-label", "星钻退回通知");
  region.setAttribute("aria-live", "polite");
  region.setAttribute("aria-relevant", "additions");
  document.body.append(region);
  const key = () => prefix + encodeURIComponent(userId);
  const valid = item => item && typeof item.id === "string" && item.id.length > 0
    && Number.isFinite(item.amount) && item.amount > 0;

  function load() {
    try {
      const saved = JSON.parse(localStorage.getItem(key()) || "[]");
      records = Array.isArray(saved) ? saved.filter(valid) : [];
    } catch { records = []; }
  }
  function save() {
    try { localStorage.setItem(key(), JSON.stringify(records)); }
    catch { /* Keep the notice visible if browser storage is unavailable. */ }
  }
  function render() {
    region.replaceChildren();
    if (!userId) return;
    records.filter(item => !item.dismissed).forEach(item => {
      const card = document.createElement("section");
      card.className = "refund-notice";
      card.innerHTML = `<span class="refund-notice-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none"><path d="m5 12 4.5 4.5L19 7" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></span><div class="refund-notice-content"><h2>星钻已退回</h2><p>自适应时长视频已按实际时长结算，差额 <strong></strong> 已退回账户。</p></div><button type="button" class="refund-notice-close" aria-label="关闭这条星钻退回通知" title="关闭通知"><svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg></button>`;
      card.querySelector("strong").textContent = `${item.amount.toLocaleString("zh-CN", { maximumFractionDigits: 8 })} 星钻`;
      card.querySelector("button").addEventListener("click", () => {
        const next = card.nextElementSibling || card.previousElementSibling;
        // Merge other tabs' changes before acknowledging this refund.
        load();
        const record = records.find(record => record.id === item.id);
        if (record) record.dismissed = true;
        save();
        next?.querySelector("button")?.focus();
        card.remove();
      });
      region.append(card);
    });
  }

  window.RefundNotifications = Object.freeze({
    // Use a stable authenticated account ID; set null on logout to hide notices.
    setUser(id) {
      userId = id == null ? null : String(id);
      records = [];
      if (userId) load();
      render();
    },
    receive(refund) {
      if (!userId || !valid(refund) || refund.status !== "refunded"
        || refund.durationMode !== "adaptive") return false;
      load();
      // A replayed settlement must not reopen a manually dismissed notice.
      if (records.some(item => item.id === refund.id)) return false;
      records.push({ id: refund.id, amount: refund.amount, dismissed: false });
      save();
      render();
      return true;
    },
  });
  window.addEventListener("storage", event => {
    if (userId && (event.key === key() || event.key === null)) { load(); render(); }
  });
  load();
  render();
  // Explicit preview only: never infer a refund from a generation click.
  if (new URLSearchParams(location.search).get("preview") === "refund") {
    window.RefundNotifications.receive({
      id: "preview-adaptive-refund-001", amount: 120,
      status: "refunded", durationMode: "adaptive",
    });
  }
})();
