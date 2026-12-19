'use strict';

/* ================= Config & fictional data ================= */
const BUDGET = 5000;
const USER = 'USER';

const CATEGORIES = {
  Food:   { limit: 2000, icon: '🍔', color: '#E07A5F' },
  Travel: { limit: 1200, icon: '🚌', color: '#3D5A80' },
  Study:  { limit: 1000, icon: '📚', color: '#F2CC8F' },
  Fun:    { limit: 800,  icon: '🎮', color: '#1F2421' },
};
const NAMES = Object.keys(CATEGORIES);

const TIPS = [
  'Set aside ₹100 every week before you spend on anything fun.',
  'Pack snacks from home twice a week to shrink your Food bar.',
  'Log every expense the same day. Small spends add up fast.',
  'Compare a monthly bus pass with daily tickets. It is often cheaper.',
];

const $ = (id) => document.getElementById(id);
const pad = (n) => String(n).padStart(2, '0');
const round2 = (n) => Math.round(n * 100) / 100;
const money = (n) =>
  '₹' + n.toLocaleString('en-IN', {
    minimumFractionDigits: Number.isInteger(n) ? 0 : 2,
    maximumFractionDigits: 2,
  });
const escapeHTML = (s) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ---------- Dates ---------- */
const now = new Date();
const ym = `${now.getFullYear()}-${pad(now.getMonth() + 1)}`;
const TODAY = `${ym}-${pad(now.getDate())}`;
const MONTH_START = `${ym}-01`;
const dayISO = (back) => `${ym}-${pad(Math.max(1, now.getDate() - back))}`;
const fmtDate = (iso) =>
  new Date(iso + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });

/* ---------- State ---------- */
let expenses = [
  { id: 1, name: 'Canteen snacks',      amount: 90,  category: 'Food',   date: dayISO(16) },
  { id: 2, name: 'Auto fare',           amount: 150, category: 'Travel', date: dayISO(13) },
  { id: 3, name: 'Printouts',           amount: 60,  category: 'Study',  date: dayISO(11) },
  { id: 4, name: 'Pizza with friends',  amount: 450, category: 'Food',   date: dayISO(9)  },
  { id: 5, name: 'Metro card recharge', amount: 400, category: 'Travel', date: dayISO(7)  },
  { id: 6, name: 'Canteen lunch',       amount: 120, category: 'Food',   date: dayISO(5)  },
  { id: 7, name: 'Notebooks & pens',    amount: 180, category: 'Study',  date: dayISO(4)  },
  { id: 8, name: 'Movie ticket',        amount: 250, category: 'Fun',    date: dayISO(2)  },
];
let nextId = 9;
let filter = 'All';
let query = '';
let tipIndex = 0;

const sorted = () => [...expenses].sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);
const totalFor = (cat) => round2(expenses.filter((e) => e.category === cat).reduce((s, e) => s + e.amount, 0));

