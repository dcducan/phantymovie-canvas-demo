(() => {
  'use strict';
  const asset = name => `./assets/new-home/${name}`;
  const requireLogin = (returnTo = location.href) => DemoAuth.requireAuth(returnTo);
  const syncGuest = () => {
    const guest = !DemoAuth.loggedIn();
    document.body.classList.toggle('is-guest', guest);
    document.querySelector('#guest-login-trigger').hidden = !guest;
    document.querySelector('.home-header-tools').setAttribute('aria-label', guest ? '帮助' : '帮助与通知');
    if (guest) document.querySelector('#recently-opened').hidden = true;
  };
  syncGuest();
  window.addEventListener('pageshow', event => {
    syncGuest();
    if (event.persisted && location.hash === '#/home') renderRecentlyOpened();
  });
  document.querySelector('#guest-login-trigger').addEventListener('click', () => DemoAuth.login());
  document.querySelector('[data-team-unavailable-icon]').innerHTML = AccountUI.icon('team');
  document.querySelector('[data-my-projects-empty-icon]').innerHTML = AccountUI.icon('cube');
  // Only the light mask follows the pointer; the underlying dot grid stays fixed.
  const dotLight = document.querySelector('.dot-shimmer');
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const countdown = document.querySelector('#campaign-strip .campaign-countdown');
  const countdownStart = 100 * 24 * 60 * 60 * 1000;
  let countdownEnd = Number(sessionStorage.getItem('campaign-countdown-end'));
  if (!Number.isFinite(countdownEnd) || countdownEnd <= Date.now()) {
    countdownEnd = Date.now() + countdownStart;
    sessionStorage.setItem('campaign-countdown-end', String(countdownEnd));
  }
  const countdownFields = Object.fromEntries(
    [...countdown.querySelectorAll('[data-countdown]')].map(field => [field.dataset.countdown, field])
  );
  function makeCountdownHalf(value, side, animated = false) {
    const half = document.createElement('span');
    half.className = `campaign-flip-half is-${side}${animated ? ' is-animated' : ''}`;
    half.setAttribute('aria-hidden', 'true');
    const digit = document.createElement('span');
    digit.textContent = value;
    half.append(digit);
    return half;
  }
  function setCountdownValue(field, value) {
    if (field.dataset.value === value) return;
    const previous = field.dataset.value;
    field.dataset.value = value;
    field.setAttribute('aria-label', value);
    if (!previous || reducedMotion.matches) {
      field.replaceChildren(makeCountdownHalf(value, 'top'), makeCountdownHalf(value, 'bottom'));
      return;
    }
    field.replaceChildren(
      makeCountdownHalf(value, 'top'),
      makeCountdownHalf(previous, 'bottom'),
      makeCountdownHalf(previous, 'top', true),
      makeCountdownHalf(value, 'bottom', true)
    );
    clearTimeout(field.flipTimeout);
    field.flipTimeout = setTimeout(() => {
      if (field.dataset.value === value) field.replaceChildren(makeCountdownHalf(value, 'top'), makeCountdownHalf(value, 'bottom'));
    }, 650);
  }
  function updateCampaignCountdown() {
    const remaining = Math.max(0, Math.ceil((countdownEnd - Date.now()) / 1000));
    const values = {
      days: Math.floor(remaining / 86400),
      hours: Math.floor((remaining % 86400) / 3600),
      minutes: Math.floor((remaining % 3600) / 60),
      seconds: remaining % 60
    };
    for (const [unit, field] of Object.entries(countdownFields)) {
      setCountdownValue(field, String(values[unit]).padStart(2, '0'));
    }
    countdown.setAttribute('aria-label', `活动剩余 ${values.days} 天 ${values.hours} 小时 ${values.minutes} 分 ${values.seconds} 秒`);
    if (remaining === 0) clearInterval(countdownInterval);
  }
  const countdownInterval = setInterval(updateCampaignCountdown, 1000);
  updateCampaignCountdown();
  let lightFrame = 0;
  let pointerInside = false;
  let pointerClientX = 0;
  let pointerClientY = 0;
  let lightX = 0;
  let lightY = 0;
  let targetLightX = 0;
  let targetLightY = 0;
  function drawDotLight() {
    lightFrame = 0;
    const ease = reducedMotion.matches ? 1 : .2;
    lightX += (targetLightX - lightX) * ease;
    lightY += (targetLightY - lightY) * ease;
    dotLight.style.setProperty('--dot-light-x', `${lightX.toFixed(2)}px`);
    dotLight.style.setProperty('--dot-light-y', `${lightY.toFixed(2)}px`);
    if (pointerInside && Math.hypot(targetLightX - lightX, targetLightY - lightY) > .2) {
      lightFrame = requestAnimationFrame(drawDotLight);
    }
  }
  function hideDotLight() {
    pointerInside = false;
    dotLight.classList.remove('is-active');
    cancelAnimationFrame(lightFrame);
    lightFrame = 0;
  }
  function updateDotLight() {
    if (!finePointer.matches || document.hidden || pointerClientX < document.querySelector('.sidebar').getBoundingClientRect().right) {
      hideDotLight();
      return;
    }
    const rect = dotLight.getBoundingClientRect();
    targetLightX = pointerClientX - rect.left;
    targetLightY = pointerClientY - rect.top;
    if (!pointerInside) {
      lightX = targetLightX;
      lightY = targetLightY;
    }
    pointerInside = true;
    dotLight.classList.add('is-active');
    if (!lightFrame) lightFrame = requestAnimationFrame(drawDotLight);
  }
  document.addEventListener('pointermove', event => {
    if (event.pointerType === 'touch') return;
    pointerClientX = event.clientX;
    pointerClientY = event.clientY;
    updateDotLight();
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', hideDotLight);
  window.addEventListener('blur', hideDotLight);
  document.addEventListener('visibilitychange', () => { if (document.hidden) hideDotLight(); });
  window.addEventListener('scroll', () => { if (pointerInside) updateDotLight(); }, { passive: true });
  window.addEventListener('resize', hideDotLight);
  finePointer.addEventListener('change', hideDotLight);
  const pickerPanel = document.querySelector('#project-picker-panel');
  const pickerConfigs = {
    ratio: { title: '画面比例', icon: 'ratio', options: [
      { label: '16:9 横屏', shape: 'wide' },
      { label: '9:16 竖屏', shape: 'portrait' },
    ] },
    style: { title: '风格', icon: 'style', options: [
      { label: '2D 日漫', image: '2d-anime' },
      { label: '3D 国漫', image: '3d-chinese' },
      { label: '电影质感', image: 'cinematic' },
      { label: '写实', image: 'realistic' },
      { label: '不预设', image: 'unspecified' },
    ] },
  };

  const readSettings = () => Object.fromEntries(Object.keys(pickerConfigs).map(kind => [kind, document.querySelector(`#project-${kind}`).value]));
  function settingGlyph(kind, value) {
    if (kind === 'ratio') return `<span class="parameter-glyph parameter-ratio-glyph${value.startsWith('9:16') ? ' is-portrait' : ''}" aria-hidden="true"><i></i></span>`;
    const image = pickerConfigs.style.options.find(option => option.label === value)?.image || 'unspecified';
    return `<span class="parameter-glyph" aria-hidden="true"><img class="parameter-style-thumb" src="./assets/style-previews/v3/${image}.png" alt="" /></span>`;
  }
  function settingsMarkup(values, kinds = Object.keys(pickerConfigs)) {
    return Object.entries(pickerConfigs).filter(([kind]) => kinds.includes(kind)).map(([kind, config]) => `<section class="project-setting-section" data-setting="${kind}"><h3><img src="./assets/icons/${config.icon}.svg" alt="" />${config.title}</h3><div class="picker-options" role="radiogroup" aria-label="${config.title}">${config.options.map((option, index) => `<button type="button" class="picker-option" role="radio" aria-checked="${option.label === values[kind]}" data-setting-kind="${kind}" data-picker-option="${index}">${option.image ? `<img class="style-preview" src="./assets/style-previews/v3/${option.image}.png" alt="" />` : ''}${option.shape ? `<span class="ratio-preview ${option.shape}" aria-hidden="true"></span>` : ''}<span class="option-label">${option.label}</span>${kind === 'style' ? '' : '<span class="option-check" aria-hidden="true">✓</span>'}</button>`).join('')}</div></section>`).join('');
  }
  function writeSettings(values) {
    Object.entries(values).forEach(([kind, value]) => {
      document.querySelector(`#project-${kind}`).value = value;
      document.querySelector(`[data-setting-summary="${kind}"]`).textContent = kind === 'ratio' ? value.split(' ')[0] : value;
      const trigger = document.querySelector(`[data-picker="${kind}"]`);
      trigger.setAttribute('aria-label', `${pickerConfigs[kind].title}：${value}`);
      trigger.title = `${pickerConfigs[kind].title}：${value}`;
      trigger.querySelector('.parameter-glyph').outerHTML = settingGlyph(kind, value);
    });

  }
  let activePicker = null;
  let pickerAnimation = null;
  function animatePicker(open) {
    const current = getComputedStyle(pickerPanel);
    const from = { opacity: current.opacity, transform: current.transform };
    const wasAnimating = Boolean(pickerAnimation);
    if (pickerAnimation) pickerAnimation.cancel();
    pickerAnimation = null;
    const collapsed = { opacity: 0, transform: `translateY(${pickerPanel.dataset.placement === 'up' ? 6 : -6}px) scale(.96)` };
    const expanded = { opacity: 1, transform: 'translateY(0) scale(1)' };
    if (reducedMotion.matches) {
      pickerPanel.hidden = !open;
      return;
    }
    const animation = pickerPanel.animate([open && !wasAnimating ? collapsed : from, open ? expanded : collapsed], {
      duration: open ? 260 : 180,
      easing: open ? 'cubic-bezier(.22,1,.36,1)' : 'cubic-bezier(.4,0,.2,1)',
      fill: 'both',
    });
    pickerAnimation = animation;
    animation.onfinish = () => {
      if (pickerAnimation !== animation) return;
      if (!open) pickerPanel.hidden = true;
      animation.cancel();
      pickerAnimation = null;
    };
  }
  function closePicker(restoreFocus = false) {
    if (!activePicker) return;
    const trigger = document.querySelector(`[data-picker="${activePicker}"]`);
    trigger.setAttribute('aria-expanded', 'false');
    activePicker = null;
    if (restoreFocus || pickerPanel.contains(document.activeElement)) trigger.focus({ preventScroll: true });
    pickerPanel.inert = true;
    animatePicker(false);
  }
  function openPicker(kind, focusOption = false) {
    const continuing = !pickerPanel.hidden && pickerPanel.dataset.kind === kind;
    closePicker();
    if (!continuing && pickerAnimation) {
      pickerAnimation.cancel();
      pickerAnimation = null;
    }
    activePicker = kind;
    const trigger = document.querySelector(`[data-picker="${kind}"]`);
    const values = readSettings();
    trigger.setAttribute('aria-expanded', 'true');
    pickerPanel.dataset.kind = kind;
    pickerPanel.innerHTML = `<button type="button" class="picker-attached-header" data-close-picker aria-label="收起${pickerConfigs[kind].title}"><span class="picker-attached-value">${settingGlyph(kind, values[kind])}<span id="project-picker-title">${values[kind]}</span></span><img src="./assets/new-home/chevron.svg" alt="" /></button><div class="picker-attached-content">${settingsMarkup(values, [kind])}</div>`;
    pickerPanel.hidden = false;
    pickerPanel.inert = false;
    const rect = trigger.getBoundingClientRect();
    const width = Math.min(kind === 'style' ? 440 : 296, innerWidth - 32);
    pickerPanel.style.width = `${width}px`;
    pickerPanel.style.maxHeight = `${innerHeight - 32}px`;
    const height = pickerPanel.offsetHeight;
    const below = innerHeight - rect.top - 16;
    const above = rect.bottom - 16;
    const opensUp = height > below && above > below;
    pickerPanel.dataset.placement = opensUp ? 'up' : 'down';
    pickerPanel.style.maxHeight = `${opensUp ? above : below}px`;
    const actualHeight = pickerPanel.offsetHeight;
    pickerPanel.style.left = `${Math.max(16, Math.min(rect.left, innerWidth - width - 16))}px`;
    pickerPanel.style.top = `${opensUp ? rect.bottom - actualHeight : rect.top}px`;
    animatePicker(true);
    if (focusOption) pickerPanel.querySelector('[aria-checked="true"]').focus({ preventScroll: true });
  }
  document.querySelectorAll('[data-picker]').forEach(trigger => {
    trigger.addEventListener('click', () => activePicker === trigger.dataset.picker ? closePicker() : openPicker(trigger.dataset.picker));
    trigger.addEventListener('keydown', event => {
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') { event.preventDefault(); openPicker(trigger.dataset.picker, true); }
    });
  });
  function selectSetting(event, values) {
    const option = event.target.closest('[data-picker-option]');
    if (!option) return false;
    const kind = option.dataset.settingKind;
    values[kind] = pickerConfigs[kind].options[Number(option.dataset.pickerOption)].label;
    option.closest('[role="radiogroup"]').querySelectorAll('[role="radio"]').forEach(button => button.setAttribute('aria-checked', String(button === option)));
    return true;
  }
  pickerPanel.addEventListener('click', event => {
    if (event.target.closest('[data-close-picker]')) return closePicker(true);
    const values = readSettings();
    if (selectSetting(event, values)) {
      writeSettings(values);
      pickerPanel.querySelector('#project-picker-title').textContent = values[activePicker];
      closePicker(true);
    }
  });
  function settingsKeyboard(event) {
    const group = event.target.closest('[role="radiogroup"]');
    if (!group) return;
    const options = [...group.querySelectorAll('[data-picker-option]')];
    const index = options.indexOf(document.activeElement);
    let next;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = (index + 1) % options.length;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = (index + options.length - 1) % options.length;
    if (event.key === 'Home') next = 0;
    if (event.key === 'End') next = options.length - 1;
    if (next !== undefined) { event.preventDefault(); options[next].focus(); }
  }
  pickerPanel.addEventListener('keydown', settingsKeyboard);
  document.addEventListener('pointerdown', event => {
    document.body.classList.remove('keyboard-navigation');
    if (!pickerPanel.contains(event.target) && !event.target.closest('[data-picker]')) closePicker();
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Tab') document.body.classList.add('keyboard-navigation');
    if (event.key === 'Escape' && activePicker) { event.preventDefault(); closePicker(true); }
  });
  document.addEventListener('focusin', event => {
    if (activePicker && !pickerPanel.contains(event.target) && !event.target.closest('[data-picker]')) closePicker();
  });
  window.addEventListener('resize', () => closePicker());
  window.addEventListener('scroll', () => closePicker(), { passive: true });
  const capabilities = [
    ['限时折扣活动', '平台上线后开启，敬请期待', ['art'], '限时折扣活动'],
    ['一键成片', '从剧本开启批量创作', ['art', 'script'], 'auto'],
    ['3D导演台', '预演机位与角色走位', [], '3D导演台'],
    ['时间线剪辑', '在工作流中掌控画面节奏', ['art', 'film'], '时间线剪辑'],
    ['超分模型免费上新', '先低清，后超分，更省成本', ['panorama'], '超分模型'],
    ['画面精准调控', '多种工具配合，让创作更可控', ['art', 'voice'], '画面调整'],
  ];
  const image = (name, cls = '') => `<img class="${cls}" src="${asset(name + '.png')}" alt="" />`;
  const capabilityGrid = document.querySelector('#capability-grid');
  const capabilityDialog = document.querySelector('#capability-dialog');
  const capabilityDialogArtwork = document.querySelector('#capability-dialog-artwork');
  const capabilityDialogTitle = document.querySelector('#capability-dialog-title');
  const capabilityDialogDescription = document.querySelector('#capability-dialog-description');
  capabilities.forEach(([title, description, layers, entry]) => {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'capability';
    card.dataset[entry === 'auto' ? 'homeView' : 'entry'] = entry;
    const artwork = document.createElement('span');
    artwork.className = 'capability-images';
    artwork.setAttribute('aria-hidden', 'true');
    const base = document.createElement('img');
    base.className = 'director-base';
    base.src = asset('director.png');
    base.alt = '';
    artwork.append(base);
    layers.forEach(layer => {
      const overlay = document.createElement('img');
      overlay.className = layer === 'film' ? 'film-image' : '';
      overlay.src = asset(`${layer}.png`);
      overlay.alt = '';
      artwork.append(overlay);
    });
    const heading = document.createElement('strong');
    heading.textContent = title;
    const caption = document.createElement('small');
    caption.textContent = description;
    card.append(artwork, heading, caption);
    capabilityGrid.append(card);
  });
  capabilityGrid.addEventListener('click', event => {
    const card = event.target.closest('.capability');
    if (!card || card.dataset.homeView) return;
    event.stopPropagation();
    if (card.dataset.entry === '限时折扣活动') return;
    openCapabilityDialog(card);
  });
  function openCapabilityDialog(card) {
    const title = card.querySelector('strong').textContent;
    const description = card.querySelector('small').textContent;
    capabilityDialogTitle.textContent = title;
    capabilityDialogDescription.textContent = card.dataset.entry === '3D导演台'
      ? '在三维场景中布置机位、调整镜头角度与角色走位，提前预演每个镜头的画面效果。前往画布体验3D导演台效果。'
      : card.dataset.entry === '时间线剪辑'
        ? '在工作流的关键帧制作、视频制作和配音环节，通过对应的时间线安排内容与时长，调整镜头衔接和声音节奏，让画面与声音更好地配合。'
        : card.dataset.entry === '超分模型'
          ? '先生成低清晰度视频，确认画面和节奏后，再使用新上线的免费超分模型提升清晰度。减少高画质反复生成的开销，让创作成本更可控。'
          : card.dataset.entry === '画面调整'
            ? '借助工具箱中的各类工具，按需调整构图、光影、色彩与局部细节，逐步打磨每个镜头。让画面风格更统一，也更贴近你的创作想法。'
            : description;
    capabilityDialog.classList.toggle('is-offer', card.dataset.entry === '限时折扣活动');
    const dialogAnimations = {
      '3D导演台': './assets/new-home/3d-director-guide.webp',
      '时间线剪辑': './assets/new-home/timeline-edit-guide.webp',
      '超分模型': './assets/new-home/ultra-clear-guide.webp',
      '画面调整': './assets/new-home/visual-control-guide.webp',
    };
    const animation = dialogAnimations[card.dataset.entry];
    if (animation) {
      const preview = document.createElement('img');
      preview.className = 'capability-dialog-animation';
      preview.src = animation;
      preview.alt = '';
      capabilityDialogArtwork.replaceChildren(preview);
    } else {
      capabilityDialogArtwork.replaceChildren(card.querySelector('.capability-images').cloneNode(true));
    }
    capabilityDialog.showModal();
  }
  function showMovieAgentHome() {
    document.querySelector('#movie-agent-frame').contentWindow?.MovieAgent?.showHome();
  }
  function enterMovieAgentHome(event) {
    if (event && (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)) return;
    event?.preventDefault();
    if (location.hash === '#/movie-agent') showMovieAgentHome();
    else location.hash = '/movie-agent';
  }
  document.querySelector('.campaign-strip-cta').addEventListener('click', enterMovieAgentHome);
  document.querySelector('.promotion-copy a').addEventListener('click', enterMovieAgentHome);
  capabilityDialog.querySelector('.capability-dialog-close').addEventListener('click', () => capabilityDialog.close());
  capabilityDialog.addEventListener('keydown', event => {
    if (event.key === 'Escape') { event.preventDefault(); capabilityDialog.close(); }
  });
  capabilityDialog.addEventListener('click', event => {
    if (event.target !== capabilityDialog) return;
    const bounds = capabilityDialog.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) capabilityDialog.close();
  });

  // Keep the Figma artwork's stacked fills and crops, including transparent layers.
  const works = [[1], [1, 2], [1, 3], [1, 4], [1, 5], [1, 2, 6], [1, 3, 7], [1, 4, 8, 9]];
  const grid = document.querySelector('#recent-grid');
  const renderWorks = sort => {
    const order = sort === 'latest' ? works.map((_, i) => i).reverse() : works.map((_, i) => i);
    grid.innerHTML = order.map(i => `<button class="work-card" data-work="${i}" aria-label="预览作品标题名称 ${i + 1}"><span class="work-cover">${image('work-base')}${works[i].map(layer => image('work-' + layer)).join('')}</span><span class="work-info"><span class="work-copy"><strong>作品标题名称</strong><small class="work-author"><img src="./assets/images/avatar-sunny.jpg" alt="" />作者名称</small></span><span class="likes"><img src="${asset('heart.svg')}" alt="点赞" />128</span></span></button>`).join('');
  };
  renderWorks('hot');
  const tabs = [...document.querySelectorAll('[data-mode]')];
  let mode = 'workflow';
  function setMode(next, focus = false) {
    closePicker();
    mode = next;
    document.body.dataset.mode = mode;
    document.querySelector('.workflow-composer-content').inert = mode === 'canvas';
    document.querySelector('.canvas-composer-content').inert = mode !== 'canvas';
    document.querySelector('.workflow-steps-wrap').setAttribute('aria-hidden', String(mode === 'canvas'));
    for (const tab of tabs) {
      const selected = tab.dataset.mode === mode;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
      if (selected && focus) tab.focus();
    }
    document.querySelector('#project-panel').setAttribute('aria-labelledby', `${mode}-tab`);
    const url = new URL(location.href);
    url.searchParams.set('mode', mode);
    history.replaceState(null, '', url);
  }
  tabs.forEach(tab => {
    tab.addEventListener('click', () => setMode(tab.dataset.mode));
    tab.addEventListener('keydown', event => {
      if (['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) {
        event.preventDefault();
        setMode(event.key === 'Home' ? 'workflow' : event.key === 'End' ? 'canvas' : mode === 'workflow' ? 'canvas' : 'workflow', true);
      }
    });
  });
  setMode(new URLSearchParams(location.search).get('mode') === 'canvas' ? 'canvas' : 'workflow');
  requestAnimationFrame(() => requestAnimationFrame(() => document.body.classList.add('mode-ready')));

  let toastTimeout;
  const toast = message => {
    const element = document.querySelector('#home-toast');
    element.textContent = message;
    element.hidden = false;
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => { element.hidden = true; }, 3500);
  };
  const dialog = document.querySelector('#home-dialog');
  const content = document.querySelector('#dialog-content');
  let canvasSettingsDraft = null;
  function openDialog(title) {
    closePicker();
    dialog.classList.remove('project-settings-dialog', 'material-preview-dialog', 'work-preview-dialog', 'team-character-preview-dialog');
    dialog.querySelector('.dialog-footer .close-dialog').textContent = '关闭';
    document.querySelector('#dialog-title').textContent = title;
    content.replaceChildren();
    if (!dialog.open) dialog.showModal();
  }
  document.querySelectorAll('.close-dialog').forEach(button => button.addEventListener('click', () => dialog.close()));
  dialog.addEventListener('click', event => { if (event.target === dialog) { const box = dialog.getBoundingClientRect(); if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) dialog.close(); } });
  document.addEventListener('click', event => {
    if (event.target.closest('.campaign-strip-close')) {
      document.querySelector('#campaign-strip').hidden = true;
      return;
    }
    const entry = event.target.closest('[data-entry]');
    if (entry) toast(`${entry.dataset.entry}${entry.dataset.description ? ' · ' + entry.dataset.description : ''}：入口暂未连接`);
    const sort = event.target.closest('[data-sort]');
    if (sort) {
      document.querySelectorAll('[data-sort]').forEach(button => button.setAttribute('aria-pressed', String(button === sort)));
      renderWorks(sort.dataset.sort);
    }
    const work = event.target.closest('[data-work]');
    if (work) {
      const title = work.querySelector('.work-copy strong').textContent.trim();
      openDialog(title);
      dialog.classList.add('work-preview-dialog');
      const cover = work.querySelector('.work-cover').cloneNode(true);
      const footer = document.createElement('div');
      footer.className = 'work-preview-meta';
      const published = document.createElement('span');
      published.className = 'work-preview-date';
      published.textContent = '发布时间：2019/11/02 12:30:03';
      const author = work.querySelector('.work-author').cloneNode(true);
      const likes = work.querySelector('.likes').cloneNode(true);
      footer.append(author, published, likes);
      content.append(cover, footer);
    }
  });

  const input = document.querySelector('#story-input');
  const createProjectButton = document.querySelector('#create-project');
  const fileInput = document.querySelector('#story-file');
  const fileBadge = document.querySelector('#uploaded-file');
  let storyFile = null;
  async function selectFile(file) {
    if (!file) return;
    if (!/\.(txt|docx?|pdf)$/i.test(file.name)) return toast('请选择 TXT、DOC、DOCX 或 PDF 文件');
    storyFile = file;
    const extension = file.name.split('.').pop().toLowerCase();
    fileBadge.dataset.fileType = extension === 'doc' || extension === 'docx' ? 'word' : extension;
    fileBadge.querySelector('.uploaded-file-name').textContent = file.name;
    fileBadge.hidden = false;
    if (/\.txt$/i.test(file.name)) {
      try { const text = await file.text(); if (storyFile === file) input.value = text; }
      catch { toast('文件读取失败，请重新选择'); }
    } else toast('已选择文件，当前仅展示文件信息');
  }
  document.querySelector('#upload-trigger').addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', () => selectFile(fileInput.files[0]));
  fileBadge.querySelector('button').addEventListener('click', () => { storyFile = null; fileInput.value = ''; fileBadge.hidden = true; });
  const composer = document.querySelector('.composer');
  composer.addEventListener('dragover', event => { event.preventDefault(); if (mode === 'workflow') composer.classList.add('drag-over'); });
  composer.addEventListener('dragleave', event => { if (!composer.contains(event.relatedTarget)) composer.classList.remove('drag-over'); });
  composer.addEventListener('drop', event => { event.preventDefault(); composer.classList.remove('drag-over'); if (mode === 'workflow') selectFile(event.dataTransfer.files[0]); });
  function showProjectSummary(projectMode, projectName = '') {
    openDialog('创建项目 · ' + (projectMode === 'auto' ? '一键成片' : projectMode === 'canvas' ? '画布' : '工作流'));
    const dl = document.createElement('dl');
    const values = readSettings();
    const details = [[projectMode === 'auto' ? '创作方式' : '项目形式', projectMode === 'auto' ? '一键成片' : projectMode === 'canvas' ? '画布' : '工作流'], ['画面比例', values.ratio], ['视觉风格', values.style]];
    if (projectName) details.unshift(['项目名称', projectName]);
    if (projectMode !== 'canvas') details.push(['剧本素材', storyFile?.name || (input.value.trim() ? '已输入剧本内容' : '未添加')]);
    details.forEach(([key, value]) => { const dt = document.createElement('dt'); dt.textContent = key; const dd = document.createElement('dd'); dd.textContent = value; dl.append(dt, dd); });
    content.append(dl);
    const note = document.createElement('p');
    note.textContent = '当前为独立首页预览，创建项目的后续页面待确认，尚未创建项目。';
    content.append(note);
  }
  const workflowNameDialog = document.querySelector('#workflow-name-dialog');
  const workflowNameForm = document.querySelector('#workflow-name-form');
  const workflowNameInput = document.querySelector('#workflow-project-name');
  const workflowNameError = document.querySelector('#workflow-name-error');
  const createSettings = document.querySelector('#project-create-settings');
  let projectCreationMode = 'workflow';
  function openProjectCreateDialog(nextMode) {
    if (!requireLogin()) return;
    closePicker();
    projectCreationMode = nextMode;
    workflowNameForm.reset();
    workflowNameError.hidden = true;
    workflowNameInput.removeAttribute('aria-invalid');
    workflowNameDialog.dataset.mode = nextMode;
    document.querySelector('#workflow-name-title').textContent = '创建项目';
    canvasSettingsDraft = nextMode === 'canvas' ? readSettings() : null;
    createSettings.hidden = nextMode !== 'canvas';
    createSettings.innerHTML = canvasSettingsDraft ? settingsMarkup(canvasSettingsDraft) : '';
    workflowNameDialog.showModal();
    workflowNameInput.focus({ preventScroll: true });
  }
  createSettings.addEventListener('click', event => {
    if (canvasSettingsDraft) selectSetting(event, canvasSettingsDraft);
  });
  createSettings.addEventListener('keydown', settingsKeyboard);
  workflowNameDialog.addEventListener('close', () => { canvasSettingsDraft = null; });
  workflowNameDialog.addEventListener('click', event => {
    if (event.target !== workflowNameDialog) return;
    const box = workflowNameDialog.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) workflowNameDialog.close();
  });
  workflowNameDialog.querySelectorAll('.workflow-name-close, .workflow-name-cancel').forEach(button => button.addEventListener('click', () => workflowNameDialog.close()));
  workflowNameInput.addEventListener('input', () => { workflowNameError.hidden = true; workflowNameInput.removeAttribute('aria-invalid'); });
  workflowNameForm.addEventListener('submit', event => {
    event.preventDefault();
    const name = workflowNameInput.value.trim();
    if (!name) {
      workflowNameError.hidden = false;
      workflowNameInput.setAttribute('aria-invalid', 'true');
      workflowNameInput.focus();
      return;
    }
    if (!requireLogin()) return;
    if (projectCreationMode === 'canvas') {
      writeSettings(canvasSettingsDraft);
      workflowNameDialog.close();
      showProjectSummary('canvas', name);
      return;
    }
    const settings = readSettings();
    const params = new URLSearchParams({ from: 'new-home', 'create-project': '1', 'project-name': name, 'project-ratio': settings.ratio, 'project-style': settings.style });
    location.href = `./index.html?${params}#/projects`;
  });
  document.querySelectorAll('[data-create-project]').forEach(button => button.addEventListener('click', () => {
    if (location.hash === '#/auto-movie') { if (requireLogin()) showProjectSummary('auto'); return; }
    openProjectCreateDialog(mode === 'canvas' ? 'canvas' : 'workflow');
  }));

  const autoStages = ['上传剧本', '拆解剧本', '生成角色与场景', '生成镜头', '生成成片'];
  const autoProjects = works.map((layers, index) => ({
    id: index,
    name: index === 0 ? '合成心智' : '作品标题名称',
    stage: autoStages[index % autoStages.length],
    layers,
    timestamp: `2026-11-15 21:40:${String(21 - index).padStart(2, '0')}`,
  }));
  const autoProjectStorageKey = 'phanty-movie-auto-projects-state';
  try {
    const saved = JSON.parse(localStorage.getItem(autoProjectStorageKey) || '{}');
    if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
      for (let index = autoProjects.length - 1; index >= 0; index--) {
        const project = autoProjects[index];
        const state = saved[project.id];
        if (!state || typeof state !== 'object') continue;
        if (state.deleted === true) { autoProjects.splice(index, 1); continue; }
        if (typeof state.name === 'string' && state.name.trim()) project.name = state.name.trim();
        if (typeof state.cover === 'string' && /^data:image\/(?:png|jpeg|jpg|gif|webp);base64,[a-z\d+/=]+$/i.test(state.cover)) project.cover = state.cover;
      }
    }
  } catch {}
  const autoGrid = document.querySelector('#auto-project-grid');
  const escapeAutoProject = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
  function saveAutoProject(project, changes) {
    const saved = JSON.parse(localStorage.getItem(autoProjectStorageKey) || '{}');
    const state = saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : {};
    const next = { ...state, [project.id]: { ...state[project.id], ...changes } };
    localStorage.setItem(autoProjectStorageKey, JSON.stringify(next));
  }
  function autoCoverMarkup() {
    return '<img class="auto-project-uploaded-cover" src="./assets/default-covers/v2/my-projects-default.png" alt="" />';
  }
  function renderAutoProjects() {
    const search = document.querySelector('#auto-project-search').value.trim().toLowerCase();
    const stage = document.querySelector('#auto-project-status').value;
    const descending = document.querySelector('#auto-project-sort').value === 'desc';
    const projects = autoProjects.filter(project =>
      project.name.toLowerCase().includes(search) && (stage === 'all' || project.stage === stage)
    ).sort((a, b) => descending ? b.timestamp.localeCompare(a.timestamp) : a.timestamp.localeCompare(b.timestamp));
    autoGrid.innerHTML = projects.map(project => `
      <article class="auto-project-card">
        <button type="button" class="auto-project-cover" data-auto-preview="${project.id}" aria-label="预览${escapeAutoProject(project.name)}">
          ${autoCoverMarkup(project)}
          <span class="auto-status">${project.stage}</span>
        </button>
        <div class="auto-project-info">
          <div class="auto-project-title-row"><strong title="${escapeAutoProject(project.name)}">${escapeAutoProject(project.name)}</strong><button class="auto-project-more" type="button" data-auto-more="${project.id}" aria-label="${escapeAutoProject(project.name)}的更多操作" aria-haspopup="menu" aria-expanded="false"><img src="./assets/icons/more.svg" alt="" /></button></div>
          <div class="auto-project-meta"><time datetime="${project.timestamp.replace(' ', 'T')}">创建时间 ${escapeAutoProject(project.timestamp)}</time></div>
        </div>
      </article>`).join('');
    document.querySelector('#auto-projects-empty').hidden = projects.length > 0;
  }
  document.querySelectorAll('#auto-movie-view .auto-filter').forEach(filter => {
    AccountUI.enhanceSelects(filter);
    const select = filter.querySelector('select');
    const trigger = document.querySelector(`#${select.id}-trigger`);
    trigger.classList.add('home-ui-sort-trigger');
    if (select.id === 'auto-project-status') trigger.classList.add('is-filter');
    trigger.addEventListener('click', () => {
      document.querySelector(`#${select.id}-menu`)?.classList.add('home-ui-sort-menu');
    });
  });
  document.querySelector('#auto-project-search').addEventListener('input', renderAutoProjects);
  document.querySelector('#auto-project-sort').addEventListener('change', renderAutoProjects);
  document.querySelector('#auto-project-status').addEventListener('change', renderAutoProjects);
  const autoActionDialog = document.querySelector('#auto-project-action-dialog');
  const autoActionForm = document.querySelector('#auto-project-action-form');
  const autoActionName = document.querySelector('#auto-project-action-name');
  const autoActionError = document.querySelector('#auto-project-action-error');
  const autoCoverUpload = document.querySelector('#auto-project-cover-upload');
  let autoActionProject = null;
  let autoUploadProject = null;
  function closeAutoMenu() {
    autoGrid.querySelectorAll('.auto-project-menu').forEach(menu => menu.remove());
    autoGrid.querySelectorAll('[data-auto-more][aria-expanded="true"]').forEach(button => button.setAttribute('aria-expanded', 'false'));
  }
  autoGrid.addEventListener('click', event => {
    const more = event.target.closest('[data-auto-more]');
    if (more) {
      const wasOpen = more.getAttribute('aria-expanded') === 'true';
      closeAutoMenu();
      if (wasOpen) return;
      const project = autoProjects.find(item => item.id === Number(more.dataset.autoMore));
      if (!project) return;
      const menu = document.createElement('div');
      menu.className = 'auto-project-menu';
      menu.setAttribute('role', 'menu');
      menu.setAttribute('aria-label', `${project.name}的更多操作`);
      menu.dataset.projectId = project.id;
      menu.innerHTML = `<button type="button" role="menuitem" data-auto-action="rename"><img src="./assets/icons/edit.svg" alt="" />重命名</button><button type="button" role="menuitem" data-auto-action="delete"><img src="./assets/icons/trash.svg" alt="" />删除</button><button type="button" role="menuitem" data-auto-action="upload"><img src="./assets/icons/image.svg" alt="" />上传封面</button>`;
      more.closest('.auto-project-info').append(menu);
      more.setAttribute('aria-expanded', 'true');
      return;
    }
    const action = event.target.closest('[data-auto-action]');
    if (action) {
      const project = autoProjects.find(item => item.id === Number(action.closest('.auto-project-menu').dataset.projectId));
      const opener = action.closest('.auto-project-card').querySelector('[data-auto-more]');
      closeAutoMenu();
      if (!project) return;
      if (action.dataset.autoAction === 'upload') {
        autoUploadProject = project;
        autoCoverUpload.value = '';
        autoCoverUpload.click();
        return;
      }
      autoActionProject = project;
      autoActionForm.dataset.action = action.dataset.autoAction;
      const deleting = action.dataset.autoAction === 'delete';
      autoActionForm.reset();
      autoActionName.value = project.name;
      autoActionName.closest('.project-create-name-field').hidden = deleting;
      autoActionError.hidden = true;
      autoActionName.removeAttribute('aria-invalid');
      document.querySelector('#auto-project-action-title').textContent = deleting ? '删除项目' : '重命名项目';
      document.querySelector('#auto-project-action-icon').src = `./assets/icons/${deleting ? 'trash' : 'edit'}.svg`;
      document.querySelector('#auto-project-action-message').textContent = deleting ? `确定删除「${project.name}」吗？删除后无法恢复。` : '';
      document.querySelector('#auto-project-action-message').hidden = !deleting;
      document.querySelector('#auto-project-action-confirm').textContent = deleting ? '删除项目' : '保存';
      autoActionDialog.showModal();
      (deleting ? autoActionDialog.querySelector('[data-close-auto-action]') : autoActionName).focus();
      return;
    }
    const button = event.target.closest('[data-auto-preview]');
    if (!button) return;
    const project = autoProjects.find(item => item.id === Number(button.dataset.autoPreview));
    if (!project) return;
    closeAutoMenu();
    openDialog(project.name);
    const cover = button.querySelector('.work-cover, .auto-project-uploaded-cover')?.cloneNode(true);
    if (cover) content.append(cover);
    const details = document.createElement('p');
    details.textContent = `创建时间 ${project.timestamp} · ${project.stage}`;
    const note = document.createElement('p');
    note.textContent = '当前展示设计稿示例项目，生成任务尚未接入。';
    content.append(details, note);
  });
  document.addEventListener('pointerdown', event => {
    if (!event.target.closest('#auto-project-grid .auto-project-menu, #auto-project-grid [data-auto-more]')) closeAutoMenu();
  });
  document.addEventListener('keydown', event => { if (event.key === 'Escape') closeAutoMenu(); });
  autoActionDialog.querySelectorAll('[data-close-auto-action]').forEach(button => button.addEventListener('click', () => autoActionDialog.close()));
  autoActionDialog.addEventListener('close', () => {
    const project = autoActionProject;
    autoActionProject = null;
    if (project) (autoGrid.querySelector(`[data-auto-more="${project.id}"]`) || autoGrid.querySelector('[data-auto-more]'))?.focus({ preventScroll: true });
  });
  autoActionName.addEventListener('input', () => { autoActionError.hidden = true; autoActionName.removeAttribute('aria-invalid'); });
  autoActionForm.addEventListener('submit', event => {
    event.preventDefault();
    if (!autoActionProject) return;
    const deleting = autoActionForm.dataset.action === 'delete';
    const name = autoActionName.value.trim();
    if (!deleting && !name) {
      autoActionError.textContent = '请输入项目名称';
      autoActionError.hidden = false;
      autoActionName.setAttribute('aria-invalid', 'true');
      autoActionName.focus();
      return;
    }
    try { saveAutoProject(autoActionProject, deleting ? { deleted: true } : { name }); }
    catch { autoActionError.textContent = '保存失败，请重试'; autoActionError.hidden = false; return; }
    if (deleting) autoProjects.splice(autoProjects.indexOf(autoActionProject), 1);
    else autoActionProject.name = name;
    renderAutoProjects();
    autoActionDialog.close();
    toast(deleting ? '项目已删除' : '项目名称已更新');
  });
  autoCoverUpload.addEventListener('change', async () => {
    const file = autoCoverUpload.files?.[0];
    const project = autoUploadProject;
    autoUploadProject = null;
    if (!file || !project) return;
    if (!['image/png', 'image/jpeg', 'image/gif', 'image/webp'].includes(file.type)) return toast('请选择 PNG、JPG、GIF 或 WebP 图片');
    if (file.size > 3 * 1024 * 1024) return toast('封面图片不能超过 3MB');
    try {
      const cover = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
      if (!/^data:image\/(?:png|jpeg|jpg|gif|webp);base64,[a-z\d+/=]+$/i.test(cover)) throw new Error('invalid cover');
      saveAutoProject(project, { cover });
      project.cover = cover;
      renderAutoProjects();
      toast('封面已更新');
    } catch { toast('封面保存失败，请更换更小的图片重试'); }
  });
  renderAutoProjects();

  const agentView = document.querySelector('#movie-agent-view');
  const agentFrame = document.querySelector('#movie-agent-frame');
  const autoView = document.querySelector('#auto-movie-view');
  const autoButton = document.querySelector('[data-home-view="auto"]');
  const projectsView = document.querySelector('#my-projects-view');
  const projectsButton = document.querySelector('[data-home-view="projects"]');
  const projectsGrid = document.querySelector('#my-projects-grid');
  const projectsSearch = document.querySelector('#my-projects-search');
  const projectsSort = document.querySelector('#my-projects-sort');
  AccountUI.enhanceSelects(document.querySelector('.my-projects-sort'));
  const projectsSortTrigger = document.querySelector('#my-projects-sort-trigger');
  projectsSortTrigger.classList.add('home-ui-sort-trigger');
  projectsSortTrigger.addEventListener('click', () => {
    const menu = document.querySelector('#my-projects-sort-menu');
    if (menu) menu.classList.add('home-ui-sort-menu');
  });
  const batchButton = document.querySelector('#my-projects-batch');
  const selectedProjects = new Set();
  let batchProjects = false;
  const projectStorageKey = 'phanty-movie-projects-state';
  function loadMyProjects() {
    try {
      const saved = localStorage.getItem(projectStorageKey);
      if (!saved) return [];
      const parsed = JSON.parse(saved);
      return Array.isArray(parsed) ? parsed : [];
    } catch { return []; }
  }
  const escapeProject = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
  const projectCover = () => './assets/default-covers/v2/my-projects-default.png';
  const projectCreatedAt = project => {
    const stamp = String(project.timestamp ?? '');
    const normalized = stamp.replace(/^(\d{4})年(\d{1,2})月(\d{1,2})日/, (_, year, month, day) => `${year}/${month.padStart(2, '0')}/${day.padStart(2, '0')}`).replace(/^(\d{4})-(\d{1,2})-(\d{1,2})/, (_, year, month, day) => `${year}/${month.padStart(2, '0')}/${day.padStart(2, '0')}`);
    return escapeProject(normalized || '—');
  };
  function projectCardMarkup(project, withActions = false) {
    const id = escapeProject(project.id);
    const name = escapeProject(project.name);
    const cover = projectCover(project);
    const selected = selectedProjects.has(String(project.id));
    return `<article class="my-project-card${withActions && selected ? ' is-selected' : ''}">
        ${withActions && batchProjects ? `<button type="button" class="my-project-check" data-my-select="${id}" aria-label="选择${name}" aria-pressed="${selected}"></button>` : ''}
        <button type="button" class="my-project-cover-open" data-my-open="${id}" aria-label="打开项目：${name}">${cover ? `<img class="my-project-cover" src="${escapeProject(cover)}" alt="" />` : '<span class="my-project-cover my-project-cover-empty" aria-hidden="true"></span>'}</button>
        <div class="my-project-card-body"><div class="my-project-title-row"><button type="button" class="my-project-open" data-my-open="${id}">${name}</button>${withActions ? `<button type="button" class="my-project-more" data-my-more="${id}" aria-label="${name}的更多操作" aria-haspopup="menu" aria-expanded="false"><img src="./assets/icons/more.svg" alt="" /></button>` : ''}</div>
        <div class="my-project-dates">创建时间：${projectCreatedAt(project)}</div>
        <div class="my-project-footer"><span class="my-project-tags">${project.ratio ? `<span>${escapeProject(String(project.ratio).split(' ')[0])}</span>` : ''}${project.style ? `<span>${escapeProject(project.style)}</span>` : ''}</span></div></div>
      </article>`;
  }
  function renderRecentlyOpened() {
    const section = document.querySelector('#recently-opened');
    if (!DemoAuth.loggedIn()) { section.hidden = true; return; }
    const projects = loadMyProjects().filter(project => project.id).sort((a, b) => String(b.lastOpenedAt || b.timestamp || '').localeCompare(String(a.lastOpenedAt || a.timestamp || ''))).slice(0, 4);
    section.hidden = projects.length === 0;
    document.querySelector('#recently-opened-grid').innerHTML = projects.map(project => projectCardMarkup(project, true)).join('');
  }
  function renderMyProjects() {
    const all = loadMyProjects();
    const search = projectsSearch.value.trim().toLowerCase();
    const sort = projectsSort.value;
    const filtered = all.filter(project => String(project.name ?? '').toLowerCase().includes(search));
    filtered.sort((a, b) => sort === 'opened'
      ? String(b.lastOpenedAt || b.timestamp || '').localeCompare(String(a.lastOpenedAt || a.timestamp || ''))
      : String(b.timestamp ?? '').localeCompare(String(a.timestamp ?? '')));
    projectsGrid.innerHTML = filtered.map(project => projectCardMarkup(project, true)).join('');
    document.querySelector('#my-projects-empty').hidden = all.length !== 0;
    document.querySelector('#my-projects-no-results').hidden = all.length === 0 || filtered.length !== 0;
    document.querySelector('#my-projects-batch-tools').hidden = !batchProjects || all.length === 0;
    document.querySelector('#my-projects-selected-count').textContent = `已选择 ${selectedProjects.size} 项`;
    const visibleIds = [...projectsGrid.querySelectorAll('[data-my-select]')].map(button => button.dataset.mySelect);
    const allVisibleSelected = visibleIds.length > 0 && visibleIds.every(id => selectedProjects.has(id));
    const selectAllButton = document.querySelector('#my-projects-select-all');
    selectAllButton.textContent = allVisibleSelected ? '取消全选' : '全选';
    selectAllButton.setAttribute('aria-pressed', String(allVisibleSelected));
  }
  const projectActionDialog = document.querySelector('#project-action-dialog');
  const projectActionForm = document.querySelector('#project-action-form');
  const projectActionName = document.querySelector('#project-action-name');
  const projectActionError = document.querySelector('#project-action-error');
  let projectActionContext = null;
  function openProjectActionDialog(action, ids, opener) {
    const projects = loadMyProjects().filter(project => ids.includes(String(project.id)));
    if (!projects.length) return toast('项目不存在或已被删除');
    const deleting = action === 'delete';
    projectActionContext = { action, ids: projects.map(project => String(project.id)), opener,
      grid: opener?.closest('#recently-opened-grid') ? '#recently-opened-grid' : '#my-projects-grid' };
    document.querySelectorAll('.my-project-menu').forEach(menu => menu.remove());
    document.querySelectorAll('[data-my-more][aria-expanded="true"]').forEach(button => button.setAttribute('aria-expanded', 'false'));
    projectActionForm.reset();
    projectActionError.hidden = true;
    projectActionName.removeAttribute('aria-invalid');
    projectActionName.disabled = deleting;
    projectActionName.value = projects[0].name || '';
    document.querySelector('#project-action-name-field').hidden = deleting;
    document.querySelector('#project-action-title').textContent = deleting ? '删除项目' : '重命名项目';
    document.querySelector('#project-action-icon').src = `./assets/icons/${deleting ? 'trash' : 'edit'}.svg`;
    document.querySelector('#confirm-project-action').textContent = deleting ? '删除项目' : '保存';
    const message = document.querySelector('#project-action-message');
    message.hidden = !deleting;
    message.textContent = deleting ? (projects.length === 1 ? `确定删除「${projects[0].name}」吗？删除后无法恢复。` : `确定删除选中的 ${projects.length} 个项目吗？删除后无法恢复。`) : '';
    if (deleting) projectActionDialog.setAttribute('aria-describedby', 'project-action-message');
    else projectActionDialog.removeAttribute('aria-describedby');
    projectActionDialog.showModal();
    if (deleting) projectActionDialog.querySelector('.workflow-name-cancel').focus();
    else { projectActionName.focus(); projectActionName.select(); }
  }
  projectActionDialog.querySelectorAll('[data-close-project-action]').forEach(button => button.addEventListener('click', () => projectActionDialog.close()));
  projectActionDialog.addEventListener('click', event => {
    if (event.target !== projectActionDialog) return;
    const box = projectActionDialog.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) projectActionDialog.close();
  });
  projectActionDialog.addEventListener('close', () => {
    const context = projectActionContext;
    projectActionContext = null;
    if (!context) return;
    const moreButtons = [...document.querySelectorAll(`${context.grid} [data-my-more]`)];
    const fallback = moreButtons.find(button => button.dataset.myMore === context.ids[0]) || moreButtons[0]
      || document.querySelector(location.hash === '#/projects' ? '[data-my-project-create]' : mode === 'canvas' ? '#create-canvas-project' : '#create-project');
    (context.opener?.isConnected && context.opener.getClientRects().length ? context.opener : fallback)?.focus({ preventScroll: true });
  });
  projectActionName.addEventListener('input', () => { projectActionError.hidden = true; projectActionName.removeAttribute('aria-invalid'); });
  projectActionForm.addEventListener('submit', event => {
    event.preventDefault();
    const context = projectActionContext;
    if (!context || !requireLogin()) return;
    const name = projectActionName.value.trim();
    if (context.action === 'rename' && !name) {
      projectActionError.textContent = '请输入项目名称';
      projectActionError.hidden = false;
      projectActionName.setAttribute('aria-invalid', 'true');
      projectActionName.focus();
      return;
    }
    const projects = loadMyProjects();
    const project = projects.find(item => String(item.id) === context.ids[0]);
    if (context.action === 'rename' && !project) {
      projectActionError.textContent = '项目不存在或已被删除';
      projectActionError.hidden = false;
      return;
    }
    const next = context.action === 'delete' ? projects.filter(item => !context.ids.includes(String(item.id))) : projects;
    if (context.action === 'rename') project.name = name;
    try { localStorage.setItem(projectStorageKey, JSON.stringify(next)); }
    catch { projectActionError.textContent = '保存失败，请重试'; projectActionError.hidden = false; return; }
    if (context.action === 'delete') context.ids.forEach(id => selectedProjects.delete(id));
    renderMyProjects();
    renderRecentlyOpened();
    projectActionDialog.close();
    toast(context.action === 'delete' ? '项目已删除' : '项目名称已更新');
  });
  projectsSearch.addEventListener('input', renderMyProjects);
  projectsSort.addEventListener('change', renderMyProjects);
  batchButton.addEventListener('click', () => {
    batchProjects = !batchProjects;
    selectedProjects.clear();
    batchButton.setAttribute('aria-pressed', String(batchProjects));
    batchButton.querySelector('span').textContent = batchProjects ? '取消管理' : '批量管理';
    renderMyProjects();
  });
  document.querySelector('#my-projects-select-all').addEventListener('click', () => {
    const ids = [...projectsGrid.querySelectorAll('[data-my-select]')].map(button => button.dataset.mySelect);
    if (ids.length && ids.every(id => selectedProjects.has(id))) ids.forEach(id => selectedProjects.delete(id));
    else ids.forEach(id => selectedProjects.add(id));
    renderMyProjects();
  });
  document.querySelector('#my-projects-delete').addEventListener('click', event => {
    if (!selectedProjects.size) return toast('请先选择项目');
    openProjectActionDialog('delete', [...selectedProjects], event.currentTarget);
  });
  function handleProjectCardClick(event) {
    const select = event.target.closest('[data-my-select]');
    if (select) {
      if (selectedProjects.has(select.dataset.mySelect)) selectedProjects.delete(select.dataset.mySelect);
      else selectedProjects.add(select.dataset.mySelect);
      renderMyProjects();
      return;
    }
    const more = event.target.closest('[data-my-more]');
    if (more) {
      const wasOpen = more.getAttribute('aria-expanded') === 'true';
      document.querySelectorAll('#my-projects-grid .my-project-menu, #recently-opened-grid .my-project-menu').forEach(menu => menu.remove());
      document.querySelectorAll('#my-projects-grid .my-project-more[aria-expanded="true"], #recently-opened-grid .my-project-more[aria-expanded="true"]').forEach(button => button.setAttribute('aria-expanded', 'false'));
      if (wasOpen) return;
      const menu = document.createElement('div');
      menu.className = 'my-project-menu';
      menu.setAttribute('role', 'menu');
      menu.setAttribute('aria-label', `${more.closest('.my-project-card').querySelector('.my-project-open').textContent}的更多操作`);
      menu.innerHTML = `<button type="button" role="menuitem" data-my-action="upload"><img src="./assets/icons/image.svg" alt="" />上传封面</button>
        <button type="button" role="menuitem" data-my-action="rename"><img src="./assets/icons/edit.svg" alt="" />重命名</button>
        <button type="button" role="menuitem" data-my-action="delete"><img src="./assets/icons/trash.svg" alt="" />删除</button>`;
      menu.dataset.projectId = more.dataset.myMore;
      more.parentElement.append(menu);
      more.setAttribute('aria-expanded', 'true');
      return;
    }
    const action = event.target.closest('[data-my-action]');
    if (action) {
      if (!requireLogin()) return;
      const id = action.closest('.my-project-menu').dataset.projectId;
      if (['rename', 'delete'].includes(action.dataset.myAction)) {
        const opener = action.closest('.my-project-card').querySelector('[data-my-more]');
        openProjectActionDialog(action.dataset.myAction, [id], opener);
        return;
      }
      location.href = `./index.html?from=new-home&project-action=${encodeURIComponent(action.dataset.myAction)}&project-id=${encodeURIComponent(id)}#/projects`;
      return;
    }
    const open = event.target.closest('[data-my-open]');
    if (open && requireLogin()) location.href = `./index.html?from=new-home#/project/${encodeURIComponent(open.dataset.myOpen)}/workflow`;
  }
  projectsGrid.addEventListener('click', handleProjectCardClick);
  document.querySelector('#recently-opened-grid').addEventListener('click', handleProjectCardClick);
  document.addEventListener('click', event => {
    if (!event.target.closest('.my-project-more, .my-project-menu')) {
      document.querySelectorAll('#my-projects-grid .my-project-menu, #recently-opened-grid .my-project-menu').forEach(menu => menu.remove());
      document.querySelectorAll('#my-projects-grid .my-project-more[aria-expanded="true"], #recently-opened-grid .my-project-more[aria-expanded="true"]').forEach(button => button.setAttribute('aria-expanded', 'false'));
    }
  });
  document.querySelectorAll('[data-my-project-create]').forEach(button => button.addEventListener('click', () => {
    openProjectCreateDialog('canvas');
  }));
  const homeMain = document.querySelector('.main-content');
  const composerGroup = document.querySelector('.composer-group');
  const homeCreation = document.querySelector('.creation');
  const autoComposer = document.querySelector('#auto-movie-composer');
  const homeLink = document.querySelector('.sidebar .nav-item[href="./new-home.html"]');
  const agentButton = document.querySelector('[data-home-view="agent"]');
  let homeScroll = 0;
  let homeMode = mode;
  let previousView = 'home';
  function setHomeView() {
    if (['#/projects', '#/team-assets'].includes(location.hash) && !DemoAuth.loggedIn()) {
      requireLogin();
      return;
    }
    document.querySelector('#toolbox-panel').hidden = true;
    document.querySelector('#toolbox-trigger').setAttribute('aria-expanded', 'false');
    document.querySelector('#toolbox-trigger').classList.remove('active');
    const isAgent = location.hash === '#/movie-agent';
    const isAuto = location.hash === '#/auto-movie';
    const isProjects = location.hash === '#/projects';
    const isTeam = location.hash === '#/team-assets';
    const isMaterials = location.hash === '#/materials';
    const view = isAgent ? 'agent' : isAuto ? 'auto' : isProjects ? 'projects' : isTeam ? 'team' : isMaterials ? 'materials' : 'home';
    if (previousView === 'home' && view !== 'home') {
      homeScroll = window.scrollY;
      homeMode = mode;
    }
    closePicker();
    hideDotLight();
    document.body.classList.toggle('is-secondary-view', view !== 'home');
    document.body.classList.toggle('is-movie-agent', isAgent);
    document.body.classList.toggle('is-auto-movie', isAuto);
    document.body.classList.toggle('is-my-projects', isProjects);
    if (isAuto) {
      if (composerGroup.parentElement !== autoComposer) autoComposer.append(composerGroup);
      setMode('workflow');
    } else if (view === 'home' && composerGroup.parentElement !== homeCreation) {
      homeCreation.append(composerGroup);
      setMode(homeMode);
    }
    const prompt = isAuto
      ? '粘贴小说、短剧剧本或剧本梗概，AI 将把内容拆解成适合生成视频的剧本段落。'
      : '上传或粘贴剧本，开始您的创作旅程';
    input.placeholder = prompt;
    document.querySelector('.story-prompt').textContent = prompt;
    createProjectButton.textContent = isAuto ? '开启成片' : '创建项目';
    homeMain.hidden = view !== 'home';
    autoView.hidden = !isAuto;
    projectsView.hidden = !isProjects;
    document.querySelector('#team-library-view').hidden = !isTeam;
    document.querySelector('#materials-view').hidden = !isMaterials;
    document.body.classList.toggle('is-team-library', isTeam || isMaterials);
    if (isProjects) renderMyProjects();
    if (view === 'home') renderRecentlyOpened();
    agentView.hidden = false;
    agentView.inert = !isAgent;
    document.querySelector('.sculpture-position').hidden = view !== 'home';
    document.body.style.overflow = isAgent ? 'hidden' : '';
    for (const [button, active] of [[homeLink, view === 'home'], [projectsButton, isProjects], [agentButton, isAgent], [autoButton, isAuto], [document.querySelector('[data-home-view=team]'), isTeam], [document.querySelector('[data-home-view=materials]'), isMaterials]]) {
      button.classList.toggle('active', active);
      if (active) button.setAttribute('aria-current', 'page');
      else button.removeAttribute('aria-current');
    }
    document.title = isAgent ? 'Movie Agent · PhanthyMovie' : isAuto ? '一键成片 · PhanthyMovie' : isProjects ? '我的项目 · PhanthyMovie' : isTeam ? '团队资产库 · PhanthyMovie' : isMaterials ? '素材广场 · PhanthyMovie' : 'PhanthyMovie · 新首页预览';
    if (isAgent && !agentFrame.hasAttribute('src')) {
      agentFrame.src = './index.html?embed=movie-agent&v=agent-home-1#/movie-agent';
    } else if (isAgent && previousView !== 'agent') {
      showMovieAgentHome();
    }
    window.scrollTo(0, view === 'home' ? homeScroll : 0);
    previousView = view;
  }
  document.querySelector('[data-home-view=team]').addEventListener('click', () => { if (requireLogin(new URL('./new-home.html#/team-assets', location.href).href)) location.hash = '/team-assets'; });
  document.querySelector('[data-home-view=materials]').addEventListener('click', () => { location.hash = '/materials'; });
  document.querySelector('#team-library-view').addEventListener('click', event => {
    const action = event.target.closest('[data-team-unavailable-action]');
    if (!action) return;
    const params = new URLSearchParams({ from: 'new-home', 'account-action': action.dataset.teamUnavailableAction });
    location.href = `./index.html?${params}#/team-management`;
  });
  const toolboxTrigger = document.querySelector('#toolbox-trigger');
  const toolboxPanel = document.querySelector('#toolbox-panel');
  const toolboxVideoViewport = toolboxPanel.querySelector('.toolbox-panel-body');
  const toolboxVideos = [...toolboxPanel.querySelectorAll('video')];
  const visibleToolboxVideos = new Set();
  const syncToolboxVideos = () => {
    toolboxVideos.forEach(video => {
      if (!toolboxPanel.hidden && !document.hidden && !reducedMotion.matches && visibleToolboxVideos.has(video)) {
        if (video.paused) video.play().catch(() => { /* The poster remains available if playback is blocked. */ });
      } else video.pause();
    });
  };
  const toolboxVideoObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting && entry.intersectionRatio >= .25) visibleToolboxVideos.add(entry.target);
      else visibleToolboxVideos.delete(entry.target);
    });
    syncToolboxVideos();
  }, { root: toolboxVideoViewport, threshold: [0, .25] });
  toolboxVideos.forEach(video => toolboxVideoObserver.observe(video));
  new MutationObserver(syncToolboxVideos).observe(toolboxPanel, { attributes: true, attributeFilter: ['hidden'] });
  document.addEventListener('visibilitychange', syncToolboxVideos);
  reducedMotion.addEventListener('change', syncToolboxVideos);
  const closeToolbox = () => {
    if (toolboxPanel.hidden) return;
    toolboxPanel.hidden = true;
    toolboxTrigger.setAttribute('aria-expanded', 'false');
    toolboxTrigger.classList.remove('active');
  };
  toolboxTrigger.addEventListener('click', () => {
    const opening = toolboxPanel.hidden;
    toolboxPanel.hidden = !opening;
    toolboxTrigger.setAttribute('aria-expanded', String(opening));
    toolboxTrigger.classList.toggle('active', opening);
  });
  document.addEventListener('keydown', event => { if (event.key === 'Escape' && !toolboxPanel.hidden) { closeToolbox(); toolboxTrigger.focus(); } });
  document.addEventListener('click', event => { if (!toolboxPanel.hidden && !toolboxPanel.contains(event.target) && !toolboxTrigger.contains(event.target)) closeToolbox(); });
  toolboxPanel.querySelectorAll('[data-tool-name]').forEach(button => button.addEventListener('click', () => {
    if (!requireLogin()) return;
    toast(`${button.dataset.toolName}：请在画布中使用该工具`);
  }));
  const teamGalleryToggle = document.querySelector('#team-library-toggle');
  teamGalleryToggle.addEventListener('click', () => {
    const gallery = document.querySelector('#team-library-gallery');
    const showingGallery = gallery.hidden;
    gallery.hidden = !showingGallery;
    document.querySelector('.team-library-unavailable').hidden = showingGallery;
    teamGalleryToggle.setAttribute('aria-pressed', String(showingGallery));
    teamGalleryToggle.textContent = showingGallery ? '预览未开通' : '预览已开通';
  });
  document.querySelector('.recently-opened-more').addEventListener('click', event => {
    if (!DemoAuth.loggedIn()) { event.preventDefault(); DemoAuth.login(new URL('./new-home.html#/projects', location.href).href); }
  });
  projectsButton.addEventListener('click', () => { if (requireLogin(new URL('./new-home.html#/projects', location.href).href)) location.hash = '/projects'; });
  autoButton.addEventListener('click', () => { location.hash = '/auto-movie'; });
  capabilityGrid.querySelector('[data-home-view="auto"]').addEventListener('click', () => { location.hash = '/auto-movie'; });
  agentFrame.addEventListener('load', () => {
    if (location.hash === '#/movie-agent') showMovieAgentHome();
    agentView.classList.add('is-loaded');
    try {
      agentFrame.contentDocument.addEventListener('pointermove', event => {
        if (event.pointerType === 'touch') return;
        pointerClientX = event.clientX + agentFrame.getBoundingClientRect().left;
        pointerClientY = event.clientY + agentFrame.getBoundingClientRect().top;
        updateDotLight();
      }, { passive: true });
      agentFrame.contentDocument.addEventListener('pointerleave', hideDotLight);
    } catch { hideDotLight(); }
  });
  agentButton.addEventListener('click', enterMovieAgentHome);
  homeLink.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    location.hash = '/home';
  });
  window.addEventListener('hashchange', setHomeView);
  setHomeView();
  requestAnimationFrame(() => requestAnimationFrame(() => document.body.classList.add('view-transition-ready')));
})();
