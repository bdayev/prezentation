// Admin: uploads/deletes files in presentations/ through the GitHub Contents API.
const $ = id => document.getElementById(id);
const API = 'https://api.github.com';
const DIR = 'presentations';
let queue = [];

// Prefill owner/repo when hosted on <owner>.github.io/<repo>/
(function prefill() {
  const m = location.hostname.match(/^(.+)\.github\.io$/i);
  if (m) {
    $('owner').value = m[1];
    const seg = location.pathname.split('/').filter(Boolean)[0];
    if (seg && !/\.html?$/i.test(seg)) $('repo').value = seg;
  }
  try {
    const saved = JSON.parse(localStorage.getItem('admin-cfg') || 'null');
    if (saved) {
      $('owner').value = saved.owner || $('owner').value;
      $('repo').value = saved.repo || $('repo').value;
      $('branch').value = saved.branch || 'main';
      $('token').value = saved.token || '';
      $('remember').checked = !!saved.token;
    } else {
      $('token').value = sessionStorage.getItem('admin-token') || '';
    }
  } catch {}
})();

function cfg() {
  return {
    owner: $('owner').value.trim(),
    repo: $('repo').value.trim(),
    branch: $('branch').value.trim() || 'main',
    token: $('token').value.trim()
  };
}

function saveCfg() {
  const c = cfg();
  try {
    localStorage.removeItem('admin-cfg');
    sessionStorage.removeItem('admin-token');
    if ($('remember').checked) localStorage.setItem('admin-cfg', JSON.stringify(c));
    else {
      localStorage.setItem('admin-cfg', JSON.stringify({ owner: c.owner, repo: c.repo, branch: c.branch }));
      sessionStorage.setItem('admin-token', c.token);
    }
  } catch {}
}

function log(msg, cls) {
  const d = document.createElement('div');
  d.textContent = msg;
  if (cls) d.className = cls;
  $('log').appendChild(d);
}

async function gh(path, opts = {}) {
  const c = cfg();
  const res = await fetch(API + path, {
    ...opts,
    cache: 'no-store',
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: 'Bearer ' + c.token,
      'X-GitHub-Api-Version': '2022-11-28',
      ...(opts.body ? { 'Content-Type': 'application/json' } : {})
    }
  });
  let data = null;
  try { data = await res.json(); } catch {}
  if (!res.ok) {
    const e = new Error((data && data.message) || res.statusText);
    e.status = res.status;
    throw e;
  }
  return data;
}

const repoPath = () => { const c = cfg(); return `/repos/${encodeURIComponent(c.owner)}/${encodeURIComponent(c.repo)}`; };
const filePath = name => `${repoPath()}/contents/${DIR}/${encodeURIComponent(name)}`;

function safeName(name) {
  let n = name.normalize('NFC').replace(/\s+/g, '-').replace(/[^\p{L}\p{N}._-]/gu, '');
  if (!/\.html?$/i.test(n)) n += '.html';
  return n.replace(/^\.+/, '') || 'prezentacia.html';
}

function toBase64(file) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result).split(',')[1] || '');
    r.onerror = () => reject(r.error);
    r.readAsDataURL(file);
  });
}

// ---- manifest (presentations.json / presentations.js) ----
function b64FromText(text) {
  const bytes = new TextEncoder().encode(text);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}
