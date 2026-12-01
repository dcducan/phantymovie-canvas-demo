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
  window.DemoAuth = {
    loggedIn,
    login,
    requireAuth,
    signIn(username, password) {
      if (username !== 'testdc' || password !== 'testdc') return false;
      sessionStorage.setItem(key, username);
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
