// Runs before the page is drawn, so a saved theme doesn't flash.
try { const t = localStorage.getItem('theme'); if (t === 'dark' || t === 'light') document.documentElement.dataset.theme = t; } catch {}
