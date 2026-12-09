(function (global) {
  "use strict";

  var ACCOUNT_ORIGIN = "https://account.omhackz.top";
  var cachedUser;
  var cachedPromise;

  function getUser() {
    if (cachedUser !== undefined) return Promise.resolve(cachedUser);
    if (cachedPromise) return cachedPromise;
    var controller = new AbortController();
    var timeout = setTimeout(function () {
      controller.abort();
    }, 5000);
    cachedPromise = fetch(ACCOUNT_ORIGIN + "/api/session", {
      method: "GET",
      credentials: "include",
      headers: { "Accept": "application/json" },
      signal: controller.signal
    }).then(function (response) {
      if (!response.ok) return null;
      return response.json();
    }).then(function (payload) {
      cachedUser = payload && payload.ok && payload.data.loggedIn ? payload.data.user : null;
      return cachedUser;
    }).catch(function () {
      cachedUser = null;
      return null;
    }).finally(function () {
      clearTimeout(timeout);
      cachedPromise = null;
    });
    return cachedPromise;
  }

  function safeCurrentUrl() {
    return encodeURIComponent(location.href);
  }

  function requireLogin(opts) {
    opts = opts || {};
    return getUser().then(function (user) {
      if (!user) {
        var redirect = opts.redirectUrl || location.href;
        location.assign(ACCOUNT_ORIGIN + "/login?redirect=" + encodeURIComponent(redirect));
        return null;
      }
      return user;
    });
  }

  function login(redirectUrl) {
    location.assign(ACCOUNT_ORIGIN + "/login?redirect=" +
      encodeURIComponent(redirectUrl || location.href));
  }

  function logout(redirectUrl) {
    var controller = new AbortController();
    var timeout = setTimeout(function () { controller.abort(); }, 5000);
    fetch(ACCOUNT_ORIGIN + "/api/logout", {
      method: "POST",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        "X-Requested-With": "omaccounts"
      },
      body: "{}",
      signal: controller.signal
    }).catch(function () {}).finally(function () {
      clearTimeout(timeout);
      cachedUser = null;
      cachedPromise = null;
      if (redirectUrl) location.assign(redirectUrl);
      else location.reload();
    });
  }

  function profileUrl(username) {
    return ACCOUNT_ORIGIN + "/@" + encodeURIComponent(username);
  }

  global.OmAccounts = {
    getUser: getUser,
    requireLogin: requireLogin,
    login: login,
    logout: logout,
    profileUrl: profileUrl
  };
})(window);
