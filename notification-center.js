/* Notification-center prototype based on the supplied product screenshots. */
(() => {
  const trigger = document.querySelector('button[aria-label="提醒"]');
  if (!trigger) return;
  const isPreview = new URLSearchParams(location.search).get('preview') === 'notifications';
  const storageKey = 'phanty-notification-center-read-v1';
  // Display-only examples: send renewal notice at chargeAt - 3 days when auto-renew is on;
  // send expiry notice at expiresAt - 3 days when auto-renew is off. No scheduler or payment service.
  const updates = [
    { id: 'membership-renewal-reminder-20261215', title: '连续包月将于 3 天后续费', sentAt: '2026-12-15T18:46:00+08:00', summary: '个人进阶版将于 12 月 18 日自动续费，扣款金额 ¥899。如需取消，请在扣款前关闭自动续费。', body: '你的个人进阶版连续包月将于 3 天后自动续费。\n\n续费时间：2026 年 12 月 18 日 18:46\n扣款金额：¥899\n续费时长：30 天\n\n续费成功后继续享受个人进阶版权益，待生效会员的剩余时长保持不变。\n\n如需取消本次续费，请在扣款前前往账户管理，点击当前会员旁的问号，在「连续包月中」后选择「取消」并确认。取消后，已购买的会员时长不受影响。', link: './index.html?from=new-home#/account-management' },
    { id: 'membership-expiry-reminder-20261215', title: '会员将于 3 天后到期', sentAt: '2026-12-15T18:46:00+08:00', summary: '个人进阶版将于 12 月 18 日到期，当前未开启自动续费。你可前往充值中心续费。', body: '你的个人进阶版会员将于 3 天后到期，当前未开启自动续费。\n\n到期时间：2026 年 12 月 18 日 18:46\n\n如需继续享受个人进阶版权益，可前往充值中心续费。\n\n到期后，如有待生效的低等级会员，将继续使用其剩余时长；如无其他有效会员，将停止享受会员权益。已有星钻保留，不会清空。', link: './new-home.html#/membership' },
    { id: 'release-2.5.0', link: '#/projects', title: '📢 PhanthyMovie V2.5.0版本更新通知', sentAt: '2026-09-16T10:00:00+08:00', summary: '更新日期：2026 年 09 月 16 日 【新增功能】角色设定图：根据角色描述生成角色外貌、服装、气质及关键特征设定图。', body: '【新增功能】\n角色设定图：根据角色描述生成角色外貌、服装、气质及关键特征设定图，为后续创作提供统一参考。\n场景设定图：根据场景描述生成空间环境、氛围、风格及关键元素设定图，可作为分镜和视频生成参考。\n产品设定图：根据产品描述生成产品外观、材质、角度及使用场景设定图，支持广告与电商内容创作。\n电影级光影校正：对图片进行电影感光影优化，调整明暗关系、氛围、色调与主体层次。\n故事板生成：将 10–15 秒剧情整理为适合视频生成的连续分镜。\n调度故事板：生成包含动作线、镜头、运镜、机位及衔接提示的中文分镜，提升视频创作效率。\n生成历史优化：统一平台内各创作入口和内容，方便查看项目内生成、编辑及处理过的图片、视频与音频资源。\n欢迎前往画布页面体验新能力，使用过程中遇到问题欢迎点击您的头像，及时添加并联系在线客服反馈！' },
    { id: 'release-2.4.5', title: '📢 PhanthyMovie V2.4.5 版本更新通知', sentAt: '2026-09-09T10:00:00+08:00', summary: '更新日期：2026 年 09 月 09 日 【新增】 1.音色库 / 音色克隆：新增预置音色与音色克隆能力。', body: '【新增】\n音色库 / 音色克隆：新增预置音色与音色克隆能力。' },
    { id: 'release-2.4.4', title: '📢 PhanthyMovie V2.4.4 版本更新通知', sentAt: '2026-09-02T10:00:00+08:00', summary: '更新日期：2026 年 09 月 02 日 【新增功能】SD 2.0 Mini 生视频模型：新增 SD 2.0 Mini 视频生成模型。', body: '【新增功能】\nSD 2.0 Mini 生视频模型：新增 SD 2.0 Mini 视频生成模型。' },
    { id: 'asset-short-hair', title: '你贡献的「短发少女」已上架素材广场', sentAt: '2026-09-01T14:26:18+08:00', body: '你贡献的「短发少女」已上架素材广场。' },
    { id: 'release-2.4.3', title: '📢 PhanthyMovie V2.4.3 版本更新通知', sentAt: '2026-08-26T10:00:00+08:00', body: 'PhanthyMovie V2.4.3 版本更新通知。' },
  ];
  if (isPreview) updates.unshift(
    { id: 'preview-refund-0923-01', title: '自适应视频生成完成，已退回 120 星钻', sentAt: '2026-09-23T15:32:08+08:00', summary: '「雨夜追逐」按实际生成时长结算，差额 120 星钻已退回余额。', body: '你在「雨夜追逐」中使用自适应时长生成的视频已完成。\n\n预扣星钻：300 星钻\n实际消耗：180 星钻\n退回差额：120 星钻\n\n差额已退回你的星钻余额，无需手动领取。你可以前往项目查看生成结果。', link: '#/projects' },
    { id: 'preview-feature-0923-01', title: '新功能上线：角色设定图', sentAt: '2026-09-23T15:02:08+08:00', summary: '根据角色描述生成外貌、服装与气质设定，让后续创作保持一致。', body: '角色设定图现已上线。\n\n输入角色描述，即可生成包含外貌、服装、气质及关键特征的角色设定图，为后续分镜和视频创作提供统一参考。\n\n前往项目列表，打开你的创作项目，体验新功能。', link: '#/projects' },
    { id: 'preview-refund-0922-02', title: '自适应视频差额已退回 60 星钻', sentAt: '2026-09-22T18:45:26+08:00', summary: '本次视频预扣 200 星钻，实际消耗 140 星钻，差额已到账。', body: '本次自适应视频已按实际生成时长完成结算。\n\n预扣星钻：200 星钻\n实际消耗：140 星钻\n退回差额：60 星钻\n\n60 星钻已自动退回你的余额，无需额外操作。' }
  );
  const deletedKey = 'phanty-notification-center-deleted-v1';
  function loadSet(key) {
    try { const ids = JSON.parse(localStorage.getItem(key) || '[]'); return new Set(Array.isArray(ids) ? ids : []); } catch { return new Set(); }
  }
  let read = loadSet(storageKey), deleted = loadSet(deletedKey);
  let selected = new Set(), managing = false, currentId = null;
  const formatSentAt = value => value.slice(0, 19).replace('T', ' ');
  const visibleItems = () => updates.filter(item => !deleted.has(item.id));
  const icons = {
    manage: '<rect x="4" y="4" width="5" height="5" rx="1"/><path d="M13 6h7M13 12h7M13 18h7m-9-5-3 3-2-2"/>',
    read: '<path d="M3 9l9-6 9 6v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9Zm0 0 9 6 9-6M3 20l6-6m12 6-6-6"/>',
    unread: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 6 9 7 9-7"/>',
    all: '<path d="m3 12 4 4L17 6m-5 10 9-9"/>',
    trash: '<path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7"/>',
    close: '<path d="m6 6 12 12M18 6 6 18"/>',
  };
  function iconButton(button, icon, label) {
    button.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[icon]}</svg>`;
    button.classList.add('notice-icon-action'); button.title = label; button.setAttribute('aria-label', label);
  }
  const panel = document.createElement('section');
  panel.id = 'notification-center'; panel.className = 'notice-center'; panel.hidden = true;
  panel.setAttribute('aria-label', '通知');
  panel.innerHTML = `<header class="notice-center-header"><h2>通知 <span class="notice-unread-count"></span></h2></header><div class="notice-center-list"></div>`;
  const overlay = document.createElement('div'); overlay.className = 'notice-detail-overlay'; overlay.hidden = true;
  overlay.innerHTML = `<section class="notice-detail notice-inbox home-ui-notice-dialog" role="dialog" aria-modal="true" aria-labelledby="notice-inbox-title">
    <header class="notice-inbox-header"><h2 id="notice-inbox-title">通知中心</h2><button type="button" class="notice-detail-close"></button></header>
    <div class="notice-inbox-layout"><aside class="notice-inbox-sidebar" aria-label="通知列表">
      <div class="notice-inbox-toolbar"><span>全部通知 <small class="notice-inbox-count"></small></span><div class="notice-header-actions"><button type="button" class="notice-manage">多选</button></div></div>
      <div class="notice-batch" hidden><label><input type="checkbox" aria-label="全选通知" />全选</label><span class="notice-selection-count" aria-live="polite"></span><div class="notice-batch-actions"><button type="button" class="notice-batch-delete"></button></div></div>
      <div class="notice-inbox-list"></div><div class="notice-inbox-footer"><button type="button" class="notice-detail-read-all">全部已读</button></div></aside>
      <section class="notice-inbox-content" aria-label="通知详情"><div class="notice-content-toolbar"><div class="notice-detail-actions"><button type="button" class="notice-toggle-read"></button><button type="button" class="notice-delete"></button></div></div>
      <div class="notice-detail-body"><h2 id="notice-detail-title"></h2><div class="notice-detail-date"></div><p></p><a class="notice-detail-link" hidden>立刻前往 <span aria-hidden="true">↗</span></a></div>
      </section></div></section>`;
  document.body.append(panel, overlay);
  trigger.classList.remove('dimmed');
  trigger.setAttribute('aria-controls', panel.id); trigger.setAttribute('aria-expanded', 'false');
  const list = panel.querySelector('.notice-center-list');
  const sidebarList = overlay.querySelector('.notice-inbox-list');
  const closeButton = overlay.querySelector('.notice-detail-close');
  for (const [root, selector, icon, label] of [
    [overlay, '.notice-detail-close', 'close', '关闭通知中心'],
    [overlay, '.notice-delete', 'trash', '删除通知'],
  ]) iconButton(root.querySelector(selector), icon, label);
  [overlay].forEach(root => {
    iconButton(root.querySelector('.notice-batch-delete'), 'trash', '删除所选通知');
  });
  function statusIcon(element, isRead) {
    element.classList.toggle('is-read', isRead);
    element.classList.toggle('is-unread', !isRead);
    element.title = isRead ? '已读' : '未读';
    element.setAttribute('role', 'img');
    element.setAttribute('aria-label', isRead ? '已读' : '未读');
    element.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[isRead ? 'read' : 'unread']}</svg>`;
  }
  function save() {
    try { localStorage.setItem(storageKey, JSON.stringify([...read])); localStorage.setItem(deletedKey, JSON.stringify([...deleted])); } catch {}
  }
  function sync() {
    const items = visibleItems();
    [panel, overlay].forEach(root => root.querySelectorAll('.notice-item').forEach(el => {
      el.classList.toggle('is-unread', !read.has(el.dataset.id));
      statusIcon(el.querySelector('.notice-envelope'), read.has(el.dataset.id));
      el.classList.toggle('is-active', el.dataset.id === currentId);
      el.setAttribute('aria-current', el.dataset.id === currentId ? 'true' : 'false');
    }));
    overlay.querySelector('.notice-inbox-count').textContent = items.length;
    const hasCurrent = items.some(item => item.id === currentId);
    overlay.querySelector('.notice-toggle-read').disabled = !hasCurrent || read.has(currentId);
    overlay.querySelector('.notice-delete').disabled = !hasCurrent;
    const unread = items.filter(item => !read.has(item.id)).length;
    panel.querySelector('.notice-unread-count').textContent = unread ? `${unread} 条未读` : '';
    overlay.querySelector('.notice-detail-read-all').disabled = !unread;
    overlay.querySelector('.notice-inbox-footer').hidden = managing;
    overlay.querySelector('.notice-detail-actions').hidden = managing;
    [overlay].forEach(root => {
      root.querySelector('.notice-manage').textContent = managing ? '取消多选' : '多选';
      root.querySelector('.notice-manage').setAttribute('aria-pressed', String(managing));
      root.querySelector('.notice-batch').hidden = !managing;
      root.querySelector('.notice-selection-count').textContent = `已选 ${selected.size} 条`;
      root.querySelector('.notice-batch-delete').disabled = !selected.size;
      const checkbox = root.querySelector('.notice-batch input');
      checkbox.checked = items.length > 0 && items.every(item => selected.has(item.id));
      checkbox.indeterminate = selected.size > 0 && !checkbox.checked;
      checkbox.disabled = !items.length;
      root.querySelectorAll('.notice-select').forEach(el => el.checked = selected.has(el.dataset.id));
    });
    if (currentId && !overlay.hidden) {
      iconButton(overlay.querySelector('.notice-toggle-read'), 'read', read.has(currentId) ? '已读' : '标为已读');
    }
  }
  function renderList() {
    for (const targetList of [list, sidebarList]) {
    const scroll = targetList.scrollTop;
    targetList.replaceChildren();
    const items = visibleItems();
    if (!items.length) {
      const empty = document.createElement('p'); empty.className = 'notice-empty'; empty.textContent = '暂无通知'; targetList.append(empty);
    }
    items.forEach(item => {
      const row = document.createElement('div'); row.className = 'notice-item-row';
      if (managing && targetList === sidebarList) {
        const checkbox = document.createElement('input'); checkbox.type = 'checkbox'; checkbox.className = 'notice-select';
        checkbox.dataset.id = item.id; checkbox.setAttribute('aria-label', `选择 ${item.title}`); checkbox.checked = selected.has(item.id);
        checkbox.addEventListener('change', () => { checkbox.checked ? selected.add(item.id) : selected.delete(item.id); sync(); });
        row.append(checkbox);
      }
      const button = document.createElement('button'); button.type = 'button'; button.className = 'notice-item'; button.dataset.id = item.id;
      button.innerHTML = '<span class="notice-envelope"></span><span class="notice-item-copy"><span class="notice-item-title"></span><span class="notice-item-meta"><time></time></span></span>';
      button.querySelector('.notice-item-title').textContent = item.title;
      const time = button.querySelector('time'); time.textContent = formatSentAt(item.sentAt); time.dateTime = item.sentAt;
      if (item.summary) { const summary = document.createElement('span'); summary.className = 'notice-item-summary'; summary.textContent = item.summary; button.querySelector('.notice-item-meta').before(summary); }
      button.addEventListener('click', () => {
        if (managing && targetList === sidebarList) {
          selected.has(item.id) ? selected.delete(item.id) : selected.add(item.id);
          sync();
        } else openDetail(item.id);
      });
      row.append(button); targetList.append(row);
    });
    targetList.scrollTop = scroll;
    }
    sync();
  }
  function openDetail(id, markRead = true) {
    const item = visibleItems().find(item => item.id === id);
    if (!item) return;
    currentId = id; if (markRead) read.add(id); save();
    const wasOpen = !overlay.hidden;
    overlay.querySelector('#notice-detail-title').textContent = item.title;
    overlay.querySelector('.notice-detail-body p').textContent = item.body;
    const link = overlay.querySelector('.notice-detail-link');
    let destination = null;
    try {
      const target = item.link === '#/projects' && location.pathname.endsWith('/new-home.html') ? './index.html?from=new-home#/projects' : item.link;
      const url = new URL(target, location.href);
      if (target && ['http:', 'https:'].includes(url.protocol)) destination = url.href;
    } catch {}
    link.hidden = !destination;
    if (destination) link.href = destination;
    else link.removeAttribute('href');
    overlay.querySelector('.notice-detail-date').textContent = `发送时间：${formatSentAt(item.sentAt)}`;
    overlay.hidden = false; overlay.querySelector('.notice-detail-body').scrollTop = 0;
    sync(); if (!wasOpen) closeButton.focus();
  }
  function closeDetail() {
    overlay.hidden = true;
    const item = Array.from(list.querySelectorAll('.notice-item')).find(el => el.dataset.id === currentId);
    (item || trigger).focus();
  }
  function setOpen(open) { panel.hidden = !open; trigger.setAttribute('aria-expanded', String(open)); }
  function markAllRead() { visibleItems().forEach(item => read.add(item.id)); save(); sync(); }
  function deleteNotifications(ids) {
    const targets = visibleItems().filter(item => ids.includes(item.id)).map(item => item.id);
    if (!targets.length) return;
    const index = visibleItems().findIndex(item => item.id === currentId);
    const currentDeleted = targets.includes(currentId);
    targets.forEach(id => { deleted.add(id); selected.delete(id); });
    save(); renderList();
    if (!overlay.hidden && currentDeleted) {
      const remaining = visibleItems();
      if (remaining.length) { openDetail(remaining[Math.min(Math.max(index, 0), remaining.length - 1)].id, false); closeButton.focus(); }
      else {
        currentId = null;
        overlay.querySelector('.notice-detail-link').hidden = true;
        overlay.querySelector('.notice-detail-link').removeAttribute('href');
        overlay.querySelector('#notice-detail-title').textContent = '暂无通知';
        overlay.querySelector('.notice-detail-body p').textContent = '';
        overlay.querySelector('.notice-detail-date').textContent = '';
        sync(); closeButton.focus();
      }
    }
  }
  trigger.addEventListener('click', () => setOpen(panel.hidden));
  [overlay].forEach(root => {
    root.querySelector('.notice-manage').addEventListener('click', () => { managing = !managing; selected.clear(); renderList(); });
    const checkbox = root.querySelector('.notice-batch input');
    checkbox.addEventListener('change', () => { selected = new Set(checkbox.checked ? visibleItems().map(item => item.id) : []); renderList(); });
    root.querySelector('.notice-batch-delete').addEventListener('click', () => deleteNotifications([...selected]));
  });
  overlay.querySelector('.notice-detail-read-all').addEventListener('click', markAllRead);
  overlay.querySelector('.notice-toggle-read').addEventListener('click', () => { if (!currentId || read.has(currentId)) return; read.add(currentId); save(); sync(); });
  overlay.querySelector('.notice-delete').addEventListener('click', () => deleteNotifications([currentId]));
  overlay.querySelector('.notice-detail-link').addEventListener('click', () => { overlay.hidden = true; setOpen(false); });
  closeButton.addEventListener('click', closeDetail);
  overlay.addEventListener('click', event => { if (event.target === overlay) closeDetail(); });
  document.addEventListener('click', event => { if (overlay.hidden && !panel.contains(event.target) && !trigger.contains(event.target) && !overlay.contains(event.target)) setOpen(false); });
  document.addEventListener('keydown', event => {
    if (!overlay.hidden) {
      if (event.key === 'Escape') { event.preventDefault(); closeDetail(); }
      if (event.key === 'Tab') {
        const buttons = Array.from(overlay.querySelectorAll('button:not(:disabled), input:not(:disabled), a[href]')).filter(el => el.getClientRects().length);
        const first = buttons[0], last = buttons[buttons.length - 1];
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
      }
    } else if (event.key === 'Escape' && !panel.hidden) { setOpen(false); trigger.focus(); }
  });
  window.addEventListener('hashchange', () => { overlay.hidden = true; setOpen(false); });
  renderList();
  if (isPreview) {
    setOpen(true);
    const first = visibleItems()[0];
    if (first) openDetail(first.id);
  }
})();
