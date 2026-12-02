try {
  if (!localStorage.getItem('ar-market-token')) {
    window.location.replace('login.html');
  }
} catch {
  window.location.replace('login.html');
}
