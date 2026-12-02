window.ARMarketAPI = (() => {
  const BASE_URL = (window.AR_MARKET_API_URL || 'http://127.0.0.1:8000').replace(/\/$/, '');
  const TOKEN_KEY = 'ar-market-token';

  function getToken() {
    try { return localStorage.getItem(TOKEN_KEY); } catch { return null; }
  }

  function setToken(token) {
    if (token) localStorage.setItem(TOKEN_KEY, token);
  }

  function clearToken() {
    localStorage.removeItem(TOKEN_KEY);
  }

  async function request(path, options = {}) {
    const headers = { Accept: 'application/json', ...(options.headers || {}) };
    if (options.body && !(options.body instanceof FormData)) headers['Content-Type'] = 'application/json';
    const token = getToken();
    if (token) headers.Authorization = `Bearer ${token}`;

    const response = await fetch(`${BASE_URL}${path}`, { ...options, headers });
    if (response.status === 204) return null;
    let data = null;
    try { data = await response.json(); } catch { data = null; }
    if (!response.ok) {
      const detail = data && data.detail
        ? (Array.isArray(data.detail) ? data.detail.map((item) => item.msg).join(', ') : data.detail)
        : `Request failed (${response.status})`;
      const error = new Error(detail);
      error.status = response.status;
      error.data = data;
      throw error;
    }
    return data;
  }

  return {
    baseUrl: BASE_URL,
    getToken,
    setToken,
    clearToken,
    get: (path) => request(path),
    post: (path, body) => request(path, { method: 'POST', body: body ? JSON.stringify(body) : undefined }),
    put: (path, body) => request(path, { method: 'PUT', body: JSON.stringify(body) }),
    delete: (path) => request(path, { method: 'DELETE' })
  };
})();
