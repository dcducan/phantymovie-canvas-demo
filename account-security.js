// Local interaction preview: no SMS/email or production credential operations.
function openAccountSecurityDialog(kind) {
  if (!accountIsSub && ['account', 'phone', 'email', 'password'].includes(kind)) {
    getAccountSecurityPreview().open(kind);
    return;
  }
  const existing = document.getElementById("as-dialog");
  if (existing?.open) existing.close();
  existing?.remove();
  const dialog = document.createElement("dialog");
  dialog.id = "as-dialog";
  dialog.className = "as-dialog as-dialog-refined as-security-dialog au-compact-dialog";
  const titles = { account: "设置账号", phone: "更换登录手机号", password: "修改登录密码" };
  dialog.setAttribute("aria-label", titles[kind]);
  document.body.append(dialog);
  let step = 1;
  let method = "sms";
  let countdownEnd = 0;
  let timer;
  let newPhone = "";
  let accountValue = "";
  let accepted = false;
  let codeRequested = false;
  const nextAllowed = () => {
    const date = new Date(); date.setFullYear(date.getFullYear() + 1);
    return date.toLocaleDateString("zh-CN", { year: "numeric", month: "long", day: "numeric", timeZone: "Asia/Shanghai" }).replace(/年|月/g, match => ` ${match} `).replace(/日$/, " 日");
  };
  const lockDate = accountProfile.accountNextChange;
  const locked = kind === "account" && lockDate && Date.now() < lockDate;
  const passwordIcon = visible => AccountUI.icon(visible?'eye':'eyeClosed');
  const input = (id, label, placeholder, type = "text", extra = "", hint = "") => `<div class="as-form-field"><label for="${id}">${label}</label><div class="as-input-shell"><input class="au-field" id="${id}" name="${id}" type="${type}" placeholder="${placeholder}" autocomplete="off" ${hint ? `aria-describedby="${id}-hint"` : ""} ${extra} />${type === "password" ? `<button type="button" class="as-password-eye" data-show-password="${id}" aria-label="显示${label}" aria-pressed="false" aria-controls="${id}">${passwordIcon(false)}</button>` : ""}</div>${hint ? `<p class="as-input-hint" id="${id}-hint">${hint}</p>` : ""}</div>`;
  const code = () => `<div class="as-form-field"><label for="as-verify-code">短信验证码</label><div class="as-code-row au-code-field"><input class="au-field" id="as-verify-code" inputmode="numeric" maxlength="6" placeholder="请输入 6 位验证码" autocomplete="one-time-code" /><button type="button" class="as-code-button au-code-button" id="as-send-code">获取验证码</button></div></div>`;
  const methodTabs = () => `<div class="as-verify-tabs" role="tablist" aria-label="身份验证方式"><button type="button" role="tab" aria-selected="${method === "sms"}" data-verify-method="sms" class="${method === "sms" ? "is-active" : ""}">手机验证码</button><button type="button" role="tab" aria-selected="${method === "password"}" data-verify-method="password" class="${method === "password" ? "is-active" : ""}">登录密码</button></div>`;
  const verify = () => `${methodTabs()}${method === "sms" ? `<div class="as-current-phone"><span>当前登录手机号</span><strong>${accountEscape(accountProfile.phone)}</strong></div>${code()}` : input("as-current-password", "登录密码", "请输入登录密码", "password")}`;
  const steps = () => `<ol class="as-security-steps">${["验证身份", "绑定新手机", "完成"].map((label, index) => `<li class="${step === index + 1 ? "is-current" : step > index + 1 ? "is-complete" : ""}" ${step === index + 1 ? 'aria-current="step"' : ""}><b>${step > index + 1 ? "✓" : index + 1}</b><span>${label}</span></li>`).join("")}</ol>`;
  const notice = (message, warning = false) => `<div class="as-security-notice${warning ? " is-warning" : ""}"><span>${warning ? "!" : "ⓘ"}</span><p>${message}</p></div>`;
  function error(message, id) {
    dialog.querySelector("#as-security-error").textContent = message;
    if (id) { const el = dialog.querySelector(`#${id}`); el.setAttribute("aria-invalid", "true"); el.focus(); }
  }
  function persist(changes) {
    const previous = { ...accountProfile };
    Object.assign(accountProfile, changes);
    try { saveAccountProfile(); return true; }
    catch { Object.assign(accountProfile, previous); error("保存失败，请检查浏览器存储空间后重试"); return false; }
  }
  function verifyDemo() {
    if (method === "password") {
      if ((dialog.querySelector("#as-current-password")?.value || "").length < 6) { error("请输入至少 6 位登录密码", "as-current-password"); return false; }
    } else {
      if (!codeRequested) { error("请先获取验证码", "as-verify-code"); return false; }
      if (dialog.querySelector("#as-verify-code")?.value !== "123456") { error("验证码不正确，请重新输入", "as-verify-code"); return false; }
    }
    return true;
  }
  function updateCountdown() {
    const button = dialog.querySelector("#as-send-code");
    if (!button) return;
    const remaining = Math.max(0, Math.ceil((countdownEnd - Date.now()) / 1000));
    button.disabled = remaining > 0;
    button.textContent = remaining > 0 ? `${remaining}s 后重新获取` : codeRequested ? "重新获取" : "获取验证码";
  }
  function render() {
    let body = "";
    let footer = '<button type="button" class="as-secondary" data-security-close>取消</button>';
    if (kind === "phone") {
      body = steps();
      if (step === 1) {
        body += verify(); footer += '<button class="as-primary" type="submit">下一步 →</button>';
      } else if (step === 2) {
        body += `${input("as-new-phone", "新手机号", "请输入 11 位手机号", "tel", 'inputmode="numeric" maxlength="11"')}${code()}${notice("更换后仅登录手机号发生变化，团队、套餐、星钻、项目及成员账号均不受影响。", true)}`;
        footer = '<button type="button" class="as-secondary" id="as-previous-step">上一步</button><button class="as-primary" type="submit">确认更换</button>';
      } else {
        body += `<div class="as-security-success"><p>手机号更换成功，新的登录手机号为：<strong>${accountEscape(accountProfile.phone)}</strong></p></div>`;
        footer = '<button type="button" class="as-primary" data-security-close>完成</button>';
      }
    } else if (kind === "account") {
      body = `${input("as-new-account", "新账号", "设置一个便于记忆的账号", "text", 'maxlength="20"', '4–20 个字符，以小写字母开头，可包含小写字母、数字和短横线。')}${verify()}<label class="as-account-consent au-consent"><input type="checkbox" id="as-account-consent" ${accepted ? "checked" : ""} /><span class="au-consent-copy"><span>修改后登录账号不再是 <strong>${accountEscape(accountProfile.account)}</strong>，项目、星钻、团队及成员信息保持不变；账号修改后 1 年内无法再次更换，下次可改时间为 <strong>${nextAllowed()}</strong>，我已确认新账号并知悉该限制。</span></span></label>`;
      if (locked) body = `${notice(`账号一年内不可再次更换，下次可更换日期：${new Date(lockDate).toLocaleDateString("zh-CN", { timeZone: "Asia/Shanghai" })}。`)}<p class="as-dialog-description">当前账号：${accountEscape(accountProfile.account)}</p>`;
      if (!locked) footer += '<button class="as-primary" type="submit" id="as-confirm-account" disabled>确认设置</button>';
    } else {
      body = `${input("as-old-password", "原密码", "请输入原密码", "password")}${input("as-new-password", "新密码", "6 位以上", "password", 'maxlength="64"')}${input("as-confirm-password", "确认新密码", "再次输入新密码", "password", 'maxlength="64"')}`;
      footer += '<button class="as-primary" type="submit">保存密码</button>';
    }
    dialog.innerHTML = `<form id="as-security-form" novalidate><div class="as-dialog-heading"><h2>${accountSettingsDialogIcon(kind)}${titles[kind]}</h2><button type="button" data-security-close aria-label="关闭">×</button></div><div class="as-security-body">${body}</div><p id="as-security-error" class="as-field-error" role="alert"></p><footer>${footer}</footer></form>`;
    if (kind === "account" && !locked) dialog.querySelector("#as-new-account").value = accountValue;
    if (kind === "phone" && step === 2) dialog.querySelector("#as-new-phone").value = newPhone;
    updateCountdown();
    dialog.querySelectorAll("[data-security-close]").forEach(button => button.onclick = () => dialog.close());
    dialog.querySelectorAll("[data-verify-method]").forEach(button => button.onclick = () => {
      if (kind === "account") accountValue = dialog.querySelector("#as-new-account").value;
      method = button.dataset.verifyMethod; render();
    });
    dialog.querySelectorAll("[data-show-password]").forEach(button => button.onclick = () => {
      const field = dialog.querySelector(`#${button.dataset.showPassword}`);
      AccountUI.togglePassword(button,field);
    });
    dialog.querySelector("#as-send-code")?.addEventListener("click", () => {
      if (kind === "phone" && step === 2 && !/^1[3-9]\d{9}$/.test(dialog.querySelector("#as-new-phone").value)) { error("请输入正确的 11 位手机号", "as-new-phone"); return; }
      codeRequested = true; countdownEnd = Date.now() + 60000;
      updateCountdown(); dialog.querySelector("#as-security-error").textContent = "";

    });
    dialog.querySelector("#as-previous-step")?.addEventListener("click", () => { newPhone = dialog.querySelector("#as-new-phone").value; step = 1; method = "sms"; codeRequested = false; countdownEnd = 0; render(); });
    dialog.querySelector("#as-account-consent")?.addEventListener("change", event => { accepted = event.target.checked; dialog.querySelector("#as-confirm-account").disabled = !accepted; });
    dialog.querySelector("form").onsubmit = event => {
      event.preventDefault();
      if (kind === "phone") {
        if (step === 1 && verifyDemo()) { step = 2; codeRequested = false; countdownEnd = 0; render(); }
        else if (step === 2) {
          newPhone = dialog.querySelector("#as-new-phone").value.trim();
          if (!/^1[3-9]\d{9}$/.test(newPhone)) { error("请输入正确的 11 位手机号", "as-new-phone"); return; }
          if (newPhone === accountProfile.phone || `${newPhone.slice(0, 3)}****${newPhone.slice(-4)}` === accountProfile.phone) { error("新手机号不能与当前手机号相同", "as-new-phone"); return; }
          if (!codeRequested || dialog.querySelector("#as-verify-code").value !== "123456") { error("验证码不正确，请重新输入", "as-verify-code"); return; }
          if (persist({ phone: newPhone })) { newPhone = ""; step = 3; renderAccountSettings(); const phoneText = document.querySelector(".avatar-profile > div > span"); if (phoneText) phoneText.textContent = accountProfile.phone; render(); }
        }
      } else if (kind === "account" && !locked) {
        accountValue = dialog.querySelector("#as-new-account").value.trim();
        if (!/^[a-z][a-z0-9-]{3,19}$/.test(accountValue)) { error("请输入 4–20 位账号，以小写字母开头，仅含小写字母、数字或短横线", "as-new-account"); return; }
        if (accountValue === accountProfile.account) { error("新账号不能与当前账号相同", "as-new-account"); return; }
        if (!accepted) { error("请先阅读并勾选账号更换说明"); return; }
        if (!verifyDemo()) return;
        const next = new Date(); next.setFullYear(next.getFullYear() + 1);
        if (persist({ account: accountValue, accountNextChange: next.getTime() })) { dialog.close(); renderAccountSettings(); accountToast("账号设置成功"); }
      } else if (kind === "password") {
        const old = dialog.querySelector("#as-old-password").value;
        const value = dialog.querySelector("#as-new-password").value;
        const confirm = dialog.querySelector("#as-confirm-password").value;
        if (!old) { error("请输入原密码", "as-old-password"); return; }
        if (value.length < 6) { error("新密码至少需要 6 位", "as-new-password"); return; }
        if (old === value) { error("新密码不能与原密码相同", "as-new-password"); return; }
        if (value !== confirm) { error("两次输入的新密码不一致", "as-confirm-password"); return; }
        dialog.querySelectorAll('input[type="password"], input[data-password]').forEach(field => { field.value = ""; });
        dialog.close(); accountToast("密码修改成功");
      }
    };
    dialog.querySelectorAll("input").forEach(field => field.addEventListener("input", () => { field.removeAttribute("aria-invalid"); dialog.querySelector("#as-security-error").textContent = ""; }));
  }
  render(); dialog.showModal();
  timer = setInterval(updateCountdown, 1000);
  dialog.addEventListener("close", () => { clearInterval(timer); dialog.remove(); }, { once: true });
  dialog.addEventListener("click", event => { if (event.target === dialog) dialog.close(); });
}

