/* ===========================
   auth.js — Login, Register, Session
   =========================== */

const Auth = (() => {
  let user = null;

  function init() {
    const savedToken = localStorage.getItem('finwise_token');
    const savedUser = localStorage.getItem('finwise_user');

    if (savedToken && savedUser) {
      Api.setToken(savedToken);
      user = JSON.parse(savedUser);
      return true;
    }
    return false;
  }

  function getUser() {
    return user;
  }

  function switchTab(tab) {
    document.getElementById('login-form').classList.toggle('hidden', tab !== 'login');
    document.getElementById('register-form').classList.toggle('hidden', tab !== 'register');
    UI.hideAlert('auth-alert');
    document.querySelectorAll('#auth-tabs .tab').forEach((t, i) => {
      t.classList.toggle('active', (i === 0 && tab === 'login') || (i === 1 && tab === 'register'));
    });
  }

  async function login() {
    const email = document.getElementById('login-email').value.trim();
    const password = document.getElementById('login-password').value;

    if (!email || !password) {
      UI.showAlert('auth-alert', 'Preencha email e senha.');
      return;
    }

    const btn = document.getElementById('login-btn');
    btn.disabled = true;
    btn.textContent = 'Entrando...';

    const { ok, data } = await Api.post('/api/auth/login', { email, password });

    btn.disabled = false;
    btn.textContent = 'Entrar';

    if (!ok) {
      UI.showAlert('auth-alert', data.error || 'Credenciais inválidas.');
      return;
    }

    onLoginSuccess(data);
  }

  async function register() {
    const name = document.getElementById('reg-name').value.trim();
    const email = document.getElementById('reg-email').value.trim();
    const password = document.getElementById('reg-password').value;

    if (!name || !email || !password) {
      UI.showAlert('auth-alert', 'Preencha todos os campos.');
      return;
    }

    if (password.length < 6) {
      UI.showAlert('auth-alert', 'Senha deve ter no mínimo 6 caracteres.');
      return;
    }

    const btn = document.getElementById('reg-btn');
    btn.disabled = true;
    btn.textContent = 'Criando conta...';

    const { ok, data } = await Api.post('/api/auth/register', { name, email, password });

    btn.disabled = false;
    btn.textContent = 'Criar conta';

    if (!ok) {
      UI.showAlert('auth-alert', data.error || 'Erro ao criar conta.');
      return;
    }

    onLoginSuccess(data);
  }

  function onLoginSuccess(data) {
    Api.setToken(data.token);
    user = data.user;
    localStorage.setItem('finwise_user', JSON.stringify(user));
    App.showApp();
  }

  function logout() {
    Api.setToken(null);
    user = null;
    localStorage.removeItem('finwise_user');
    App.showAuth();
  }

  function promptApiUrl() {
    const url = prompt('URL da API (ex: http://localhost:3000)', Api.getBaseUrl());
    if (url) {
      Api.setBaseUrl(url);
      document.getElementById('api-url-display').textContent = Api.getBaseUrl();
    }
  }

  return {
    init,
    getUser,
    switchTab,
    login,
    register,
    logout,
    promptApiUrl,
  };
})();
