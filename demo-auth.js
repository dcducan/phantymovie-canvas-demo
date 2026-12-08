(() => {
  const key = 'phanthy-demo-auth-v1';
  const returnKey = 'phanthy-demo-auth-return-v1';
  const home = './new-home.html#/home';
  const homeUrl = () => new URL(home, location.href).href;
  const loggedIn = () => sessionStorage.getItem(key) === 'testdc';
  const safeReturn = value => {
    try {
      const url = new URL(value, location.href);
      return url.origin === location.origin && /\/(?:new-home|index)\.html$/.test(url.pathname) ? url.href : homeUrl();
    } catch { return homeUrl(); }
  };
  const login = (returnTo = location.href) => {
    sessionStorage.setItem(returnKey, /\/login\.html$/.test(new URL(returnTo, location.href).pathname) ? homeUrl() : safeReturn(returnTo));
    location.href = new URL('./login.html', location.href).href;
  };
  const requireAuth = (returnTo = location.href) => {
    if (loggedIn()) return true;
    login(returnTo);
    return false;
  };
  // Isolated session-only test account. This is not production authentication.
  const demoAccount = Object.freeze({ phone: '13800138000', email: 'demo@example.com', code: '123456' });
  const passwordKey = 'phanthy-demo-password-v1';
  const derivePassword = async (password, salt) => {
    const encoder = new TextEncoder();
    const material = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits({name:'PBKDF2', salt:encoder.encode(salt), iterations:100000, hash:'SHA-256'}, material, 256);
    return Array.from(new Uint8Array(bits), byte => byte.toString(16).padStart(2, '0')).join('');
  };
  window.DemoAuth = {
    demoAccount,
    async resetDemoPassword(password) {
      if (password.length < 6 || password.length > 64) throw new Error('Invalid demo password');
      const salt = Array.from(crypto.getRandomValues(new Uint8Array(16)), byte => byte.toString(16).padStart(2, '0')).join('');
      const hash = await derivePassword(password, salt);
      sessionStorage.setItem(passwordKey, JSON.stringify({salt, hash}));
      sessionStorage.removeItem(key);
    },
    loggedIn,
    login,
    requireAuth,
    async signIn(username, password) {
      if (!['testdc', demoAccount.phone, demoAccount.email].includes(username.trim().toLowerCase())) return false;
      const stored = sessionStorage.getItem(passwordKey);
      if (stored) {
        let saved;
        try { saved = JSON.parse(stored); } catch { return false; }
        if (!saved.salt || !saved.hash || await derivePassword(password, saved.salt) !== saved.hash) return false;
      } else if (password !== 'testdc') return false;
      sessionStorage.setItem(key, 'testdc');
      return true;
    },
    signOut() {
      sessionStorage.removeItem(key);
      sessionStorage.removeItem(returnKey);
    },
    consumeReturn() {
      const target = safeReturn(sessionStorage.getItem(returnKey) || home);
      sessionStorage.removeItem(returnKey);
      return target;
    }
  };
})();
