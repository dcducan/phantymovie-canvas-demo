const walletRecords = {
  expense: [
    { id: "EX202610220008", title: "视频生成", project: "峰顶全景", model: "Seedance 2.0", date: "2026-10-22 14:32:08", amount: -188, state: "已完成" },
    { id: "EX202610220007", title: "图片生成", project: "峰顶全景", model: "Phan Nano Image 3", date: "2026-10-22 14:18:36", amount: -20, state: "已完成" },
    { id: "EX202610210006", title: "视频生成", project: "角色定妆", model: "Seedance 2.0", date: "2026-10-21 16:45:12", amount: -188, state: "已退回" },
    { id: "EX202610210005", title: "关键帧生图", project: "角色定妆", model: "Phan Nano Image 3", date: "2026-10-21 11:20:40", amount: -40, state: "已完成" },
    { id: "EX202610200004", title: "剧本拆解", project: "雨夜追踪", model: "Gemini 3.1 Pro", date: "2026-10-20 10:12:32", amount: -12, state: "已完成" },
    { id: "EX202610190003", title: "视频生成", project: "雨夜追踪", model: "Seedance 2.0", date: "2026-10-19 18:05:20", amount: -188, state: "已完成" },
    { id: "EX202610180002", title: "图片生成", project: "场景探索", model: "Phan Nano Image 3", date: "2026-10-18 09:30:18", amount: -20, state: "已完成" },
    { id: "EX202609270001", title: "镜头生成", project: "场景探索", model: "Gemini 3.1 Pro", date: "2026-09-27 10:08:52", amount: -12, state: "已完成" },
    { id: "EX202610220009", title: "图片生成", project: "峰顶全景", model: "Phan Nano Image 3", date: "2026-10-22 15:00:00", amount: 0, state: "处理中" },
  ],
  // Demonstration orders for credits, membership and enterprise discount.
  recharge: [
    { id: "RC202611170002", kind: "credits", title: "星钻充值", content: "2,000 星钻", price: 100, credits: 2000, date: "2026-11-17 14:32:08", paidAt: "2026-11-17 14:32:25", state: "已支付" },
    { id: "RC202611160001", kind: "membership", title: "会员充值", content: "个人标准版", price: 99, membership: "个人标准版", validity: "2026-11-16 至 2026-12-15", date: "2026-11-16 10:18:36", paidAt: "2026-11-16 10:18:52", state: "已支付" },
    { id: "RC202611150003", kind: "enterprise", title: "企业级折扣充值", content: "2,000 星钻", price: 100, credits: 2000, date: "2026-11-15 09:30:00", paidAt: "", state: "待支付" },
  ],
  grant: [
    { id: "GR202610210003", title: "会员开通赠送", note: "个人标准版会员开通奖励", date: "2026-10-21 09:00:00", amount: 1000, state: "已到账" },
    { id: "GR202610150002", title: "活动奖励", note: "创作活动参与奖励", date: "2026-10-15 10:00:00", amount: 1000, state: "已到账" },
    { id: "GR202609270001", title: "新用户注册赠送", note: "首次注册奖励", date: "2026-09-27 09:00:00", amount: 500, state: "已到账" },
    { id: "GR202609260004", title: "活动奖励", note: "活动赠送未到账", date: "2026-09-26 14:10:00", amount: 0, quantity: 1000, state: "赠送失败" },
  ],
};
let walletTab = "expense";
let walletSearch = "";
let walletPeriod = "all";
let walletStatus = "all";
let walletPage = 1;
let walletBalanceVisible = true;
const walletIcons = {
  diamond: '<img class="wl-credit-icon" src="./assets/icons/credit.svg" alt="" />',
  eye: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.3"><path d="M2 10s3-5 8-5 8 5 8 5-3 5-8 5-8-5-8-5Z"/><circle cx="10" cy="10" r="2"/></svg>',
  search: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.4"><circle cx="8.5" cy="8.5" r="5.5"/><path d="m13 13 4 4"/></svg>',
};
function renderAccountWallet() {
  const root = document.getElementById("wallet-view");
  if (!root) return;
  const transactions=state.currentView==="transactions";
  root.classList.toggle("is-transactions",transactions);
  const assigned = teamState.members.reduce((sum, member) => sum + member.balance, 0);
  const summary = { total: teamState.available + assigned, available: teamState.available };
  closeWalletFilter(false);
  root.innerHTML = `<header class="wl-heading"><h1>${transactions?"交易记录":"账户管理"}</h1>${transactions?'<p>查看充值订单、星钻消费与赠送记录</p>':''}</header>
    <div class="wl-overview">${AccountUI.walletSummary(accountProfile, summary, walletBalanceVisible)}</div>
    <section class="wl-history"><div class="wl-tabs" role="tablist" aria-label="账户记录">${[["expense", "星钻消费记录"], ["recharge", "充值记录"], ["grant", "星钻赠送记录"]].map(([key, name]) => `<button role="tab" data-wallet-tab="${key}" class="${walletTab === key ? "is-active" : ""}" aria-selected="${walletTab === key}">${name}</button>`).join("")}</div><div class="wl-toolbar"><div class="wl-filters">${['period','status'].map(kind=>`<button type="button" id="wl-${kind}" class="as-model-trigger wl-filter-trigger" data-wallet-filter="${kind}" aria-label="${kind==='period'?'时间范围':'记录状态'}" aria-haspopup="listbox" aria-expanded="false"><span class="wl-filter-label">${accountEscape(walletFilterOptions(kind).find(([value])=>value===(kind==='period'?walletPeriod:walletStatus))?.[1]||'全部')}</span><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 6h4m4 0h6M3 14h8m4 0h2"/><circle cx="9" cy="6" r="2"/><circle cx="13" cy="14" r="2"/></svg></button>`).join('')}</div><label class="wl-search">${walletIcons.search}<input id="wl-search" type="search" placeholder="${walletTab === "recharge" ? "搜索订单号" : walletTab==='expense'?'搜索模型、项目':'搜索发放原因、备注'}" aria-label="搜索记录" value="${accountEscape(walletSearch)}" /></label></div>${walletTab === "grant" ? '<p class="wl-grant-note">系统赠送星钻记录</p>' : ""}<div class="wl-table-wrap" id="wl-records"></div><footer class="wl-pagination"><span id="wl-total"></span><div><button data-wallet-action="previous" aria-label="上一页">上一页</button><span id="wl-page"></span><button data-wallet-action="next" aria-label="下一页">下一页</button></div></footer></section>`;
  renderWalletRecords();
}
function filteredWalletRecords() {
  const cutoff = walletPeriod === "all" ? "" : new Date(Date.now() - Number(walletPeriod) * 86400000).toISOString().slice(0, 10);
  return walletRecords[walletTab].filter(item => (!cutoff || item.date.slice(0, 10) >= cutoff) && (walletStatus === "all" || item.state === walletStatus) && `${item.model || ""} ${item.title} ${item.project || ""} ${item.note || ""} ${item.content || ""} ${item.id}`.toLowerCase().includes(walletSearch.toLowerCase()));
}
function walletStatusClass(status) {
  return ({'已完成':'is-success','已支付':'is-success','已到账':'is-success','已退回':'is-returned','处理中':'is-pending','待支付':'is-pending','赠送失败':'is-failed'})[status] || '';
}
function renderWalletRecords() {
  const filtered = filteredWalletRecords();
  const pages = Math.max(1, Math.ceil(filtered.length / 5));
  walletPage = Math.min(walletPage, pages);
  const rows = filtered.slice((walletPage - 1) * 5, walletPage * 5);
  const recharge = walletTab === "recharge";
  const headers = recharge ? ["订单号", "金额（元）", "充值内容", "状态", "创建 / 支付时间"] : [walletTab === "expense" ? "模型 / 项目" : "发放原因 / 备注", "日期", "状态", "星钻数量"];
  const markup = rows.map(item => recharge
    ? `<tr><td><button class="wl-record-name wl-order-id" data-wallet-record="${item.id}">${accountEscape(item.id)}</button></td><td class="wl-money">${item.price.toFixed(2)}</td><td><strong class="wl-recharge-content">${accountEscape(item.title)}</strong><small>${accountEscape(item.content)}${item.validity?`　${accountEscape(item.validity)}`:''}</small></td><td><span class="wl-status ${walletStatusClass(item.state)}">${accountEscape(item.state)}</span></td><td class="wl-order-dates"><span><em>创建</em>${accountEscape(item.date)}</span><small><em>支付</em>${accountEscape(item.paidAt || '—')}</small></td></tr>`
    : `<tr><td><button class="wl-record-name" data-wallet-record="${item.id}">${accountEscape(walletTab === "expense" ? item.model || item.title : item.title)}</button><small>${accountEscape(walletTab === "expense" ? item.project : item.note || '—')}</small></td><td class="wl-date">${item.date.slice(0, 10)}<small>${item.date.slice(11)}</small></td><td><span class="wl-status ${walletStatusClass(item.state)}">${accountEscape(item.state)}</span></td><td class="wl-amount ${item.amount > 0 ? "is-positive" : ""}">${item.state === "赠送失败" ? "" : item.amount > 0 ? "+" : "−"}${Math.abs(item.quantity ?? item.amount).toLocaleString()}</td></tr>`).join('');
  document.getElementById("wl-records").innerHTML = `<table class="wl-record-table ${recharge ? "wl-recharge-table" : "wl-standard-table"}"><colgroup>${(recharge?[24,14,26,14,22]:[32,25,20,23]).map(width=>`<col style="width:${width}%">`).join("")}</colgroup><thead><tr>${headers.map(h => `<th>${h}</th>`).join("")}</tr></thead><tbody>${markup}</tbody></table>${!rows.length ? `<div class="wl-empty"><span>—</span><p>${walletSearch || walletPeriod !== "all" || walletStatus !== "all" ? "没有符合条件的记录" : walletTab === "recharge" ? "暂无充值记录" : "暂无记录"}</p>${walletSearch || walletPeriod !== "all" || walletStatus !== "all" ? '<button data-wallet-action="clear">清除筛选</button>' : ""}</div>` : ""}`;
  document.getElementById("wl-total").textContent = `共 ${filtered.length} 条记录`;
  document.getElementById("wl-page").textContent = `${walletPage} / ${pages}`;
  document.querySelector('[data-wallet-action="previous"]').disabled = walletPage <= 1;
  document.querySelector('[data-wallet-action="next"]').disabled = walletPage >= pages;
}
function openWalletRecord(id) {
  const item = walletRecords[walletTab].find(record => record.id === id);
  if (!item) return;
  const recharge = walletTab === 'recharge';
  const amount = recharge ? `¥${item.price.toFixed(2)}` : `${item.state === "赠送失败" ? "" : item.amount > 0 ? "+" : "−"}${Math.abs(item.quantity ?? item.amount).toLocaleString()}<small>星钻</small>`;
  const fields = recharge ? [["充值类型",item.title],["充值内容",item.content],...(item.validity?[["有效期",item.validity]]:[]),["创建时间",item.date],["支付时间",item.paidAt || '—'],["订单号",item.id]] : walletTab === 'grant' ? [["发放原因",item.title],["备注",item.note || '—'],["日期",item.date],["记录编号",item.id]] : [["功能",item.title],...(item.model?[["模型",item.model]]:[]),["项目",item.project],["日期",item.date],["记录编号",item.id]];
  const dialog = accountSurfaceDialog('wl-detail',recharge?'充值详情':'记录详情',`<div class="wl-record-summary"><div class="wl-record-amount">${amount}</div><span class="wl-status ${walletStatusClass(item.state)}">${accountEscape(item.state)}</span></div><dl class="ac-detail-list">${fields.map(([label,value]) => `<div><dt>${label}</dt><dd>${accountEscape(value)}</dd></div>`).join("")}</dl>`, `<button class="au-button is-secondary" id="wl-copy-record">${recharge?'复制订单号':'复制记录编号'}</button><button class="au-button" data-center-close>关闭</button>`, 'wl-record-dialog');
  dialog.querySelector("#wl-copy-record").onclick = async () => { try { await navigator.clipboard.writeText(item.id); accountToast(recharge ? "订单号已复制" : "记录编号已复制"); } catch { accountToast("复制失败，请手动复制"); } };
}
function openWalletShop() {
  document.getElementById("wl-shop")?.remove();
  const dialog = document.createElement("dialog"); dialog.id="wl-shop";dialog.className="as-dialog as-dialog-refined";dialog.setAttribute("aria-label","会员超市");
  dialog.innerHTML=`<div class="as-dialog-heading"><h2>会员超市</h2><button data-close-wallet aria-label="关闭">×</button></div><div class="wl-shop-balance"><span>当前星钻</span><strong>${walletBalanceVisible?"2,000":"••••"}</strong></div><footer><button class="as-secondary" data-close-wallet>返回</button><button class="as-primary" id="wl-shop-contact">联系客服充值</button></footer>`;
  document.body.append(dialog);dialog.showModal();
  dialog.querySelectorAll('[data-close-wallet]').forEach(button=>button.onclick=()=>dialog.close());
  dialog.querySelector('#wl-shop-contact').onclick=()=>{dialog.close();document.getElementById('contact-support-trigger')?.click();};
  dialog.addEventListener('close',()=>dialog.remove(),{once:true});
  dialog.addEventListener('click',event=>{if(event.target===dialog)dialog.close();});
}
document.addEventListener("click",event=>{
  const entry=event.target.closest('#account-management-trigger,[data-wallet-entry]');
  if(entry?.dataset.walletEntry === "expense"){state.avatarOpen=false;syncHeader();openConsumptionDetails();return;}
  if(entry){walletTab=entry.dataset.walletEntry||"expense";walletPage=1;walletSearch="";walletStatus="all";walletPeriod="all";state.avatarOpen=false;state.currentView=entry.dataset.walletEntry==="recharge"?"transactions":"account-management";renderGrid();return;}
  const filter=event.target.closest('[data-wallet-filter]');
  if(filter){openWalletFilter(filter);return;}
  const tab=event.target.closest('[data-wallet-tab]');
  if(tab){walletTab=tab.dataset.walletTab;walletPage=1;walletSearch="";walletStatus="all";renderAccountWallet();return;}
  const record=event.target.closest('[data-wallet-record]');if(record){openWalletRecord(record.dataset.walletRecord);return;}
  const action=event.target.closest('[data-wallet-action]')?.dataset.walletAction;
  if(action==="visibility"){walletBalanceVisible=!walletBalanceVisible;renderAccountWallet();}
  if(action==="recharge")openWalletShop();
  if(action==="previous"){walletPage=Math.max(1,walletPage-1);renderWalletRecords();}
  if(action==="next"){walletPage++;renderWalletRecords();}
  if(action==="clear"){walletSearch="";walletStatus="all";walletPeriod="all";walletPage=1;renderAccountWallet();}
});
document.addEventListener('input',event=>{if(event.target.id==='wl-search'){walletSearch=event.target.value.trim();walletPage=1;renderWalletRecords();}});

