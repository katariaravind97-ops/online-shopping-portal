const emailInput = document.querySelector('#email');
const passwordInput = document.querySelector('#password');
const rememberInput = document.querySelector('#remember-me');
const loginMessage = document.querySelector('#login-message');
const loginForm = document.querySelector('#login-form');
const submitButton = loginForm.querySelector('button[type="submit"]');
const nameInput = document.querySelector('#name');
const nameField = document.querySelector('#name-field');
const modeButton = document.querySelector('#toggle-auth-mode');
let isRegisterMode = false;

document.querySelector('#toggle-password').addEventListener('click', (event) => {
  const button = event.currentTarget;
  const reveal = passwordInput.type === 'password';
  passwordInput.type = reveal ? 'text' : 'password';
  button.textContent = reveal ? 'Hide' : 'Show';
  button.setAttribute('aria-pressed', String(reveal));
});

try {
  const rememberedUsername = localStorage.getItem('ar-shop-remembered-user');
  if (rememberedUsername) {
    emailInput.value = rememberedUsername;
    rememberInput.checked = true;
  }
} catch {
  loginMessage.className = 'login-message is-error';
  loginMessage.textContent = 'Remember me is unavailable in this browser.';
}

modeButton.addEventListener('click', () => {
  isRegisterMode = !isRegisterMode;
  nameField.hidden = !isRegisterMode;
  nameInput.required = isRegisterMode;
  document.querySelector('#login-title').textContent = isRegisterMode ? 'Create your account' : 'Welcome back';
  submitButton.querySelector('span').textContent = isRegisterMode ? 'Create account' : 'Sign in';
  modeButton.textContent = isRegisterMode ? 'Already have an account? Sign in' : 'Create a new account';
  loginMessage.textContent = '';
});

loginForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const email = emailInput.value.trim();

  if (!email || !passwordInput.value || (isRegisterMode && !nameInput.value.trim())) {
    loginMessage.className = 'login-message is-error';
    loginMessage.textContent = 'Complete the required fields to continue.';
    emailInput.focus();
    return;
  }

  try {
    if (rememberInput.checked) localStorage.setItem('ar-shop-remembered-user', email);
    else localStorage.removeItem('ar-shop-remembered-user');
  } catch {
    loginMessage.className = 'login-message is-error';
    loginMessage.textContent = 'Browser storage is unavailable. Sign-in could not be saved.';
    return;
  }

  submitButton.disabled = true;
  submitButton.querySelector('span').textContent = isRegisterMode ? 'Creating account…' : 'Signing in…';
  try {
    const result = isRegisterMode
      ? await ARMarketAPI.post('/api/auth/register', { name: nameInput.value.trim(), email, password: passwordInput.value })
      : await ARMarketAPI.post('/api/auth/login', { email, password: passwordInput.value });
    ARMarketAPI.setToken(result.access_token);
    sessionStorage.setItem('ar-market-authenticated', 'true');
    loginMessage.className = 'login-message is-success';
    loginMessage.textContent = isRegisterMode ? 'Account created — opening AR Market…' : 'Welcome back — opening AR Market…';
    window.setTimeout(() => window.location.assign('index.html'), 350);
  } catch (error) {
    loginMessage.className = 'login-message is-error';
    loginMessage.textContent = error.message === 'Failed to fetch'
      ? 'Cannot connect to the API. Start the FastAPI server, then try again.'
      : error.message || 'Sign-in failed. Please try again.';
  } finally {
    submitButton.disabled = false;
    if (loginMessage.classList.contains('is-error')) {
      submitButton.querySelector('span').textContent = isRegisterMode ? 'Create account' : 'Sign in';
    }
  }
});