function textFromB64(b64) {
  const bin = atob(String(b64).replace(/\s/g, ''));
  return new TextDecoder().decode(Uint8Array.from(bin, ch => ch.charCodeAt(0)));
}
async function getText(path) {
  try {
    const r = await gh(`${repoPath()}/contents/${path}?ref=${encodeURIComponent(cfg().branch)}&_=${Date.now()}`);
    return { text: textFromB64(r.content || ''), sha: r.sha };
  } catch (e) {
    if (e.status === 404) return { text: null, sha: undefined };
    throw e;
  }
}
async function putText(path, text, sha, message) {
  await gh(`${repoPath()}/contents/${path}`, {
    method: 'PUT',
    body: JSON.stringify({ message, content: b64FromText(text), branch: cfg().branch, ...(sha ? { sha } : {}) })
  });
}
async function listDir() {
  try {
    const items = await gh(`${repoPath()}/contents/${DIR}?ref=${encodeURIComponent(cfg().branch)}`);
    return items.filter(i => i.type === 'file' && /\.html?$/i.test(i.name)).map(i => i.name);
  } catch (e) {
    if (e.status === 404) return [];
    throw e;
  }
}
async function titleOf(file, name) {
  try {
    const m = (await file.text()).slice(0, 8192).match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    if (m && m[1].trim()) return m[1].trim();
  } catch {}
  return name.replace(/\.html?$/i, '').replace(/[-_]+/g, ' ');
}
async function syncManifestOnce(add, remove) {
  const dir = await listDir();
  const cur = await getText('presentations.json');
  let list = [];
  try { list = JSON.parse(cur.text || '[]'); } catch {}
  if (!Array.isArray(list)) list = [];
  list = list.filter(i => i && dir.includes(i.file) && !remove.includes(i.file) && !add.some(a => a.file === i.file));
  const now = Date.now();
  add.forEach((a, k) => list.push({ file: a.file, title: a.title, added: now + k }));
  dir.forEach(n => {
    if (!list.some(i => i.file === n)) list.push({ file: n, title: n.replace(/\.html?$/i, '').replace(/[-_]+/g, ' '), added: now });
  });
  list.sort((a, b) => b.added - a.added);
  await putText('presentations.json', JSON.stringify(list, null, 2) + '\n', cur.sha, 'Update presentations list');
  const curJs = await getText('presentations.js');
  await putText('presentations.js', 'window.PRESENTATIONS = ' + JSON.stringify(list, null, 2) + ';\n', curJs.sha, 'Update presentations list');
}

async function syncManifest(add, remove) {
  let lastErr;
  for (let i = 0; i < 3; i++) {
    try { return await syncManifestOnce(add, remove); }
    catch (e) {
      lastErr = e;
      if (e.status !== 409 && e.status !== 422) break;
      await new Promise(r => setTimeout(r, 800));
    }
  }
  throw lastErr;
}

// ---- existing list ----
async function loadExisting() {
  const ul = $('existing');
  ul.innerHTML = '';
  try {
    const c = cfg();
    const items = await gh(`${repoPath()}/contents/${DIR}?ref=${encodeURIComponent(c.branch)}`);
    const files = items.filter(i => i.type === 'file' && /\.html?$/i.test(i.name));
    if (!files.length) { ul.innerHTML = '<li class="note">Ներկայացում չկա։</li>'; return; }
    files.forEach(f => {
      const li = document.createElement('li');
      const n = document.createElement('span');
      n.className = 'n';
      n.textContent = f.name;
      const open = document.createElement('a');
      open.className = 'btn';
      open.textContent = 'Բացել';
      open.href = 'view.html?f=' + encodeURIComponent(f.name);
      const del = document.createElement('button');
      del.className = 'btn danger';
      del.textContent = 'Ջնջել';
      del.onclick = () => removeFile(f.name, f.sha);
      li.append(n, open, del);
      ul.appendChild(li);
    });
  } catch (e) {
    if (e.status === 404) ul.innerHTML = '<li class="note">presentations/ պապկան դեռ չկա (կստեղծվի առաջին վերբեռնման ժամանակ)։</li>';
    else throw e;
  }
}

async function removeFile(name, sha) {
  if (!confirm(`Ջնջե՞լ «${name}»-ը։`)) return;
  $('log').textContent = '';
  try {
    await gh(filePath(name), {
      method: 'DELETE',
      body: JSON.stringify({ message: `Remove ${name}`, sha, branch: cfg().branch })
    });
    log(`Ջնջվեց՝ ${name}`, 'ok');
    await syncManifest([], [name]);
    log('Ցանկը թարմացվեց։', 'ok');
    await loadExisting();
  } catch (e) { log(`Սխալ (${name})՝ ${e.message}`, 'err'); }
}

