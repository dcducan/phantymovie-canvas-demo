(() => {
  'use strict';

  const names = ['赛博城市', '特制', '空间站', '阿尔卑斯山脉', '哥特大教堂', '赛博城市', '神树', '神树'];
  const order = [5, 0, 1, 6, 2, 3, 4, 7];
  const assets = order.map((imageIndex, index) => ({
    id: imageIndex,
    name: names[imageIndex],
    category: '场景',
    finalized: imageIndex !== 0 && imageIndex !== 5,
    src: `./assets/team-library/scene-${imageIndex}.png`,
    imageClass: imageIndex === 0 || imageIndex === 5 ? ' is-city' : '',
    time: 8 - index,
  }));
  const publicMaterials = assets.map(asset => ({ ...asset, id: `public-${asset.id}`, prompt: '' }));
  assets.push(
    { id: 'character-demo', name: '角色定妆示例', category: '角色', src: './assets/images/canvas-character.jpg', imageClass: ' is-character', time: 0 },
    { id: 'character-director', name: '未来都市导演', category: '角色', src: './assets/new-home/director.png', imageClass: ' is-deposited', time: -1 },
    { id: 'character-avatar', name: '虚拟主播形象', category: '角色', src: './assets/new-home/avatar.png', imageClass: ' is-deposited', time: -2 },
    { id: 'costume-cyber', name: '赛博风格服装', category: '服装', src: './assets/images/style-cyberpunk.jpg', imageClass: ' is-deposited', time: -3 },
    { id: 'costume-animation', name: '动画风格服装', category: '服装', src: './assets/images/style-anime.jpg', imageClass: ' is-deposited', time: -4 },
    { id: 'prop-chrome', name: '铬金雕塑道具', category: '道具', src: './assets/new-home/chrome-sculpture.png', imageClass: ' is-deposited', time: -5 },
    { id: 'prop-film', name: '电影胶片道具', category: '道具', src: './assets/new-home/film.png', imageClass: ' is-deposited', time: -6 },
    { id: 'audio-voice', name: '女主持人', category: '音频', src: './assets/team-library/voices/v1/female-host.wav', time: -7 },
    { id: 'audio-ambience', name: '男主持人', category: '音频', src: './assets/team-library/voices/v1/male-host.wav', time: -8 }
  );
  const demoAssetCount = assets.length;
  function syncApprovedAssets() {
    const approved = readDepositRecords().filter(record => record.status === 'approved' && record.id && record.name && record.src && !assets.slice(0, demoAssetCount).some(asset => asset.src === record.src && asset.category === record.category));
    assets.splice(demoAssetCount, assets.length - demoAssetCount, ...approved.map(record => ({ id: record.id, name: record.name, category: record.category, src: record.src, imageClass: ' is-deposited', time: record.handledAt || record.createdAt })));
  }
  const materialProjectDialog = document.querySelector('#material-project-dialog');
  const materialProjectForm = document.querySelector('#material-project-form');
  const materialAssetName = document.querySelector('#material-asset-name');
  const materialTargetProject = document.querySelector('#material-target-project');
  AccountUI.enhanceSelects(materialProjectDialog);
  const materialProjectTrigger = document.querySelector('#material-target-project-trigger');
  materialProjectTrigger.classList.add('home-ui-dialog-select-trigger');
  materialProjectTrigger.addEventListener('click', () => {
    document.querySelector('#material-target-project-menu')?.classList.add('home-ui-dialog-select-menu');
  });
  const materialProjectError = document.querySelector('#material-project-error');
  let selectedMaterial = null;
  document.querySelector('#material-project-cancel').addEventListener('click', () => materialProjectDialog.close());
  materialProjectDialog.addEventListener('close', () => { selectedMaterial = null; materialProjectError.hidden = true; });
  const materialTeamDialog = document.querySelector('#material-team-dialog');
  const materialTeamName = document.querySelector('#material-team-name');
  const materialTeamCategory = document.querySelector('#material-team-category');
  AccountUI.enhanceSelects(materialTeamDialog);
  const materialTeamCategoryTrigger = document.querySelector('#material-team-category-trigger');
  materialTeamCategoryTrigger.classList.add('home-ui-dialog-select-trigger');
  materialTeamCategoryTrigger.addEventListener('click', () => {
    document.querySelector('#material-team-category-menu')?.classList.add('home-ui-dialog-select-menu');
  });
  const materialTeamError = document.querySelector('#material-team-error');
  document.querySelector('#material-team-cancel').addEventListener('click', () => materialTeamDialog.close());
  materialTeamDialog.addEventListener('close', () => { selectedMaterial = null; materialTeamError.hidden = true; });
  document.querySelector('#material-team-form').addEventListener('submit', event => {
    event.preventDefault();
    if (!selectedMaterial || !DemoAuth.requireAuth()) return;
    materialTeamError.hidden = false;
    if (!materialTeamName.value.trim()) {
      materialTeamError.textContent = '请输入存入名称';
      materialTeamName.focus();
    } else if (!materialTeamCategory.value) {
      materialTeamError.textContent = '请选择存入分类';
      materialTeamCategoryTrigger.focus();
    } else {
      const profile = readStoredObject(isSubView() ? 'phanty-sub-account-settings-v1' : 'phanty-account-settings-v1');
      const account = isSubView() ? profile.account || 'phanthymovie-003@phantymovie.com' : profile.phone || '13800000000';
      const records = readDepositRecords();
      records.unshift({ id: `deposit-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, name: materialTeamName.value.trim(), category: materialTeamCategory.value, account, src: selectedMaterial.src, status: 'pending', createdAt: Date.now() });
      if (!saveDepositRecords(records)) {
        materialTeamError.textContent = '本地记录保存失败，请检查浏览器存储空间';
        return;
      }
      materialTeamDialog.close();
      renderDepositRecords();
      showDepositToast('存入申请已提交，可在团队资产库的存入记录中查看');
    }
  });
  const contributeDialog = document.querySelector('#material-contribute-dialog');
  const contributeCategory = document.querySelector('#material-contribute-category');
  AccountUI.enhanceSelects(contributeDialog);
  const contributeCategoryTrigger = document.querySelector('#material-contribute-category-trigger');
  contributeCategoryTrigger.classList.add('home-ui-dialog-select-trigger');
  contributeCategoryTrigger.addEventListener('click', () => {
    const menu = document.querySelector('#material-contribute-category-menu');
    if (menu) menu.classList.add('home-ui-dialog-select-menu');
  });
  const contributeName = document.querySelector('#material-contribute-name');
  const contributeError = document.querySelector('#material-contribute-error');
  let contributionAsset = null;
  document.querySelector('#material-contribute-cancel').addEventListener('click', () => contributeDialog.close());
  contributeDialog.addEventListener('close', () => { contributionAsset = null; contributeError.hidden = true; });
  document.querySelector('#material-contribute-form').addEventListener('submit', event => {
    event.preventDefault();
    if (!contributionAsset) return;
    contributeError.hidden = false;
    if (!contributeCategory.value) {
      contributeError.textContent = '请选择分类';
      contributeCategoryTrigger.focus();
    } else if (!contributeName.value.trim()) {
      contributeError.textContent = '请输入素材名称';
      contributeName.focus();
    } else {
      contributeError.textContent = '审核服务尚未接入，暂不能提交；审核通过后才会发布至素材广场';
    }
  });
  document.querySelectorAll('.material-action-close').forEach(button => button.addEventListener('click', () => document.querySelector('#material-action-dialog').close()));
  document.querySelector('#material-action-dialog').addEventListener('click', event => {
    if (event.target === event.currentTarget) event.currentTarget.close();
  });
  function openMaterialTeamDialog(asset) {
    selectedMaterial = asset;
    materialTeamName.value = asset.name;
    materialTeamCategory.value = asset.category || '';
    materialTeamCategory.dispatchEvent(new Event('change', { bubbles: true }));
    materialTeamError.hidden = true;
    materialTeamDialog.showModal();
    materialTeamName.focus();
  }
  function openMaterialProjectDialog(asset) {
    selectedMaterial = asset;
    materialAssetName.value = asset.name;
    materialProjectError.hidden = true;
    materialTargetProject.replaceChildren(new Option('请选择项目', ''));
    let projects = [];
    try { projects = JSON.parse(localStorage.getItem('phanty-movie-projects-state') || '[]'); } catch {}
    if (Array.isArray(projects)) projects.filter(project => project && project.id).forEach(project => {
      materialTargetProject.add(new Option(project.name || '未命名项目', String(project.id)));
    });
    materialTargetProject.value = '';
    materialTargetProject.dispatchEvent(new Event('change', { bubbles: true }));
    materialTargetProject.disabled = materialTargetProject.options.length === 1;
    materialProjectTrigger.disabled = materialTargetProject.disabled;
    materialProjectDialog.showModal();
    materialAssetName.focus();
  }
  materialProjectForm.addEventListener('submit', event => {
    event.preventDefault();
    if (!selectedMaterial || !DemoAuth.requireAuth()) return;
    const name = materialAssetName.value.trim();
    materialProjectError.hidden = false;
    if (!name) {
      materialProjectError.textContent = '请输入资产名称';
      materialAssetName.focus();
    } else if (!materialTargetProject.value) {
      materialProjectError.textContent = materialTargetProject.disabled ? '暂无可选项目，请先创建项目' : '请选择目标项目';
      if (!materialTargetProject.disabled) materialTargetProject.focus();
    } else {
      materialProjectError.textContent = '项目资产库尚未接入，暂不能添加';
    }
  });
  const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
  const depositKey = 'phanty-team-deposit-records-v1';
  const sampleDeposits = [
    { id: 'sample-deposit-character', name: '虚拟主播形象', category: '角色', account: 'phanthymovie-003@phantymovie.com', src: './assets/new-home/avatar.png', status: 'pending', createdAt: Date.parse('2026-11-27T10:00:00+08:00') },
    { id: 'sample-deposit-costume', name: '赛博风格服装', category: '服装', account: 'design02@phantymovie.com', src: './assets/images/style-cyberpunk.jpg', status: 'pending', createdAt: Date.parse('2026-11-26T15:30:00+08:00') },
    { id: 'sample-deposit-prop', name: '铬金雕塑道具', category: '道具', account: 'artist01@phantymovie.com', src: './assets/new-home/chrome-sculpture.png', status: 'pending', createdAt: Date.parse('2026-11-25T11:20:00+08:00') },
    { id: 'sample-deposit-scene', name: '神树场景', category: '场景', account: 'phanthymovie-003@phantymovie.com', src: './assets/team-library/scene-6.png', status: 'approved', createdAt: Date.parse('2026-11-21T09:00:00+08:00'), handledAt: Date.parse('2026-11-21T14:00:00+08:00') },
    { id: 'sample-deposit-audio', name: '角色配音示例', category: '音频', account: 'sound03@phantymovie.com', src: './assets/new-home/voice.png', status: 'rejected', createdAt: Date.parse('2026-11-20T10:00:00+08:00'), handledAt: Date.parse('2026-11-20T16:00:00+08:00') }
  ];
  const extraDepositNames = ['未来都市导演', '动画风格服装', '电影胶片道具', '赛博城市夜景', '空间站走廊', '雪山远景', '哥特大教堂', '森林神树', '角色定妆形象', '虚拟主持人', '霓虹街区', '机甲服装设计', '科幻装置道具', '山谷晨光', '都市人物设定'];
  const depositTemplates = assets.filter(asset => asset.category !== '音频');
  for (let index = 0; index < 25; index += 1) {
    const asset = depositTemplates[index % depositTemplates.length];
    const status = index < 15 ? 'pending' : index % 2 === 0 ? 'approved' : 'rejected';
    const createdAt = sampleDeposits[0].createdAt - (index + 1) * 3600000;
    sampleDeposits.push({
      id: `sample-deposit-pagination-${index + 1}`,
      name: extraDepositNames[index % extraDepositNames.length],
      category: asset.category,
      account: ['phanthymovie-003@phantymovie.com', 'design02@phantymovie.com', 'artist01@phantymovie.com'][index % 3],
      src: asset.src,
      status,
      createdAt,
      ...(status !== 'pending' ? { handledAt: createdAt + 1800000 } : {})
    });
  }
  sampleDeposits.forEach(record => {
    record.status = 'approved';
    record.handledAt ||= record.createdAt + 1800000;
  });
  const isSubView = () => sessionStorage.getItem('phanty-account-view') === 'sub';
  const readStoredObject = key => { try { return JSON.parse(localStorage.getItem(key) || '{}') || {}; } catch { return {}; } };
  const readDepositRecords = () => {
    let saved = [];
    try { const value = JSON.parse(localStorage.getItem(depositKey) || '[]'); if (Array.isArray(value)) saved = value; } catch {}
    return [...saved, ...sampleDeposits.filter(sample => !saved.some(record => record.id === sample.id))];
  };
  const saveDepositRecords = records => { try { localStorage.setItem(depositKey, JSON.stringify(records)); return true; } catch { return false; } };
  const depositDialog = document.querySelector('#team-deposit-dialog');
  const depositDetail = document.querySelector('#team-deposit-detail');
  const depositList = document.querySelector('#team-deposit-list');
  let depositFilter = 'pending';
  const depositPageSize = 5;
  let depositPage = 1;
  const depositPagination = document.createElement('nav');
  depositPagination.className = 'team-deposit-pagination';
  depositPagination.setAttribute('aria-label', '存入记录分页');
  depositDialog.append(depositPagination);
  depositPagination.addEventListener('click', event => {
    const button = event.target.closest('[data-deposit-page]');
    if (!button || button.disabled) return;
    depositPage = Number(button.dataset.depositPage);
    renderDepositRecords();
  });
  let activeDepositId = null;
  let refreshTeamGallery = () => {};
  function showDepositToast(message) {
    const toast = document.querySelector('#home-toast');
    toast.textContent = message;
    toast.hidden = false;
    clearTimeout(showDepositToast.timer);
    showDepositToast.timer = setTimeout(() => { toast.hidden = true; }, 3500);
  }
  // One-time local demo update; later submissions retain their pending status.
  const approveAllDemoKey = 'phanty-team-deposits-approved-empty-20261214';
  try {
    if (localStorage.getItem(approveAllDemoKey) !== 'done') {
      const handledAt = Date.now();
      const records = readDepositRecords().map(record => ({ ...record, status: 'approved', handledAt: record.status === 'approved' && record.handledAt ? record.handledAt : handledAt }));
      if (saveDepositRecords(records)) localStorage.setItem(approveAllDemoKey, 'done');
      else showDepositToast('本地记录保存失败，请检查浏览器存储空间');
    }
  } catch {
    showDepositToast('本地记录保存失败，请检查浏览器存储权限');
  }
  function renderDepositRecords() {
    const records = readDepositRecords();
    const pending = records.filter(record => record.status === 'pending');
    const processed = records.filter(record => record.status === 'approved' || record.status === 'rejected');
    document.querySelector('#team-deposit-pending-count').textContent = pending.length;
    document.querySelector('#team-deposit-processed-count').textContent = processed.length;
    const badge = document.querySelector('#team-deposit-count');
    badge.textContent = pending.length;
    badge.hidden = !pending.length;
    const visible = depositFilter === 'pending' ? pending : processed;
    const pageCount = Math.max(1, Math.ceil(visible.length / depositPageSize));
    depositPage = Math.min(Math.max(1, depositPage), pageCount);
    const pageRecords = visible.slice((depositPage - 1) * depositPageSize, depositPage * depositPageSize);
    depositPagination.hidden = visible.length <= depositPageSize;
    depositPagination.innerHTML = `<span class="team-deposit-total">共 ${visible.length} 条</span><button type="button" class="home-ui-button" data-deposit-page="${depositPage - 1}" ${depositPage === 1 ? 'disabled' : ''}>上一页</button><span class="team-deposit-page-info" aria-live="polite">${depositPage} / ${pageCount}</span><button type="button" class="home-ui-button" data-deposit-page="${depositPage + 1}" ${depositPage === pageCount ? 'disabled' : ''}>下一页</button>`;
    depositList.scrollTop = 0;
    depositList.innerHTML = pageRecords.map(record => `<article class="team-deposit-item"><div class="team-deposit-item-main"><img src="${escapeHtml(record.src)}" alt="" /><div class="team-deposit-item-copy"><div class="team-deposit-item-title"><strong>${escapeHtml(record.name)}</strong><span class="team-deposit-status ${record.status === 'approved' ? 'is-approved' : record.status === 'rejected' ? 'is-rejected' : ''}">${record.status === 'approved' ? '已同意' : record.status === 'rejected' ? '已拒绝' : '待处理'}</span></div><span>分类：${escapeHtml(record.category)}</span><span>申请账号：${escapeHtml(record.account)}</span></div></div><div class="team-deposit-item-side"><button type="button" class="home-ui-button is-outline" data-deposit-id="${escapeHtml(record.id)}">查看详情</button></div></article>`).join('');
    const empty = document.querySelector('#team-deposit-empty');
    const emptyMessage = depositFilter === 'pending' ? '暂无数据' : '暂无已处理的存入记录';
    empty.innerHTML = `<div class="tm-unavailable-icon" aria-hidden="true"><svg class="au-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 13 7 5h10l3 8v6H4Z"/><path d="M4 13h5l2 3h2l2-3h5"/></svg></div><p>${emptyMessage}</p>`;
    empty.hidden = visible.length > 0;
  }
  function openDepositDetail(record) {
    activeDepositId = record.id;
    const status = record.status === 'approved' ? '已同意' : record.status === 'rejected' ? '已拒绝' : '待处理';
    const handled = record.handledAt ? `<dt>处理时间</dt><dd>${escapeHtml(new Date(record.handledAt).toLocaleString('zh-CN'))}</dd>` : '';
    document.querySelector('#team-deposit-detail-body').innerHTML = `<img class="team-deposit-cover" src="${escapeHtml(record.src)}" alt="${escapeHtml(record.name)}" /><dl class="team-deposit-info"><dt>存入名称</dt><dd>${escapeHtml(record.name)}</dd><dt>存入分类</dt><dd>${escapeHtml(record.category)}</dd><dt>申请账号</dt><dd>${escapeHtml(record.account)}</dd><dt>申请时间</dt><dd>${escapeHtml(new Date(record.createdAt).toLocaleString('zh-CN'))}</dd><dt>处理状态</dt><dd>${status}</dd>${handled}</dl>`;
    const actionable = record.status === 'pending' && !isSubView() && DemoAuth.loggedIn();
    document.querySelector('#team-deposit-reject').hidden = !actionable;
    document.querySelector('#team-deposit-approve').hidden = !actionable;
    depositDetail.querySelector('.dialog-footer').hidden = !actionable;
    depositDialog.close();
    depositDetail.showModal();
  }
  document.querySelector('#team-deposit-open').addEventListener('click', () => {
    if (!DemoAuth.requireAuth()) return;
    depositFilter = 'pending';
    depositPage = 1;
    depositDialog.querySelectorAll('[data-deposit-filter]').forEach(tab => tab.setAttribute('aria-pressed', String(tab.dataset.depositFilter === depositFilter)));
    renderDepositRecords();
    depositDialog.showModal();
  });
  depositDialog.querySelectorAll('[data-deposit-filter]').forEach(tab => tab.addEventListener('click', () => {
    depositFilter = tab.dataset.depositFilter;
    depositPage = 1;
    depositDialog.querySelectorAll('[data-deposit-filter]').forEach(item => item.setAttribute('aria-pressed', String(item === tab)));
    renderDepositRecords();
  }));
  depositList.addEventListener('click', event => {
    const button = event.target.closest('[data-deposit-id]');
    if (!button) return;
    const record = readDepositRecords().find(item => item.id === button.dataset.depositId);
    if (record) openDepositDetail(record);
  });
  depositDialog.querySelector('[data-deposit-close]').addEventListener('click', () => depositDialog.close());
  depositDetail.querySelectorAll('[data-deposit-detail-close]').forEach(button => button.addEventListener('click', () => depositDetail.close()));
  depositDetail.addEventListener('close', () => { activeDepositId = null; });
  for (const dialog of [depositDialog, depositDetail]) dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
  function handleDeposit(status) {
    if (!DemoAuth.requireAuth() || isSubView()) return;
    const records = readDepositRecords();
    const record = records.find(item => item.id === activeDepositId);
    if (!record || record.status !== 'pending') return;
    record.status = status;
    record.handledAt = Date.now();
    if (!saveDepositRecords(records)) { showDepositToast('本地记录保存失败，请重试'); return; }
    if (status === 'approved') refreshTeamGallery();
    depositDetail.close();
    depositFilter = 'processed';
    depositPage = 1;
    depositDialog.querySelectorAll('[data-deposit-filter]').forEach(tab => tab.setAttribute('aria-pressed', String(tab.dataset.depositFilter === depositFilter)));
    renderDepositRecords();
    depositDialog.showModal();
    showDepositToast(status === 'approved' ? '已同意存入，资产已加入团队库（本地演示）' : '已拒绝存入申请（本地演示）');
  }
  document.querySelector('#team-deposit-approve').addEventListener('click', () => handleDeposit('approved'));
  document.querySelector('#team-deposit-reject').addEventListener('click', () => handleDeposit('rejected'));
  renderDepositRecords();
  function initializeGallery(viewId, gridId, searchId, sortId, emptyId, isPublic = false) {
  const view = document.querySelector(viewId);
  const grid = document.querySelector(gridId);
  const search = document.querySelector(searchId);
  const sort = sortId ? document.querySelector(sortId) : null;
  const empty = document.querySelector(emptyId);
  let category = isPublic ? '全部' : '场景';
  const galleryAssets = isPublic ? publicMaterials : assets;

  function closeMenu() {
    grid.querySelectorAll('.team-asset-menu').forEach(menu => menu.remove());
    grid.querySelectorAll('[data-team-more]').forEach(button => button.setAttribute('aria-expanded', 'false'));
  }

  function renderAssets() {
    if (!isPublic) {
      syncApprovedAssets();
      view.querySelectorAll('[data-team-category]').forEach(button => {
        button.querySelector('span').textContent = galleryAssets.filter(asset => button.dataset.teamCategory === '全部' || asset.category === button.dataset.teamCategory).length;
      });
    }
    const query = search.value.trim().toLowerCase();
    const visible = galleryAssets.filter(asset => (category === '全部' || asset.category === category) && asset.name.toLowerCase().includes(query));
    if (sort) visible.sort((a, b) => {
      if (sort.value === 'name-asc') return a.name.localeCompare(b.name, 'zh-CN') || b.time - a.time;
      if (sort.value === 'name-desc') return b.name.localeCompare(a.name, 'zh-CN') || b.time - a.time;
      return sort.value === 'desc' ? b.time - a.time : a.time - b.time;
    });
    grid.innerHTML = visible.map(asset => `
      <article class="team-asset-card${!isPublic && asset.category === '音频' ? ' is-audio' : ''}">
        <button type="button" class="team-asset-preview" data-team-preview="${asset.id}" aria-label="${!isPublic && asset.category === '音频' ? '播放' : '预览'}${escapeHtml(asset.name)}">
          ${!isPublic && asset.category === '音频' ? '<img class="team-audio-cover" src="./assets/audio-covers/v1/audio-default.png" alt="" />' : `${asset.imageClass === '' && asset.src.endsWith('scene-3.png') ? '<img class="team-asset-base" src="./assets/team-library/mountain-base.png" alt="" />' : ''}<img class="team-asset-image${asset.imageClass || ''}" src="${escapeHtml(asset.src)}" alt="" />`}
        </button>
        <div class="team-asset-info">
          <strong>${escapeHtml(asset.name)}</strong>
          <button type="button" data-team-more="${asset.id}" aria-label="${escapeHtml(asset.name)}的更多操作" aria-haspopup="menu" aria-expanded="false"><img src="./assets/icons/more.svg" alt="" /></button>
        </div>
      </article>`).join('');
    empty.hidden = visible.length !== 0;
    empty.textContent = isPublic ? !query && ['角色', '服装', '道具'].includes(category) ? `${category}素材即将上线` : '没有找到符合条件的素材' : category === '场景' ? '没有找到符合条件的资产' : '该分类暂无本地示例资产';
  }

  view.querySelectorAll('[data-team-category]').forEach(button => {
    button.querySelector('span').textContent = galleryAssets.filter(asset => button.dataset.teamCategory === '全部' || asset.category === button.dataset.teamCategory).length;
    button.addEventListener('click', () => {
      category = button.dataset.teamCategory;
      view.querySelectorAll('[data-team-category]').forEach(tab => tab.setAttribute('aria-pressed', String(tab === button)));
      renderAssets();
    });
  });
  search.addEventListener('input', renderAssets);
  if (sort) sort.addEventListener('change', renderAssets);

  function downloadAsset(asset) {
    const link = document.createElement('a');
    link.href = asset.src;
    link.download = `${asset.name}.${asset.src.split('.').pop()}`;
    document.body.append(link);
    link.click();
    link.remove();
  }
  function handleMaterialAction(action, asset) {
    if (!asset) return;
    if (action === 'download') return downloadAsset(asset);
    if (['team', 'project'].includes(action) && !DemoAuth.requireAuth()) return;
    if (action === 'team') return openMaterialTeamDialog(asset);
    if (action === 'prompt') {
      const dialog = document.querySelector('#material-action-dialog');
      dialog.querySelector('h2').textContent = `${asset.name} · 提示词`;
      dialog.querySelector('.material-action-body').textContent = asset.prompt || '该素材暂无可查看的提示词';
      dialog.showModal();
      return;
    }
    if (action === 'project') openMaterialProjectDialog(asset);
  }
  const findAsset = id => galleryAssets.find(item => String(item.id) === String(id));
  const menuActions = asset => `<button type="button" role="menuitem" data-material-action="download" data-material-id="${asset.id}">下载原图</button><button type="button" role="menuitem" data-material-action="prompt" data-material-id="${asset.id}">查看提示词</button><button type="button" role="menuitem" data-material-action="project" data-material-id="${asset.id}">添加至项目</button><button type="button" role="menuitem" data-material-action="team" data-material-id="${asset.id}">添加至团队库</button>`;
  const teamMenuActions = asset => {
    const actions = asset.category === '音频' ? [['prompt', '查看提示词'], ['project', '添加到项目'], ['download', '下载'], ['delete', '删除']] : [['prompt', '查看提示词'], ['project', '添加到项目'], ['contribute', '贡献到素材广场'], ['download', '下载'], ['delete', '删除']];
    return actions.map(([action, label]) => `<button type="button" role="menuitem" data-material-action="${action}" data-material-id="${asset.id}">${label}</button>`).join('');
  };
  function previewAsset(asset) {
    if (!isPublic && asset.category === '角色') {
      TeamCharacterVoices.open(asset);
      return;
    }
    const dialog = document.querySelector('#home-dialog');
    dialog.classList.remove('project-settings-dialog', 'team-character-preview-dialog');
    dialog.classList.toggle('team-asset-preview-dialog', !isPublic);
    dialog.querySelector('.dialog-footer .close-dialog').textContent = '关闭';
    document.querySelector('#dialog-title').textContent = asset.name;
    const content = document.querySelector('#dialog-content');
    content.replaceChildren();
    if (!isPublic && asset.category === '音频') {
      dialog.classList.remove('material-preview-dialog');
      const player = document.createElement('audio');
      player.controls = true;
      player.preload = 'metadata';
      player.src = asset.src;
      player.setAttribute('aria-label', `播放${asset.name}`);
      content.append(player);
    } else if (isPublic) {
      dialog.classList.add('material-preview-dialog');
      content.innerHTML = `<div class="material-preview-image"><img src="${asset.src}" alt="${escapeHtml(asset.name)}" /></div>`;
    } else {
      dialog.classList.remove('material-preview-dialog');
      const cover = grid.querySelector('button[data-team-preview="' + asset.id + '"]').cloneNode(true);
      content.append(cover);
    }
    if (!dialog.open) dialog.showModal();
  }
  grid.addEventListener('click', event => {
    const more = event.target.closest('[data-team-more]');
    if (more) {
      const open = more.getAttribute('aria-expanded') === 'true';
      closeMenu();
      if (open) return;
      more.setAttribute('aria-expanded', 'true');
      const asset = findAsset(more.dataset.teamMore);
      more.closest('article').insertAdjacentHTML('beforeend', `<div class="team-asset-menu" role="menu">${isPublic ? menuActions(asset) : teamMenuActions(asset)}</div>`);
      return;
    }
    const action = event.target.closest('[data-material-action]');
    if (action) {
      const asset = findAsset(action.dataset.materialId);
      if (!isPublic && action.dataset.materialAction === 'contribute' && asset?.category === '音频') {
        closeMenu();
        return;
      }
      if (!isPublic && action.dataset.materialAction === 'contribute' && asset) {
        contributionAsset = asset;
        contributeCategory.value = '';
        contributeCategory.dispatchEvent(new Event('change', { bubbles: true }));
        contributeName.value = asset.name;
        contributeError.hidden = true;
        contributeDialog.showModal();
        contributeCategoryTrigger.focus();
      } else if (!isPublic && action.dataset.materialAction === 'delete') {
        const dialog = document.querySelector('#material-action-dialog');
        dialog.querySelector('h2').textContent = '删除资产';
        dialog.querySelector('.material-action-body').textContent = '团队资产库尚未接入资产删除，暂不能删除';
        dialog.showModal();
      } else {
        handleMaterialAction(action.dataset.materialAction, asset);
      }
      closeMenu();
      return;
    }
    const preview = event.target.closest('[data-team-preview]');
    if (!preview) return;
    const asset = findAsset(preview.dataset.teamPreview);
    closeMenu();
    if (asset) previewAsset(asset);
  });
  document.addEventListener('pointerdown', event => {
    if (!view.contains(event.target) || !event.target.closest('.team-asset-menu, [data-team-more]')) closeMenu();
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') closeMenu();
  });

  if (!isPublic) refreshTeamGallery = renderAssets;
  renderAssets();
  }

  const teamSort = document.querySelector('#team-library-sort');
  AccountUI.enhanceSelects(teamSort.closest('.home-ui-sort-select'));
  const teamSortTrigger = document.querySelector('#team-library-sort-trigger');
  teamSortTrigger.classList.add('home-ui-sort-trigger');
  teamSortTrigger.addEventListener('click', () => {
    document.querySelector('#team-library-sort-menu')?.classList.add('home-ui-sort-menu');
  });
  document.querySelector('#home-dialog').addEventListener('close', event => {
    event.currentTarget.classList.remove('team-asset-preview-dialog');
    event.currentTarget.querySelector('#dialog-content audio')?.pause();
  });
  initializeGallery('#team-library-view', '#team-library-grid', '#team-library-search', '#team-library-sort', '#team-library-empty');
  initializeGallery('#materials-view', '#materials-grid', '#materials-search', null, '#materials-empty', true);
})();
