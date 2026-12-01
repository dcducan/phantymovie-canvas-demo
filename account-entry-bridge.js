(() => {
  const params = new URLSearchParams(location.search);
  if (params.get('from') !== 'new-home' || params.get('embed')) return;

  const home = new URL('./new-home.html', location.href);
  const back = document.getElementById('account-back-trigger');
  back?.addEventListener('click', event => {
    event.stopImmediatePropagation();
    location.href = home.href;
  }, true);

  const projectToOpen = params.get('open-project');
  const projectAction = params.get('project-action');
  const projectId = params.get('project-id');
  if (params.get('create-project') === '1' || projectToOpen || (projectId && ['upload', 'rename', 'delete'].includes(projectAction))) {
    const create = params.get('create-project') === '1';
    const projectName = params.get('project-name');
    const projectRatio = params.get('project-ratio')?.split(' ')[0];
    const projectStyle = params.get('project-style');
    params.delete('create-project');
    params.delete('project-name');
    params.delete('project-ratio');
    params.delete('project-style');
    params.delete('open-project');
    params.delete('project-action');
    params.delete('project-id');
    history.replaceState(null, '', `${location.pathname}?${params}${location.hash}`);
    requestAnimationFrame(() => {
      if (create) {
        document.getElementById('create-trigger')?.click();
        if (projectName) {
          const input = document.getElementById('project-name-input');
          if (input) input.value = projectName;
          document.querySelector(`#ratio-section [data-ratio="${['16:9', '9:16', '1:1'].includes(projectRatio) ? projectRatio : '16:9'}"]`)?.click();
          const styleId = { '2D 日漫': 'anime', '3D 国漫': 'three-d', '电影质感': 'cinematic', '写实': 'realistic', '不预设': 'unspecified' }[projectStyle];
          if (styleId) document.querySelector(`#style-grid [data-style-id="${styleId}"]`)?.click();
          document.getElementById('confirm-create-trigger')?.click();
        }
        return;
      }
      if (projectToOpen) {
        document.querySelectorAll('#project-grid [data-card-id]').forEach(card => {
          if (card.dataset.cardId === projectToOpen) card.click();
        });
        return;
      }
      const card = Array.from(document.querySelectorAll('#project-grid [data-card-id]')).find(item => item.dataset.cardId === projectId);
      if (!card) return;
      card.querySelector('[data-card-trigger]')?.click();
      const activeCard = Array.from(document.querySelectorAll('#project-grid [data-card-id]')).find(item => item.dataset.cardId === projectId);
      activeCard?.querySelector(`[data-card-action="${projectAction === 'rename' ? 'edit' : projectAction}"]`)?.click();
    });
  }

  const action = params.get('account-action');
  const actions = {
    password: () => openAccountDialog('password'),
    recharge: () => accountIsSub ? document.getElementById('avatar-recharge-trigger')?.click() : openWalletShop(),
    contact: () => document.getElementById('contact-support-trigger')?.click(),
    expense: () => openConsumptionDetails(),
    watermark: () => openWatermarkSettings(),
    invoice: () => document.querySelector('[data-account-menu="invoice"]')?.click(),
    logout: () => document.querySelector('[data-account-menu="logout"]')?.click(),
  };
  if (Object.hasOwn(actions, action)) {
    params.delete('account-action');
    history.replaceState(null, '', `${location.pathname}?${params}${location.hash}`);
    requestAnimationFrame(() => actions[action]());
  }
})();