// ---- connect ----
$('connect').onclick = async () => {
  $('log').textContent = '';
  const c = cfg();
  if (!c.owner || !c.repo || !c.token) { log('Լրացրու Owner, Repo և Token։', 'err'); return; }
  saveCfg();
  try {
    const r = await gh(repoPath());
    if (r.permissions && !r.permissions.push) log('Token-ը գրելու իրավունք չունի (պետք է Contents: Read and write)։', 'err');
    else log(`Կապը հաստատվեց՝ ${r.full_name}`, 'ok');
    await loadExisting();
  } catch (e) {
    log(e.status === 401 ? 'Token-ը սխալ է կամ ժամկետն անցել է։' : e.status === 404 ? 'Repo-ն չի գտնվել (ստուգիր անունը և token-ի հասանելիությունը)։' : 'Սխալ՝ ' + e.message, 'err');
  }
};

// ---- queue ----
function renderQueue() {
  const ul = $('queue');
  ul.innerHTML = '';
  queue.forEach((f, i) => {
    const li = document.createElement('li');
    const n = document.createElement('span');
    n.className = 'n';
    n.textContent = `${safeName(f.name)}  (${Math.round(f.size / 1024)} KB)`;
    const x = document.createElement('button');
    x.className = 'btn';
    x.textContent = '✕';
    x.onclick = () => { queue.splice(i, 1); renderQueue(); };
    li.append(n, x);
    ul.appendChild(li);
  });
  $('upload').disabled = !queue.length;
}

function addFiles(list) {
  [...list].forEach(f => {
    if (/\.html?$/i.test(f.name)) queue.push(f);
    else log(`Բաց թողնվեց՝ ${f.name} (միայն .html)`, 'err');
  });
  renderQueue();
}

const drop = $('drop');
drop.onclick = () => $('picker').click();
$('picker').onchange = e => { addFiles(e.target.files); e.target.value = ''; };
drop.ondragover = e => { e.preventDefault(); drop.classList.add('over'); };
drop.ondragleave = () => drop.classList.remove('over');
drop.ondrop = e => { e.preventDefault(); drop.classList.remove('over'); addFiles(e.dataTransfer.files); };

// ---- upload ----
$('upload').onclick = async () => {
  const c = cfg();
  if (!c.owner || !c.repo || !c.token) { log('Լրացրու Owner, Repo և Token։', 'err'); return; }
  saveCfg();
  $('upload').disabled = true;
  $('log').textContent = '';
  const failed = [];
  const added = [];
  for (const f of queue) {
    const name = safeName(f.name);
    try {
      if (f.size > 20 * 1024 * 1024) throw new Error('ֆայլը շատ մեծ է (>20 MB)');
      const content = await toBase64(f);
      let sha;
      try { sha = (await gh(`${filePath(name)}?ref=${encodeURIComponent(c.branch)}`)).sha; }
      catch (e) { if (e.status !== 404) throw e; }
      await gh(filePath(name), {
        method: 'PUT',
        body: JSON.stringify({
          message: sha ? `Update ${name}` : `Add ${name}`,
          content, branch: c.branch, ...(sha ? { sha } : {})
        })
      });
      log(`${sha ? 'Փոխարինվեց' : 'Ավելացվեց'}՝ ${name}`, 'ok');
      added.push({ file: name, title: await titleOf(f, name) });
    } catch (e) {
      failed.push(f);
      log(`Սխալ (${name})՝ ${e.message}`, 'err');
    }
  }
  if (added.length) {
    try { await syncManifest(added, []); log('Ցանկը թարմացվեց։', 'ok'); }
    catch (e) { log(`Սխալ (ցանկ)՝ ${e.message}`, 'err'); }
  }
  queue = failed;
  renderQueue();
  if (!failed.length) log('Ավարտվեց։ Կայքը կթարմացվի 1–2 րոպեից։', 'ok');
  try { await loadExisting(); } catch {}
};
