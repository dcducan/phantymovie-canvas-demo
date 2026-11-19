/* Account preview interactions. Only non-sensitive demo state is stored locally. */
const TEAM_STATE_KEY = 'phanty-team-preview-v1';
const teamDefaults = { available: 28000, members: [
  {id:'m3',name:'Member 3',account:'phanthymovie-003@phanthymovie.com',project:'p5',enabled:true,balance:0,note:''},
  {id:'m2',name:'Member 2',account:'phanthymovie-002@phanthymovie.com',project:'',enabled:true,balance:0,note:''},
  {id:'m1',name:'Member 1',account:'phanthymovie-001@phanthymovie.com',project:'',enabled:true,balance:0,note:''}
], allocations: []};
let teamState;
try { const data=JSON.parse(localStorage.getItem(TEAM_STATE_KEY));teamState=data && Array.isArray(data.members) && Array.isArray(data.allocations) && Number.isFinite(data.available) ? data : structuredClone(teamDefaults); }
catch {teamState=structuredClone(teamDefaults);}
let teamQuery='',teamProjectFilter='all',teamStatusFilter='all',teamFeaturePreviewEnabled=true;
const centerEscape = value => accountEscape(value);
function commitTeamState(next) {
  try {localStorage.setItem(TEAM_STATE_KEY,JSON.stringify(next));teamState=next;syncTeamSummary();return true;}
  catch {accountToast('保存失败，请检查浏览器存储空间');return false;}
}
function syncTeamSummary() {
  const boxes=document.querySelectorAll('.avatar-balance-card strong');
  const assigned=teamState.members.reduce((sum,m)=>sum+m.balance,0);
  if(boxes[0])boxes[0].textContent=(teamState.available+assigned).toLocaleString();
  if(boxes[1])boxes[1].textContent=teamState.available.toLocaleString();
}
function accountSurfaceDialog(id,title,body,footer='',extra='') {
  const dialog=AccountUI.dialog({id,title,body,footer,className:extra});
  AccountUI.enhanceSelects(dialog);return dialog;
}
function openWatermarkSettings() {
  const dialog=accountSurfaceDialog('watermark-settings','AI 生成内容水印管理规则',`
    <div class="ac-rule-copy"><p>欢迎您使用phantymovie的产品和服务！</p>
    <p>您申请向我们向您提供没有添加显式标识（以下或称"水印"）的AI生成合成内容之前，亦即您使用"去水印"功能之前，请您务必认真阅读并充分理解本规则。您知悉、同意并遵守以下内容的，方可使用本功能。</p>
    <p>经您提出申请，phantymovie平台可向您提供未添加前述显式标识的AI生成合成内容。请注意：您在使用网络信息内容传播服务发布该等AI生成合成内容时，需主动作出声明，并通过传播phantymovie平台提供的标识功能完成标识操作。您确认已知晓并承诺：若您未依据法律法规要求在AI生成合成内容中添加显式标识，进而引发公众混淆或误认，由此产生的全部后果及法律责任均由您自行承担。更详细的说明见<a class="ac-watermark-link" href="https://ncndrpwo98w2.feishu.cn/wiki/G3QKwpoitijt5ckPfPEcTTRynPc" target="_blank" rel="noopener noreferrer">phantymovie水印规范</a>。</p>
    <p>当您开启"去除水印"功能开关后，您通过本账号创作、生成的AI生成合成内容，将不再添加"AI生成"明水印。</p></div>
    <div class="ac-watermark-control"><div class="au-row"><strong>去 AI 水印</strong><button type="button" class="au-switch" role="switch" aria-label="去 AI 水印" aria-checked="${!accountProfile.watermark}" id="account-watermark-switch"></button></div>
    <p class="au-description">本开关控制“AI生成”文字水印；左上角 PhanthyMovie 品牌水印由账号权益决定，有免品牌水印权益时无需开启此开关即可去除品牌标识。</p>
    <p class="au-description">开启本功能开关并点击 "保存设置" 按钮，即视为您已充分知悉并同意本规则全部内容。后续您可通过 "头像 – AI水印设置" 路径调整本功能配置。</p></div>`,
    '<button class="au-button is-secondary" data-center-close>取消</button><button class="au-button" id="account-watermark-save">保存设置</button>','ac-watermark-dialog');
  const toggle=dialog.querySelector('#account-watermark-switch');
  toggle.onclick=()=>toggle.setAttribute('aria-checked',String(toggle.getAttribute('aria-checked')!=='true'));
  dialog.querySelector('#account-watermark-save').onclick=()=>{
    const previous={...accountProfile};accountProfile.watermark=toggle.getAttribute('aria-checked')!=='true';accountProfile.watermarkRulesAccepted=true;
    try {saveAccountProfile();dialog.close();if(state.currentView==='account-settings')renderAccountSettings();accountToast('水印设置已保存');}
    catch {accountProfile=previous;accountToast('保存失败，请检查浏览器存储空间');}
  };
}
function enterTeamManagement() {state.currentView='team-management';state.avatarOpen=false;renderGrid();}
function openTeamRules() {
  const sections = [
    ['基础说明','团队功能允许主账号创建和管理多个成员子账号，实现团队协作。主账号拥有完整的管理权限，包括创建成员、分配项目与星钻、查看消耗明细等。子账号在分配范围内参与创作。'],
    ['账号关系','主账号与子账号为从属关系。主账号可以创建、编辑、启用和禁用子账号。成员账号由团队专属前缀和统一序号自动生成，序号递增且永不复用。修改前缀只影响之后创建的成员，历史成员账号保持不变；首次设置或修改后 30 天内不能再次修改。'],
    ['资产归属','子账号在团队内创作的所有资产（项目、剧集、场景、图片、视频等）归属于团队。主账号可以查看与管理所有团队资产。子账号被禁用后，其历史创作仍然保留在团队中，不会丢失。'],
    ['星钻流转','主账号持有团队星钻总余额，可向子账号下发或回收。下发金额不超过“可分配余额”（总余额 - 当前已分配总额）；回收金额不超过子账号当前余额。子账号消耗星钻用于生成图像、视频等操作。'],
    ['权限控制','主账号：创建/编辑/启用/禁用子账号、调拨星钻、审批申请、查看全团队消耗与交易记录、订阅与套餐管理。 子账号：在其所属项目内进行创作、生成内容、查看本人消耗明细、申请星钻；无成员管理与交易记录权限。'],
    ['登录与密码','子账号首次登录使用系统生成的虚拟邮箱 + 初始密码。子账号本人可随时修改密码。主账号在“查看密码 / 重置密码”前需通过短信或登录密码进行二次身份验证；查看密码界面 30 秒后自动隐藏。'],
    ['账号禁用','子账号一经创建无法删除，仅可“禁用”。禁用后该账号立即下线、释放席位、保留全部历史资产。重新启用需在席位未满时操作；启用后可正常登录与创作。'],
    ['席位上限','席位上限由当前订阅套餐决定。专业版默认 6 席，企业版可不设上限。席位计算以“启用中”为准，禁用状态不占席位。需要更多席位时可在「团队管理 - 数据管理 - 团队席位 - 扩容」入口升级套餐。']
  ];
  const dialog=accountSurfaceDialog('team-rules','成员管理规则',`<div class="ac-rule-copy">${sections.map(([title,copy])=>`<h3>${title}</h3><p>${centerEscape(copy)}</p>`).join('')}</div>`, '<button class="au-button" data-center-close>知道了</button>', 'ac-watermark-dialog tm-rules-dialog');
  const body=dialog.querySelector('.ac-dialog-body');body.classList.add('au-scrollbar');body.tabIndex=0;body.setAttribute('role','region');body.setAttribute('aria-label','成员管理规则内容');
}
function teamProjectsOptions(selected='',withAll=false) {
  return `${withAll?'<option value="all">全部项目</option>':'<option value="">暂不分配项目</option>'}${state.projects.map(p=>`<option value="${centerEscape(p.id)}" ${selected===p.id?'selected':''}>${centerEscape(p.name)}</option>`).join('')}`;
}
function teamNextMemberAccount(prefix, members=teamState.members) {return AccountUI.nextMemberAccount(prefix,members);}

