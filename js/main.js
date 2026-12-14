// Vitalik Pepe ($VEPE) site config
const CONTRACT_ADDRESS = '0xaaD37328b13e3b1a288ACc2431B784E0a4406207';
const X_URL = 'https://x.com/VEPE_meme';
const TELEGRAM_URL = '';

const LINKS = {
  buy: 'https://app.uniswap.org/swap?chain=ethereum&inputCurrency=ETH&outputCurrency=' + CONTRACT_ADDRESS,
  chart: 'https://dexscreener.com/ethereum/' + CONTRACT_ADDRESS,
  explorer: 'https://etherscan.io/token/' + CONTRACT_ADDRESS
};
const STATS_API = 'https://api.dexscreener.com/tokens/v1/ethereum/' + CONTRACT_ADDRESS;

document.querySelectorAll('[data-link]').forEach(a => { a.href = LINKS[a.dataset.link]; });
document.querySelectorAll('[data-ca]').forEach(el => { el.textContent = CONTRACT_ADDRESS; });
const socials = { x: X_URL, tg: TELEGRAM_URL };
document.querySelectorAll('[data-social]').forEach(a => {
  const url = socials[a.dataset.social];
  if (url) { a.href = url; a.hidden = false; } else { a.remove(); }
});

// copy CA
const toast = document.querySelector('.toast');
let toastTimer;
function showToast(msg) {
  toast.textContent = msg; toast.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => toast.classList.remove('show'), 1800);
}
async function copyCA() {
  try { await navigator.clipboard.writeText(CONTRACT_ADDRESS); }
  catch (e) {
    const t = document.createElement('textarea'); t.value = CONTRACT_ADDRESS; t.setAttribute('readonly', '');
    t.style.position = 'fixed'; t.style.opacity = '0'; document.body.appendChild(t); t.select();
    try { document.execCommand('copy'); } catch (_) {} t.remove();
  }
  showToast('Contract address copied');
}
document.querySelectorAll('[data-copy]').forEach(b => b.addEventListener('click', copyCA));

// live stats
const fmtUsd = n => {
  if (n == null || isNaN(n)) return '—';
  if (n >= 1e9) return '$' + (n / 1e9).toFixed(2) + 'B';
  if (n >= 1e6) return '$' + (n / 1e6).toFixed(2) + 'M';
  if (n >= 1e3) return '$' + (n / 1e3).toFixed(1) + 'K';
  return '$' + n.toFixed(2);
};
const fmtPrice = p => {
  p = Number(p); if (!p) return '—';
  if (p >= 1) return '$' + p.toFixed(4);
  const s = p.toFixed(12).replace(/0+$/, '');
  const m = s.match(/^0\.(0*)(\d{1,4})/);
  if (!m) return '$' + p.toPrecision(4);
  return m[1].length >= 4 ? '$0.0' + '<sub>' + m[1].length + '</sub>' + m[2] : '$0.' + m[1] + m[2];
};
function setStat(key, html, cls) {
  document.querySelectorAll('[data-stat="' + key + '"]').forEach(el => {
    el.innerHTML = html;
    if (cls !== undefined) { el.classList.remove('up', 'down'); if (cls) el.classList.add(cls); }
  });
}
async function loadStats() {
  try {
    const ctrl = new AbortController(); const to = setTimeout(() => ctrl.abort(), 9000);
    const res = await fetch(STATS_API, { signal: ctrl.signal }); clearTimeout(to);
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const data = await res.json();
    const pairs = Array.isArray(data) ? data : (data.pairs || []);
    if (!pairs.length) throw new Error('no pairs');
    const p = pairs.slice().sort((a, b) => ((b.liquidity && b.liquidity.usd) || 0) - ((a.liquidity && a.liquidity.usd) || 0))[0];
    const vol = pairs.reduce((s, x) => s + ((x.volume && x.volume.h24) || 0), 0);
    const liq = pairs.reduce((s, x) => s + ((x.liquidity && x.liquidity.usd) || 0), 0);
    const chg = p.priceChange ? Number(p.priceChange.h24) : NaN;
    setStat('price', fmtPrice(p.priceUsd));
    setStat('mc', fmtUsd(p.marketCap || p.fdv));
    setStat('liq', fmtUsd(liq));
    setStat('vol', fmtUsd(vol));
    if (!isNaN(chg)) setStat('chg', (chg >= 0 ? '+' : '') + chg.toLocaleString('en-US', { maximumFractionDigits: 2 }) + '%', chg >= 0 ? 'up' : 'down');
    setStat('status', 'Updated ' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + '.');
  } catch (e) {
    setStat('status', 'Live data is unavailable right now. Open the chart for the latest numbers.');
  }
}
loadStats();
setInterval(loadStats, 60000);

// scroll reveal
const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => {
  es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
}, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }) : null;
document.querySelectorAll('.reveal').forEach((el, i) => {
  el.style.transitionDelay = (i % 4) * 70 + 'ms';
  io ? io.observe(el) : el.classList.add('in');
});
