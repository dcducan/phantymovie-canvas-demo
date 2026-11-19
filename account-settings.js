/* Account settings for the local product preview. No credentials are persisted. */
const accountIsSub = sessionStorage.getItem("phanty-account-view") === "sub";
const ACCOUNT_SETTINGS_KEY = accountIsSub ? "phanty-sub-account-settings-v1" : "phanty-account-settings-v1";
const accountTaskGroups = [
  { name: "剧本与素材", tasks: [["script", "剧本拆解", "LLM"], ["shots", "镜头生成", "LLM"], ["summary", "项目梗概", "LLM"], ["complete", "素材补全", "LLM"], ["merge", "融合素材", "LLM"], ["draft", "AI 草图", "图像"], ["assets", "自动素材挂载", "LLM"]] },
  { name: "分镜与视频", tasks: [["keyprompt", "关键帧提示词", "LLM"], ["keyimage", "关键帧生图", "图像"], ["frameprompt", "首尾帧提示词", "LLM"], ["frameimage", "首尾帧生图", "图像"], ["videoprompt", "视频提示词", "LLM"], ["canvasvideo", "画布视频生成", "视频"]] },
  { name: "快速成片", tasks: [["quicktext", "快速成片 · 文本", "CHAT"], ["quickimage", "快速成片 · 生图", "图像"], ["quickvideo", "快速成片 · 视频", "视频"]] },
];
const accountModelOptions = { LLM: ["Gemini 3.1 Pro", "Gemini 3.1 Flash Lite", "Doubao 2.0 Pro", "Kimi 3"], CHAT: ["GPT-5.4", "Gemini 3.1 Pro"], 图像: ["Phan Nano Image 3", "Phan Image 2", "Seedream 4.0"], 视频: ["Seedance 2.0", "Kling 2.1", "Runway Gen-4"] };
const accountDefaults = { nickname: "Sunny", account: "sunny_0000", phone: "13800000000", membership: "个人标准版", membershipExpiresAt: "2026-12-15", credits: 2000, enterpriseDiscount: true, team: "Sunny 的创作团队", prefix: "", avatar: "./assets/images/avatar-sunny.jpg", watermark: true, preferences: {} };
let accountProfile;
try { accountProfile = { ...accountDefaults, ...(accountIsSub ? { account: "phanthymovie-003@phantymovie.com", team: "testdc-enterprise 的团队" } : {}), ...JSON.parse(localStorage.getItem(ACCOUNT_SETTINGS_KEY) || "{}") }; } catch { accountProfile = { ...accountDefaults, ...(accountIsSub ? { account: "phanthymovie-003@phantymovie.com", team: "testdc-enterprise 的团队" } : {}) }; }
// Migrate only the known mock phone; actual masked values cannot be reconstructed.
if (accountProfile.phone === "138****0000") accountProfile.phone = accountDefaults.phone;
let accountPrefsDraft = { ...accountProfile.preferences };
let accountCategory = "全部";
let accountSearch = "";
let accountToastTimer;
const accountEscape = value => String(value ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const accountDirty = () => JSON.stringify(accountPrefsDraft) !== JSON.stringify(accountProfile.preferences);
function saveAccountProfile() {
  localStorage.setItem(ACCOUNT_SETTINGS_KEY, JSON.stringify(accountProfile));
  document.querySelectorAll(".avatar-button img, .avatar-profile img").forEach(img => { img.src = accountProfile.avatar; });
  const tier = document.querySelector(".avatar-stat-card strong");
  if (tier) tier.textContent = accountProfile.membership;
  syncEnterpriseDiscountBadge();
  const name = document.querySelector(".avatar-profile strong");
  if (name) name.textContent = accountProfile.nickname;
  if (accountIsSub) { const identity = document.querySelector('.avatar-profile > div > span'); if (identity) identity.textContent = accountProfile.account; }
}
function accountToast(message) {
  let toast = document.getElementById("account-toast");
  if (!toast) { toast = document.createElement("div"); toast.id = "account-toast"; toast.setAttribute("role", "status"); document.body.append(toast); }
  toast.textContent = message;
  toast.classList.add("is-visible");
  clearTimeout(accountToastTimer);
  accountToastTimer = setTimeout(() => toast.classList.remove("is-visible"), 3000);
}
function renderAccountPreferenceRows() {
  const root = document.getElementById("account-preference-rows");
  if (!root) return;
  closeAccountModelPicker(false);
  root.innerHTML = accountTaskGroups.filter(group => accountCategory === "全部" || group.name === accountCategory).map(group => {
    const tasks = group.tasks.filter(([, label]) => label.includes(accountSearch));
    return tasks.length ? `<div class="as-pref-group"><h3>${group.name}</h3>${tasks.map(([key, label, type]) => `<div class="as-pref-row"><span class="as-type as-type-${type === "图像" ? "image" : type === "视频" ? "video" : "text"}">${type}</span><span class="as-task-label">${label}</span><button type="button" class="as-model-trigger" data-account-model-picker="${key}" data-model-type="${type}" aria-label="${label}默认模型" aria-haspopup="listbox" aria-expanded="false"><span>${accountEscape(accountModelLabel(accountPrefsDraft[key], type))}</span><svg viewBox="0 0 20 20" aria-hidden="true"><path d="m6 8 4 4 4-4" /></svg></button></div>`).join("")}</div>` : "";
  }).join("") || '<div class="as-empty">没有找到相关任务，试试其他关键词。</div>';
  syncAccountSaveBar();
}
function syncAccountSaveBar() {
  const dirty = accountDirty();
  const save = document.getElementById("as-save-preferences");
  if (save) save.disabled = !dirty;
  const cancel = document.getElementById("as-discard-preferences");
  if (cancel) cancel.disabled = !dirty;
  const status = document.getElementById("as-save-status");
  if (status) status.textContent = dirty ? "有未保存的更改" : "所有更改已保存";
}
function renderAccountSettings() {
  const root = document.getElementById("account-settings-view");
  if (!root) return;
  root.innerHTML = `<header class="as-page-heading"><div><h1>账号设置</h1></div></header>
  <div class="as-layout"><aside class="as-profile-column">
    ${AccountUI.profile(accountProfile)}
    <section class="as-card"><div class="as-card-heading"><h2>账号与安全</h2></div><div class="as-detail-row"><span>账号</span><div><strong>${accountEscape(accountProfile.account)}</strong></div><button data-account-action="copy">复制</button><button data-account-edit="account">修改</button></div>${accountIsSub ? `<div class="as-detail-row"><span>所属团队</span><strong>${accountEscape(accountProfile.team)}</strong></div>` : `<div class="as-detail-row"><span>手机号</span><strong>${accountEscape(accountProfile.phone)}</strong><button data-account-action="phone">换绑</button></div>`}<div class="as-detail-row"><span>登录密码</span><strong>已设置</strong><button data-account-action="password">修改</button></div></section>

  </aside><section class="as-card as-preferences"><div class="as-card-heading"><div><h2>创作偏好</h2><p>为每类创作任务选择默认模型，未设置则跟随系统全局默认</p></div></div><div class="as-pref-controls"><div class="as-tabs" role="tablist" aria-label="创作任务分类">${["全部", ...accountTaskGroups.map(g => g.name)].map(name => `<button role="tab" aria-selected="${accountCategory === name}" class="${accountCategory === name ? "is-active" : ""}" data-account-category="${name}">${name}</button>`).join("")}</div><input id="as-search" type="search" placeholder="搜索任务" aria-label="搜索创作任务" value="${accountEscape(accountSearch)}" /></div><div class="as-pref-table-head"><span>创作任务</span><span>默认模型</span></div><div id="account-preference-rows"></div><footer class="as-save-bar"><span id="as-save-status" role="status"></span><div><button class="as-reset" data-account-action="reset">恢复默认</button><button class="as-secondary" id="as-discard-preferences" data-account-action="discard">取消更改</button><button class="as-primary" id="as-save-preferences" data-account-action="save">保存偏好</button></div></footer></section></div><input type="file" accept="image/png,image/jpeg,image/webp" id="as-avatar-upload" hidden />`;
  renderAccountPreferenceRows();
}
function accountSettingsDialogIcon(kind) {
  return AccountUI.icon(kind,'au-dialog-title-icon');
}
function openAccountDialog(field) {
  if (["account", "phone", "password"].includes(field)) { openAccountSecurityDialog(field); return; }
  document.getElementById("as-dialog")?.remove();
  const titles = { nickname: "修改昵称", account: "修改账号", team: "修改团队名称", prefix: "修改成员账号前缀", phone: "换绑手机号", password: "修改登录密码", teamInfo: "团队详情" };
  const dialog = document.createElement("dialog"); dialog.id = "as-dialog"; dialog.className = "as-dialog as-dialog-refined au-compact-dialog"; dialog.setAttribute("aria-label", titles[field]);
  dialog.innerHTML = `<form id="as-edit-form"><div class="as-dialog-heading"><h2>${accountSettingsDialogIcon(field)}${titles[field]}</h2><button type="button" data-as-close aria-label="关闭">×</button></div>${field === "teamInfo" ? `<p class="as-dialog-description">${accountEscape(accountProfile.team)}</p><div class="as-detail-row"><span>团队所有者</span><strong>${accountEscape(accountProfile.nickname)}</strong></div><div class="as-detail-row"><span>成员席位</span><strong>已使用 1 / 10</strong></div>` : `<label class="as-dialog-label" for="as-edit-value">${titles[field].replace(/修改|设置/, "")}</label><input class="au-field" id="as-edit-value" name="value" autocomplete="off" required maxlength="${field === "account" ? 24 : 30}" value="${accountEscape(accountProfile[field])}" /><p class="as-dialog-description">${field === "account" ? "支持 4–24 位字母、数字和下划线。" : "最多 30 个字符"}</p><p class="as-field-error" id="as-field-error" role="alert"></p>`}<footer><button type="button" class="as-secondary" data-as-close>${field === "teamInfo" ? "我知道了" : "取消"}</button>${field !== "teamInfo" ? '<button class="as-primary" type="submit">保存修改</button>' : ""}</footer></form>`;
  document.body.append(dialog); dialog.showModal();
  const fieldInput = dialog.querySelector("input");
  if (fieldInput) {
    fieldInput.autofocus = true;
    const helper = dialog.querySelector(".as-dialog-description");
    if (field === "prefix") {
      fieldInput.maxLength = 20; fieldInput.placeholder = "例如 galaxy、huanmu-studio";
      helper.textContent = "4–20 位，以小写字母开头，可使用小写字母、数字和短横线。";
      helper.id = "prefix-format-hint"; fieldInput.setAttribute("aria-describedby", "prefix-format-hint");
      dialog.querySelector('label[for="as-edit-value"]').textContent = "成员账号前缀";
      const info = document.createElement("div"); info.className = "as-prefix-info";
      info.innerHTML = `<div class="as-prefix-example"><span>下一个新成员账号示例</span><strong id="prefix-next-account"></strong></div><div class="as-prefix-notice"><p class="au-hint">已有 ${teamState.members.length} 个成员的登录账号保持不变，前缀仅对之后新建的成员生效。</p><p class="au-warning as-prefix-cooldown">如处于冷却期，将显示下次可修改日期。</p></div>`;
      helper.insertAdjacentElement("afterend", info);
      const updateExample = () => {const value=fieldInput.value.trim();fieldInput.removeAttribute("aria-invalid");dialog.querySelector("#as-field-error").textContent="";dialog.querySelector("#prefix-next-account").textContent = !value || /^[a-z][a-z0-9-]{3,19}$/.test(value) ? teamNextMemberAccount(value || accountProfile.prefix || 'phanthymovie') : "输入有效前缀后显示示例";};
      fieldInput.addEventListener("input",updateExample);updateExample();
      const cooldown = accountProfile.prefixNextChange ? new Date(accountProfile.prefixNextChange) : null;
      if (cooldown && !Number.isNaN(cooldown.getTime()) && cooldown.getTime() > Date.now()) {
        const notice=info.querySelector(".as-prefix-cooldown");notice.textContent=`前缀修改冷却中，下次可修改日期：${cooldown.toLocaleDateString("zh-CN", {timeZone:"Asia/Shanghai"})}`;
        fieldInput.disabled=true;dialog.querySelector('button[type="submit"]').disabled=true;
      }
      dialog.querySelector('button[type="submit"]').textContent="确认设置";
    }
    if (field === "team") fieldInput.placeholder = "请输入团队名称";
    if (field !== "prefix") helper.remove();
    fieldInput.focus();
  }
  dialog.querySelectorAll("[data-as-close]").forEach(button => button.onclick = () => dialog.close());
  dialog.addEventListener("click", event => { if (event.target === dialog) dialog.close(); });
  dialog.querySelector("form").onsubmit = event => {
    event.preventDefault();
    if (field === "prefix" && dialog.querySelector("input").disabled) return;
    const value = dialog.querySelector("input").value.trim();
    if (!value || (field === "prefix" && !/^[a-z][a-z0-9-]{3,19}$/.test(value))) { dialog.querySelector(".as-field-error").textContent = field === "prefix" ? "请输入 4–20 位前缀，以小写字母开头，仅含小写字母、数字或短横线" : "内容不能为空，请输入后保存"; return; }
    const previous = accountProfile[field]; accountProfile[field] = value;
    try { saveAccountProfile(); } catch { accountProfile[field] = previous; accountToast("保存失败，请检查浏览器存储空间"); return; }
    dialog.close(); if (state.currentView === "team-management") renderTeamManagement(); else renderAccountSettings(); accountToast("修改已保存");
  };
}
document.addEventListener("click", async event => {
  if (event.target.closest("#account-settings-trigger")) { state.avatarOpen = false; state.currentView = "account-settings"; renderGrid(); return; }
  const modelTrigger = event.target.closest("[data-account-model-picker]"); if (modelTrigger) { openAccountModelPicker(modelTrigger); return; }
  const edit = event.target.closest("[data-account-edit]"); if (edit) { openAccountDialog(edit.dataset.accountEdit); return; }
  const category = event.target.closest("[data-account-category]"); if (category) { accountCategory = category.dataset.accountCategory; renderAccountSettings(); return; }
  const action = event.target.closest("[data-account-action]")?.dataset.accountAction;
  if (!action) return;
  if (action === "avatar") document.getElementById("as-avatar-upload").click();
  if (action === "copy") { try { await navigator.clipboard.writeText(accountProfile.account); accountToast("账号已复制"); } catch { accountToast("复制失败，请手动复制账号"); } }
  if (action === "phone" || action === "password") openAccountDialog(action);
  if (action === "team") enterTeamManagement();
  if (action === "watermark") openWatermarkSettings();
  if (action === "reset") { accountPrefsDraft = {}; renderAccountPreferenceRows(); accountToast("已恢复为跟随全局，保存后生效"); }
  if (action === "discard") { accountPrefsDraft = { ...accountProfile.preferences }; renderAccountPreferenceRows(); accountToast("已取消本次更改"); }
  if (action === "save") { const previous = accountProfile.preferences; accountProfile.preferences = { ...accountPrefsDraft }; try { saveAccountProfile(); syncAccountSaveBar(); accountToast("创作偏好已保存"); } catch { accountProfile.preferences = previous; accountToast("保存失败，请检查浏览器存储空间"); } }
});
document.addEventListener("input", event => { if (event.target.id === "as-search") { accountSearch = event.target.value.trim(); renderAccountPreferenceRows(); } });
document.addEventListener("change", event => {
  const key = event.target.dataset.accountPref;
  if (key) { if (event.target.value) accountPrefsDraft[key] = event.target.value; else delete accountPrefsDraft[key]; syncAccountSaveBar(); }
  if (event.target.id === "as-avatar-upload") {
    const file = event.target.files[0]; if (!file) return;
    if (!/^image\/(png|jpeg|webp)$/.test(file.type) || file.size > 2 * 1024 * 1024) { accountToast("请选择 2MB 以内的 PNG、JPG 或 WebP 图片"); return; }
    const reader = new FileReader(); reader.onload = () => { const old = accountProfile.avatar; accountProfile.avatar = reader.result; try { saveAccountProfile(); renderAccountSettings(); accountToast("头像已更新"); } catch { accountProfile.avatar = old; accountToast("图片保存失败，请选择更小的图片"); } }; reader.readAsDataURL(file);
  }
});

// Model names/descriptions are UI catalog labels for this local preview.
const accountGlobalModels = {LLM:'GPT-5.4',CHAT:'GPT-5.4',图像:'Phan Nano Image 3',视频:'Seedance 2.0'};
const accountModelCatalog = {
  'GPT-5.4': {name:'GPT-5.4',description:'文本生成，支持对话与内容创作'},
  'Gemini 3.1 Pro': {name:'Phan Gemini 3.1 Pro',description:'文本生成，适用于剧本拆解与镜头规划'},
  'Gemini 3.1 Flash Lite': {name:'Phan Gemini 3.1 Flash Lite',description:'文本生成，支持对话与内容创作'},
  'Doubao 2.0 Pro': {name:'Doubao 2.0 Pro',description:'文本生成，适用于中文创作与提示词编写'},
  'Kimi 3': {name:'Kimi 3',description:'文本生成，适用于剧本阅读与内容整理'},
  'Phan Nano Image 3': {name:'Phan Nano Image 3',description:'图像生成，用于角色、场景与关键帧创作'},
  'Phan Image 2': {name:'Phan Image 2',description:'图像生成，用于画面构思与素材创作'},
  'Seedream 4.0': {name:'Seedream 4.0',description:'图像生成，用于风格探索与视觉内容创作'},
  'Seedance 2.0': {name:'Seedance 2.0',description:'视频生成，用于关键帧成片与镜头创作'},
  'Kling 2.1': {name:'Kling 2.1',description:'视频生成，用于动作、场景与镜头动态创作'},
  'Runway Gen-4': {name:'Runway Gen-4',description:'视频生成，用于画面动态与视频片段创作'}
};
let accountModelPicker = null;
function accountModelLabel(value,type) {
  return value ? (accountModelCatalog[value]?.name || value) : `跟随全局（${accountGlobalModels[type]}）`;
}
function closeAccountModelPicker(restoreFocus=true) { accountModelPicker?.close(restoreFocus); }
function openAccountModelPicker(trigger) {
  if(accountModelPicker?.trigger===trigger){closeAccountModelPicker();return;}
  closeAccountModelPicker(false);
  const key=trigger.dataset.accountModelPicker,type=trigger.dataset.modelType;
  accountModelPicker=AccountUI.select({trigger,id:'account-model-picker',mode:'model',value:accountPrefsDraft[key]||'',
    options:['',...accountModelOptions[type]].map(model=>({value:model,label:model?(accountModelCatalog[model]?.name||model):accountModelLabel('',type),description:model?(accountModelCatalog[model]?.description||'用于当前创作任务的模型'):'沿用全局配置的模型',alwaysDescribe:!model})),
    onSelect:value=>{if(value)accountPrefsDraft[key]=value;else delete accountPrefsDraft[key];renderAccountPreferenceRows();document.querySelector(`[data-account-model-picker="${key}"]`)?.focus({preventScroll:true});},
    onClose:()=>{accountModelPicker=null;}
  });
}
const accountMenuTier = document.querySelector(".avatar-stat-card strong");
if (accountMenuTier) accountMenuTier.textContent = accountProfile.membership;

function syncEnterpriseDiscountBadge() {
  const badge = document.getElementById("avatar-enterprise-badge");
  if (badge) badge.hidden = accountProfile.enterpriseDiscount !== true;
}
syncEnterpriseDiscountBadge();