function teamMemberProjects(member) {return Array.isArray(member.projects)?member.projects:(member.project?[member.project]:[]);}
function teamProjectName(id) {return state.projects.find(p=>p.id===id)?.name || '—';}
function renderTeamManagement() {
  const root=document.getElementById('team-management-view');if(!root)return;
  const preview=`<div class="ac-api-preview tm-feature-preview"><span>预览状态：${teamFeaturePreviewEnabled?'已开通':'未开通'}</span><button type="button" class="ac-text-button" data-team-action="preview-toggle" title="仅切换本地演示状态">切换为${teamFeaturePreviewEnabled?'未开通':'已开通'}</button></div>`;
  if(!teamFeaturePreviewEnabled){root.innerHTML=`<header class="ac-page-heading"><h1>团队管理</h1></header>${preview}<section class="au-card tm-unavailable"><div class="tm-unavailable-icon">${AccountUI.icon('team')}</div><h2>尚未开通团队功能</h2><p>充值团队版会员或开通企业级折扣，即可使用团队协作功能；如需开通企业级功能，请联系客服。</p><div class="tm-unavailable-actions"><button type="button" class="au-button">充值中心</button><button type="button" class="au-button is-secondary">联系客服</button></div></section>`;return;}
  const assigned=teamState.members.reduce((s,m)=>s+m.balance,0);
  root.innerHTML=`<header class="ac-page-heading"><h1>团队管理</h1></header>${preview}
    <div class="tm-overview"><section class="au-card tm-team-info"><h2>团队信息</h2><div class="tm-info-row"><span>团队名称</span><strong>${centerEscape(accountProfile.team)}</strong><button class="ac-text-button" data-account-edit="team">修改</button></div><div class="tm-info-row"><span>成员前缀</span><strong>${centerEscape(accountProfile.prefix || '未设置')}</strong><button class="ac-text-button" data-account-edit="prefix">${accountProfile.prefix?'修改':'设置'}</button></div><div class="tm-info-row"><span>团队成员</span><strong>${teamState.members.length} / 10 人</strong></div></section><section class="au-card tm-entitlement"><h2>团队资产库</h2><p>企业版可解锁团队资产共享与协作能力。</p><button class="ac-text-button" data-team-action="enterprise">去查看</button></section><section class="au-card tm-metrics"><div class="ac-section-heading"><h2>数据管理</h2><button class="ac-text-button" data-team-action="dashboard">查看详细数据看板</button></div><div class="tm-stats">${[['团队项目',state.projects.length,''],['团队席位',`${teamState.members.length} / 10`,'expand'],['团队消耗星钻',walletRecords.expense.filter(r=>r.state!=='已退回').reduce((s,r)=>s+Math.abs(r.amount),0),''],['团队剩余星钻',(teamState.available+assigned).toLocaleString(),''],['可分配星钻',teamState.available.toLocaleString(),'recharge']].map(([label,value,action])=>`<div><span>${label}${action?`<button class="ac-text-button" data-team-action="${action}">${action==='expand'?'扩容':'加量'}</button>`:''}</span><strong>${value}</strong></div>`).join('')}</div></section></div>
    <section class="au-card tm-members"><div class="tm-member-heading"><h2>成员管理 <small>${teamState.members.length} 位成员</small> <button class="ac-text-button" data-team-action="rules">成员管理规则</button></h2><div><button class="au-button is-secondary" data-team-action="allocations">星钻调拨明细</button><button class="au-button is-secondary" data-team-action="consumption">团队消耗明细</button><button class="au-button" data-team-action="create">＋ 创建成员账号</button></div></div>
    <div class="tm-filters"><label class="ac-search">${walletIcons.search}<input type="search" id="team-search" aria-label="搜索团队成员" placeholder="搜索账号、名称或备注" value="${centerEscape(teamQuery)}"></label><select class="au-field" id="team-project" aria-label="筛选成员项目">${teamProjectsOptions('',true)}</select><select class="au-field" id="team-status" aria-label="筛选成员状态"><option value="all">全部状态</option><option value="enabled">启用</option><option value="disabled">停用</option></select></div>
    <div class="ac-table-scroll" id="team-member-records"></div><footer class="ac-table-footer"><span id="team-count"></span><span>团队成员与调拨记录</span></footer></section>`;
  root.querySelector('#team-project').value=teamProjectFilter;root.querySelector('#team-status').value=teamStatusFilter;AccountUI.enhanceSelects(root);renderTeamMembers();syncTeamSummary();
}
function renderTeamMembers() {
  const rows=teamState.members.filter(m=>(teamProjectFilter==='all'||teamMemberProjects(m).includes(teamProjectFilter))&&(teamStatusFilter==='all'||m.enabled===(teamStatusFilter==='enabled'))&&`${m.account} ${m.name} ${m.note}`.toLowerCase().includes(teamQuery.toLowerCase()));
  document.getElementById('team-member-records').innerHTML=`<table class="ac-table"><thead><tr>${['账号','成员名称','项目','状态','星钻','备注','操作'].map(t=>`<th>${t}</th>`).join('')}</tr></thead><tbody>${rows.map(m=>`<tr><td class="tm-account">${centerEscape(m.account)}</td><td>${centerEscape(m.name)}</td><td class="tm-project">${centerEscape(teamMemberProjects(m).map(teamProjectName).join('、')||'—')}</td><td><span class="ac-status ${m.enabled?'is-enabled':'is-disabled'}">${m.enabled?'启用':'停用'}</span></td><td class="ac-number">${m.balance.toLocaleString()}</td><td>${centerEscape(m.note||'—')}</td><td><div class="tm-row-actions"><button class="ac-text-button is-muted" data-member-action="more" data-member-id="${m.id}" aria-label="${centerEscape(m.name)}更多操作">更多⌄</button></div></td></tr>`).join('')}</tbody></table>${rows.length?'':'<div class="ac-empty">没有符合条件的成员<button class="ac-text-button" data-team-action="clear">清除筛选</button></div>'}`;
  document.getElementById('team-count').textContent=`共 ${rows.length} 位成员`;
}
function openMemberForm(member) {
  if(!member&&teamState.members.length>=10){accountToast('团队席位已满，请先扩容');return;}
  const selected=member?teamMemberProjects(member):[];
  const projectField='<div class="ac-field-label"><span>所属项目</span><div class="au-multi-select" id="member-projects"></div></div>';
  const dialog=accountSurfaceDialog('team-member-form',member?'编辑成员账号':'创建成员账号',`<form id="team-member-fields"><label class="ac-field-label"><span>成员名称 <span aria-hidden="true" class="tm-required">*</span></span><input class="au-field" id="member-name" required maxlength="30" placeholder="请输入成员名称" value="${centerEscape(member?.name||'')}"></label><label class="ac-field-label">备注<div class="tm-textarea-wrap"><textarea class="au-field tm-textarea" id="member-note" maxlength="100" placeholder="选填（最多 100 字）">${centerEscape(member?.note||'')}</textarea><span class="tm-character-count" id="member-note-count">${(member?.note||'').length}/100</span></div></label>${projectField}${member?'':'<p class="ac-hint">账号将根据成员前缀自动生成。</p>'}<p class="ac-error" id="member-error" role="alert"></p></form>`, '<button class="au-button is-secondary" data-center-close>取消</button><button class="au-button" type="submit" form="team-member-fields">保存</button>', 'au-compact-dialog');
  dialog.querySelector('#member-note').oninput=e=>{dialog.querySelector('#member-note-count').textContent=`${e.target.value.length}/100`;};
  const projectPicker=AccountUI.multiSelect(dialog.querySelector('#member-projects'),{options:state.projects.map(p=>({value:p.id,label:p.name})),values:selected});
  dialog.querySelector('form').onsubmit=e=>{
    e.preventDefault();const name=dialog.querySelector('#member-name').value.trim();if(!name){dialog.querySelector('#member-error').textContent='请输入成员名称';return;}
    const next=structuredClone(teamState);const projects=projectPicker.getValue();let createdMember;
    const values={name,project:projects[0]||'',projects,note:dialog.querySelector('#member-note').value.trim()};
    if(member)Object.assign(next.members.find(m=>m.id===member.id),values);
    else {const id=crypto.randomUUID();const account=teamNextMemberAccount(accountProfile.prefix,next.members);createdMember={id,...values,account,enabled:true,balance:0};next.members.unshift(createdMember);}
    if(commitTeamState(next)){dialog.close();renderTeamManagement();if(member)accountToast('成员信息已保存');else showMemberCreated(createdMember);}
  };
}