// Shared product/gallery controller. All writes are isolated preview session data.
function createAccountSecurityPreview({initial={}, storageKey='', onChange=()=>{}, onNotify=()=>{}}={}) {
  const defaults = {phone:'13800000000', email:'', passwordSet:false, scenario:'phone-new'};
  const scenarios = [
    {value:'phone-new', label:'预览：手机号注册', phone:'13800000000', email:'', passwordSet:false},
    {value:'phone-password', label:'预览：手机已设密码', phone:'13800000000', email:'', passwordSet:true},
    {value:'email-new', label:'预览：邮箱注册', phone:'', email:'demo@example.com', passwordSet:false},
    {value:'email-password', label:'预览：邮箱已设密码', phone:'', email:'demo@example.com', passwordSet:true},
    {value:'both-new', label:'预览：双绑定未设密码', phone:'13800000000', email:'demo@example.com', passwordSet:false},
    {value:'both-password', label:'预览：双绑定已设密码', phone:'13800000000', email:'demo@example.com', passwordSet:true}
  ];
  let profile = {...defaults, ...initial};
  if (storageKey) { try { profile = {...profile, ...JSON.parse(sessionStorage.getItem(storageKey) || '{}')}; } catch {} }
  if (!profile.loginAccount) profile.loginAccount = profile.phone || profile.email;
  let activeDialog, activePicker;
  const escape = AccountUI.escape;
  const normalize = value => value.trim().toLowerCase();
  const valid = (kind,value) => kind === 'phone' ? /^1[3-9]\d{9}$/.test(value) : /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
  const derive = async (password,salt) => {
    const encoder = new TextEncoder();
    const material = await crypto.subtle.importKey('raw',encoder.encode(password),'PBKDF2',false,['deriveBits']);
    const bits = await crypto.subtle.deriveBits({name:'PBKDF2',salt:encoder.encode(salt),iterations:100000,hash:'SHA-256'},material,256);
    return Array.from(new Uint8Array(bits),byte=>byte.toString(16).padStart(2,'0')).join('');
  };
  const matchPassword = async value => profile.passwordSet && (profile.passwordHash
    ? await derive(value,profile.passwordSalt) === profile.passwordHash : value === 'testdc');
  function save(changes) {
    const next = {...profile,...changes};
    if (storageKey) sessionStorage.setItem(storageKey,JSON.stringify(next));
    profile = next; onChange({...profile});
  }
  function card(options={}) {
    return AccountUI.securitySummary(profile,{...options,previewLabel:scenarios.find(item=>item.value===profile.scenario)?.label || '预览：当前操作状态'});
  }
  function connect(root) {
    root.querySelector('[data-security-preview]')?.addEventListener('click',event=>{
      if (activePicker) {activePicker.close();return;}
      activePicker=AccountUI.select({trigger:event.currentTarget,id:'account-security-preview-menu',value:profile.scenario,options:scenarios,
        onSelect:value=>{activeDialog?.close();const selected=scenarios.find(item=>item.value===value);save({phone:selected.phone,email:selected.email,loginAccount:profile.accountNextChange?profile.loginAccount:(selected.phone||selected.email),passwordSet:selected.passwordSet,scenario:value,passwordHash:null,passwordSalt:null});},
        onClose:()=>{activePicker=null;}});
    });
    root.querySelectorAll('[data-account-security-action]').forEach(button=>button.addEventListener('click',()=>open(button.dataset.accountSecurityAction)));
  }
  function open(kind) {
    if (!['account','phone','email','password'].includes(kind)) return;
    activeDialog?.close();
    const isAccount = kind === 'account';
    const locked = isAccount && Date.now() < profile.accountNextChange;
    const nextAccountDate = new Date(); nextAccountDate.setFullYear(nextAccountDate.getFullYear()+1);
    const formatDate = date => date.toLocaleDateString('zh-CN',{year:'numeric',month:'long',day:'numeric',timeZone:'Asia/Shanghai'});
    const bound = Boolean(profile[kind]);
    const label = isAccount ? '账号' : kind === 'phone' ? '手机号' : kind === 'email' ? '邮箱' : '登录密码';
    const operation = isAccount ? '修改' : kind === 'password' ? (profile.passwordSet?'修改':'设置') : (bound?'换绑':'绑定');
    const methods = [profile.phone?{value:'phone',label:'手机验证码'}:null, profile.email?{value:'email',label:'邮箱验证码'}:null,
      profile.passwordSet?{value:'password',label:'登录密码'}:null].filter(Boolean);
    if (!methods.length) {onNotify('请联系客服完成身份验证');return;}
    let method=methods[0].value, step=1, targetValue='', accepted=false, request=null, timer, busy=false;
    const title=operation+label;
    const dialog=AccountUI.dialog({id:'as-dialog',title,titleIcon:kind==='email'?'email':kind,className:'as-dialog as-dialog-refined au-compact-dialog',body:'',footer:''});
    activeDialog=dialog;
    const clearRequest=()=>{request=null;clearInterval(timer);timer=undefined;};
    const field=(id,caption,placeholder,type='text')=>`<div class="as-form-field"><label for="${id}">${caption}</label><div class="${type==='password'?'au-password':'as-input-shell'}"><input class="au-field" id="${id}" type="${type}" placeholder="${placeholder}" autocomplete="${type==='password'?'new-password':'off'}" ${type==='password'?'maxlength="64"':''}/>${type==='password'?`<button type="button" class="au-password-toggle" data-security-eye="${id}" aria-label="显示${caption}" aria-controls="${id}" aria-pressed="false">${AccountUI.icon('eyeClosed')}</button>`:''}</div></div>`;
    const code=(caption)=>`<div class="as-form-field"><label for="as-verify-code">${caption}</label><div class="as-code-row au-code-field"><input class="au-field" id="as-verify-code" inputmode="numeric" maxlength="6" placeholder="请输入 6 位验证码" autocomplete="one-time-code"/><button type="button" class="au-code-button" id="as-send-code">获取验证码</button></div></div>`;
    const fail=(message,id)=>{
      const error=dialog.querySelector('#as-security-error');error.textContent=message;
      if(id){const input=dialog.querySelector('#'+id);input.setAttribute('aria-invalid','true');input.setAttribute('aria-describedby','as-security-error');input.focus();}
    };
    const countdown=()=>{const button=dialog.querySelector('#as-send-code');if(!button)return;const remaining=request?Math.max(0,Math.ceil((request.resend-Date.now())/1000)):0;button.disabled=remaining>0;button.textContent=remaining?`${remaining}s 后重新获取`:request?'重新获取':'获取验证码';if(!remaining){clearInterval(timer);timer=undefined;}};
    const verifyCode=target=>{
      if(!request||request.target!==target){fail('请先获取验证码','as-verify-code');return false;}
      if(Date.now()>=request.expires){fail('验证码已过期，请重新获取','as-verify-code');return false;}
      if(dialog.querySelector('#as-verify-code').value.trim()!=='123456'){fail('验证码不正确，请重新输入','as-verify-code');return false;}
      return true;
    };
    function render() {
      const body=dialog.querySelector('.ac-dialog-body');
      dialog.querySelector('footer')?.remove();
      let content='',footer='<button type="button" class="au-button is-secondary" data-security-close>取消</button>';
      if(step===1){
        content=`<div class="as-tabs" role="tablist" aria-label="身份验证方式">${methods.map(item=>`<button type="button" role="tab" data-security-method="${item.value}" aria-selected="${method===item.value}" tabindex="${method===item.value?0:-1}" class="${method===item.value?'is-active':''}">${item.label}</button>`).join('')}</div>`;
        content+=method==='password'?field('as-current-password','登录密码','请输入登录密码','password'):`<div class="as-current-phone"><span>当前绑定${method==='phone'?'手机号':'邮箱'}</span><strong>${escape(profile[method])}</strong></div>${code(method==='phone'?'短信验证码':'邮箱验证码')}`;
        if(isAccount){
          content=field('as-new-account','新账号','设置一个便于记忆的账号')+'<p class="au-hint">4–20 个字符，以小写字母开头，可包含小写字母、数字和短横线。</p>'+content+`<label class="as-account-consent au-consent"><input type="checkbox" id="as-account-consent" ${accepted?'checked':''}/><span class="au-consent-copy"><span>修改后登录账号不再是 <strong>${escape(profile.loginAccount)}</strong>，项目、星钻、团队及成员信息保持不变；账号修改后 1 年内无法再次更换，下次可改时间为 <strong>${formatDate(nextAccountDate)}</strong>，我已确认新账号并知悉该限制。</span></span></label>`;
          if(locked)content=`<p class="au-warning">账号一年内不可再次更换，下次可更换日期：${formatDate(new Date(profile.accountNextChange))}。</p><p class="au-description">当前账号：${escape(profile.loginAccount)}</p>`;
          else footer+=`<button type="submit" class="au-button" form="as-security-form" id="as-confirm-account" ${accepted?'':'disabled'}>确认设置</button>`;
        }else footer+='<button type="submit" class="au-button" form="as-security-form">下一步</button>';
      }else if(step===2){
        content=kind==='password'?field('as-new-password','新密码','请输入 6–64 位新密码','password')+field('as-confirm-password','确认新密码','请再次输入新密码','password')
          :field('as-new-'+kind,(bound?'新':'')+label,kind==='phone'?'请输入 11 位手机号':'请输入邮箱地址',kind==='phone'?'tel':'email')+code(kind==='phone'?'短信验证码':'邮箱验证码');
        if(kind!=='password')content+=`<p class="au-hint">${operation}后可使用该${label}登录，项目、星钻、会员及团队保持不变。</p>`;
        footer=`<button type="button" class="au-button is-secondary" id="as-previous-step">上一步</button><button type="submit" class="au-button" form="as-security-form">确认${kind==='password'?operation:operation}</button>`;
      }else{
        content=`<div class="as-security-success"><p>${kind==='password'?`登录密码${operation}成功`:`${label}${operation}成功，${bound?'新的登录'+label:'已绑定'+label}为：<strong>${escape(profile[kind])}</strong>`}</p></div>`;
        footer='<button type="button" class="au-button" data-security-close>完成</button>';
      }
      body.innerHTML=`<form id="as-security-form" novalidate><div class="as-security-body">${content}</div><p class="au-error" id="as-security-error" role="alert"></p></form>`;
      dialog.insertAdjacentHTML('beforeend',`<footer>${footer}</footer>`);
      if(isAccount&&step===1&&!locked){dialog.querySelector('#as-new-account').value=targetValue;dialog.querySelector('#as-new-account').maxLength=20;}
      if(step===2&&kind!=='password')dialog.querySelector('#as-new-'+kind).value=targetValue;
      dialog.querySelector('#as-account-consent')?.addEventListener('change',event=>{accepted=event.target.checked;dialog.querySelector('#as-confirm-account').disabled=!accepted;});
      dialog.querySelectorAll('[data-security-close]').forEach(button=>button.onclick=()=>dialog.close());
      dialog.querySelectorAll('[data-security-eye]').forEach(button=>button.onclick=()=>AccountUI.togglePassword(button,dialog.querySelector('#'+button.dataset.securityEye)));
      const changeMethod=value=>{if(isAccount)targetValue=dialog.querySelector('#as-new-account').value;method=value;clearRequest();render();dialog.querySelector(`[data-security-method="${method}"]`)?.focus();};
      dialog.querySelectorAll('[data-security-method]').forEach((button,index)=>{button.onclick=()=>changeMethod(button.dataset.securityMethod);button.onkeydown=event=>{let next;if(event.key==='ArrowRight')next=(index+1)%methods.length;if(event.key==='ArrowLeft')next=(index-1+methods.length)%methods.length;if(event.key==='Home')next=0;if(event.key==='End')next=methods.length-1;if(next!==undefined){event.preventDefault();changeMethod(methods[next].value);}};});
      dialog.querySelector('#as-send-code')?.addEventListener('click',()=>{
        let target=profile[method];
        if(step===2){target=normalize(dialog.querySelector('#as-new-'+kind).value);if(!valid(kind,target)){fail('请输入正确的'+label,'as-new-'+kind);return;}if(target===profile[kind]){fail('不能与当前绑定的'+label+'相同','as-new-'+kind);return;}if(target==='13900000000'||target==='taken@example.com'){fail('该'+label+'已绑定其他账号','as-new-'+kind);return;}}
        request={target,expires:Date.now()+300000,resend:Date.now()+60000};dialog.querySelector('#as-verify-code').value='';dialog.querySelector('#as-security-error').textContent='';clearInterval(timer);timer=setInterval(countdown,1000);countdown();
      });
      dialog.querySelector('#as-previous-step')?.addEventListener('click',()=>{if(kind!=='password')targetValue=dialog.querySelector('#as-new-'+kind).value;clearRequest();step=1;render();});
      dialog.querySelectorAll('input').forEach(input=>input.addEventListener('input',()=>{input.removeAttribute('aria-invalid');input.removeAttribute('aria-describedby');dialog.querySelector('#as-security-error').textContent='';if(!isAccount&&kind!=='password'&&input.id==='as-new-'+kind){clearRequest();dialog.querySelector('#as-verify-code').value='';countdown();}}));
      dialog.querySelector('#as-security-form').addEventListener('submit',async event=>{
        event.preventDefault();if(busy||step===3)return;
        if(step===1){
          if(isAccount){
            if(locked||Date.now()<profile.accountNextChange)return;
            targetValue=dialog.querySelector('#as-new-account').value.trim();
            if(!/^[a-z][a-z0-9-]{3,19}$/.test(targetValue)){fail('请输入 4–20 位账号，以小写字母开头，仅含小写字母、数字或短横线','as-new-account');return;}
            if(targetValue===profile.loginAccount){fail('新账号不能与当前账号相同','as-new-account');return;}
            if(!accepted){fail('请先阅读并勾选账号更换说明');return;}
          }
          if(method==='password'){
            busy=true;
            try{if(!await matchPassword(dialog.querySelector('#as-current-password').value)){fail('登录密码不正确','as-current-password');return;}}catch{fail('验证失败，请重试');return;}finally{busy=false;}
            if(!dialog.open)return;
          }else if(!verifyCode(profile[method]))return;
          if(isAccount){
            try{save({loginAccount:targetValue,accountNextChange:nextAccountDate.getTime(),scenario:'custom'});}catch{fail('保存失败，请检查浏览器存储权限');return;}
            clearRequest();dialog.close();onNotify('账号设置成功');return;
          }
          clearRequest();step=2;render();return;
        }
        let changes;
        if(kind==='password'){
          const value=dialog.querySelector('#as-new-password').value,confirmed=dialog.querySelector('#as-confirm-password').value;
          if(value.length<6||value.length>64){fail('新密码需要 6–64 位','as-new-password');return;}if(value!==confirmed){fail('两次输入的新密码不一致','as-confirm-password');return;}
          busy=true;const submit=dialog.querySelector('button[type="submit"]');submit.disabled=true;
          try{if(profile.passwordSet&&await matchPassword(value)){fail('新密码不能与当前密码相同','as-new-password');return;}const salt=Array.from(crypto.getRandomValues(new Uint8Array(16)),byte=>byte.toString(16).padStart(2,'0')).join('');changes={passwordSet:true,passwordSalt:salt,passwordHash:await derive(value,salt),scenario:'custom'};if(!dialog.open)return;}
          catch{fail('保存失败，请重试');return;}finally{busy=false;if(submit.isConnected)submit.disabled=false;}
        }else{
          targetValue=normalize(dialog.querySelector('#as-new-'+kind).value);
          if(!valid(kind,targetValue)){fail('请输入正确的'+label,'as-new-'+kind);return;}if(targetValue===profile[kind]){fail('不能与当前绑定的'+label+'相同','as-new-'+kind);return;}
          if(targetValue==='13900000000'||targetValue==='taken@example.com'){fail('该'+label+'已绑定其他账号','as-new-'+kind);return;}if(!verifyCode(targetValue))return;
          changes={[kind]:targetValue,scenario:'custom'};
        }
        try{save(changes);}catch{fail('保存失败，请检查浏览器存储权限');return;}
        clearRequest();step=3;render();
      });
      countdown();
    }
    render();
    dialog.addEventListener('close',()=>{clearRequest();if(activeDialog===dialog)activeDialog=null;},{once:true});
  }
  return {card,connect,open,getState:()=>({...profile}),close:()=>{activePicker?.close(false);activeDialog?.close();}};
}
let accountSecurityPreview;
function getAccountSecurityPreview() {
  if(!accountSecurityPreview)accountSecurityPreview=createAccountSecurityPreview({storageKey:'phanty-main-security-preview-v1',initial:{phone:accountProfile.phone||'',email:accountProfile.email||'',passwordSet:Boolean(accountProfile.passwordSet),...(accountProfile.accountNextChange?{loginAccount:accountProfile.account,accountNextChange:accountProfile.accountNextChange}:{})},
    onChange:()=>{renderAccountSettings();syncAccountSecurityMenu();},onNotify:accountToast});
  return accountSecurityPreview;
}
function syncAccountSecurityMenu() {
  if(accountIsSub)return;
  const profile=getAccountSecurityPreview().getState();
  const identity=document.querySelector('.avatar-profile > div > span');if(identity)identity.textContent=profile.phone||profile.email;
  const notice=document.querySelector('.avatar-notice');if(notice)notice.hidden=profile.passwordSet;
}
