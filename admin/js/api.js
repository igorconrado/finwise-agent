/* ===========================
   api.js — Centralized API client
   =========================== */

const Api = (() => {
  let baseUrl = localStorage.getItem('finwise_api') || 'http://localhost:3000';
  let token = localStorage.getItem('finwise_token') || null;

  function getBaseUrl() {
    return baseUrl;
  }

  function setBaseUrl(url) {
    baseUrl = url.replace(/\/$/, '');
    localStorage.setItem('finwise_api', baseUrl);
  }

  function getToken() {
    return token;
  }

  function setToken(t) {
    token = t;
    if (t) {
      localStorage.setItem('finwise_token', t);
    } else {
      localStorage.removeItem('finwise_token');
    }
  }

  async function request(method, path, body, isFormData) {
    const headers = {};

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const opts = { method, headers };

    if (body && !isFormData) {
      headers['Content-Type'] = 'application/json';
      opts.body = JSON.stringify(body);
    }

    if (isFormData) {
      opts.body = body;
    }

    const res = await fetch(baseUrl + path, opts);
    const data = await res.json().catch(() => ({}));
    return { ok: res.ok, status: res.status, data };
  }

  function get(path) {
    return request('GET', path);
  }

  function post(path, body, isFormData) {
    return request('POST', path, body, isFormData);
  }

  function patch(path, body) {
    return request('PATCH', path, body);
  }

  return {
    getBaseUrl,
    setBaseUrl,
    getToken,
    setToken,
    request,
    get,
    post,
    patch,
  };
})();