function openMemberAllocation(member) {
  let direction='grant';
  const dialog=accountSurfaceDialog('team-allocate','调整星钻',`<div class="ac-segments tm-allocation-tabs" role="tablist" aria-label="调整类型"><button type="button" data-allocation-tab="grant" class="is-active" role="tab" aria-selected="true">下发</button><button type="button" data-allocation-tab="reclaim" role="tab" aria-selected="false">回收</button></div><div class="tm-allocation-cards"><div id="allocation-source"></div><div id="allocation-target"></div></div><form id="team-allocation-fields"><label class="ac-field-label"><span><span id="allocation-amount-label">下发金额</span> <span class="tm-required">*</span></span><input class="au-field" id="allocation-amount" type="number" min="1" step="1" required inputmode="numeric" placeholder="请输入整数金额"></label><label class="ac-field-label">备注<div class="tm-textarea-wrap"><textarea class="au-field tm-textarea" id="allocation-note" maxlength="100" placeholder="选填（最多 100 字）"></textarea><span class="tm-character-count" id="allocation-note-count">0/100</span></div></label><p class="ac-error" id="allocation-error" role="alert"></p></form>`, '<button class="au-button is-secondary" data-center-close>取消</button><button class="au-button" id="allocation-submit" type="submit" form="team-allocation-fields">确认下发</button>', 'au-compact-dialog');
  function refreshDirection(){const grant=direction==='grant',current=teamState.members.find(m=>m.id===member.id);dialog.querySelectorAll('[data-allocation-tab]').forEach(button=>{const active=button.dataset.allocationTab===direction;button.classList.toggle('is-active',active);button.setAttribute('aria-selected',String(active));});const main=`<span>主账号可分配</span><strong>${teamState.available.toLocaleString()}</strong>`,person=`<span>${centerEscape(current.name)} 当前余额</span><strong>${current.balance.toLocaleString()}</strong>`;dialog.querySelector('#allocation-source').innerHTML=grant?main:person;dialog.querySelector('#allocation-target').innerHTML=grant?person:main;dialog.querySelector('#allocation-amount-label').textContent=grant?'下发金额':'回收金额';dialog.querySelector('#allocation-submit').textContent=grant?'确认下发':'确认回收';dialog.querySelector('#allocation-error').textContent='';}
  dialog.querySelectorAll('[data-allocation-tab]').forEach(button=>button.onclick=()=>{direction=button.dataset.allocationTab;refreshDirection();});dialog.querySelector('#allocation-note').oninput=e=>dialog.querySelector('#allocation-note-count').textContent=`${e.target.value.length}/100`;refreshDirection();
  dialog.querySelector('form').onsubmit=e=>{e.preventDefault();const amount=Number(dialog.querySelector('#allocation-amount').value),grant=direction==='grant',current=teamState.members.find(m=>m.id===member.id),error=dialog.querySelector('#allocation-error');if(!Number.isSafeInteger(amount)||amount<=0){error.textContent='请输入有效的正整数';return;}if(amount>(grant?teamState.available:current.balance)){error.textContent=grant?'可分配星钻不足':'成员星钻余额不足';return;}const next=structuredClone(teamState);next.available+=grant?-amount:amount;next.members.find(m=>m.id===member.id).balance+=grant?amount:-amount;next.allocations.unshift({id:crypto.randomUUID(),memberId:member.id,name:member.name,amount:grant?amount:-amount,date:new Date().toLocaleString('zh-CN',{timeZone:'Asia/Shanghai',hour12:false}),timestamp:new Date().toISOString(),balanceBefore:current.balance,balanceAfter:current.balance+(grant?amount:-amount),note:dialog.querySelector('#allocation-note').value.trim()});if(commitTeamState(next)){dialog.close();renderTeamManagement();accountToast('星钻调拨已完成');}};
}

