/* Shared account primitives with display-only interaction state; no account persistence. */
const AccountUI = (() => {
  const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const paths = {
    nickname:'<path d="m4 16 1 4 4-1L20 8l-5-5Z"/><path d="m12 6 5 5"/>',
    account:'<circle cx="12" cy="8" r="4"/><path d="M4 21v-3a8 8 0 0 1 16 0v3"/>',
    phone:'<rect x="6" y="2" width="12" height="20" rx="2"/><path d="M10 18h4"/>',
    email:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 6 9 7 9-7"/>',
    password:'<rect x="4" y="10" width="16" height="12" rx="2"/><path d="M7 10V7a5 5 0 0 1 10 0v3M12 15v3"/>',
    team:'<circle cx="9" cy="7" r="3"/><path d="M2 21v-3a7 7 0 0 1 14 0v3M16 4a3 3 0 0 1 0 6m2 4a6 6 0 0 1 4 6"/>',
    prefix:'<path d="M9 3 7 21M17 3l-2 18M3 9h18M2 15h18"/>',
    invoice:'<path d="M6 3h12v18l-3-2-3 2-3-2-3 2Z"/><path d="M9 8h6m-6 4h6m-6 4h3"/>',
    enterprise:'<path d="M12 2 21 6v6c0 5-9 10-9 10S3 17 3 12V6Z"/><path d="m8 12 3 3 5-6"/>',
    key:'<circle cx="8" cy="15" r="4"/><path d="m11 12 8-8m-3 3 2 2m-5 1 2 2"/>',
    adjust:'<path d="M4 7h7m4 0h5M4 17h4m4 0h8"/><circle cx="13" cy="7" r="2"/><circle cx="10" cy="17" r="2"/>',
    ban:'<circle cx="12" cy="12" r="9"/><path d="m6 6 12 12"/>',
    gift:'<path d="M3 8h18v4H3zM5 12v9h14v-9M12 8v13"/><path d="M12 8H8a3 3 0 1 1 3-3zm0 0h4a3 3 0 1 0-3-3z"/>',
    eye:'<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
    eyeClosed:'<path d="M3 8s3 6 9 6 9-6 9-6M5 11l-2 3m6-1-1 4m7-4 1 4m3-6 2 3"/>',
    cube:'<path d="m12 2 9 5v10l-9 5-9-5V7l9-5Zm0 10v10M3 7l9 5 9-5"/>',
    search:'<circle cx="10" cy="10" r="6"/><path d="m15 15 5 5"/>',
    plug:'<path d="M7 2v6m10-6v6M4 8h16v3a8 8 0 0 1-16 0ZM12 19v4"/>'
  };
  const icon = (name, className='au-icon') => `<svg class="${escape(className)}" viewBox="0 0 24 24" aria-hidden="true">${paths[name] || paths.account}</svg>`;
  function dialog({id,title,body,footer='',className='',titleIcon=''}) {
    const old=document.getElementById(id);if(old){if(old.open)old.close();old.remove();}
    const element=document.createElement('dialog');element.id=id;element.className=`au-dialog au-scope ${className}`;
    element.setAttribute('aria-labelledby',`${id}-title`);
    element.innerHTML=`<header><h2 id="${escape(id)}-title">${titleIcon?icon(titleIcon,'au-dialog-title-icon'):''}${escape(title)}</h2><button class="au-close" type="button" data-center-close aria-label="关闭">×</button></header><div class="ac-dialog-body">${body}</div>${footer?`<footer>${footer}</footer>`:''}`;
    document.body.append(element);element.querySelectorAll('[data-center-close]').forEach(button=>button.onclick=()=>element.close());
    element.addEventListener('click',event=>{if(event.target===element)element.close();});
    element.addEventListener('close',()=>element.remove(),{once:true});element.showModal();return element;
  }
  let activeSelect=null;
  function select({trigger,id,options,value,mode='filter',onSelect,onClose=()=>{}}) {
    activeSelect?.close(false);
    const menu=document.createElement('div');menu.id=id;menu.className=`as-model-picker au-scope${mode==='filter'?' wl-filter-menu':''}`;
    menu.setAttribute('popover','auto');menu.setAttribute('role','listbox');menu.setAttribute('aria-label',trigger.getAttribute('aria-label') || '请选择');
    menu.innerHTML=options.map((option,index)=>`<button type="button" role="option" aria-selected="${option.value===value}" class="as-model-option ${mode==='filter'?'wl-filter-option':''} ${option.value===value?'is-selected':''}" ${mode==='model'?`data-model-value="${escape(option.value)}"`:`data-wallet-filter-value="${escape(option.value)}"`} tabindex="${option.value===value?'0':'-1'}"${option.description?` aria-describedby="${escape(id)}-description-${index}"`:''}>${mode==='model'?icon('cube'):''}<span class="as-model-option-copy"><strong>${escape(option.label)}</strong>${option.description?`<small id="${escape(id)}-description-${index}" class="as-model-description ${option.alwaysDescribe?'is-global':''}">${escape(option.description)}</small>`:''}</span><span class="as-model-check" aria-hidden="true">${option.value===value?'✓':''}</span></button>`).join('');
    (trigger.closest('dialog') || document.body).append(menu);
    let closed=false;
    const control={menu,trigger,close(restoreFocus=true){if(closed)return;closed=true;if(activeSelect===control)activeSelect=null;trigger.setAttribute('aria-expanded','false');trigger.removeAttribute('aria-controls');if(menu.matches(':popover-open'))menu.hidePopover();menu.remove();onClose();if(restoreFocus&&trigger.isConnected)trigger.focus({preventScroll:true});},position(){
      if(!trigger.isConnected){control.close(false);return;}
      const rect=trigger.getBoundingClientRect(),margin=12,gap=mode==='model'?10:8,maxHeight=mode==='model'?330:280;
      if(rect.bottom<=margin||rect.top>=innerHeight-margin){control.close(false);return;}
      const width=Math.min(rect.width,innerWidth-margin*2);menu.style.width=`${width}px`;
      const below=Math.max(0,innerHeight-rect.bottom-gap-margin),above=Math.max(0,rect.top-gap-margin);
      const up=below<Math.min(menu.scrollHeight+2,maxHeight)&&above>below;
      menu.style.maxHeight=`${Math.min(maxHeight,up?above:below)}px`;menu.style.left=`${Math.max(margin,Math.min(rect.left,innerWidth-width-margin))}px`;
      menu.style.top=up?'auto':`${rect.bottom+gap}px`;menu.style.bottom=up?`${innerHeight-rect.top+gap}px`:'auto';
    }};
    activeSelect=control;trigger.setAttribute('aria-expanded','true');trigger.setAttribute('aria-controls',id);menu.showPopover();control.position();
    const buttons=[...menu.querySelectorAll('[role="option"]')];
    const focus=index=>{buttons.forEach((button,i)=>button.tabIndex=i===index?0:-1);const button=buttons[index];button.focus({preventScroll:true});if(button.offsetTop<menu.scrollTop)menu.scrollTop=button.offsetTop;else if(button.offsetTop+button.offsetHeight>menu.scrollTop+menu.clientHeight)menu.scrollTop=button.offsetTop+button.offsetHeight-menu.clientHeight;};
    buttons.forEach((button,index)=>button.onclick=()=>{const next=options[index].value;control.close(false);onSelect(next);});
    menu.addEventListener('keydown',event=>{if(!buttons.length){if(event.key==='Escape')control.close();return;}const index=buttons.indexOf(document.activeElement);let next;
      if(event.key==='ArrowDown')next=(index+1)%buttons.length;if(event.key==='ArrowUp')next=(index-1+buttons.length)%buttons.length;if(event.key==='Home')next=0;if(event.key==='End')next=buttons.length-1;
      if(next!==undefined){event.preventDefault();focus(next);}if(event.key==='Escape'){event.preventDefault();control.close();}if(event.key==='Tab')control.close(false);
    });
    menu.addEventListener('toggle',event=>{if(event.newState==='closed')control.close(false);});if(buttons.length)focus(Math.max(0,options.findIndex(option=>option.value===value)));else menu.innerHTML='<div class="ac-empty">暂无可选项</div>';return control;
  }
  window.addEventListener('resize',()=>activeSelect?.position());
  window.addEventListener('scroll',event=>{if(activeSelect&&!activeSelect.menu.contains(event.target))activeSelect.position();},true);
  window.addEventListener('hashchange',()=>activeSelect?.close(false));
  function togglePassword(button,field) {const visible=field.type==='password';field.type=visible?'text':'password';button.innerHTML=icon(visible?'eye':'eyeClosed');button.setAttribute('aria-pressed',String(visible));button.setAttribute('aria-label',`${visible?'隐藏':'显示'}${field.labels[0]?.textContent || '密码'}`);}
  function multiSelect(root,{options,values=[]}) {
    const selected=new Set(values.map(String));
    root.innerHTML='<div class="au-multi-field"><div class="au-multi-values"></div><button type="button" class="au-multi-trigger" aria-label="选择所属项目" aria-expanded="false">⌄</button></div><div class="au-multi-menu au-scrollbar" hidden><label class="ac-search">'+icon('search','au-search-icon')+'<input type="search" placeholder="搜索项目" aria-label="搜索项目"></label><div class="au-multi-options"></div></div>';
    const field=root.querySelector('.au-multi-field'),display=root.querySelector('.au-multi-values'),trigger=root.querySelector('.au-multi-trigger'),menu=root.querySelector('.au-multi-menu'),search=menu.querySelector('input'),list=menu.querySelector('.au-multi-options');menu.setAttribute('popover','auto');menu.hidden=false;
    function render(){const chosen=options.filter(o=>selected.has(String(o.value)));display.innerHTML=chosen.length?chosen.slice(0,2).map(o=>`<span class="au-multi-chip">${escape(o.label)}<button type="button" data-remove="${escape(o.value)}" aria-label="移除 ${escape(o.label)}">×</button></span>`).join('')+(chosen.length>2?`<span class="au-multi-count">+${chosen.length-2}</span>`:''):'<span class="au-multi-placeholder">暂不分配项目</span>';const filtered=options.filter(o=>o.label.toLowerCase().includes(search.value.trim().toLowerCase()));list.innerHTML=filtered.length?filtered.map(o=>`<label class="au-multi-option"><input type="checkbox" value="${escape(o.value)}" ${selected.has(String(o.value))?'checked':''}><span>${escape(o.label)}</span></label>`).join(''):`<p class="au-multi-empty">${options.length?'没有找到匹配的项目':'暂无项目'}</p>`;}
    function close(){if(menu.matches(':popover-open'))menu.hidePopover();trigger.setAttribute('aria-expanded','false');}
    trigger.onclick=()=>{if(menu.matches(':popover-open')){close();return;}search.value='';render();menu.showPopover();const rect=field.getBoundingClientRect(),below=innerHeight-rect.bottom-12,above=rect.top-12,up=below<230&&above>below;menu.style.width=`${rect.width}px`;menu.style.left=`${rect.left}px`;menu.style.top=up?'auto':`${rect.bottom+6}px`;menu.style.bottom=up?`${innerHeight-rect.top+6}px`:'auto';menu.style.maxHeight=`${Math.min(230,(up?above:below)-6)}px`;trigger.setAttribute('aria-expanded','true');search.focus();};
    field.onclick=e=>{const remove=e.target.closest('[data-remove]');if(remove){selected.delete(remove.dataset.remove);render();}else if(e.target!==trigger)trigger.click();};
    search.oninput=render;list.onchange=e=>{if(e.target.matches('input')){e.target.checked?selected.add(e.target.value):selected.delete(e.target.value);render();}};
    root.addEventListener('keydown',e=>{if(e.key==='Escape'&&menu.matches(':popover-open')){e.preventDefault();e.stopPropagation();close();trigger.focus();}});menu.addEventListener('toggle',e=>{if(e.newState==='closed')trigger.setAttribute('aria-expanded','false');});
    document.addEventListener('click',function dismiss(e){if(!root.isConnected){document.removeEventListener('click',dismiss);return;}if(!root.contains(e.target))close();});
    render();return {getValue:()=>options.filter(o=>selected.has(String(o.value))).map(o=>String(o.value))};
  }
  function profile(profile) {return `<section class="as-card as-profile"><div class="as-card-heading"><h2>个人资料</h2></div>
      <div class="as-profile-summary"><button class="as-avatar" data-account-action="avatar" aria-label="修改头像"><img src="${escape(profile.avatar)}" alt="个人头像" /><span>更换头像</span></button>
        <div class="as-profile-identity"><div class="as-profile-name"><strong>${escape(profile.nickname)}</strong>${profile.enterpriseDiscount===true?'<span class="as-enterprise-label"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 2 17 5v5c0 4-7 8-7 8s-7-4-7-8V5Z"/><path d="m6.5 10 2.3 2.3 4.7-4.6"/></svg>企业级折扣</span>':''}</div><span class="as-profile-membership">${escape(profile.membership)}<small class="as-membership-expiry">578天</small></span></div>
      </div>
      <div class="as-detail-row"><span>昵称</span><strong>${escape(profile.nickname)}</strong><button data-account-edit="nickname">修改</button></div>
      <div class="as-detail-row as-profile-credits"><span>星钻余额</span><strong>${Number(profile.credits ?? 2000).toLocaleString('zh-CN')}</strong></div>
    </section>`;}
  function securitySummary(profile, {isSub=false, previewLabel='预览状态'}={}) {
    const row = (kind, label) => `<div class="as-detail-row"><span>${label}</span><strong>${escape(profile[kind] || '未绑定')}</strong><button type="button" data-account-security-action="${kind}">${profile[kind] ? '换绑' : '绑定'}</button></div>`;
    return `<section class="as-card as-security-card"><div class="as-card-heading as-security-heading"><h2>账号与安全</h2>${isSub?'':`<button type="button" class="as-model-trigger as-security-preview" data-security-preview aria-label="预览账号安全状态" aria-haspopup="listbox" aria-expanded="false"><span>${escape(previewLabel)}</span><span aria-hidden="true">⌄</span></button>`}</div>${isSub?`<div class="as-detail-row"><span>账号</span><strong>${escape(profile.account)}</strong><button type="button" data-account-action="copy">复制</button><button type="button" data-account-edit="account">修改</button></div><div class="as-detail-row"><span>所属团队</span><strong>${escape(profile.team)}</strong></div>`:`<div class="as-detail-row"><span>账号</span><strong>${escape(profile.loginAccount || profile.phone || profile.email || '未设置')}</strong><button type="button" data-account-security-action="account">修改</button></div>`+row('phone','手机号')+row('email','邮箱')}<div class="as-detail-row"><span>登录密码</span><strong>${profile.passwordSet?'已设置':'未设置'}</strong><button type="button" data-account-security-action="password">${profile.passwordSet?'修改':'设置'}</button></div></section>`;
  }
  // Display-only membership schedule; consumers may supply membershipSchedule.
  const membershipDemo = {current:{name:'个人进阶版',days:29},queued:[{name:'个人标准版',days:24}],autoRenew:true};
  const cancelledMembershipRenewals = new Set();
  function membershipState(profile={}) {
    const source=profile.membershipSchedule || membershipDemo;
    const days=value=>Math.max(0,Math.floor(Number(value)||0));
    return {current:{name:String(source.current?.name || membershipDemo.current.name),days:days(source.current?.days)},queued:(Array.isArray(source.queued)?source.queued:[]).filter(item=>Number(item.days)>0).map(item=>({name:String(item.name || '会员'),days:days(item.days)})),autoRenew:source.autoRenew===true&&!cancelledMembershipRenewals.has(String(source.current?.name || membershipDemo.current.name))};
  }
  function membershipValue(profile={},className='') {
    const state=membershipState(profile);
    return `<button type="button" class="au-membership-trigger ${escape(className)}" data-membership-detail="${escape(JSON.stringify(state))}" aria-label="${escape(state.current.name)}，剩余${state.current.days}天，查看会员详情"><strong>${escape(state.current.name)}<svg class="au-membership-help" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 0 1 5 .4c0 1.7-2.5 2-2.5 3.6M12 17h.01"/></svg></strong><span>${state.current.days}天</span></button>`;
  }
  function syncMembershipCard(card,profile={}) {
    if (!card) return;
    card.innerHTML=membershipValue(profile);
  }
  let membershipTip=null,membershipAnchor=null,membershipHideTimer;
  function closeMembershipTip() {
    clearTimeout(membershipHideTimer);
    if(membershipTip?.matches(':popover-open'))membershipTip.hidePopover();
    membershipAnchor?.removeAttribute('aria-describedby');
    membershipAnchor=null;
  }
  function positionMembershipTip() {
    if(!membershipAnchor?.isConnected || !membershipAnchor.getClientRects().length){closeMembershipTip();return;}
    const r=membershipAnchor.getBoundingClientRect(),tip=membershipTip.getBoundingClientRect(),gap=8,margin=12;
    if(r.bottom<=0 || r.top>=innerHeight){closeMembershipTip();return;}
    const panel=membershipAnchor.closest('.avatar-panel'),panelRect=panel?.getBoundingClientRect();
    const beside=panelRect && panelRect.left-tip.width-gap>=margin;
    membershipTip.style.left=`${Math.max(margin,Math.min(beside?panelRect.left-tip.width-gap:r.left,innerWidth-tip.width-margin))}px`;
    const below=innerHeight-r.bottom-gap-margin,up=below<tip.height&&r.top-margin-gap>below;
    membershipTip.style.top=`${Math.max(margin,Math.min(beside?r.top:(up?r.top-tip.height-gap:r.bottom+gap),innerHeight-tip.height-margin))}px`;
  }
  function openMembershipTip(anchor) {
    clearTimeout(membershipHideTimer);
    if(membershipAnchor===anchor && membershipTip?.matches(':popover-open'))return;
    closeMembershipTip();
    let state;try{state=JSON.parse(anchor.dataset.membershipDetail);}catch{return;}
    if(!membershipTip){
      membershipTip=document.createElement('div');membershipTip.id='au-membership-tooltip';membershipTip.className='au-membership-tooltip au-scope';membershipTip.setAttribute('role','dialog');membershipTip.setAttribute('aria-label','会员详情');membershipTip.setAttribute('popover','manual');document.body.append(membershipTip);
      // Reading/clicking this detached layer must not dismiss its parent avatar menu.
      membershipTip.addEventListener('click',event=>{event.stopPropagation();if(event.target.closest('[data-cancel-membership-renewal]'))confirmMembershipRenewalCancellation();});
      membershipTip.addEventListener('pointerenter',()=>clearTimeout(membershipHideTimer));
      membershipTip.addEventListener('focusin',()=>clearTimeout(membershipHideTimer));
      membershipTip.addEventListener('focusout',event=>{if(!membershipTip.contains(event.relatedTarget))membershipHideTimer=setTimeout(closeMembershipTip,160);});
      membershipTip.addEventListener('pointerleave',event=>{if(event.pointerType!=='touch'&&!membershipTip.contains(document.activeElement))membershipHideTimer=setTimeout(closeMembershipTip,160);});
    }
    membershipAnchor=anchor;
    const queued=state.queued || [];
    membershipTip.innerHTML=`<div class="au-membership-tip-heading"><strong>会员详情</strong><div class="au-membership-renewal-group"><span class="au-membership-renewal${state.autoRenew?' is-renewing':''}">${state.autoRenew?'连续包月中':'未开启自动续费'}</span>${state.autoRenew?'<button type="button" class="au-link au-membership-cancel" data-cancel-membership-renewal>取消</button>':''}</div></div><div class="au-membership-tip-row"><div><strong>${escape(state.current.name)}</strong><span>当前生效</span></div><strong>剩余 ${Number(state.current.days)} 天</strong></div>${queued.map(item=>`<div class="au-membership-tip-row is-queued"><div><strong>${escape(item.name)}</strong><span>高等级会员失效后生效</span></div><strong>剩余 ${Number(item.days)} 天</strong></div>`).join('')}`;
    anchor.setAttribute('aria-describedby',membershipTip.id);membershipTip.showPopover();positionMembershipTip();
  }
  function confirmMembershipRenewalCancellation() {
    const anchor=membershipAnchor;
    if(!anchor)return;
    let current;try{current=JSON.parse(anchor.dataset.membershipDetail);}catch{return;}
    if(!current.autoRenew)return;
    const inAvatar=!!anchor.closest('#avatar-panel');
    closeMembershipTip();
    const confirmation=dialog({id:'au-cancel-membership-renewal',title:'取消连续包月？',className:'au-compact-dialog',body:'<p class="au-hint">取消后不再自动扣款，已购买的会员时长不受影响。</p>',footer:'<button type="button" class="au-button is-secondary" data-center-close>暂不取消</button><button type="button" class="au-button" data-confirm-cancel-renewal>确认取消</button>'});
    // Modal interaction must not be treated as an outside click/Escape by the avatar menu.
    confirmation.addEventListener('click',event=>event.stopPropagation());
    confirmation.addEventListener('keydown',event=>{if(event.key==='Escape')event.stopPropagation();});
    confirmation.querySelector('[data-confirm-cancel-renewal]').onclick=()=>{
      current.autoRenew=false;
      cancelledMembershipRenewals.add(current.current.name);
      document.querySelectorAll('.au-membership-trigger').forEach(trigger=>{let data;try{data=JSON.parse(trigger.dataset.membershipDetail);}catch{return;}if(data.current.name===current.current.name){data.autoRenew=false;trigger.dataset.membershipDetail=JSON.stringify(data);}});
      window.dispatchEvent(new CustomEvent('membership-renewal-cancelled',{detail:current}));
      confirmation.close();
    };
    confirmation.addEventListener('close',()=>{
      const nextAnchor=anchor.isConnected?anchor:document.querySelector(inAvatar?'#avatar-panel .au-membership-trigger':'.wl-member-value.au-membership-trigger');
      if(nextAnchor?.getClientRects().length){nextAnchor.focus({preventScroll:true});openMembershipTip(nextAnchor);}
    },{once:true});
  }
  document.addEventListener('pointerover',event=>{const anchor=event.target.closest('.au-membership-trigger');if(anchor&&event.pointerType!=='touch')openMembershipTip(anchor);});
  document.addEventListener('pointerout',event=>{const anchor=event.target.closest('.au-membership-trigger');if(event.pointerType!=='touch'&&anchor&&anchor===membershipAnchor&&!anchor.contains(event.relatedTarget))membershipHideTimer=setTimeout(closeMembershipTip,160);});
  // Touch focus precedes its synthesized click; opening here can cover the tap target.
  let membershipTouchFocus=false;
  document.addEventListener('pointerdown',event=>{membershipTouchFocus=event.pointerType==='touch';},true);
  document.addEventListener('keydown',()=>{membershipTouchFocus=false;},true);
  document.addEventListener('focusin',event=>{const anchor=event.target.closest('.au-membership-trigger');if(anchor&&!membershipTouchFocus)openMembershipTip(anchor);});
  document.addEventListener('focusout',event=>{const anchor=event.target.closest('.au-membership-trigger');if(!membershipTouchFocus&&anchor&&anchor===membershipAnchor&&!membershipTip?.matches(':hover')&&!membershipTip?.contains(event.relatedTarget))membershipHideTimer=setTimeout(closeMembershipTip,160);});
  document.addEventListener('click',event=>{const anchor=event.target.closest('.au-membership-trigger');if(anchor){openMembershipTip(anchor);return;}if(!membershipTip?.contains(event.target))closeMembershipTip();});
  document.addEventListener('keydown',event=>{if(event.key==='Escape'&&membershipAnchor){event.preventDefault();event.stopImmediatePropagation();closeMembershipTip();}},true);
  window.addEventListener('resize',()=>{if(membershipAnchor)positionMembershipTip();});
  window.addEventListener('scroll',()=>{if(membershipAnchor)positionMembershipTip();},true);
  window.addEventListener('hashchange',closeMembershipTip);
  window.addEventListener('membership-preview-change',()=>{cancelledMembershipRenewals.clear();closeMembershipTip();});
  function walletSummary(profile, summary, visible=true) {
    const amount=value=>visible?Number(value).toLocaleString('zh-CN'):'••••';
    const badge=profile.enterpriseDiscount===true?`<span class="wl-enterprise-label">${icon('enterprise')}企业级折扣</span>`:'';
    return `<section class="wl-balance wl-summary"><div class="wl-summary-member"><span class="wl-metric-label">当前会员</span>${membershipValue(profile,'wl-member-value')}${badge}</div><div class="wl-summary-metric"><span class="wl-metric-label">团队星钻余额 <button type="button" class="wl-visibility" data-wallet-action="visibility" aria-label="${visible?'隐藏余额':'显示余额'}" aria-pressed="${visible}">${icon(visible?'eye':'eyeClosed')}</button></span><strong>${amount(summary.total)}</strong><small>星钻</small></div><div class="wl-summary-metric"><span class="wl-metric-label">可分配金额</span><strong>${amount(summary.available)}</strong><small>星钻</small></div><button type="button" class="au-button au-recharge-button" data-wallet-action="recharge">${icon('gift')}<span>充值中心</span></button></section>`;
  }
  function nextMemberAccount(prefix, members) {
    const used=new Set(members.map(member=>member.account));let serial=1,account;
    do {account=`${prefix||'phanthymovie'}-${String(serial++).padStart(3,'0')}@phanthymovie.com`;} while(used.has(account));
    return account;
  }
  function enhanceSelects(root) {
    root.querySelectorAll('select.au-field').forEach(native=>{
      if(native.dataset.auEnhanced)return;native.dataset.auEnhanced='true';
      const trigger=document.createElement('button');trigger.type='button';trigger.id=`${native.id}-trigger`;trigger.className='as-model-trigger ac-filter-trigger au-select-trigger';
      trigger.setAttribute('aria-label',native.getAttribute('aria-label') || native.labels[0]?.childNodes[0]?.textContent.trim() || '请选择');trigger.setAttribute('aria-haspopup','listbox');trigger.setAttribute('aria-expanded','false');trigger.disabled=native.disabled;
      const update=()=>{trigger.innerHTML=`<span class="wl-filter-label">${escape(native.selectedOptions[0]?.textContent||'请选择')}</span><span aria-hidden="true">⌄</span>`;};
      native.hidden=true;native.after(trigger);update();native.addEventListener('change',update);
      let opened;trigger.onclick=()=>{if(opened){opened.close();return;}opened=select({trigger,id:`${native.id}-menu`,value:native.value,options:[...native.options].filter(option=>!option.disabled).map(option=>({value:option.value,label:option.textContent})),onSelect:value=>{native.value=value;native.dispatchEvent(new Event('change',{bubbles:true}));trigger.focus({preventScroll:true});},onClose:()=>opened=null});};
    });
  }
  return {escape,icon,dialog,select,multiSelect,togglePassword,profile,securitySummary,walletSummary,enhanceSelects,nextMemberAccount,membershipState,membershipValue,syncMembershipCard};
})();