/* ================= Animation helpers ================= */
function countTo(el, to) {
  const from = el._v ?? 0;
  el._v = to;
  cancelAnimationFrame(el._raf);
  const start = performance.now();
  const dur = 700;
  const tick = (t) => {
    const p = Math.min((t - start) / dur, 1);
    const eased = 1 - Math.pow(1 - p, 3);
    el.textContent = p < 1 ? money(Math.round(from + (to - from) * eased)) : money(to);
    if (p < 1) el._raf = requestAnimationFrame(tick);
  };
  el._raf = requestAnimationFrame(tick);
}
function setSize(el, prop, pct) {
  requestAnimationFrame(() => requestAnimationFrame(() => { el.style[prop] = pct + '%'; }));
}
function popEl(el) {
  el.classList.remove('pop');
  void el.offsetWidth;
  el.classList.add('pop');
}
let toastTimer;
function showToast(msg) {
  const t = $('toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2600);
}

/* ================= Sidebar ================= */
function renderWelcome() {
  const h = now.getHours();
  const part = h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
  $('greeting').textContent = `${part}, ${USER}!`;
  $('monthLabel').textContent = now.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}
function showTip() {
  const el = $('tipText');
  el.style.opacity = 0;
  setTimeout(() => { el.textContent = TIPS[tipIndex]; el.style.opacity = 1; }, 150);
  el.style.transition = 'opacity 0.2s';
}
$('nextTip').addEventListener('click', () => { tipIndex = (tipIndex + 1) % TIPS.length; showTip(); });

/* ================= Summary ================= */
function renderSummary() {
  const spent = round2(expenses.reduce((s, e) => s + e.amount, 0));
  const remaining = round2(BUDGET - spent);
  const pct = (spent / BUDGET) * 100;

  $('budgetTotal').textContent = money(BUDGET);
  countTo($('spent'), spent);
  countTo($('remaining'), Math.abs(remaining));
  countTo($('miniLeft'), Math.max(remaining, 0));
  $('remainingLabel').textContent = remaining >= 0 ? 'Remaining' : 'Over budget by';
  $('remaining').classList.toggle('neg', remaining < 0);

  const bar = $('budgetBar');
  bar.className = 'fill ' + (pct >= 100 ? 'over' : pct >= 65 ? 'warn' : '');
  setSize(bar, 'width', Math.min(pct, 100));

  $('budgetPct').textContent = Math.round(pct) + '% used';

  const pill = $('statusPill');
  if (pct >= 100)      { pill.textContent = 'OVER BUDGET'; pill.className = 'pill bad'; $('budgetNote').textContent = '🚨 Budget fully used!'; }
  else if (pct >= 90)  { pill.textContent = 'ALMOST OUT';  pill.className = 'pill bad'; $('budgetNote').textContent = '⚠️ Almost out of money'; }
  else if (pct >= 65)  { pill.textContent = 'CAREFUL';     pill.className = 'pill warn'; $('budgetNote').textContent = '🟡 Spending is rising'; }
  else                 { pill.textContent = 'ON TRACK';    pill.className = 'pill'; $('budgetNote').textContent = '✅ You are on track'; }
}

/* ================= Categories: bar chart, donut, limits ================= */
function buildCategories() {
  NAMES.forEach((name) => {
    const c = CATEGORIES[name];
    $('vbars').insertAdjacentHTML('beforeend', `
      <div class="vcol" id="vc-${name}">
        <span class="vval" data-role="val">₹0</span>
        <div class="vtrack"><div class="vbar" data-role="vbar"></div></div>
        <span class="vname">${c.icon} ${name}</span>
      </div>`);
    $('limits').insertAdjacentHTML('beforeend', `
      <div class="limit" id="lim-${name}" style="--accent:${c.color}">
        <div class="limit-top">
          <span class="limit-name"><span class="chip-icon">${c.icon}</span>${name}</span>
          <span class="limit-amt" data-role="amt">₹0</span>
        </div>
        <div class="bar"><div class="fill" data-role="fill"></div></div>
        <p class="limit-sub" data-role="sub"></p>
      </div>`);
    $('legend').insertAdjacentHTML('beforeend', `
      <li id="lg-${name}" style="--accent:${c.color}">
        <span class="sw"></span><span>${name}</span>
        <span class="lg-pct" data-role="pct">0%</span>
        <span class="lg-amt" data-role="amt">₹0</span>
      </li>`);
  });
}

function updateCategories(bumpCat) {
  const totals = NAMES.map(totalFor);
  const max = Math.max(...totals);
  const sum = round2(totals.reduce((a, b) => a + b, 0));

  NAMES.forEach((name, i) => {
    const c = CATEGORIES[name];
    const spent = totals[i];
    const pct = (spent / c.limit) * 100;
    const left = round2(c.limit - spent);
    const share = sum ? (spent / sum) * 100 : 0;

    // vertical bar chart
    const col = $('vc-' + name);
    countTo(col.querySelector('[data-role="val"]'), spent);
    const vb = col.querySelector('[data-role="vbar"]');
    vb.classList.toggle('top', max > 0 && spent === max);
    setSize(vb, 'height', max ? (spent / max) * 100 : 0);

    // limit bar (CSS)
    const lim = $('lim-' + name);
    const amt = lim.querySelector('[data-role="amt"]');
    countTo(amt, spent);
    const fill = lim.querySelector('[data-role="fill"]');
    fill.className = 'fill ' + (pct >= 100 ? 'over' : pct >= 80 ? 'warn' : '');
    setSize(fill, 'width', Math.min(pct, 100));
    lim.querySelector('[data-role="sub"]').textContent =
      left >= 0
        ? `${Math.round(pct)}% of ${money(c.limit)} used · ${money(left)} left`
        : `Over the ${money(c.limit)} limit by ${money(Math.abs(left))}`;

    // legend
    const lg = $('lg-' + name);
    lg.querySelector('[data-role="pct"]').textContent = Math.round(share) + '%';
    lg.querySelector('[data-role="amt"]').textContent = money(spent);

    if (name === bumpCat) {
      popEl(amt);
      lim.classList.add('glow');
      setTimeout(() => lim.classList.remove('glow'), 1000);
    }
  });

  // donut (conic-gradient)
  let acc = 0;
  const stops = NAMES.map((name, i) => {
    const deg = sum ? (totals[i] / sum) * 360 : 0;
    const s = `${CATEGORIES[name].color} ${acc}deg ${acc + deg}deg`;
    acc += deg;
    return s;
  });
  $('donut').style.background = sum ? `conic-gradient(${stops.join(',')})` : '#ddd';
  countTo($('donutTotal'), sum);
}

/* ================= Filters & list ================= */
function renderFilters() {
  const wrap = $('filters');
  wrap.innerHTML = '';
  ['All', ...NAMES].forEach((name) => {
    const count = name === 'All' ? expenses.length : expenses.filter((e) => e.category === name).length;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'chip' + (name === filter ? ' active' : '');
    btn.innerHTML = `${name}<small>${count}</small>`;
    btn.addEventListener('click', () => {
      filter = name;
      renderFilters();
      renderList({ animate: true });
    });
    wrap.appendChild(btn);
  });
}

function renderList({ animate = true, newId = null } = {}) {
  const list = $('txList');
  const q = query.trim().toLowerCase();
  const items = sorted().filter(
    (e) =>
      (filter === 'All' || e.category === filter) &&
      (!q || e.name.toLowerCase().includes(q) || e.category.toLowerCase().includes(q))
  );
  const total = round2(items.reduce((s, e) => s + e.amount, 0));

  $('listInfo').textContent = items.length
    ? `${items.length} transaction${items.length > 1 ? 's' : ''} · ${money(total)}`
    : 'Nothing to show';
  $('empty').hidden = items.length > 0;
  list.hidden = items.length === 0;
  list.innerHTML = '';

  items.forEach((e, i) => {
    const c = CATEGORIES[e.category];
    const li = document.createElement('li');
    li.className = 'tx' + (animate ? ' enter' : '') + (e.id === newId ? ' new' : '');
    li.style.setProperty('--d', Math.min(i, 10));
    li.style.setProperty('--accent', c.color);
    li.dataset.id = e.id;
    li.innerHTML = `
      <div class="tx-icon">${c.icon}</div>
      <div class="tx-info">
        <div class="tx-name">${escapeHTML(e.name)}</div>
        <div class="tx-meta">${e.category} · ${fmtDate(e.date)}</div>
      </div>
      <div class="tx-amount">−${money(e.amount)}</div>
      <button class="del" type="button" title="Delete" aria-label="Delete ${escapeHTML(e.name)}">✕</button>`;
    list.appendChild(li);
  });
}

$('txList').addEventListener('click', (ev) => {
  const btn = ev.target.closest('.del');
  if (!btn) return;
  const li = btn.closest('.tx');
  const id = Number(li.dataset.id);
  li.classList.remove('enter', 'new');
  li.classList.add('leaving');
  setTimeout(() => {
    expenses = expenses.filter((e) => e.id !== id);
    renderAll({ animateList: false });
    showToast('Expense removed');
  }, 250);
});

$('search').addEventListener('input', (e) => {
  query = e.target.value;
  renderList({ animate: false });
});

/* ================= Top nav + alerts ================= */
$('nav').addEventListener('click', (ev) => {
  const btn = ev.target.closest('.nav-btn');
  if (!btn) return;
  document.querySelectorAll('.nav-btn').forEach((b) => b.classList.toggle('active', b === btn));
  const target = btn.dataset.target;
  if (target === 'top') window.scrollTo({ top: 0, behavior: 'smooth' });
  else $(target).scrollIntoView({ behavior: 'smooth', block: 'start' });
});

function buildAlerts() {
  const out = [];
  const spent = expenses.reduce((s, e) => s + e.amount, 0);
  const pct = (spent / BUDGET) * 100;
  if (pct >= 100) out.push({ t: `Whole budget used. Over by ${money(round2(spent - BUDGET))}.`, c: 'bad' });
  else if (pct >= 90) out.push({ t: `Only ${money(round2(BUDGET - spent))} left this month.`, c: 'bad' });
  else if (pct >= 65) out.push({ t: `${Math.round(pct)}% of your budget is gone.`, c: 'warn' });

  NAMES.forEach((name) => {
    const c = CATEGORIES[name];
    const p = (totalFor(name) / c.limit) * 100;
    if (p >= 100) out.push({ t: `${name} is over its limit.`, c: 'bad' });
    else if (p >= 80) out.push({ t: `${name} has used ${Math.round(p)}% of its limit.`, c: 'warn' });
  });
  return out;
}
function renderAlerts() {
  const alerts = buildAlerts();
  $('bellDot').hidden = alerts.length === 0;
  $('alerts').innerHTML = alerts.length
    ? alerts.map((a) => `<li class="${a.c}">${a.t}</li>`).join('')
    : '<li>No alerts. You are on track ✅</li>';
}
$('bell').addEventListener('click', (e) => {
  e.stopPropagation();
  $('panel').hidden = !$('panel').hidden;
});
document.addEventListener('click', (e) => {
  if (!e.target.closest('.bell-wrap')) $('panel').hidden = true;
});

/* ================= Modal ================= */
const modal = $('modal');
let lastFocus = null;

function openModal() {
  lastFocus = document.activeElement;
  clearErrors();
  $('expenseForm').reset();
  $('date').value = TODAY;
  modal.classList.add('open');
  modal.setAttribute('aria-hidden', 'false');
  setTimeout(() => $('name').focus(), 150);
}
function closeModal() {
  modal.classList.remove('open');
  modal.setAttribute('aria-hidden', 'true');
  if (lastFocus) lastFocus.focus();
}
$('openModal').addEventListener('click', openModal);
$('emptyAdd').addEventListener('click', openModal);
modal.querySelectorAll('[data-close]').forEach((el) => el.addEventListener('click', closeModal));
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { $('panel').hidden = true; if (modal.classList.contains('open')) closeModal(); }
});