// Password actions are isolated preview behavior; real credentials are never read or stored.
const teamDemoPasswords=new Map();
function showMemberCreated(member) {
  const password='demo-2026';
  const dialog=accountSurfaceDialog('team-member-created','成员创建成功',`<dl class="ac-detail-list tm-created-details"><div><dt>账号</dt><dd>${centerEscape(member.account)}</dd></div><div><dt>初始密码</dt><dd>${centerEscape(password)}</dd></div></dl><p class="au-warning tm-created-warning">请妥善保管以上信息。若忘记密码，主账号可在成员管理中查看或重置密码；重置后该账号原有权限与资产保留。</p><p class="ac-error" id="team-copy-error" role="alert"></p>`, '<button class="au-button is-secondary" id="team-copy-credentials">复制账号密码</button><button class="au-button" data-center-close>确定</button>', 'au-compact-dialog tm-created-dialog');
  dialog.querySelector('#team-copy-credentials').onclick=async()=>{try{await navigator.clipboard.writeText(`账号：${member.account}\n初始密码：${password}`);accountToast('账号密码已复制');}catch{dialog.querySelector('#team-copy-error').textContent='复制失败，请手动复制账号和密码。';}};
}
function showMemberDemoPassword(member,reset=false) {
  if(reset)teamDemoPasswords.set(member.id,`demo-${crypto.randomUUID().slice(0,8)}`);
  const password=teamDemoPasswords.get(member.id)||'demo-2026';
  accountSurfaceDialog('team-password-result',reset?'重置密码':'查看密码',`<p class="au-description">${centerEscape(member.name)} 的演示密码</p><div class="tm-demo-password">${centerEscape(password)}</div><p class="au-hint">本地预览的示例密码，与真实账号无关。</p>`, '<button class="au-button" data-center-close>知道了</button>', 'au-compact-dialog');
}
function openMemberAuth(member,action) {
  let method='sms',requested=false,remaining=0,timer;
  const title=action==='view-password'?'查看密码':'重置密码';
  const dialog=accountSurfaceDialog('team-auth','身份验证','', '<button class="au-button is-secondary" data-center-close>取消</button><button class="au-button" id="team-auth-confirm" type="submit" form="team-auth-form" disabled>确认验证码</button>', 'au-compact-dialog');
  function render(){
    const body=dialog.querySelector('.ac-dialog-body');const phone=accountProfile.phone||'';const masked=/^\d{11}$/.test(phone)?`${phone.slice(0,3)}****${phone.slice(-4)}`:phone;
    body.innerHTML=`<p class="tm-auth-notice">操作涉及敏感信息（${title} – ${centerEscape(member.name)}），请先验证主账号身份。</p><div class="as-verify-tabs" role="tablist" aria-label="身份验证方式"><button type="button" data-auth-method="sms" role="tab" class="${method==='sms'?'is-active':''}" aria-selected="${method==='sms'}">短信验证码</button><button type="button" data-auth-method="password" role="tab" class="${method==='password'?'is-active':''}" aria-selected="${method==='password'}">登录密码</button></div><form id="team-auth-form">${method==='sms'?`<label class="ac-field-label">验证码将发送至 ${centerEscape(masked)}<div class="as-code-row au-code-field"><input class="au-field" id="team-auth-value" inputmode="numeric" maxlength="6" autocomplete="one-time-code" placeholder="请输入 6 位验证码"><button type="button" class="as-code-button au-code-button" id="team-auth-send">${remaining>0?`${remaining}s 后重新获取`:requested?'重新获取':'获取验证码'}</button></div></label>`:`<label class="ac-field-label">登录密码<div class="as-input-shell"><input class="au-field" id="team-auth-value" type="password" autocomplete="current-password" placeholder="请输入登录密码"><button type="button" class="as-password-eye tm-auth-eye" id="team-auth-eye" aria-label="显示登录密码" aria-pressed="false" aria-controls="team-auth-value">${AccountUI.icon('eyeClosed')}</button></div></label>`}<p class="ac-error" id="team-auth-error" role="alert"></p></form>`;
    const value=dialog.querySelector('#team-auth-value'),confirm=dialog.querySelector('#team-auth-confirm');confirm.textContent=method==='sms'?'确认验证码':'确认密码';
    const update=()=>{confirm.disabled=method==='sms'?(!requested||!/^[0-9]{6}$/.test(value.value)):value.value.length<6;};value.oninput=update;update();
    dialog.querySelectorAll('[data-auth-method]').forEach(button=>button.onclick=()=>{method=button.dataset.authMethod;render();});
    dialog.querySelector('#team-auth-eye')?.addEventListener('click',event=>AccountUI.togglePassword(event.currentTarget,value));
    const send=dialog.querySelector('#team-auth-send');if(send){send.disabled=remaining>0;send.onclick=()=>{requested=true;remaining=60;send.disabled=true;send.textContent=`${remaining}s 后重新获取`;clearInterval(timer);timer=setInterval(()=>{remaining--;const current=dialog.querySelector('#team-auth-send');if(current){current.textContent=remaining>0?`${remaining}s 后重新获取`:'重新获取';current.disabled=remaining>0;}if(remaining<=0)clearInterval(timer);},1000);update();};}
    dialog.querySelector('#team-auth-form').onsubmit=event=>{event.preventDefault();if(method==='sms'&&(!requested||value.value!=='123456')){dialog.querySelector('#team-auth-error').textContent='验证码不正确，请重新输入';return;}if(method==='password'&&value.value.length<6){dialog.querySelector('#team-auth-error').textContent='请输入至少 6 位登录密码';return;}value.value='';dialog.close();if(action==='view-password')showMemberDemoPassword(member);else {const confirmReset=accountSurfaceDialog('team-password-reset','重置密码',`<p class="au-description">确认重置 ${centerEscape(member.name)} 的演示密码？</p>`, '<button class="au-button is-secondary" data-center-close>取消</button><button class="au-button" id="team-reset-confirm">确认重置</button>', 'au-compact-dialog');confirmReset.querySelector('#team-reset-confirm').onclick=()=>{confirmReset.close();showMemberDemoPassword(member,true);};}};
  }
  dialog.addEventListener('close',()=>clearInterval(timer),{once:true});render();
}
function openMemberDetail(member) {
  const dialog=accountSurfaceDialog('team-member-detail','成员详情',`<dl class="ac-detail-list">${[['账号',member.account],['成员名称',member.name],['项目',teamProjectName(member.project)],['状态',member.enabled?'启用':'停用'],['星钻余额',member.balance.toLocaleString()],['备注',member.note||'—']].map(([k,v])=>`<div><dt>${k}</dt><dd>${centerEscape(v)}</dd></div>`).join('')}</dl>`, '<button class="au-button is-secondary" data-center-close>关闭</button><button class="au-button" id="member-detail-edit">编辑成员</button>');
  dialog.querySelector('#member-detail-edit').onclick=()=>{dialog.close();openMemberForm(member);};
}
function openTeamLedger() {
  let period='all',type='all',from='',to='',page=1;
  const typeOptions=[['all','全部类型'],['grant','下发'],['reclaim','回收']];
  const dialog=accountSurfaceDialog('team-ledger','星钻调拨明细',`
    <div class="ac-consumption-toolbar"><div class="ac-periods" role="group" aria-label="调拨时间范围">${[['all','全部'],['today','今天'],['yesterday','昨天'],['week','本周'],['month','本月'],['lastMonth','上月'],['year','今年'],['custom','自定义']].map(([key,label])=>`<button type="button" data-ledger-period="${key}" class="${key==='all'?'is-active':''}" aria-pressed="${key==='all'}">${label}</button>`).join('')}</div><div class="ac-consumption-selects">${accountFilterButton('ledger-type','调拨类型',type,typeOptions,'data-ledger-filter')}</div></div>
    <div class="ac-date-range" id="ledger-date-range" hidden><label>开始日期<input class="au-field" type="date" id="ledger-from"></label><span>至</span><label>结束日期<input class="au-field" type="date" id="ledger-to"></label><p class="ac-error" id="ledger-date-error" role="alert"></p></div>
    <div class="ac-table-scroll" id="ledger-records"></div><footer class="ac-table-footer"><span id="ledger-total"></span><div class="ac-pagination"><button type="button" id="ledger-prev" aria-label="上一页">‹</button><span id="ledger-page"></span><button type="button" id="ledger-next" aria-label="下一页">›</button></div></footer>`, '', 'ac-consumption-drawer ac-ledger-drawer');
  function recordDate(record) {
    if(record.timestamp)return new Date(record.timestamp).toLocaleDateString('en-CA',{timeZone:'Asia/Shanghai'});
    const match=String(record.date||'').match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
    return match?`${match[1]}-${match[2].padStart(2,'0')}-${match[3].padStart(2,'0')}`:'';
  }
  function render() {
    const invalid=period==='custom'&&from&&to&&from>to;
    dialog.querySelector('#ledger-date-error').textContent=invalid?'开始日期不能晚于结束日期':'';
    const rows=invalid?[]:teamState.allocations.filter(record=>(type==='all'||(type==='grant'?record.amount>0:record.amount<0))&&consumptionDateMatches(recordDate(record),period,from,to));
    const pages=Math.max(1,Math.ceil(rows.length/6));page=Math.min(page,pages);const visible=rows.slice((page-1)*6,page*6);
    dialog.querySelector('#ledger-records').innerHTML=`<table class="ac-table ac-ledger-table"><thead><tr>${['序号','时间','类型','被操作人','星钻','余额变化','备注'].map(label=>`<th>${label}</th>`).join('')}</tr></thead><tbody>${visible.map((record,index)=>{
      const member=teamState.members.find(m=>m.id===record.memberId);
      const time=record.timestamp?new Date(record.timestamp).toLocaleTimeString('zh-CN',{timeZone:'Asia/Shanghai',hour12:false}):String(record.date||'').split(' ').slice(1).join(' ');
      const balances=Number.isFinite(record.balanceBefore)&&Number.isFinite(record.balanceAfter)?`${record.balanceBefore.toLocaleString()} → ${record.balanceAfter.toLocaleString()}`:'—';
      return `<tr><td>${(page-1)*6+index+1}</td><td class="ac-date">${centerEscape(recordDate(record)||'—')}<small>${centerEscape(time)}</small></td><td>${record.amount>0?'下发':'回收'}</td><td>${centerEscape(record.name)}${member?`<small>${centerEscape(member.account)}</small>`:''}</td><td class="ac-number">${Math.abs(record.amount).toLocaleString()}</td><td class="ac-number">${balances}</td><td>${centerEscape(record.note||'—')}</td></tr>`;
    }).join('')}</tbody></table>${visible.length?'':`<div class="ac-empty"><strong>${invalid?'请调整日期范围':teamState.allocations.length?'没有符合条件的调拨记录':'暂无调拨记录'}</strong>${period!=='all'||type!=='all'?'<button class="ac-text-button" data-ledger-reset>重置筛选</button>':''}</div>`}`;
    dialog.querySelector('#ledger-total').textContent=`共 ${rows.length} 条记录`;
    dialog.querySelector('#ledger-page').textContent=`${page} / ${pages}`;
    dialog.querySelector('#ledger-prev').disabled=page<=1;dialog.querySelector('#ledger-next').disabled=page>=pages;
  }
  function updatePeriods(){dialog.querySelectorAll('[data-ledger-period]').forEach(button=>{const active=button.dataset.ledgerPeriod===period;button.classList.toggle('is-active',active);button.setAttribute('aria-pressed',String(active));});dialog.querySelector('#ledger-date-range').hidden=period!=='custom';}
  dialog.querySelectorAll('[data-ledger-period]').forEach(button=>button.onclick=()=>{period=button.dataset.ledgerPeriod;page=1;updatePeriods();render();});
  dialog.querySelector('#ledger-type').onclick=event=>openWalletFilter(event.currentTarget,{value:type,options:typeOptions,onSelect:value=>{type=value;page=1;render();}});
  dialog.querySelector('#ledger-from').onchange=event=>{from=event.target.value;page=1;render();};dialog.querySelector('#ledger-to').onchange=event=>{to=event.target.value;page=1;render();};
  dialog.querySelector('#ledger-prev').onclick=()=>{page--;render();};dialog.querySelector('#ledger-next').onclick=()=>{page++;render();};
  dialog.addEventListener('click',event=>{if(event.target.closest('[data-ledger-reset]')){period='all';type='all';from='';to='';page=1;dialog.querySelector('#ledger-type .wl-filter-label').textContent='全部类型';dialog.querySelector('#ledger-from').value='';dialog.querySelector('#ledger-to').value='';updatePeriods();render();}});
  dialog.addEventListener('close',()=>closeWalletFilter(false),{once:true});render();
}

