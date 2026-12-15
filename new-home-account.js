(() => {
  const trigger = document.getElementById('avatar-trigger');
  const layer = document.getElementById('new-home-account-layer');
  if (!trigger || !layer) return;
  const accountPath = './index.html?from=new-home';
  let panel;
  let dismissedNotice = false;
  const isSub = () => sessionStorage.getItem('phanty-account-view') === 'sub';
  const stored = (key, storage = localStorage) => { try { return JSON.parse(storage.getItem(key) || '{}'); } catch { return {}; } };
  const number = value => Number.isFinite(Number(value)) ? Number(value).toLocaleString() : '0';
  function sync() {
    if (!panel) return;
    const sub = isSub();
    const profile = {...stored(sub ? 'phanty-sub-account-settings-v1' : 'phanty-account-settings-v1'), ...(!sub ? stored('phanty-main-security-preview-v1', sessionStorage) : {})};
    const team = stored('phanty-team-preview-v1');
    const avatar = typeof profile.avatar === 'string' && profile.avatar ? profile.avatar : './assets/images/avatar-sunny.jpg';
    trigger.querySelector('img').src = avatar;
    panel.querySelector('.avatar-profile img').src = avatar;
    panel.querySelector('.avatar-profile img').alt = profile.nickname || 'Sunny';
    panel.querySelector('.avatar-name-row strong').textContent = profile.nickname || 'Sunny';
    panel.querySelector('.avatar-profile > div > span').textContent = sub ? (profile.account || 'phanthymovie-003@phantymovie.com') : (profile.phone || profile.email || '13800000000').replace(/^(\d{3})\d{4}(\d{4})$/, '$1****$2');
    const membershipPreview = window.MembershipPreview?.getProfile();
    const membershipCard = panel.querySelector('.avatar-stat-card');
    if (membershipPreview && membershipPreview.membershipSchedule.current.days <= 0) {
      membershipCard.innerHTML = '<div><strong>未开通会员</strong><span>未开通</span></div>';
    } else AccountUI.syncMembershipCard(membershipCard, membershipPreview || profile);
    panel.querySelector('.avatar-enterprise-badge').hidden = sub || profile.enterpriseDiscount === false;
    panel.querySelector('.avatar-notice').hidden = sub || dismissedNotice || profile.passwordSet === true;
    panel.querySelectorAll('.avatar-view-switch button').forEach(button => button.setAttribute('aria-pressed', String((button.dataset.view === 'sub') === sub)));
    const balances = panel.querySelectorAll('.avatar-balance-card > div');
    if (sub) {
      balances[0].querySelector('span').textContent = '星钻余额';
      balances[0].querySelector('strong').textContent = number(team.members?.find(member => member.id === 'm3')?.balance ?? 0);
      balances[1].hidden = true;
      panel.querySelector('#avatar-recharge-trigger span').textContent = '申请星钻';
    } else {
      balances[0].querySelector('span').textContent = '团队星钻余额';
      const members = Array.isArray(team.members) ? team.members : [];
      const available = Number.isFinite(team.available) ? team.available : 28000;
      balances[0].querySelector('strong').textContent = number(available + members.reduce((sum, member) => sum + (Number(member.balance) || 0), 0));
      balances[1].hidden = false;
      balances[1].querySelector('strong').textContent = number(available);
      panel.querySelector('#avatar-recharge-trigger span').textContent = '充值中心';
    }
    panel.querySelectorAll('#creator-center-trigger, #account-management-trigger, [data-account-menu=team], [data-account-menu=invoice]').forEach(button => button.hidden = sub);
    const credits = document.querySelector('.top-actions .credits span');
    if (credits) {
      credits.textContent = sub ? balances[0].querySelector('strong').textContent : number(profile.credits ?? 2000);
      credits.closest('button').setAttribute('aria-label', `星钻余额 ${credits.textContent}，会员超市`);
    }
  }
  function close(restoreFocus = false) {
    layer.hidden = true;
    trigger.setAttribute('aria-expanded', 'false');
    if (restoreFocus) trigger.focus();
  }
  function navigate(route, action) {
    if (!DemoAuth.requireAuth()) return;
    if (action === 'logout') {
      DemoAuth.signOut();
      location.href = './new-home.html#/home';
      return;
    }
    const target = new URL(accountPath, location.href);
    if (action) target.searchParams.set('account-action', action);
    target.hash = route || '/home';
    location.href = target.href;
  }
  fetch('./index.html').then(response => { if (!response.ok) throw new Error('菜单载入失败'); return response.text(); }).then(html => {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    panel = doc.getElementById('avatar-panel')?.cloneNode(true);
    if (!panel) throw new Error('菜单不存在');
    panel.classList.add('is-open');
    layer.append(panel);
    sync();
  }).catch(() => { trigger.addEventListener('click', () => { document.getElementById('home-toast').textContent = '账号菜单载入失败，请刷新后重试'; document.getElementById('home-toast').hidden = false; }, { once: true }); });
  trigger.addEventListener('click', () => { if (!panel) return; if (!layer.hidden) return close(); sync(); layer.hidden = false; trigger.setAttribute('aria-expanded', 'true'); });
  document.querySelector('.top-actions .credits')?.addEventListener('click', () => { location.hash = '/membership'; });
  panelEvent();
  function panelEvent() {
    layer.addEventListener('click', event => {
      const button = event.target.closest('#avatar-panel button');
      if (!button) { if (event.target === layer) close(); return; }
      if (button.dataset.view) {
        sessionStorage.setItem('phanty-account-view', button.dataset.view);
        sync();
        return;
      }
      if (button.id === 'avatar-password-later') { dismissedNotice = true; sync(); return; }
      const routes = { 'account-settings-trigger': '/account-settings', 'creator-center-trigger': '/creator-center', 'account-management-trigger': '/account-management' };
      if (routes[button.id]) return navigate(routes[button.id]);
      if (button.dataset.accountMenu === 'team') return navigate('/team-management');
      const actions = { 'avatar-password-setup': 'password', 'avatar-recharge-trigger': 'recharge', 'contact-support-trigger': 'contact' };
      const action = actions[button.id] || (button.dataset.walletEntry === 'expense' ? 'expense' : button.dataset.accountMenu);
      if (['password', 'recharge', 'contact', 'expense', 'watermark', 'invoice', 'logout'].includes(action)) navigate((action === 'recharge' && !isSub()) || action === 'invoice' ? '/account-management' : '/account-settings', action);
    });
  }
  document.addEventListener('click', event => { if (!layer.hidden && !layer.contains(event.target) && !trigger.contains(event.target)) close(); });
  document.addEventListener('keydown', event => { if (event.key === 'Escape' && !layer.hidden) close(true); });
  window.addEventListener('hashchange', () => { close(); sync(); });
  window.addEventListener('membership-preview-change', sync);
  window.addEventListener('membership-renewal-cancelled', sync);
  window.addEventListener('pageshow', sync);
})();
