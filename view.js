const KEY = 'pres-ratings-v1';
const f = new URLSearchParams(location.search).get('f') || '';
const safe = /^[^/\\]+\.html?$/i.test(f);
const frame = document.getElementById('frame');
const titleEl = document.getElementById('title');

const ratings = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };

if (safe) {
  frame.src = 'presentations/' + encodeURIComponent(f);
  titleEl.textContent = f.replace(/\.html?$/i, '');
  frame.onload = () => {
    try {
      const t = frame.contentDocument.title;
      if (t) { titleEl.textContent = t; document.title = t; }
      frame.contentWindow.focus();
    } catch {}
  };
} else {
  titleEl.textContent = 'Ներկայացումը չի գտնվել';
}

const starsEl = document.getElementById('stars');
const metaEl = document.getElementById('meta');
let mine = ratings()[f] || 0, hover = 0;

function paint() {
  starsEl.innerHTML = '';
  for (let i = 1; i <= 5; i++) {
    const b = document.createElement('button');
    b.textContent = '★';
    b.title = i + ' / 5';
    if (i <= (hover || mine)) b.className = 'on';
    b.onmouseenter = () => { hover = i; paint(); };
    b.onmouseleave = () => { hover = 0; paint(); };
    b.onclick = () => rate(i);
    starsEl.appendChild(b);
  }
  metaEl.textContent = mine ? 'Քո գնահատականը՝ ' + mine + ' / 5' : 'Գնահատիր';
}

function rate(n) {
  if (!safe) return;
  const r = ratings();
  r[f] = n;
  try { localStorage.setItem(KEY, JSON.stringify(r)); } catch {}
  mine = n;
  paint();
}

document.getElementById('fs').onclick = () => frame.requestFullscreen && frame.requestFullscreen();
paint();
