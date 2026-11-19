/* Avatar entries reuse the account UI primitives and existing profile state. */
(() => {
  const panel = document.getElementById('avatar-panel');
  if (panel) {
    const switcher = panel.querySelector('.avatar-view-switch');
    switcher.querySelector('[data-view="main"]').setAttribute('aria-pressed', String(!accountIsSub));
    switcher.querySelector('[data-view="sub"]').setAttribute('aria-pressed', String(accountIsSub));
    switcher.addEventListener('click', event => {
      const button = event.target.closest('[data-view]');
      if (!button || (button.dataset.view === 'sub') === accountIsSub) return;
      sessionStorage.setItem('phanty-account-view', button.dataset.view);
      location.hash = '#/';
      location.reload();
    });
    if (accountIsSub) {
      accountProfile.credits = teamState.members.find(member => member.id === 'm3')?.balance ?? 0;
      panel.querySelector('.avatar-notice').hidden = true;
      panel.querySelector('.avatar-profile > div > span').textContent = accountProfile.account;
      const balances = panel.querySelectorAll('.avatar-balance-card > div');
      balances[0].querySelector('span').textContent = '星钻余额';
      balances[0].querySelector('strong').textContent = Number(accountProfile.credits).toLocaleString();
      balances[1].hidden = true;
      panel.querySelector('#avatar-recharge-trigger span').textContent = '申请星钻';
      panel.querySelectorAll('#creator-center-trigger, #account-management-trigger, [data-account-menu="team"], [data-account-menu="invoice"]').forEach(button => button.hidden = true);
    }
  }
  function openAccountMenuDialog(kind) {
    document.getElementById('account-menu-dialog')?.remove();
    const titles = {guide:'操作指南',logout:'退出登录'};
    const dialog = document.createElement('dialog');
    dialog.id = 'account-menu-dialog'; dialog.className = 'au-dialog au-scope';
    dialog.setAttribute('aria-labelledby','account-menu-title');
    let body = '';
    if(kind === 'guide') body = `<p class="au-description">从第一个项目开始，完成你的影视创作。</p><ol class="au-guide"><li><strong>创建项目</strong><p>在项目管理中创建项目，选择画面比例和创作风格。</p></li><li><strong>进入工作流</strong><p>上传或编写剧本，拆解镜头，设置角色与场景素材。</p></li><li><strong>生成与整理</strong><p>生成关键帧与视频，在画布中整理镜头并查看生成历史。</p></li><li><strong>管理创作偏好</strong><p>在账号设置中选择默认模型，在账户管理中查看星钻与记录。</p></li></ol>`;
    if(kind === 'logout') body = '<p class="au-description">当前为本地预览，尚未接入登录服务。正式登录接入后，可在这里安全退出账号。</p>';
    dialog.innerHTML = `<header><h2 id="account-menu-title">${titles[kind]}</h2><button class="au-close" aria-label="关闭" data-au-close>×</button></header>${body}<footer><button class="au-button" data-au-close>我知道了</button></footer>`;
    document.body.append(dialog);
    dialog.querySelectorAll('[data-au-close]').forEach(button => button.onclick = () => dialog.close());
    dialog.addEventListener('click', event => {if(event.target === dialog) dialog.close();});
    dialog.addEventListener('close', () => dialog.remove(), {once:true});
    dialog.showModal();
  }
  document.querySelectorAll('[data-account-menu]').forEach(button => button.addEventListener('click', () => {
    state.avatarOpen = false;syncHeader();
    if(button.dataset.accountMenu === 'invoice') {openInvoiceHelp();return;}
    if(button.dataset.accountMenu === 'watermark') {openWatermarkSettings();return;}
    if(button.dataset.accountMenu === 'team') {enterTeamManagement();return;}
    openAccountMenuDialog(button.dataset.accountMenu);
  }));
  document.addEventListener('keydown', event => {
    if(event.key === 'Escape' && state.avatarOpen) {state.avatarOpen = false;syncHeader();document.getElementById('avatar-trigger')?.focus();}
  });
  function openInvoiceHelp() {
    const dialog=accountSurfaceDialog('invoice-help','开具发票', `<div class="ac-api-unavailable invoice-help-content">
      <p>如需开具对公发票，请联系客服了解详情</p>
      <button type="button" class="au-button is-secondary" id="invoice-contact-support">联系客服</button>
    </div>`, '', 'invoice-help-dialog au-compact-dialog');
    dialog.querySelector('header h2').insertAdjacentHTML('afterbegin',AccountUI.icon('invoice','au-dialog-title-icon'));
    dialog.querySelector('#invoice-contact-support').onclick=()=>{dialog.close();document.getElementById('contact-support-trigger')?.click();};
  }
  function openCreditRequest() {
    const dialog = accountSurfaceDialog('request-credits', '申请星钻', `<form id="credit-request-form" novalidate>
      <label class="ac-field-label"><span>申请数量 <span class="tm-required" aria-hidden="true">*</span></span><input class="au-field" id="credit-request-amount" type="text" inputmode="numeric" autocomplete="off" required placeholder="请输入整数数量" aria-describedby="credit-request-error"></label>
      <label class="ac-field-label">备注<div class="tm-textarea-wrap"><textarea class="au-field tm-textarea" id="credit-request-note" maxlength="100" placeholder="选填，便于主账号了解用途（最多 100 字）"></textarea><span class="tm-character-count" id="credit-request-count">0/100</span></div></label>
      <p class="au-hint">ⓘ 主账号收到申请后可同意或拒绝。同意后星钻立即到账，您可在「我的消耗明细」中查看流水。</p>
      <p class="ac-error" id="credit-request-error" role="alert"></p>
    </form>`, '<button type="button" class="au-button is-secondary" data-center-close>取消</button><button type="submit" class="au-button" form="credit-request-form">提交申请</button>', 'au-compact-dialog credit-request-dialog');
    dialog.querySelector('header h2').insertAdjacentHTML('afterbegin', AccountUI.icon('gift', 'au-dialog-title-icon'));
    const amount = dialog.querySelector('#credit-request-amount');
    const note = dialog.querySelector('#credit-request-note');
    const error = dialog.querySelector('#credit-request-error');
    note.addEventListener('input', () => { dialog.querySelector('#credit-request-count').textContent = `${note.value.length}/100`; });
    amount.addEventListener('input', () => { error.textContent = ''; amount.removeAttribute('aria-invalid'); });
    dialog.querySelector('#credit-request-form').addEventListener('submit', event => {
      event.preventDefault();
      const value = amount.value.trim();
      if (!/^[0-9]+$/.test(value) || !Number.isSafeInteger(Number(value)) || Number(value) < 1) {
        error.textContent = '请输入大于 0 的整数数量'; amount.setAttribute('aria-invalid', 'true'); amount.focus(); return;
      }
      dialog.close();
      accountToast('申请提交演示完成，未发送给主账号');
    });
  }
  document.getElementById('avatar-recharge-trigger')?.addEventListener('click',()=>{state.avatarOpen=false;syncHeader();if(accountIsSub) openCreditRequest(); else openWalletShop();});
  document.getElementById('avatar-password-setup')?.addEventListener('click',()=>{state.avatarOpen=false;syncHeader();openAccountDialog('password');});
  document.getElementById('avatar-password-later')?.addEventListener('click',()=>{document.querySelector('.avatar-notice').hidden=true;});
  function syncMenuSelection() {
    const view = state.currentView;
    document.querySelectorAll('.avatar-links button').forEach(button => {
      const active = (button.id === 'account-settings-trigger' && view === 'account-settings') || (button.id === 'creator-center-trigger' && view === 'creator-center') || (button.dataset.accountMenu === 'team' && ['team-management','team-dashboard'].includes(view)) || (view === 'account-management' && button.id === 'account-management-trigger') || (view === 'transactions' && button.dataset.walletEntry === 'recharge');
      if(active) button.setAttribute('aria-current','page'); else button.removeAttribute('aria-current');
    });
  }
  document.getElementById('avatar-trigger')?.addEventListener('click', syncMenuSelection);
})();
