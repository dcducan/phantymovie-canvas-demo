/* Header help uses the avatar menu's shared surface and menu rows. */
(() => {
  const trigger = document.querySelector('.home-header-book');
  if (!trigger) return;
  const menu = document.createElement('div');
  menu.id = 'header-help-menu';
  menu.className = 'avatar-panel header-help-menu';
  menu.hidden = true;
  menu.setAttribute('role', 'menu');
  menu.setAttribute('aria-label', '帮助');
  const icon = paths => `<svg viewBox="0 0 24 24" aria-hidden="true">${paths}</svg>`;
  menu.innerHTML = `<div class="avatar-links">
    <button type="button" role="menuitem" data-help="manual"><img src="./assets/new-home/book-open-text.svg" alt="" /><span>产品手册</span></button>
    <button type="button" role="menuitem" data-help="contact"><img src="./assets/new-home/support.svg" alt="" /><span>联系我们</span></button>
    <button type="button" role="menuitem" data-help="tour" hidden>${icon('<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5Z"/>')}<span>新手引导</span><span class="header-help-progress" aria-live="polite"></span><span class="header-help-status" aria-hidden="true"></span></button>
  </div>`;
  document.body.append(menu);
  trigger.setAttribute('aria-haspopup', 'menu');
  trigger.setAttribute('aria-controls', menu.id);
  trigger.setAttribute('aria-expanded', 'false');
  const tourButton = menu.querySelector('[data-help="tour"]');
  const items = () => [...menu.querySelectorAll('[role="menuitem"]')].filter(el => !el.hidden);
  function sync() {
    const state = window.WorkspaceOnboarding?.getState();
    tourButton.hidden = !state;
    if (!state) return;
    const count = Math.min(state.completed, state.total);
    menu.querySelector('.header-help-progress').textContent = `${count}/${state.total}`;
    const status = menu.querySelector('.header-help-status');
    status.classList.toggle('is-complete', count === state.total);
    status.style.setProperty('--tour-progress', `${count / state.total * 100}%`);
    tourButton.setAttribute('aria-label', `新手引导，已完成 ${count}/${state.total}`);
  }
  function position() {
    const rect = trigger.getBoundingClientRect();
    const gap = 12;
    menu.style.right = `${Math.max(gap, Math.min(innerWidth - rect.right, innerWidth - menu.offsetWidth - gap))}px`;
    menu.style.top = `${rect.bottom + 12}px`;
    menu.style.maxHeight = `${Math.max(80, innerHeight - rect.bottom - 24)}px`;
  }
  function close(focus = false) {
    menu.hidden = true;
    menu.classList.remove('is-open');
    trigger.setAttribute('aria-expanded', 'false');
    if (focus) trigger.focus();
  }
  function open() {
    for (const other of document.querySelectorAll('#avatar-trigger, button[aria-label="提醒"]')) {
      if (other.getAttribute('aria-expanded') === 'true') other.click();
    }
    sync();
    menu.hidden = false;
    menu.classList.add('is-open');
    position();
    trigger.setAttribute('aria-expanded', 'true');
  }
  trigger.addEventListener('click', () => menu.hidden ? open() : close());
  trigger.addEventListener('keydown', event => {
    if (!['ArrowDown', 'ArrowUp'].includes(event.key)) return;
    event.preventDefault(); open();
    const buttons = items();
    buttons[event.key === 'ArrowDown' ? 0 : buttons.length - 1].focus();
  });
  menu.addEventListener('keydown', event => {
    const buttons = items();
    const index = buttons.indexOf(document.activeElement);
    if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
      event.preventDefault();
      const next = event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1 : (index + (event.key === 'ArrowDown' ? 1 : -1) + buttons.length) % buttons.length;
      buttons[next].focus();
    }
  });
  menu.addEventListener('click', event => {
    const button = event.target.closest('[data-help]');
    if (!button || button.dataset.help !== 'tour') return;
    close();
    window.WorkspaceOnboarding?.start();
  });
  document.addEventListener('click', event => { if (!menu.contains(event.target) && !trigger.contains(event.target)) close(); });
  document.addEventListener('keydown', event => { if (event.key === 'Escape' && !menu.hidden) { event.preventDefault(); close(true); } });
  document.addEventListener('focusin', event => { if (!menu.hidden && !menu.contains(event.target) && !trigger.contains(event.target)) close(); });
  window.addEventListener('resize', () => { if (!menu.hidden) position(); });
  window.addEventListener('hashchange', () => close());
  window.addEventListener('workspace-onboarding-change', () => { sync(); if (!menu.hidden) position(); });
})();