let walletFilterPopup = null;
function walletFilterOptions(kind) {
  if(kind==='period')return [['all','全部时间'],['7','最近 7 天'],['30','最近 30 天']];
  return [['all','全部状态'],...(walletTab==='expense'?['已完成','已退回','处理中']:walletTab==='recharge'?['待支付','已支付']:['已到账','赠送失败']).map(label=>[label,label])];
}
function closeWalletFilter(restoreFocus=true) {walletFilterPopup?.close(restoreFocus);}
function openWalletFilter(trigger, configuration=null) {
  if(walletFilterPopup?.trigger===trigger){closeWalletFilter();return;}
  closeWalletFilter(false);
  const kind=trigger.dataset.walletFilter;
  const value=configuration?configuration.value:kind==='period'?walletPeriod:walletStatus;
  const options=configuration?configuration.options:walletFilterOptions(kind);
  walletFilterPopup=AccountUI.select({trigger,id:configuration?.id||'wallet-filter-menu',value,options:options.map(([value,label])=>({value,label})),
    onSelect:next=>{trigger.querySelector('.wl-filter-label').textContent=options.find(([key])=>key===next)[1];trigger.focus({preventScroll:true});if(configuration){configuration.onSelect(next);return;}if(kind==='period')walletPeriod=next;else walletStatus=next;walletPage=1;renderWalletRecords();},
    onClose:()=>{walletFilterPopup=null;}
  });
}

function accountFilterButton(id, label, value, options, attributes='') {
  const current=options.find(([key])=>key===value)?.[1] || label;
  return `<button type="button" id="${accountEscape(id)}" class="as-model-trigger wl-filter-trigger ac-filter-trigger" aria-label="${accountEscape(label)}" aria-haspopup="listbox" aria-expanded="false" ${attributes}><span class="wl-filter-label">${accountEscape(current)}</span><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 6h4m4 0h6M3 14h8m4 0h2"/><circle cx="9" cy="6" r="2"/><circle cx="13" cy="14" r="2"/></svg></button>`;
}