/* ================= Form + validation ================= */
function setupForm() {
  const select = $('category');
  NAMES.forEach((name) => {
    const opt = document.createElement('option');
    opt.value = name;
    opt.textContent = `${CATEGORIES[name].icon} ${name}`;
    select.appendChild(opt);
  });
  $('date').min = MONTH_START;
  $('date').max = TODAY;
  ['name', 'amount', 'category', 'date'].forEach((id) => $(id).addEventListener('input', () => setError(id, '')));
  $('expenseForm').addEventListener('submit', onSubmit);
}
function setError(id, msg) {
  $('err-' + id).textContent = msg;
  $(id).closest('.field').classList.toggle('invalid', Boolean(msg));
}
function clearErrors() { ['name', 'amount', 'category', 'date'].forEach((id) => setError(id, '')); }

function onSubmit(ev) {
  ev.preventDefault();
  clearErrors();

  const name = $('name').value.trim();
  const rawAmount = $('amount').value.trim();
  const amount = round2(Number(rawAmount));
  const category = $('category').value;
  const date = $('date').value;
  let ok = true;

  if (name.length < 2) { setError('name', 'Enter what you bought (min 2 characters).'); ok = false; }

  if (rawAmount === '' || !Number.isFinite(amount)) { setError('amount', 'Enter a valid amount.'); ok = false; }
  else if (amount <= 0) { setError('amount', 'Amount must be greater than 0.'); ok = false; }
  else if (amount > 100000) { setError('amount', 'That amount looks too large.'); ok = false; }

  if (!CATEGORIES[category]) { setError('category', 'Choose a category.'); ok = false; }

  if (!date) { setError('date', 'Pick a date.'); ok = false; }
  else if (date > TODAY) { setError('date', 'Date cannot be in the future.'); ok = false; }
  else if (date < MONTH_START) { setError('date', 'Pick a date from this month.'); ok = false; }

  if (!ok) return;

  const exp = { id: nextId++, name, amount, category, date };
  expenses.push(exp);
  if (filter !== 'All' && filter !== category) filter = 'All';
  query = '';
  $('search').value = '';

  closeModal();
  renderAll({ bumpCat: category, newId: exp.id });
  popEl($('spent'));
  popEl($('remaining'));
  showToast(`✅ Added ${money(amount)} to ${category}`);
}

/* ================= Render all ================= */
function renderAll({ bumpCat = null, newId = null, animateList = true } = {}) {
  renderSummary();
  updateCategories(bumpCat);
  renderFilters();
  renderList({ animate: animateList, newId });
  renderAlerts();
}

/* ================= Init ================= */
renderWelcome();
showTip();
buildCategories();
setupForm();
renderAll();