function openTeamDashboard() { state.currentView='team-dashboard'; state.avatarOpen=false; renderGrid(); }

function consumptionDateMatches(date,period,from,to) {
  const value=date.slice(0,10);const now=new Date();const today=now.toLocaleDateString('en-CA',{timeZone:'Asia/Shanghai'});
  const dayBefore=offset=>new Date(new Date(`${today}T00:00:00+08:00`).getTime()-offset*86400000).toLocaleDateString('en-CA',{timeZone:'Asia/Shanghai'});
  const monthStart=today.slice(0,7)+'-01';
  if(period==='today')return value===today;
  if(period==='yesterday')return value===dayBefore(1);
  if(period==='week'){const weekday=new Date(`${today}T12:00:00+08:00`).getUTCDay();return value>=dayBefore((weekday+6)%7)&&value<=today;}
  if(period==='month')return value>=monthStart&&value<=today;
  if(period==='lastMonth'){const last=new Date(`${monthStart}T00:00:00+08:00`).getTime()-86400000;const end=new Date(last).toLocaleDateString('en-CA',{timeZone:'Asia/Shanghai'});return value>=end.slice(0,7)+'-01'&&value<=end;}
  if(period==='year')return value>=today.slice(0,4)+'-01-01'&&value<=today;
  if(period==='custom')return (!from||value>=from)&&(!to||value<=to);
  return true;
}
// Demo state only: toggling this does not connect an API or change account entitlements.
let ownApiPreviewConnected = false;
function openConsumptionDetails(team=false) {
  let source='credits',period='all',type='all',status='all',from='',to='',page=1;
  const today=new Date().toLocaleDateString('en-CA',{timeZone:'Asia/Shanghai'});
  let apiScope='mine',apiFrom=today,apiTo=today,apiProject='all',apiModel='all',apiStatus='all',apiMore=false;
  const typeOptions=[['all','全部类型'],['image','生图'],['video','生视频'],['text','生文本']];
  const statusOptions=[['all','全部状态'],['已完成','已完成'],['已退回','已退回'],['处理中','处理中']];
  const scopeOptions=[['mine','我发起的调用'],['team','团队全部调用']];
  const projectOptions=[['all','全部项目'],...state.projects.map(p=>[p.id,p.name])];
  const modelOptions=[['all','全部模型'],['Seedance 2.0','Seedance 2.0'],['Kling 2.1','Kling 2.1'],['Runway Gen-4','Runway Gen-4']];
  const apiStatusOptions=[['all','全部状态'],['success','成功'],['running','处理中'],['failed','失败']];
  const records=walletRecords.expense.map((r,index)=>({...r,kind:r.title.includes('视频')?'video':r.title.includes('图')?'image':'text',elapsed:r.state==='处理中'?'—':[24.54,3.36,46.2,18.06,5.12,32.8,12.9,4.5][index],member:teamState.members[index%Math.max(teamState.members.length,1)]?.name||accountProfile.nickname}));
  const dialog=accountSurfaceDialog('consumption-details',team?'团队消耗明细':'我的消耗明细',`
    ${team?'':`<div class="ac-segments" role="tablist" aria-label="消耗来源"><button type="button" class="is-active" role="tab" aria-selected="true" aria-controls="consumption-credits-panel" id="consumption-credits" data-consumption-source="credits">星钻消耗</button><button type="button" role="tab" aria-selected="false" aria-controls="consumption-api-panel" id="consumption-api" data-consumption-source="api">自有 API 成本</button></div>`}
    <section id="consumption-credits-panel" ${team?'aria-label="星钻消耗"':'role="tabpanel" aria-labelledby="consumption-credits"'}>
      <div class="ac-consumption-toolbar"><div class="ac-periods" role="group" aria-label="时间范围">${[['all','全部'],['today','今天'],['yesterday','昨天'],['week','本周'],['month','本月'],['lastMonth','上月'],['year','今年'],['custom','自定义']].map(([key,label])=>`<button type="button" data-consumption-period="${key}" class="${key==='all'?'is-active':''}" aria-pressed="${key==='all'}">${label}</button>`).join('')}</div><div class="ac-consumption-selects">${accountFilterButton('consumption-type','功能类型',type,typeOptions,'data-consumption-filter="type"')}${accountFilterButton('consumption-status','任务状态',status,statusOptions,'data-consumption-filter="status"')}</div></div>
      <div class="ac-date-range" id="consumption-date-range" hidden><label>开始日期<input class="au-field" type="date" id="consumption-from"></label><span>至</span><label>结束日期<input class="au-field" type="date" id="consumption-to"></label><p class="ac-error" id="consumption-date-error" role="alert"></p></div>
      <div class="ac-table-scroll" id="consumption-table"></div><footer class="ac-table-footer"><span id="consumption-total"></span><div class="ac-pagination"><button type="button" id="consumption-prev" aria-label="上一页">‹</button><span id="consumption-page"></span><button type="button" id="consumption-next" aria-label="下一页">›</button></div></footer>
    </section>
    ${team?'':'<section id="consumption-api-panel" role="tabpanel" aria-labelledby="consumption-api" hidden></section>'}`, '', 'ac-consumption-drawer');
  function renderCredits() {
    const invalid=period==='custom'&&from&&to&&from>to;
    dialog.querySelector('#consumption-date-error').textContent=invalid?'开始日期不能晚于结束日期':'';
    const filtered=invalid?[]:records.filter(r=>(type==='all'||r.kind===type)&&(status==='all'||r.state===status)&&consumptionDateMatches(r.date,period,from,to));
    const pages=Math.max(1,Math.ceil(filtered.length/6));page=Math.min(page,pages);const rows=filtered.slice((page-1)*6,page*6);
  dialog.querySelector('#consumption-table').innerHTML=`<table class="ac-table ac-consumption-table"><thead><tr>${['序号','功能','模型','项目',...(team?['操作人']:[]),'状态','任务时间','耗时','星钻'].map(label=>`<th>${label}</th>`).join('')}</tr></thead><tbody>${rows.map((r,index)=>`<tr><td>${(page-1)*6+index+1}</td><td>${{image:'生图',video:'生视频',text:'生文本'}[r.kind]}</td><td><span class="ac-truncate" title="${centerEscape(r.model)}">${centerEscape(r.model)}</span></td><td>${centerEscape(r.project)}</td>${team?`<td>${centerEscape(r.member)}</td>`:''}<td><span class="ac-status ${r.state==='已退回'?'is-returned':r.state==='处理中'?'is-pending':'is-success'}">${centerEscape(r.state)}</span></td><td class="ac-date">${r.date.slice(0,10)}<small>${r.date.slice(11)}</small></td><td>${r.elapsed==='—'?'—':`${r.elapsed}s`}</td><td class="ac-number">${r.state==='处理中'?'—':r.amount.toLocaleString()}</td></tr>`).join('')}</tbody></table>${rows.length?'':`<div class="ac-empty"><strong>${invalid?'请调整日期范围':'没有符合条件的记录'}</strong><p>试试其他时间、类型或状态。</p><button class="ac-text-button" data-consumption-clear>重置筛选</button></div>`}`;
    dialog.querySelector('#consumption-total').textContent=`共 ${filtered.length} 条记录 · 消耗 ${filtered.filter(r=>r.state!=='已退回').reduce((s,r)=>s+Math.abs(r.amount),0).toLocaleString()} 星钻`;
    dialog.querySelector('#consumption-page').textContent=`${page} / ${pages}`;dialog.querySelector('#consumption-prev').disabled=page<=1;dialog.querySelector('#consumption-next').disabled=page>=pages;
  }
  function apiFilterButtons() {
    return `<label class="ac-field-label">项目${accountFilterButton('api-project','API 项目',apiProject,projectOptions,'data-api-filter="project"')}</label><label class="ac-field-label">请求模型${accountFilterButton('api-model','API 请求模型',apiModel,modelOptions,'data-api-filter="model"')}</label><label class="ac-field-label">任务状态${accountFilterButton('api-status','API 任务状态',apiStatus,apiStatusOptions,'data-api-filter="status"')}</label>`;
  }
  function renderApi() {
    if(team)return;
    closeWalletFilter(false);
    const panel=dialog.querySelector('#consumption-api-panel');
    const preview=`<div class="ac-api-preview"><span>预览状态：${ownApiPreviewConnected?'已接入':'未接入'}</span><button type="button" class="ac-text-button" id="api-preview-toggle" aria-pressed="${ownApiPreviewConnected}" title="仅切换本地演示，不会开通服务">切换为${ownApiPreviewConnected?'未接入':'已接入'}</button></div>`;
    if(!ownApiPreviewConnected) {
      panel.innerHTML=`${preview}<div class="ac-api-unavailable"><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M10 3v7m12-7v7M7 10h18v4a9 9 0 0 1-18 0v-4Zm9 13v6"/></svg><p>您尚未接入自有API，如需要请联系客服了解详情</p><button type="button" class="au-button is-secondary" id="api-contact-support">联系客服</button></div>`;
      panel.querySelector('#api-contact-support').onclick=()=>{dialog.close();document.getElementById('contact-support-trigger')?.click();};
    } else {
      panel.innerHTML=`${preview}<div class="ac-api-heading"><h3>自有 API 视频成本</h3><div><span id="api-last-refresh" role="status"></span><button type="button" class="au-button is-secondary" id="api-refresh">刷新成本</button></div></div>
        <div class="ac-api-intro"><span>平台 0 星钻，视频费用按用量估算。</span><details class="ac-api-estimate"><summary>估算说明</summary><p>自有 API 视频调用不消耗平台星钻，视频费用按实际调用用量估算。最终费用以您接入的 API 服务商账单为准。</p></details></div>
        <div class="ac-api-filters"><label class="ac-field-label">查看范围${accountFilterButton('api-scope','API 查看范围',apiScope,scopeOptions,'data-api-filter="scope"')}</label><label class="ac-field-label">开始日期<input class="au-field" type="date" id="api-from" value="${apiFrom}"></label><label class="ac-field-label">结束日期<input class="au-field" type="date" id="api-to" value="${apiTo}"></label><button type="button" class="au-button is-secondary" id="api-more" aria-expanded="${apiMore}" aria-controls="api-more-fields">${apiMore?'收起筛选':'更多筛选'}</button><button type="button" class="ac-text-button" id="api-reset">重置筛选</button><p class="ac-error" id="api-date-error" role="alert"></p><div class="ac-api-more-fields" id="api-more-fields" ${apiMore?'':'hidden'}>${apiFilterButtons()}</div></div>
        <p class="ac-api-scope-note" id="api-scope-note"></p>
        <div class="ac-api-metrics">${[['当前筛选','selected'],['今日','today'],['本月','month']].map(([label,key])=>`<section><h4>${label}<span>估算费用</span></h4><strong>暂无调用</strong><small>0 次调用</small></section>`).join('')}</div>
        <p class="ac-api-summary-note">汇总包含全部分页。今日、本月按北京时间统计，沿用其他筛选，不受日期范围限制。</p>
        <div class="ac-api-records-heading"><h3>调用明细</h3><span>展开查看用量与价格依据</span></div>
        <div class="ac-table-scroll"><table class="ac-table ac-api-table"><thead><tr><th>时间</th><th>操作人 / 项目</th><th>请求模型</th><th>估算费用</th><th>任务状态</th></tr></thead><tbody></tbody></table><div class="ac-api-empty" id="api-empty">暂无符合条件的自有 API 视频调用</div></div>`;
      panel.querySelector('#api-from').onchange=e=>{apiFrom=e.target.value;updateApiSummary();};
      panel.querySelector('#api-to').onchange=e=>{apiTo=e.target.value;updateApiSummary();};
      panel.querySelector('#api-refresh').onclick=()=>{
        const time=new Date().toLocaleTimeString('zh-CN',{timeZone:'Asia/Shanghai',hour12:false});
        panel.querySelector('#api-last-refresh').textContent=`更新于 ${time}`;
        updateApiSummary();
      };
      panel.querySelector('#api-more').onclick=()=>{apiMore=!apiMore;panel.querySelector('#api-more-fields').hidden=!apiMore;panel.querySelector('#api-more').textContent=apiMore?'收起筛选':'更多筛选';panel.querySelector('#api-more').setAttribute('aria-expanded',String(apiMore));};
      panel.querySelector('#api-reset').onclick=()=>{apiScope='mine';apiFrom=today;apiTo=today;apiProject='all';apiModel='all';apiStatus='all';apiMore=false;renderApi();};
      updateApiSummary();
    }
    panel.querySelector('#api-preview-toggle').onclick=()=>{ownApiPreviewConnected=!ownApiPreviewConnected;renderApi();};
  }
  function updateApiSummary() {
    const panel=dialog.querySelector('#consumption-api-panel');
    const invalid=apiFrom&&apiTo&&apiFrom>apiTo;
    panel.querySelector('#api-date-error').textContent=invalid?'开始日期不能晚于结束日期':'';
    panel.querySelector('#api-refresh').disabled=Boolean(invalid);
    panel.querySelector('#api-scope-note').textContent=apiScope==='mine'?'仅统计我发起的调用。':'统计团队内全部调用。';
    panel.querySelector('#api-empty').textContent=invalid?'请调整日期范围后查看调用明细':'暂无符合条件的自有 API 视频调用';
  }
  dialog.querySelectorAll('[data-consumption-source]').forEach(button=>button.onclick=()=>{
    closeWalletFilter(false);source=button.dataset.consumptionSource;
    dialog.querySelectorAll('[data-consumption-source]').forEach(x=>{x.classList.toggle('is-active',x===button);x.setAttribute('aria-selected',String(x===button));});
    dialog.querySelector('#consumption-credits-panel').hidden=source!=='credits';dialog.querySelector('#consumption-api-panel').hidden=source!=='api';
    if(source==='api')renderApi();
  });
  function updatePeriods(){dialog.querySelectorAll('[data-consumption-period]').forEach(x=>{x.classList.toggle('is-active',x.dataset.consumptionPeriod===period);x.setAttribute('aria-pressed',String(x.dataset.consumptionPeriod===period));});dialog.querySelector('#consumption-date-range').hidden=period!=='custom';}
  dialog.querySelectorAll('[data-consumption-period]').forEach(button=>button.onclick=()=>{period=button.dataset.consumptionPeriod;page=1;updatePeriods();renderCredits();});
  dialog.querySelector('#consumption-from').onchange=e=>{from=e.target.value;page=1;renderCredits();};dialog.querySelector('#consumption-to').onchange=e=>{to=e.target.value;page=1;renderCredits();};
  dialog.querySelector('#consumption-prev').onclick=()=>{page--;renderCredits();};dialog.querySelector('#consumption-next').onclick=()=>{page++;renderCredits();};
  dialog.addEventListener('click',event=>{
    const filter=event.target.closest('[data-consumption-filter]');
    if(filter){const kind=filter.dataset.consumptionFilter;openWalletFilter(filter,{value:kind==='type'?type:status,options:kind==='type'?typeOptions:statusOptions,onSelect:value=>{if(kind==='type')type=value;else status=value;page=1;renderCredits();}});}
    const apiFilter=event.target.closest('[data-api-filter]');
    if(apiFilter){const key=apiFilter.dataset.apiFilter;const config={scope:[apiScope,scopeOptions],project:[apiProject,projectOptions],model:[apiModel,modelOptions],status:[apiStatus,apiStatusOptions]}[key];openWalletFilter(apiFilter,{value:config[0],options:config[1],onSelect:value=>{if(key==='scope')apiScope=value;if(key==='project')apiProject=value;if(key==='model')apiModel=value;if(key==='status')apiStatus=value;updateApiSummary();}});}
    if(event.target.closest('[data-consumption-clear]')){period='all';type='all';status='all';from='';to='';page=1;dialog.querySelector('#consumption-type .wl-filter-label').textContent='全部类型';dialog.querySelector('#consumption-status .wl-filter-label').textContent='全部状态';dialog.querySelector('#consumption-from').value='';dialog.querySelector('#consumption-to').value='';updatePeriods();renderCredits();}
  });
  dialog.addEventListener('close',()=>closeWalletFilter(false),{once:true});
  renderCredits();
}

