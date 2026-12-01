(() => {
  if (!document.documentElement.classList.contains('movie-agent-embed')) return;

  const content = document.querySelector('#workflow-model-chat-content');
  if (!content) return;

  const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let frame = 0;
  let active = false;
  let x = 0;
  let y = 0;
  let targetX = 0;
  let targetY = 0;
  let conversation = null;

  function currentConversation() {
    const current = content.querySelector('.model-chat-conversation');
    if (current !== conversation) {
      hide();
      conversation = current;
    }
    return current;
  }

  function draw() {
    frame = 0;
    const ease = reducedMotion.matches ? 1 : .2;
    x += (targetX - x) * ease;
    y += (targetY - y) * ease;
    const current = currentConversation();
    if (!current) return;
    current.style.setProperty('--dot-light-x', `${x.toFixed(2)}px`);
    current.style.setProperty('--dot-light-y', `${y.toFixed(2)}px`);
    if (active && Math.hypot(targetX - x, targetY - y) > .2) {
      frame = requestAnimationFrame(draw);
    }
  }

  function hide() {
    active = false;
    conversation?.style.setProperty('--movie-agent-light-opacity', '0');
    cancelAnimationFrame(frame);
    frame = 0;
  }

  function move(event) {
    if (event.pointerType === 'touch' || !finePointer.matches || document.hidden) {
      hide();
      return;
    }
    const current = currentConversation();
    if (!current) return;
    const rect = current.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX >= rect.right || event.clientY < rect.top || event.clientY >= rect.bottom) {
      hide();
      return;
    }
    targetX = event.clientX - rect.left - 12;
    targetY = event.clientY - rect.top + 287;
    if (!active) {
      x = targetX;
      y = targetY;
    }
    active = true;
    conversation.style.setProperty('--movie-agent-light-opacity', '.46');
    if (!frame) frame = requestAnimationFrame(draw);
  }

  document.addEventListener('pointermove', move, { passive: true });
  content.addEventListener('pointerleave', hide);
  document.documentElement.addEventListener('pointerleave', hide);
  window.addEventListener('blur', hide);
  document.addEventListener('visibilitychange', () => { if (document.hidden) hide(); });
  window.addEventListener('resize', hide);
  finePointer.addEventListener('change', hide);
})();
