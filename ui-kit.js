/* Gallery data is isolated demo state. Component behavior is shared with the product. */
(async()=>{
  const $=selector=>document.querySelector(selector);
  const demoProfile={nickname:'Sunny',membership:'个人标准版',credits:2000,enterpriseDiscount:true,avatar:'assets/images/avatar-sunny.jpg'};
  let sourceDocument=null,tab='expense',source='credits',status='all',period='全部',query='',toastTimer,selectControl;
  function notify(message){$('#kit-toast').textContent=message;$('#kit-toast').classList.add('is-visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#kit-toast').classList.remove('is-visible'),2400);}
  const swatches=[['页面','--au-page'],['卡片','--au-surface'],['控件','--au-field'],['主操作','--au-accent'],['链接','--au-link'],['链接悬停','--au-link-hover'],['错误','--au-error'],['警示','--au-warning']];
  const tokens=getComputedStyle(document.documentElement);
  $('#kit-swatches').innerHTML=swatches.map(([label,key])=>`<div class="kit-swatch"><div style="background:var(${key})"></div><strong>${label}</strong><code>${tokens.getPropertyValue(key).trim().toUpperCase()}</code></div>`).join('');
  function renderProfile(){ $('#kit-profile-stage').innerHTML=AccountUI.profile(demoProfile); }
  renderProfile();
  const securityPreview=createAccountSecurityPreview({onChange:renderSecurityPreview,onNotify:notify});
  function renderSecurityPreview(){const root=$('#kit-security-stage');root.innerHTML=securityPreview.card();securityPreview.connect(root.querySelector('.as-security-card'));}
  renderSecurityPreview();
  let walletPreviewVisible=true;
  function renderWalletSummary(){document.getElementById('kit-wallet-stage').innerHTML=AccountUI.walletSummary(demoProfile,{total:28000,available:28000},walletPreviewVisible);}
  renderWalletSummary();
  document.getElementById('kit-wallet-stage').addEventListener('click',event=>{if(event.target.closest('[data-wallet-action="recharge"]'))notify('充值中心示例');else if(event.target.closest('[data-wallet-action="visibility"]')){walletPreviewVisible=!walletPreviewVisible;renderWalletSummary();}});
  AccountUI.enhanceSelects(document);
  AccountUI.multiSelect($('#kit-multi-project'),{options:[{value:'neon',label:'霓虹魅影：东京'},{value:'ink',label:'墨境追踪'},{value:'summit',label:'峰顶全景'}],values:['neon']});
  $('#kit-enterprise').onchange=event=>{demoProfile.enterpriseDiscount=event.target.checked;const badge=$('#avatar-enterprise-badge');if(badge)badge.hidden=!demoProfile.enterpriseDiscount;renderProfile();renderWalletSummary();};
  try{
    const response=await fetch('./index.html');if(!response.ok)throw Error('menu source unavailable');sourceDocument=new DOMParser().parseFromString(await response.text(),'text/html');
    const menu=sourceDocument.getElementById('avatar-panel').cloneNode(true);menu.querySelector('.avatar-view-switch')?.remove();menu.classList.add('is-open');$('#kit-menu-stage').replaceChildren(menu);$('#avatar-enterprise-badge').hidden=false;
    AccountUI.syncMembershipCard(menu.querySelector('.avatar-stat-card'),demoProfile);
    const balances=menu.querySelectorAll('.avatar-balance-card strong');balances[0].textContent='28,000';balances[1].textContent='28,000';
    menu.addEventListener('click',event=>{const button=event.target.closest('button');if(!button)return;
      if(button.matches('.au-membership-trigger'))return;
      if(button.id==='avatar-password-later'){menu.querySelector('.avatar-notice').hidden=true;return;}
      const kind=button.dataset.accountMenu;
      if(kind==='invoice'){openDemo('invoice');return;}if(kind==='watermark'){openDemo('rules');return;}if(button.id==='contact-support-trigger'){openDemo('contact');return;}if(button.dataset.walletEntry){openDemo('drawer');return;}if(button.id==='avatar-password-setup'){openDemo('password');return;}
      notify(`${button.textContent.trim()} · 组件演示`);
    });
  }catch(error){$('#kit-menu-stage').innerHTML='<p class="au-error">菜单示例加载失败，请通过本地服务打开组件库。</p>';}
  $('#kit-profile-stage').addEventListener('click',event=>{if(event.target.closest('[data-account-edit]'))openDemo('nickname');else if(event.target.closest('[data-account-action="avatar"]'))notify('产品中点击头像可选择图片');});
  $('#kit-team-note').oninput=event=>$('#kit-team-note-count').textContent=`${event.target.value.length}/100`;
  $('#project-name').oninput=event=>$('#name-count').textContent=`${event.target.value.length} / 30`;
  $('#kit-password-toggle').innerHTML=AccountUI.icon('eyeClosed');$('#kit-password-toggle').onclick=event=>AccountUI.togglePassword(event.currentTarget,$('#kit-password'));
  $('#kit-send-code').onclick=event=>{const button=event.currentTarget;let seconds=60;button.disabled=true;button.textContent=`${seconds}s 后重新获取`;const timer=setInterval(()=>{seconds--;button.textContent=seconds>0?`${seconds}s 后重新获取`:'重新获取';if(seconds===0){clearInterval(timer);button.disabled=false;}},1000);};
  $('#kit-search-icon').innerHTML=AccountUI.icon('search');
  document.querySelector('.ac-search input').oninput=event=>{query=event.target.value.trim();renderRecords();};
  $('#kit-model').onclick=event=>{
    const trigger=event.currentTarget;if(selectControl?.trigger===trigger){selectControl.close();return;}
    selectControl=AccountUI.select({trigger,id:'kit-model-menu',mode:'model',value:trigger.dataset.value||'',options:[{value:'',label:'跟随全局（GPT-5.4）',description:'沿用全局配置的模型',alwaysDescribe:true},{value:'gemini',label:'Phan Gemini 3.1 Pro',description:'文本生成，适用于剧本拆解与镜头规划'},{value:'flash',label:'Phan Gemini 3.1 Flash Lite',description:'文本生成，支持对话与内容创作'},{value:'doubao',label:'Doubao 2.0 Pro',description:'文本生成，适用于中文创作与提示词编写'}],onSelect:value=>{trigger.dataset.value=value;trigger.firstElementChild.textContent={'':'跟随全局（GPT-5.4）',gemini:'Phan Gemini 3.1 Pro',flash:'Phan Gemini 3.1 Flash Lite',doubao:'Doubao 2.0 Pro'}[value];trigger.focus();},onClose:()=>selectControl=null});
  };
  $('#kit-filter').onclick=event=>{
    const trigger=event.currentTarget;if(selectControl?.trigger===trigger){selectControl.close();return;}
    const options=[{value:'all',label:'全部状态'},...({expense:[['done','已完成'],['returned','已退回'],['pending','处理中']],recharge:[['pending','待支付'],['done','已支付']],grant:[['done','已到账'],['failed','赠送失败']]}[tab].map(([value,label])=>({value,label})))];
    selectControl=AccountUI.select({trigger,id:'kit-filter-menu',value:status,options,onSelect:value=>{status=value;trigger.firstElementChild.textContent=options.find(option=>option.value===value).label;trigger.focus();renderRecords();},onClose:()=>selectControl=null});
  };
  $('#demo-switch').onclick=event=>{const button=event.currentTarget;button.setAttribute('aria-checked',String(button.getAttribute('aria-checked')!=='true'));};
  function setupTabs(selector,select){const buttons=[...document.querySelectorAll(selector)];const activate=button=>{buttons.forEach(item=>{const active=item===button;item.classList.toggle('is-active',active);item.setAttribute('aria-selected',String(active));item.tabIndex=active?0:-1;});select(button);};buttons.forEach((button,index)=>{button.onclick=()=>activate(button);button.onkeydown=event=>{let next;if(event.key==='ArrowRight')next=(index+1)%buttons.length;if(event.key==='ArrowLeft')next=(index-1+buttons.length)%buttons.length;if(event.key==='Home')next=0;if(event.key==='End')next=buttons.length-1;if(next!==undefined){event.preventDefault();activate(buttons[next]);buttons[next].focus();}};});}
  setupTabs('[data-filter]',button=>{tab=button.dataset.filter;status='all';$('#kit-filter .wl-filter-label').textContent='全部状态';renderRecords();});setupTabs('[data-mode]',button=>{source=button.dataset.mode;renderRecords();});
  setupTabs('[data-kit-tab]',button=>{$('#kit-tab-result').textContent=`当前展示：${button.textContent}`;});
  document.querySelectorAll('.ac-periods button').forEach(button=>button.onclick=()=>{period=button.textContent;document.querySelectorAll('.ac-periods button').forEach(item=>{item.classList.toggle('is-active',item===button);item.setAttribute('aria-pressed',String(item===button));});renderRecords();});
  const records={expense:[['Phan Nano Image 3','峰顶全景','已完成','−20','done','今天'],['Seedance 2.0','雨夜追踪','已退回','188','returned','昨天'],['图片生成','场景探索','处理中','—','pending','今天']],recharge:[['星钻充值','2,000 星钻','已支付','¥100.00','done','今天'],['会员充值','个人标准版　2026-11-16 至 2026-12-15','已支付','¥99.00','done','昨天'],['企业级折扣充值','2,000 星钻','待支付','¥100.00','pending','昨天']],grant:[['会员开通赠送','个人标准版开通奖励','已到账','+1,000','done','今天'],['活动奖励','活动赠送未到账','赠送失败','1,000','failed','昨天']]};
  function renderRecords(){const box=$('#kit-records');if(source==='api'){box.innerHTML=`<div class="ac-api-unavailable">${AccountUI.icon('plug')}<p>您尚未接入自有API，如需要请联系客服了解详情</p><button class="au-button is-secondary" data-demo-dialog="contact">联系客服</button></div>`;$('#record-count').textContent='暂无调用';return;}
    const rows=records[tab].filter(row=>(status==='all'||row[4]===status)&&(period!=='今天'||row[5]==='今天')&&row.slice(0,2).join(' ').toLowerCase().includes(query.toLowerCase()));
    const headings=tab==='expense'?['模型 / 项目','状态','星钻数量']:tab==='recharge'?['充值内容','状态','实付金额']:['赠送原因 / 备注','状态','星钻数量'];
    box.innerHTML=`<table class="ac-table"><thead><tr>${headings.map(label=>`<th>${label}</th>`).join('')}</tr></thead><tbody>${rows.map(row=>`<tr><td><button class="ac-text-button" data-demo-dialog="detail">${row[0]}</button><small>${row[1]}</small></td><td><span class="wl-status ${row[4]==='done'?'is-success':row[4]==='returned'?'is-returned':row[4]==='pending'?'is-pending':'is-failed'}">${row[2]}</span></td><td class="ac-number">${row[3]}</td></tr>`).join('')}</tbody></table>${rows.length?'':'<div class="ac-empty"><strong>没有符合条件的记录</strong><p>试试其他时间或状态。</p><button class="ac-text-button" id="kit-reset-records">重置筛选</button></div>'}`;
    $('#record-count').textContent=`共 ${rows.length} 条记录`;
    $('#kit-reset-records')?.addEventListener('click',()=>{status='all';period='全部';query='';document.querySelector('.ac-search input').value='';$('#kit-filter .wl-filter-label').textContent='全部状态';document.querySelectorAll('.ac-periods button').forEach((button,index)=>{button.classList.toggle('is-active',index===0);button.setAttribute('aria-pressed',String(index===0));});renderRecords();});
  }
  renderRecords();
  function openDemo(kind){
    const contact=()=>{document.getElementById('kit-dialog')?.close();openDemo('contact');};
    let title='记录详情',body='',footer='',className='au-compact-dialog',titleIcon='invoice';
    if(kind==='invoice'){title='开具发票';body='<p class="au-description">如需开具对公发票，请联系客服了解详情</p>';footer='<button class="au-button is-secondary" id="kit-contact">联系客服</button>';}
    if(kind==='nickname'||kind==='password'){
      title=kind==='nickname'?'修改昵称':'修改登录密码';titleIcon=kind==='nickname'?'nickname':'password';className+=' as-dialog as-dialog-refined';
      body=`<form id="kit-form" novalidate><label class="au-label" for="kit-edit">${kind==='nickname'?'昵称':'新密码'}</label><div class="${kind==='password'?'au-password':''}"><input class="au-field" id="kit-edit" ${kind==='password'?'type="password"':'value="Sunny"'} maxlength="30" placeholder="${kind==='nickname'?'请输入昵称':'请输入至少 6 位密码'}" aria-describedby="kit-form-error">${kind==='password'?`<button class="au-password-toggle" type="button" id="kit-dialog-eye" aria-label="显示密码" aria-pressed="false" aria-controls="kit-edit">${AccountUI.icon('eyeClosed')}</button>`:''}</div><p class="au-error" id="kit-form-error" role="alert"></p></form>`;
      footer='<button class="au-button is-secondary" data-center-close>取消</button><button class="au-button" type="submit" form="kit-form">保存修改</button>';
    }
    if(kind==='prefix'){
      title='修改成员账号前缀';titleIcon='prefix';className+=' as-dialog as-dialog-refined';
      body=`<form id="kit-prefix-form"><label class="au-label" for="kit-prefix">成员账号前缀</label><input class="au-field" id="kit-prefix" maxlength="20" placeholder="例如 galaxy、huanmu-studio" aria-describedby="kit-prefix-hint"><p class="au-hint" id="kit-prefix-hint">4–20 位，以小写字母开头，可使用小写字母、数字和短横线。</p><div class="as-prefix-info"><div class="as-prefix-example"><span>下一个新成员账号示例</span><strong id="kit-prefix-example"></strong></div><div class="as-prefix-notice"><p class="au-hint">已有 3 个成员的登录账号保持不变，前缀仅对之后新建的成员生效。</p><p class="au-warning as-prefix-cooldown">如处于冷却期，将显示下次可修改日期。</p></div></div><p class="au-error" id="kit-prefix-error" role="alert"></p></form>`;
      footer='<button class="au-button is-secondary" data-center-close>取消</button><button class="au-button" type="submit" form="kit-prefix-form">确认设置</button>';
    }
    if(kind==='rules'){title='AI 生成内容水印管理规则';className='ac-watermark-dialog';titleIcon='';body='<p class="au-description">此处展示长内容规则的组件排版。实际完整文案以产品中的 AI 水印设置为准。</p><div class="ac-rule-copy"><p>规则内容左对齐、可滚动阅读，正文 14px，保留段落间距。</p><p>更详细的说明见<a class="ac-watermark-link" href="https://ncndrpwo98w2.feishu.cn/wiki/G3QKwpoitijt5ckPfPEcTTRynPc" target="_blank" rel="noopener noreferrer">phantymovie水印规范</a>。</p></div><div class="au-row"><strong>去 AI 水印</strong><button class="au-switch" id="kit-rule-switch" role="switch" aria-checked="false" aria-label="规则示例去 AI 水印"></button></div><p class="au-hint">本开关控制“AI生成”文字水印；品牌水印由账号权益决定。</p>';footer='<button class="au-button is-secondary" data-center-close>取消</button><button class="au-button" id="kit-confirm">保存设置</button>';}
    if(kind==='empty'){title='自有 API 成本';titleIcon='';body=`<div class="ac-api-unavailable">${AccountUI.icon('plug')}<p>您尚未接入自有API，如需要请联系客服了解详情</p><button class="au-button is-secondary" id="kit-contact">联系客服</button></div>`;}
    if(kind==='drawer'){title='我的消耗明细';titleIcon='';className='ac-consumption-drawer';body=`<div class="ac-segments"><button class="is-active">星钻消耗</button><button id="kit-api-tab">自有 API 成本</button></div><p class="au-hint">明细抽屉复用表格和筛选组件。团队调拨与团队消耗不展示自有 API 成本。</p><div class="ac-table-scroll">${$('#kit-records').innerHTML}</div>`;}
    if(kind==='detail'){titleIcon='';body='<dl class="ac-detail-list"><div><dt>模型</dt><dd>Phan Nano Image 3</dd></div><div><dt>项目</dt><dd>峰顶全景</dd></div><div><dt>星钻数量</dt><dd>−20</dd></div><div><dt>状态</dt><dd>成功</dd></div></dl>';footer='<button class="au-button is-secondary" data-center-close>关闭</button>';}
    if(kind==='contact'){title='联系客服';titleIcon='';body=sourceDocument?.querySelector('.contact-support-modal-body')?.outerHTML||'<p class="au-description">请通过产品右上角的联系客服入口，使用微信扫码添加客服。</p>';}
    const dialog=AccountUI.dialog({id:'kit-dialog',title,body,footer,className,titleIcon});
    dialog.querySelector('#kit-contact')?.addEventListener('click',contact);dialog.querySelector('#kit-api-tab')?.addEventListener('click',()=>{dialog.close();openDemo('empty');});
    dialog.querySelector('#kit-rule-switch')?.addEventListener('click',event=>event.currentTarget.setAttribute('aria-checked',String(event.currentTarget.getAttribute('aria-checked')!=='true')));
    dialog.querySelector('#kit-confirm')?.addEventListener('click',()=>{dialog.close();notify('示例设置已保存');});
    dialog.querySelector('#kit-dialog-eye')?.addEventListener('click',event=>AccountUI.togglePassword(event.currentTarget,dialog.querySelector('#kit-edit')));
    const prefixForm=dialog.querySelector('#kit-prefix-form');if(prefixForm){const input=dialog.querySelector('#kit-prefix');const members=[1,2,3].map(n=>({account:`phanthymovie-${String(n).padStart(3,'0')}@phanthymovie.com`}));const update=()=>{const value=input.value.trim();dialog.querySelector('#kit-prefix-error').textContent='';dialog.querySelector('#kit-prefix-example').textContent=!value||/^[a-z][a-z0-9-]{3,19}$/.test(value)?AccountUI.nextMemberAccount(value||'phanthymovie',members):'输入有效前缀后显示示例';};input.addEventListener('input',update);update();prefixForm.onsubmit=event=>{event.preventDefault();if(!/^[a-z][a-z0-9-]{3,19}$/.test(input.value.trim())){dialog.querySelector('#kit-prefix-error').textContent='请输入 4–20 位前缀，以小写字母开头，仅含小写字母、数字或短横线';input.focus();return;}dialog.close();notify('示例已保存，未修改实际团队信息');};}
    const form=dialog.querySelector('#kit-form');if(form)form.onsubmit=event=>{event.preventDefault();const input=dialog.querySelector('#kit-edit');if(!input.value.trim()||(kind==='password'&&input.value.length<6)){input.setAttribute('aria-invalid','true');dialog.querySelector('#kit-form-error').textContent=kind==='password'?'请输入至少 6 位密码':'昵称不能为空';input.focus();return;}dialog.close();notify('示例已保存，未修改实际账号资料');};
  }
  document.addEventListener('click',event=>{const action=event.target.closest('[data-demo-dialog]');if(action)openDemo(action.dataset.demoDialog);});
  $('#generate-demo').onclick=()=>notify('保存成功 · 反馈样式');$('#save-demo').onclick=()=>notify('已取消');$('#detail-demo').onclick=()=>openDemo('detail');
  const links=[...document.querySelectorAll('.kit-sidebar nav a')];const observer=new IntersectionObserver(entries=>{const visible=entries.filter(entry=>entry.isIntersecting).sort((a,b)=>a.boundingClientRect.top-b.boundingClientRect.top)[0];if(visible)links.forEach(link=>{const active=link.hash==='#'+visible.target.id;link.classList.toggle('is-active',active);if(active)link.setAttribute('aria-current','location');else link.removeAttribute('aria-current');});},{rootMargin:'-10% 0px -55% 0px'});links.forEach(link=>observer.observe(document.querySelector(link.hash)));
})();
