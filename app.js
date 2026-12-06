// Ratings live in the browser (localStorage). Manifest: presentations.json
const KEY = 'pres-ratings-v1';
const grid = document.getElementById('grid');
let items = [];

const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const stars = v => '★'.repeat(Math.round(v)) + '☆'.repeat(5 - Math.round(v));
const ratings = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };

function render() {
  const q = document.getElementById('q').value.toLowerCase();
  const s = document.getElementById('sort').value;
  const r = ratings();
  const list = items
    .map(i => ({ ...i, avg: r[i.file] || 0, count: r[i.file] ? 1 : 0 }))
    .filter(i => i.title.toLowerCase().includes(q))
    .sort((a, b) => s === 'title' ? a.title.localeCompare(b.title, 'hy') : (b[s] - a[s]) || (b.added - a.added));

  if (!list.length) {
    grid.innerHTML = '<div class="empty">Ներկայացում չկա։ Ավելացրու .html ֆայլ <code>presentations/</code> պապկայում։</div>';
    return;
  }
  grid.innerHTML = list.map(i => `
    <a class="card" href="view.html?f=${encodeURIComponent(i.file)}">
      <div class="thumb"><iframe loading="lazy" tabindex="-1" src="presentations/${encodeURIComponent(i.file)}"></iframe></div>
      <div class="info">
        <h3>${esc(i.title)}</h3>
        <div class="rating"><span class="stars">${stars(i.avg)}</span><span>${i.avg ? 'Քո գնահատականը՝ ' + i.avg : 'գնահատական չկա'}</span></div>
      </div>
    </a>`).join('');
  scaleThumbs();
}

function scaleThumbs() {
  document.querySelectorAll('.thumb').forEach(t => {
    t.firstElementChild.style.transform = `scale(${t.clientWidth / 1280})`;
  });
}

if (Array.isArray(window.PRESENTATIONS)) {
  items = window.PRESENTATIONS;
  render();
} else {
  fetch('presentations.json', { cache: 'no-cache' })
    .then(r => r.json())
    .then(d => { items = d; render(); })
    .catch(() => { grid.innerHTML = '<div class="empty">Ցանկը չի բեռնվում։ Բացիր էջը սերվերով (GitHub Pages կամ python3 -m http.server)։</div>'; });
}

document.getElementById('q').oninput = render;
document.getElementById('sort').onchange = render;
addEventListener('resize', scaleThumbs);
