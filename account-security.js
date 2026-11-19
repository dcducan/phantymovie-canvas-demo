// Local interaction preview: never sends SMS, validates real credentials, or stores passwords.
function openAccountSecurityDialog(kind) {
  const existing = document.getElementById("as-dialog");
  if (existing?.open) existing.close();
  existing?.remove();
  const dialog = document.createElement("dialog");
  dialog.id = "as-dialog";
  dialog.className = "as-dialog as-dialog-refined as-security-dialog au-compact-dialog";
  const titles = { account: "设置账号", phone: "更换登录手机号", password: "修改登录密码" };
  dialog.setAttribute("aria-label", titles[kind]);
  document.body.append(dialog);
  let step = 1;
  let method = "sms";
  let countdownEnd = 0;
  let timer;
  let newPhone = "";
  let accountValue = "";
  let accepted = false;
  let codeRequested = false;
  const nextAllowed = () => {
    const date = new Date(); date.setFullYear(date.getFullYear() + 1);
    return date.toLocaleDateString("zh-CN", { year: "numeric", month: "long", day: "numeric", timeZone: "Asia/Shanghai" }).replace(/年|月/g, match => ` ${match} `).replace(/日$/, " 日");
  };
  const lockDate = accountProfile.accountNextChange;
  const locked = kind === "account" && lockDate && Date.now() < lockDate;
  const passwordIcon = visible => AccountUI.icon(visible?'eye':'eyeClosed');
  const input = (id, label, placeholder, type = "text", extra = "", hint = "") => `<div class="as-form-field"><label for="${id}">${label}</label><div class="as-input-shell"><input class="au-field" id="${id}" name="${id}" type="${type}" placeholder="${placeholder}" autocomplete="off" ${hint ? `aria-describedby="${id}-hint"` : ""} ${extra} />${type === "password" ? `<button type="button" class="as-password-eye" data-show-password="${id}" aria-label="显示${label}" aria-pressed="false" aria-controls="${id}">${passwordIcon(false)}</button>` : ""}</div>${hint ? `<p class="as-input-hint" id="${id}-hint">${hint}</p>` : ""}</div>`;
  const code = () => `<div class="as-form-field"><label for="as-verify-code">短信验证码</label><div class="as-code-row au-code-field"><input class="au-field" id="as-verify-code" inputmode="numeric" maxlength="6" placeholder="请输入 6 位验证码" autocomplete="one-time-code" /><button type="button" class="as-code-button au-code-button" id="as-send-code">获取验证码</button></div></div>`;
  const methodTabs = () => `<div class="as-verify-tabs" role="tablist" aria-label="身份验证方式"><button type="button" role="tab" aria-selected="${method === "sms"}" data-verify-method="sms" class="${method === "sms" ? "is-active" : ""}">手机验证码</button><button type="button" role="tab" aria-selected="${method === "password"}" data-verify-method="password" class="${method === "password" ? "is-active" : ""}">登录密码</button></div>`;
  const verify = () => `${methodTabs()}${method === "sms" ? `<div class="as-current-phone"><span>当前登录手机号</span><strong>${accountEscape(accountProfile.phone)}</strong></div>${code()}` : input("as-current-password", "登录密码", "请输入登录密码", "password")}`;
  const steps = () => `<ol class="as-security-steps">${["验证身份", "绑定新手机", "完成"].map((label, index) => `<li class="${step === index + 1 ? "is-current" : step > index + 1 ? "is-complete" : ""}" ${step === index + 1 ? 'aria-current="step"' : ""}><b>${step > index + 1 ? "✓" : index + 1}</b><span>${label}</span></li>`).join("")}</ol>`;
  const notice = (message, warning = false) => `<div class="as-security-notice${warning ? " is-warning" : ""}"><span>${warning ? "!" : "ⓘ"}</span><p>${message}</p></div>`;
  function error(message, id) {
    dialog.querySelector("#as-security-error").textContent = message;
    if (id) { const el = dialog.querySelector(`#${id}`); el.setAttribute("aria-invalid", "true"); el.focus(); }
  }
  function persist(changes) {
    const previous = { ...accountProfile };
    Object.assign(accountProfile, changes);
    try { saveAccountProfile(); return true; }
    catch { Object.assign(accountProfile, previous); error("保存失败，请检查浏览器存储空间后重试"); return false; }
  }
  function verifyDemo() {
    if (method === "password") {
      if ((dialog.querySelector("#as-current-password")?.value || "").length < 6) { error("请输入至少 6 位登录密码", "as-current-password"); return false; }
    } else {
      if (!codeRequested) { error("请先获取验证码", "as-verify-code"); return false; }
      if (dialog.querySelector("#as-verify-code")?.value !== "123456") { error("验证码不正确，请重新输入", "as-verify-code"); return false; }
    }
    return true;
  }
  function updateCountdown() {
    const button = dialog.querySelector("#as-send-code");
    if (!button) return;
    const remaining = Math.max(0, Math.ceil((countdownEnd - Date.now()) / 1000));
    button.disabled = remaining > 0;
    button.textContent = remaining > 0 ? `${remaining}s 后重新获取` : codeRequested ? "重新获取" : "获取验证码";
  }
  function render() {
    let body = "";
    let footer = '<button type="button" class="as-secondary" data-security-close>取消</button>';
    if (kind === "phone") {
      body = steps();
      if (step === 1) {
        body += verify(); footer += '<button class="as-primary" type="submit">下一步 →</button>';
      } else if (step === 2) {
        body += `${input("as-new-phone", "新手机号", "请输入 11 位手机号", "tel", 'inputmode="numeric" maxlength="11"')}${code()}${notice("更换后仅登录手机号发生变化，团队、套餐、星钻、项目及成员账号均不受影响。", true)}`;
        footer = '<button type="button" class="as-secondary" id="as-previous-step">上一步</button><button class="as-primary" type="submit">确认更换</button>';
      } else {
        body += `<div class="as-security-success"><p>手机号更换成功，新的登录手机号为：<strong>${accountEscape(accountProfile.phone)}</strong></p></div>`;
        footer = '<button type="button" class="as-primary" data-security-close>完成</button>';
      }
    } else if (kind === "account") {
      body = `${input("as-new-account", "新账号", "设置一个便于记忆的账号", "text", 'maxlength="20"', '4–20 个字符，以小写字母开头，可包含小写字母、数字和短横线。')}${verify()}<label class="as-account-consent au-consent"><input type="checkbox" id="as-account-consent" ${accepted ? "checked" : ""} /><span class="au-consent-copy"><span>修改后登录账号不再是 <strong>${accountEscape(accountProfile.account)}</strong>，项目、星钻、团队及成员信息保持不变；账号修改后 1 年内无法再次更换，下次可改时间为 <strong>${nextAllowed()}</strong>，我已确认新账号并知悉该限制。</span></span></label>`;
      if (locked) body = `${notice(`账号一年内不可再次更换，下次可更换日期：${new Date(lockDate).toLocaleDateString("zh-CN", { timeZone: "Asia/Shanghai" })}。`)}<p class="as-dialog-description">当前账号：${accountEscape(accountProfile.account)}</p>`;
      if (!locked) footer += '<button class="as-primary" type="submit" id="as-confirm-account" disabled>确认设置</button>';
    } else {
      body = `${input("as-old-password", "原密码", "请输入原密码", "password")}${input("as-new-password", "新密码", "6 位以上", "password", 'maxlength="64"')}${input("as-confirm-password", "确认新密码", "再次输入新密码", "password", 'maxlength="64"')}`;
      footer += '<button class="as-primary" type="submit">保存密码</button>';
    }
    dialog.innerHTML = `<form id="as-security-form" novalidate><div class="as-dialog-heading"><h2>${accountSettingsDialogIcon(kind)}${titles[kind]}</h2><button type="button" data-security-close aria-label="关闭">×</button></div><div class="as-security-body">${body}</div><p id="as-security-error" class="as-field-error" role="alert"></p><footer>${footer}</footer></form>`;
    if (kind === "account" && !locked) dialog.querySelector("#as-new-account").value = accountValue;
    if (kind === "phone" && step === 2) dialog.querySelector("#as-new-phone").value = newPhone;
    updateCountdown();
    dialog.querySelectorAll("[data-security-close]").forEach(button => button.onclick = () => dialog.close());
    dialog.querySelectorAll("[data-verify-method]").forEach(button => button.onclick = () => {
      if (kind === "account") accountValue = dialog.querySelector("#as-new-account").value;
      method = button.dataset.verifyMethod; render();
    });
    dialog.querySelectorAll("[data-show-password]").forEach(button => button.onclick = () => {
      const field = dialog.querySelector(`#${button.dataset.showPassword}`);
      AccountUI.togglePassword(button,field);
    });
    dialog.querySelector("#as-send-code")?.addEventListener("click", () => {
      if (kind === "phone" && step === 2 && !/^1[3-9]\d{9}$/.test(dialog.querySelector("#as-new-phone").value)) { error("请输入正确的 11 位手机号", "as-new-phone"); return; }
      codeRequested = true; countdownEnd = Date.now() + 60000;
      updateCountdown(); dialog.querySelector("#as-security-error").textContent = "";

    });
    dialog.querySelector("#as-previous-step")?.addEventListener("click", () => { newPhone = dialog.querySelector("#as-new-phone").value; step = 1; method = "sms"; codeRequested = false; countdownEnd = 0; render(); });
    dialog.querySelector("#as-account-consent")?.addEventListener("change", event => { accepted = event.target.checked; dialog.querySelector("#as-confirm-account").disabled = !accepted; });
    dialog.querySelector("form").onsubmit = event => {
      event.preventDefault();
      if (kind === "phone") {
        if (step === 1 && verifyDemo()) { step = 2; codeRequested = false; countdownEnd = 0; render(); }
        else if (step === 2) {
          newPhone = dialog.querySelector("#as-new-phone").value.trim();
          if (!/^1[3-9]\d{9}$/.test(newPhone)) { error("请输入正确的 11 位手机号", "as-new-phone"); return; }
          if (newPhone === accountProfile.phone || `${newPhone.slice(0, 3)}****${newPhone.slice(-4)}` === accountProfile.phone) { error("新手机号不能与当前手机号相同", "as-new-phone"); return; }
          if (!codeRequested || dialog.querySelector("#as-verify-code").value !== "123456") { error("验证码不正确，请重新输入", "as-verify-code"); return; }
          if (persist({ phone: newPhone })) { newPhone = ""; step = 3; renderAccountSettings(); const phoneText = document.querySelector(".avatar-profile > div > span"); if (phoneText) phoneText.textContent = accountProfile.phone; render(); }
        }
      } else if (kind === "account" && !locked) {
        accountValue = dialog.querySelector("#as-new-account").value.trim();
        if (!/^[a-z][a-z0-9-]{3,19}$/.test(accountValue)) { error("请输入 4–20 位账号，以小写字母开头，仅含小写字母、数字或短横线", "as-new-account"); return; }
        if (accountValue === accountProfile.account) { error("新账号不能与当前账号相同", "as-new-account"); return; }
        if (!accepted) { error("请先阅读并勾选账号更换说明"); return; }
        if (!verifyDemo()) return;
        const next = new Date(); next.setFullYear(next.getFullYear() + 1);
        if (persist({ account: accountValue, accountNextChange: next.getTime() })) { dialog.close(); renderAccountSettings(); accountToast("账号设置成功"); }
      } else if (kind === "password") {
        const old = dialog.querySelector("#as-old-password").value;
        const value = dialog.querySelector("#as-new-password").value;
        const confirm = dialog.querySelector("#as-confirm-password").value;
        if (!old) { error("请输入原密码", "as-old-password"); return; }
        if (value.length < 6) { error("新密码至少需要 6 位", "as-new-password"); return; }
        if (old === value) { error("新密码不能与原密码相同", "as-new-password"); return; }
        if (value !== confirm) { error("两次输入的新密码不一致", "as-confirm-password"); return; }
        dialog.querySelectorAll('input[type="password"], input[data-password]').forEach(field => { field.value = ""; });
        dialog.close(); accountToast("密码修改成功");
      }
    };
    dialog.querySelectorAll("input").forEach(field => field.addEventListener("input", () => { field.removeAttribute("aria-invalid"); dialog.querySelector("#as-security-error").textContent = ""; }));
  }
  render(); dialog.showModal();
  timer = setInterval(updateCountdown, 1000);
  dialog.addEventListener("close", () => { clearInterval(timer); dialog.remove(); }, { once: true });
  dialog.addEventListener("click", event => { if (event.target === dialog) dialog.close(); });
}