document.addEventListener('click',event=>{
  const action=event.target.closest('[data-team-action]')?.dataset.teamAction;
  if(action==='preview-toggle'){teamFeaturePreviewEnabled=!teamFeaturePreviewEnabled;renderTeamManagement();}
  if(action==='rules')openTeamRules();
  if(action==='create')openMemberForm();
  if(action==='allocations')openTeamLedger();
  if(action==='dashboard')openTeamDashboard();
  if(action==='consumption')openConsumptionDetails(true);
  if(action==='clear'){teamQuery='';teamProjectFilter='all';teamStatusFilter='all';renderTeamManagement();}
  if(action==='recharge')openWalletShop();
  if(action==='expand'||action==='enterprise')document.getElementById('contact-support-trigger')?.click();
  const button=event.target.closest('[data-member-action]');if(!button)return;
  document.getElementById('team-member-actions')?.hidePopover();
  const member=teamState.members.find(m=>m.id===button.dataset.memberId);if(!member)return;
  if(button.dataset.memberAction==='more'){
    document.getElementById('team-member-actions')?.remove();const menu=document.createElement('div');menu.id='team-member-actions';menu.className='au-scope tm-actions-popover';menu.setAttribute('popover','auto');menu.innerHTML=`<button data-member-action="edit" data-member-id="${member.id}">${AccountUI.icon('nickname')}<span>编辑</span></button><button data-member-action="view-password" data-member-id="${member.id}">${AccountUI.icon('eye')}<span>查看密码</span></button><button data-member-action="reset-password" data-member-id="${member.id}">${AccountUI.icon('key')}<span>重置密码</span></button><button data-member-action="allocate" data-member-id="${member.id}">${AccountUI.icon('adjust')}<span>调整星钻</span></button><button class="tm-action-toggle ${member.enabled?'is-destructive':''}" data-member-action="toggle" data-member-id="${member.id}">${AccountUI.icon('ban')}<span>${member.enabled?'禁用':'启用'}</span></button>`;document.body.append(menu);menu.showPopover();const rect=button.getBoundingClientRect();menu.style.left=`${Math.max(8,Math.min(innerWidth-160,rect.right-148))}px`;menu.style.top=`${Math.max(8,Math.min(innerHeight-menu.offsetHeight-8,rect.bottom+6))}px`;
  }
  if(button.dataset.memberAction==='view-password'||button.dataset.memberAction==='reset-password')openMemberAuth(member,button.dataset.memberAction);
  if(button.dataset.memberAction==='edit')openMemberForm(member);
  if(button.dataset.memberAction==='allocate')openMemberAllocation(member);
  if(button.dataset.memberAction==='toggle'){
    const dialog=accountSurfaceDialog('team-toggle',member.enabled?'禁用成员':'启用成员',`<p class="au-description">${member.enabled?'确认禁用':'确认启用'}成员“${centerEscape(member.name)}”？${member.enabled?'禁用后该成员将无法继续使用，历史资产保留。':'启用后该成员可恢复使用。'}</p>`,'<button class="au-button is-secondary" data-center-close>取消</button><button class="au-button" id="team-toggle-confirm">确认</button>');
    dialog.querySelector('#team-toggle-confirm').onclick=()=>{const next=structuredClone(teamState);next.members.find(m=>m.id===member.id).enabled=!member.enabled;if(commitTeamState(next)){dialog.close();renderTeamMembers();accountToast('成员状态已更新');}};
  }
});
document.addEventListener('input',e=>{if(e.target.id==='team-search'){teamQuery=e.target.value;renderTeamMembers();}});
document.addEventListener('change',e=>{if(e.target.id==='team-project'){teamProjectFilter=e.target.value;renderTeamMembers();}if(e.target.id==='team-status'){teamStatusFilter=e.target.value;renderTeamMembers();}});
syncTeamSummary();

