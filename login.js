(() => {
  const phoneTab = document.querySelector('#login-phone-tab');
  const accountTab = document.querySelector('#login-account-tab');
  const phoneForm = document.querySelector('#login-phone-form');
  const accountForm = document.querySelector('#login-account-form');
  const error = document.querySelector('#login-error');
  const submit = document.querySelector('#login-submit');
  const select = account => {
    phoneTab.setAttribute('aria-selected', String(!account));
    accountTab.setAttribute('aria-selected', String(account));
    phoneTab.tabIndex = account ? -1 : 0;
    accountTab.tabIndex = account ? 0 : -1;
    phoneForm.hidden = account;
    accountForm.hidden = !account;
    error.hidden = true;
  };
  phoneTab.addEventListener('click', () => select(false));
  accountTab.addEventListener('click', () => select(true));
  document.querySelector('.login-tabs').addEventListener('keydown', event => {
    if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    const account = phoneTab.getAttribute('aria-selected') === 'true';
    select(!account);
    (account ? phoneTab : accountTab).focus();
  });
  const signIn = () => {
    if (accountForm.hidden) {
      error.textContent = '手机号验证码登录尚未接入，请使用账号密码登录体验';
      error.hidden = false;
      accountTab.focus();
      return;
    }
    const username = document.querySelector('#login-username').value.trim();
    const password = document.querySelector('#login-password').value;
    if (!DemoAuth.signIn(username, password)) {
      error.textContent = '账号或密码错误，请使用 testdc / testdc';
      error.hidden = false;
      return;
    }
    location.href = DemoAuth.consumeReturn();
  };
  submit.addEventListener('click', signIn);
  [phoneForm, accountForm].forEach(form => form.addEventListener('submit', event => { event.preventDefault(); signIn(); }));
  document.querySelector('#login-get-code').addEventListener('click', () => {
    error.textContent = '验证码服务尚未接入，请使用账号密码登录体验';
    error.hidden = false;
  });
})();
