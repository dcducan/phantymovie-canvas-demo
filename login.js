(() => {
  const methods = ['phone', 'account', 'email'];
  const tabs = methods.map(method => document.querySelector(`#login-${method}-tab`));
  const forms = methods.map(method => document.querySelector(`#login-${method}-form`));
  const error = document.querySelector('#login-error');
  const submit = document.querySelector('#login-submit');
  let activeMethod = 'phone';
  const showError = (message, input) => {
    error.textContent = message;
    error.hidden = false;
    if (input) {
      input.setAttribute('aria-invalid', 'true');
      input.setAttribute('aria-describedby', 'login-error');
      input.focus();
    }
  };
  const clearError = () => {
    error.hidden = true;
    document.querySelectorAll('.login-form [aria-invalid]').forEach(input => {
      input.removeAttribute('aria-invalid');
      input.removeAttribute('aria-describedby');
    });
  };
  const select = method => {
    activeMethod = method;
    methods.forEach((value, index) => {
      const selected = value === method;
      tabs[index].setAttribute('aria-selected', String(selected));
      tabs[index].tabIndex = selected ? 0 : -1;
      forms[index].hidden = !selected;
    });
    submit.textContent = method === 'account' ? '登录' : '登录/注册';
    clearError();
  };
  tabs.forEach((tab, index) => tab.addEventListener('click', () => select(methods[index])));
  document.querySelector('.login-tabs').addEventListener('keydown', event => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const index = methods.indexOf(activeMethod);
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? methods.length - 1
      : (index + (event.key === 'ArrowRight' ? 1 : -1) + methods.length) % methods.length;
    select(methods[next]);
    tabs[next].focus();
  });
  const validateContact = method => {
    const input = document.querySelector(method === 'phone' ? '#login-phone' : '#login-email');
    const valid = method === 'phone' ? /^1[3-9]\d{9}$/.test(input.value.trim())
      : /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.value.trim());
    if (!valid) {
      showError(method === 'phone' ? '请输入正确的 11 位手机号' : '请输入正确的邮箱地址', input);
      return false;
    }
    return true;
  };
  const serviceMessage = method => method === 'phone'
    ? '短信验证码登录/注册尚未接入，请使用账号密码登录体验'
    : '邮箱验证码登录/注册尚未接入，请使用账号密码登录体验';
  const signIn = async () => {
    if (submit.disabled) return;
    clearError();
    if (activeMethod !== 'account') {
      if (!validateContact(activeMethod)) return;
      const code = document.querySelector(activeMethod === 'phone' ? '#login-code' : '#login-email-code');
      if (!code.value.trim()) {
        showError('请输入验证码', code);
        return;
      }
      showError(serviceMessage(activeMethod));
      return;
    }
    const username = document.querySelector('#login-username').value.trim();
    const password = document.querySelector('#login-password').value;
    submit.disabled = true;
    try {
      if (!await DemoAuth.signIn(username, password)) {
        showError('账号或密码错误，请检查后重试');
        return;
      }
      location.href = DemoAuth.consumeReturn();
    } catch {
      showError('演示登录失败，请检查浏览器存储权限后重试');
    } finally {
      submit.disabled = false;
    }
  };
  submit.addEventListener('click', signIn);
  forms.forEach(form => {
    form.addEventListener('submit', event => { event.preventDefault(); signIn(); });
    form.addEventListener('keydown', event => {
      if (event.key === 'Enter' && event.target.tagName === 'INPUT' && !event.isComposing) {
        event.preventDefault();
        signIn();
      }
    });
    form.addEventListener('input', clearError);
  });
  ['phone', 'email'].forEach(method => {
    document.querySelector(method === 'phone' ? '#login-get-code' : '#login-get-email-code').addEventListener('click', () => {
      clearError();
      if (validateContact(method)) showError(serviceMessage(method));
    });
  });
  const main = document.querySelector('#login-main');
  const recovery = document.querySelector('#login-recovery');
  const recoveryContact = document.querySelector('#recovery-contact');
  const recoveryCode = document.querySelector('#recovery-code');
  const recoveryError = document.querySelector('#recovery-error');
  const contactType = value => /^1[3-9]\d{9}$/.test(value.trim()) ? 'phone'
    : /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim()) ? 'email' : null;
  const clearRecoveryError = () => {
    recoveryError.hidden = true;
    [recoveryContact, recoveryCode].forEach(input => {
      input.removeAttribute('aria-invalid');
      const descriptions = (input.getAttribute('aria-describedby') || '').split(' ').filter(id => id && id !== 'recovery-error');
      if (descriptions.length) input.setAttribute('aria-describedby', descriptions.join(' '));
      else input.removeAttribute('aria-describedby');
    });
  };
  const showRecoveryError = (message, input) => {
    recoveryError.textContent = message;
    recoveryError.hidden = false;
    if (input) {
      input.setAttribute('aria-invalid', 'true');
      input.setAttribute('aria-describedby', `${input.getAttribute('aria-describedby') || ''} recovery-error`.trim());
      input.focus();
    }
  };
  const validateRecoveryContact = () => {
    if (contactType(recoveryContact.value)) return true;
    showRecoveryError('请输入正确的手机号或邮箱；团队子账号请联系团队管理员重置密码', recoveryContact);
    return false;
  };
  const demo = DemoAuth.demoAccount;
  const normalizeContact = value => value.trim().toLowerCase();
  const verifyForm = document.querySelector('#recovery-form');
  const passwordForm = document.querySelector('#recovery-password-form');
  const passwordError = document.querySelector('#recovery-password-error');
  const newPassword = document.querySelector('#recovery-new-password');
  const confirmPassword = document.querySelector('#recovery-confirm-password');
  const savePassword = document.querySelector('#recovery-save-password');
  const sendCode = document.querySelector('#recovery-get-code');
  const demoStatus = document.querySelector('#recovery-demo-status');
  let requestedContact = '';
  let codeExpires = 0;
  let resendUntil = 0;
  let verifiedContact = '';
  let verificationExpires = 0;
  let resetCompleted = false;
  let currentStep = 'login';
  let countdownTimer;
  const clearPasswords = () => {
    [newPassword, confirmPassword].forEach(input => { input.value = ''; input.type = 'password'; input.removeAttribute('aria-invalid'); input.removeAttribute('aria-describedby'); });
    document.querySelectorAll('[data-recovery-password]').forEach(button => {
      button.innerHTML = AccountUI.icon('eyeClosed');
      button.setAttribute('aria-pressed', 'false');
      button.setAttribute('aria-label', button.dataset.recoveryPassword === 'recovery-new-password' ? '显示新密码' : '显示确认新密码');
    });
    passwordError.hidden = true;
  };
  const resetVerification = () => {
    requestedContact = ''; codeExpires = 0; resendUntil = 0;
    verifiedContact = ''; verificationExpires = 0;
    recoveryCode.value = ''; demoStatus.hidden = true;
    clearInterval(countdownTimer); countdownTimer = undefined;
    sendCode.disabled = false; sendCode.textContent = '获取验证码';
  };
  const updateCountdown = () => {
    const remaining = Math.max(0, Math.ceil((resendUntil - Date.now()) / 1000));
    sendCode.disabled = remaining > 0;
    sendCode.textContent = remaining ? `${remaining}s 后重新获取` : requestedContact ? '重新获取' : '获取验证码';
    if (!remaining) { clearInterval(countdownTimer); countdownTimer = undefined; }
  };
  const renderRoute = (focus = true) => {
    let step = ({'#/forgot-password':'verify', '#/reset-password':'password', '#/password-reset-done':'done'})[location.hash] || 'login';
    let expired = false;
    if ((step === 'password' && (!verifiedContact || Date.now() >= verificationExpires)) || (step === 'done' && !resetCompleted)) {
      expired = true; step = 'verify';
      history.replaceState(null, '', '#/forgot-password');
    }
    if (step === 'verify' && currentStep === 'login') {
      const account = document.querySelector('#login-username').value.trim();
      recoveryContact.value = contactType(account) ? account : demo.phone;
      resetVerification(); resetCompleted = false;
      document.querySelector('#login-password').value = '';
    }
    if (step === 'verify') { verifiedContact = ''; verificationExpires = 0; }
    if (step !== 'password') clearPasswords();
    if (step === 'login') resetVerification();
    currentStep = step;
    const isRecovery = step !== 'login';
    main.hidden = isRecovery; recovery.hidden = !isRecovery;
    verifyForm.hidden = step !== 'verify'; passwordForm.hidden = step !== 'password';
    document.querySelector('#recovery-success').hidden = step !== 'done';
    document.querySelector('#recovery-team-hint').hidden = step !== 'verify';
    document.querySelector('#recovery-demo-note').hidden = step === 'done';
    demoStatus.hidden = step !== 'verify' || !requestedContact;
    const title = step === 'password' ? '设置新密码' : step === 'done' ? '修改密码成功' : '忘记密码';
    document.querySelector('#recovery-heading').textContent = title;
    document.querySelector('.login-panel').setAttribute('aria-labelledby', isRecovery ? 'recovery-heading' : 'login-heading');
    document.title = `${isRecovery ? title : '登录'} · PhanthyMovie`;
    clearError(); clearRecoveryError();
    if (step === 'verify' && resendUntil > Date.now() && !countdownTimer) countdownTimer = setInterval(updateCountdown, 1000);
    if (step !== 'verify') { clearInterval(countdownTimer); countdownTimer = undefined; }
    updateCountdown();
    if (expired) showRecoveryError('请先验证身份；刷新页面后需重新获取演示验证码');
    if (isRecovery) {
      if (focus) document.querySelector('#recovery-heading').focus({preventScroll:true});
    } else {
      select(location.hash === '#/account' ? 'account' : activeMethod);
      if (focus) tabs[methods.indexOf(activeMethod)].focus({preventScroll:true});
    }
  };
  window.addEventListener('hashchange', () => renderRoute());
  sendCode.addEventListener('click', () => {
    clearRecoveryError();
    if (!validateRecoveryContact()) return;
    const contact = normalizeContact(recoveryContact.value);
    if (![demo.phone, demo.email].includes(contact)) {
      showRecoveryError(`本地演示仅支持 ${demo.phone} 或 ${demo.email}`, recoveryContact);
      return;
    }
    requestedContact = contact; codeExpires = Date.now() + 5 * 60000; resendUntil = Date.now() + 60000;
    recoveryCode.value = '';
    demoStatus.textContent = '演示验证码：123456，5 分钟内有效（未发送真实短信或邮件）';
    demoStatus.hidden = false;
    clearInterval(countdownTimer); countdownTimer = setInterval(updateCountdown, 1000); updateCountdown();
  });
  verifyForm.addEventListener('input', event => {
    clearRecoveryError();
    if (event.target === recoveryContact && normalizeContact(recoveryContact.value) !== requestedContact) resetVerification();
  });
  verifyForm.addEventListener('submit', event => {
    event.preventDefault(); clearRecoveryError();
    if (!validateRecoveryContact()) return;
    if (!requestedContact || requestedContact !== normalizeContact(recoveryContact.value)) {
      showRecoveryError('请先获取该手机号或邮箱的演示验证码', recoveryCode); return;
    }
    if (Date.now() >= codeExpires) { showRecoveryError('验证码已过期，请重新获取', recoveryCode); return; }
    if (recoveryCode.value.trim() !== demo.code) { showRecoveryError('验证码不正确，演示验证码为 123456', recoveryCode); return; }
    verifiedContact = requestedContact; verificationExpires = Date.now() + 5 * 60000;
    location.hash = '#/reset-password';
  });
  document.querySelectorAll('[data-recovery-password]').forEach(button => {
    button.innerHTML = AccountUI.icon('eyeClosed');
    button.addEventListener('click', () => AccountUI.togglePassword(button, document.getElementById(button.dataset.recoveryPassword)));
  });
  passwordForm.addEventListener('input', () => {
    passwordError.hidden = true;
    [newPassword, confirmPassword].forEach(input => { input.removeAttribute('aria-invalid'); input.removeAttribute('aria-describedby'); });
  });
  passwordForm.addEventListener('submit', async event => {
    event.preventDefault(); if (savePassword.disabled) return;
    const fail = (message, input) => {
      passwordError.textContent = message; passwordError.hidden = false;
      if (input) { input.setAttribute('aria-invalid', 'true'); input.setAttribute('aria-describedby', 'recovery-password-error'); input.focus(); }
    };
    if (!verifiedContact || Date.now() >= verificationExpires) { location.hash = '#/forgot-password'; return; }
    if (newPassword.value.length < 6 || newPassword.value.length > 64) { fail('新密码需要 6–64 位', newPassword); return; }
    if (newPassword.value !== confirmPassword.value) { fail('两次输入的新密码不一致', confirmPassword); return; }
    savePassword.disabled = true;
    try {
      await DemoAuth.resetDemoPassword(newPassword.value);
      document.querySelector('#login-username').value = verifiedContact;
      resetCompleted = true; resetVerification(); clearPasswords();
      location.hash = '#/password-reset-done';
    } catch { fail('演示密码保存失败，请检查浏览器存储权限后重试'); }
    finally { savePassword.disabled = false; }
  });
  select('phone');
  renderRoute(location.hash.startsWith('#/') && location.hash !== '#/account');
})();
