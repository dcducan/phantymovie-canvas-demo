/* Frontend-only campaign presentation; choices persist with existing local chat records. */
const ModelChatBenefits = (() => {
  const bubbleKey = "phanty-model-chat-benefits-seen-v1";
  let bubbleOpen = false;
  const pending = chats => {
    for (const chat of chats) {
      const index = chat.messages.findIndex(message => message.preference && message.preference.selected == null && message.media?.length >= 2);
      if (index !== -1) return { chat, index };
    }
    return null;
  };
  const dismiss = () => {
    bubbleOpen = false;
    try { localStorage.setItem(bubbleKey, "done"); } catch {}
  };
  const open = () => { bubbleOpen = true; };
  const decorate = (root, state, chat) => {
    const video = state.workflowModelChatType === "video";
    const count = Number(state.workflowModelChatVideoCount) || 1;
    const gift = '<img class="model-chat-gift-icon" src="./assets/icons/gift.svg" alt="" />';
    const badge = `<em class="model-chat-free-badge">${gift}限时免费</em>`;
    root.querySelectorAll('.is-type-picker [data-type="video"] strong').forEach(node => node.insertAdjacentHTML("beforeend", badge));
    if (video) {
      root.querySelector('.model-chat-mode-button')?.insertAdjacentHTML("beforeend", badge);
      root.querySelector('.model-chat-head > div')?.insertAdjacentHTML("beforeend", `<button class="model-chat-benefit-entry" type="button" data-model-chat-action="benefit-info">${gift} 视频生成限时福利 <b>ⓘ</b></button>`);
      const spec = root.querySelector('[data-model-chat-action="toggle-video-spec"]');
      spec?.insertAdjacentHTML("beforeend", '<span class="model-chat-bonus-inline">+1 免费</span>');
      let seen = false;
      try { seen = localStorage.getItem(bubbleKey) === "done"; } catch {}
      if (spec && (bubbleOpen || !seen)) spec.parentElement.insertAdjacentHTML("beforeend", '<aside class="model-chat-benefit-bubble" role="note" aria-label="视频生成限时福利"><button class="model-chat-benefit-close" type="button" data-model-chat-action="dismiss-benefit" aria-label="关闭活动说明">×</button><strong>每次生成，额外赠送 1 条</strong><p>每次视频生成额外赠送一条范式自研视频大模型结果，在所有生成结果中选择效果最好的一条</p><footer><span>赠送部分不额外收费</span><button type="button" data-model-chat-action="dismiss-benefit">我知道了</button></footer></aside>');
      const cost = root.querySelector('.model-chat-cost');
      if (cost) {
        cost.lastChild.textContent = String(20 * count);
        cost.title = `演示预估：${count} 条 × 20 积分，赠送 1 条不额外收费`;
      }
    }
    const articles = root.querySelectorAll('.model-chat-message');
    chat?.messages.forEach((message, messageIndex) => {
      if (!message.preference) return;
      const grid = articles[messageIndex]?.querySelector('.model-chat-media-grid');
      if (!grid) return;
      const preference = message.preference;
      const chosen = preference.selected != null;
      grid.parentElement.classList.add('model-chat-preference-group');
      grid.parentElement.dataset.preferenceMessage = messageIndex;
      grid.querySelectorAll('.model-chat-result-card').forEach((card, index) => {
        const selected = preference.selected === index;
        card.classList.toggle('is-preferred', selected);
        if (index === message.media.length - 1) card.querySelector('.model-chat-media')?.insertAdjacentHTML('beforeend', '<em class="model-chat-gift-result" title="范式自研视频大模型赠送结果">赠送</em>');
        card.querySelector('.model-chat-media-actions')?.insertAdjacentHTML('beforeend', `<button class="model-chat-prefer-button${selected ? ' is-selected' : ''}" type="button" data-model-chat-action="prefer-result" data-message-index="${messageIndex}" data-output-index="${index}" aria-pressed="${selected}" aria-label="${selected ? '已选为更好结果' : '选择这个结果更好'}" title="${selected ? '已选为更好结果' : '这个更好'}" ${preference.locked ? 'disabled' : ''}><svg class="model-chat-prefer-heart" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z" /></svg></button>`);
      });
      grid.insertAdjacentHTML('afterend', `<div class="model-chat-preference-note${chosen ? ' is-complete' : ''}" role="status"><span>${chosen ? '✓' : '♡'}</span><div><strong>${chosen ? '感谢反馈，已记录你的选择' : '哪个结果更好？'}</strong><p>${chosen ? preference.locked ? '本轮选择已完成' : '现在可以继续创作，发送前还可以更改选择。' : '选一个你更喜欢的视频，即可继续创作。'}</p></div></div>`);
    });
    if (pending(state.workflowModelChats)) {
      const send = root.querySelector('.model-chat-send');
      send?.classList.add('is-preference-blocked');
      send?.setAttribute('aria-label', '选出更好结果后继续');
      send?.setAttribute('aria-describedby', 'model-chat-preference-tooltip');
      send?.parentElement.insertAdjacentHTML('beforeend', '<span class="model-chat-preference-tooltip" id="model-chat-preference-tooltip" role="tooltip">请先选择一个更好的视频，再继续创作</span>');
    }
  };
  const reveal = root => {
    const group = root.querySelector('.model-chat-preference-group:has(.model-chat-preference-note:not(.is-complete))');
    group?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    group?.classList.remove('is-attention');
    if (group) requestAnimationFrame(() => group.classList.add('is-attention'));
  };
  return { pending, decorate, dismiss, open, reveal };
})();