// The dashboard uses the same local demonstration records as the team consumption view.
let dashboardTab='members', dashboardPeriod='all', dashboardFrom='', dashboardTo='', dashboardStatus='all';
function renderDetailedTeamDashboard() {
  const root=document.getElementById('team-dashboard-view');
  if(!root)return;
  const invalid=dashboardPeriod==='custom' && dashboardFrom && dashboardTo && dashboardFrom>dashboardTo;
  const records=walletRecords.expense.map((record,index)=>({...record,memberId:teamState.members[index%Math.max(teamState.members.length,1)]?.id})).filter(record=>record.state!=='已退回' && !invalid && consumptionDateMatches(record.date,dashboardPeriod,dashboardFrom,dashboardTo));
  const total=records.reduce((sum,record)=>sum+Math.abs(record.amount),0);
  const memberStats=teamState.members.map(member=>{const items=records.filter(record=>record.memberId===member.id);return {...member,assignedProjects:teamMemberProjects(member),spent:items.reduce((sum,record)=>sum+Math.abs(record.amount),0),projects:[...new Set(items.map(record=>record.project).filter(Boolean))]};});
  const projectNames=[...new Set([...state.projects.map(project=>project.name),...walletRecords.expense.map(record=>record.project)].filter(Boolean))];
  const projects=projectNames.map(name=>{const items=records.filter(record=>record.project===name);const project=state.projects.find(item=>item.name===name);const memberIds=[...items.map(record=>record.memberId),...teamState.members.filter(member=>project && teamMemberProjects(member).includes(project.id)).map(member=>member.id)];return {name,spent:items.reduce((sum,record)=>sum+Math.abs(record.amount),0),members:new Set(memberIds.filter(Boolean)).size};});
  const number=value=>Number.isInteger(value)?value.toLocaleString():value.toLocaleString('zh-CN',{maximumFractionDigits:1});
  const ratio=value=>total?`${number(value/total*100)}%`:'0%';
  const cards=dashboardTab==='members'?[['成员数',teamState.members.length],['启用成员数',teamState.members.filter(member=>member.enabled).length],['成员总消耗星钻',total],['成员均消耗星钻',teamState.members.length?total/teamState.members.length:0]]:[['项目总数',projects.length],['项目总消耗',total],['项目均消耗',projects.length?total/projects.length:0]];
  const periodOptions=[['all','全部'],['today','今天'],['yesterday','昨天'],['week','本周'],['month','本月'],['lastMonth','上月'],['year','今年'],['custom','自定义']];
  const periods=`<div class="ac-periods" role="group" aria-label="时间范围">${periodOptions.map(([value,label])=>`<button type="button" data-dashboard-period="${value}" class="${dashboardPeriod===value?'is-active':''}" aria-pressed="${dashboardPeriod===value}">${label}</button>`).join('')}</div>`;
  const dates=dashboardPeriod==='custom'?`<div class="td-dates"><label>开始日期 <input class="au-field" type="date" id="dashboard-from" value="${dashboardFrom}"></label><label>结束日期 <input class="au-field" type="date" id="dashboard-to" value="${dashboardTo}"></label>${invalid?'<span class="ac-error" role="alert">开始日期不能晚于结束日期</span>':''}</div>`:'';
  const statusOptions=[['all','全部状态'],['enabled','启用'],['disabled','停用']];
  let body='';
  if(dashboardTab==='members'){
    const visible=memberStats.filter(member=>dashboardStatus==='all'||member.enabled===(dashboardStatus==='enabled'));
    body=`<h2 class="td-section-title">成员创作与消耗详情</h2><div class="td-filters">${accountFilterButton('dashboard-status','成员状态',dashboardStatus,statusOptions)}${periods}</div>${dates}<div class="td-table ac-table-scroll"><table class="ac-table"><thead><tr>${['账号','成员名称','状态','消耗星钻','占团队消耗','创作剧集数 *','剧集均消耗星钻 *','角色/场景/道具数 *','角色/场景/道具均消耗星钻 *','参与项目'].map(label=>`<th>${label}</th>`).join('')}</tr></thead><tbody>${visible.map(member=>`<tr><td>${centerEscape(member.account)}</td><td>${centerEscape(member.name)}</td><td><span class="ac-status ${member.enabled?'is-enabled':'is-disabled'}">${member.enabled?'启用':'停用'}</span></td><td>${number(member.spent)}</td><td>${ratio(member.spent)}</td><td>—</td><td>—</td><td>—</td><td>—</td><td>${centerEscape(member.projects.join('、')||member.assignedProjects.map(teamProjectName).join('、')||'—')}</td></tr>`).join('')}</tbody></table>${visible.length?'':'<div class="ac-empty">暂无符合条件的成员</div>'}</div><p class="td-note">* 剧集和资产数据暂不可用，均消耗仅供趋势参考。</p>`;
  } else if(dashboardTab==='projects'){
    body=`<h2 class="td-section-title">项目资产与成本详情</h2><div class="td-filters is-right">${periods}</div>${dates}<div class="td-table ac-table-scroll"><table class="ac-table"><thead><tr>${['项目名称','消耗星钻','占团队消耗','成员数','剧集数','角色/场景/道具数','剧集均消耗 *','资产均消耗 *','操作'].map(label=>`<th>${label}</th>`).join('')}</tr></thead><tbody>${projects.map((project,index)=>`<tr><td>${centerEscape(project.name)}</td><td>${number(project.spent)}</td><td>${ratio(project.spent)}</td><td>${project.members}</td><td>—</td><td>—</td><td>—</td><td>—</td><td><button class="ac-text-button" data-dashboard-project="${index}">查看明细</button></td></tr>`).join('')}</tbody></table>${projects.length?'':'<div class="ac-empty">暂无项目</div>'}</div><p class="td-note">* 剧集和资产数据暂不可用，均消耗仅供趋势参考。</p>`;
  } else {
    const memberRank=memberStats.filter(member=>member.spent>0).sort((a,b)=>b.spent-a.spent);
    const projectRank=projects.filter(project=>project.spent>0).sort((a,b)=>b.spent-a.spent);
    body=`<div class="td-filters is-right">${periods}</div>${dates}<div class="td-rankings"><section class="td-ranking"><h2>成员星钻消耗排行榜</h2><div class="ac-table-scroll"><table class="ac-table"><thead><tr><th>序号</th><th>账号</th><th>成员名</th><th>星钻</th></tr></thead><tbody>${memberRank.map((member,index)=>`<tr><td>${index+1}</td><td>${centerEscape(member.account)}</td><td>${centerEscape(member.name)}</td><td>${number(member.spent)}</td></tr>`).join('')}</tbody></table>${memberRank.length?'':'<div class="ac-empty">暂无数据</div>'}</div></section><section class="td-ranking"><h2>项目星钻消耗排行榜</h2><div class="ac-table-scroll"><table class="ac-table"><thead><tr><th>序号</th><th>项目名称</th><th>星钻</th></tr></thead><tbody>${projectRank.map((project,index)=>`<tr><td>${index+1}</td><td>${centerEscape(project.name)}</td><td>${number(project.spent)}</td></tr>`).join('')}</tbody></table>${projectRank.length?'':'<div class="ac-empty">暂无数据</div>'}</div></section></div>`;
  }
  root.innerHTML=`<div class="td-heading"><button type="button" class="ac-text-button td-back">← 返回团队管理</button><span>/</span><h1>详细数据看板</h1></div><div class="wl-tabs td-tabs au-scrollbar" role="tablist" aria-label="数据看板">${[['members','成员创作与消耗'],['projects','项目资产与成本'],['ranking','排行榜']].map(([value,label])=>`<button type="button" role="tab" data-dashboard-tab="${value}" aria-selected="${dashboardTab===value}" tabindex="${dashboardTab===value?0:-1}" class="${dashboardTab===value?'is-active':''}">${label}</button>`).join('')}</div>${dashboardTab==='ranking'?'':`<div class="td-stats ${dashboardTab==='projects'?'is-three':''}">${cards.map(([label,value])=>`<section><span>${label}</span><strong>${number(value)}</strong></section>`).join('')}</div>`}${body}`;
  root.querySelector('.td-back').onclick=enterTeamManagement;
  root.querySelectorAll('[data-dashboard-tab]').forEach(button=>button.onclick=()=>{dashboardTab=button.dataset.dashboardTab;renderDetailedTeamDashboard();});
  root.querySelector('.td-tabs').onkeydown=event=>{const buttons=[...root.querySelectorAll('[data-dashboard-tab]')],index=buttons.indexOf(document.activeElement);if(index<0)return;let next;if(event.key==='ArrowRight')next=(index+1)%buttons.length;else if(event.key==='ArrowLeft')next=(index+buttons.length-1)%buttons.length;else if(event.key==='Home')next=0;else if(event.key==='End')next=buttons.length-1;if(next!==undefined){event.preventDefault();dashboardTab=buttons[next].dataset.dashboardTab;renderDetailedTeamDashboard();root.querySelector(`[data-dashboard-tab="${dashboardTab}"]`).focus();}};
  root.querySelectorAll('[data-dashboard-period]').forEach(button=>button.onclick=()=>{dashboardPeriod=button.dataset.dashboardPeriod;renderDetailedTeamDashboard();});
  const status=root.querySelector('#dashboard-status');if(status)status.onclick=event=>openWalletFilter(event.currentTarget,{value:dashboardStatus,options:statusOptions,onSelect:value=>{dashboardStatus=value;renderDetailedTeamDashboard();}});
  const from=root.querySelector('#dashboard-from'),to=root.querySelector('#dashboard-to');
  if(from)from.onchange=()=>{dashboardFrom=from.value;renderDetailedTeamDashboard();};
  if(to)to.onchange=()=>{dashboardTo=to.value;renderDetailedTeamDashboard();};
  root.querySelectorAll('[data-dashboard-project]').forEach(button=>button.onclick=()=>{const project=projects[Number(button.dataset.dashboardProject)];accountSurfaceDialog('dashboard-project-detail','项目详情',`<dl class="ac-detail-list">${[['项目名称',project.name],['参与成员数',project.members],['剧集数','—'],['角色/场景/道具数','—']].map(([label,value])=>`<div><dt>${label}</dt><dd>${centerEscape(value)}</dd></div>`).join('')}</dl>`,'<button class="au-button" data-center-close>关闭</button>');});
}
