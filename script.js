const BUDGET = 5000;

const categories = {
  Food:   { limit: 2000, icon: '🍔' },
  Travel: { limit: 1200, icon: '🚌' },
  Study:  { limit: 1000, icon: '📚' },
  Fun:    { limit: 800,  icon: '🎮' },
};

// Fictional starting data (newest first)
let expenses = [
  { id: 8, title: 'Movie ticket',   amount: 250, category: 'Fun',    date: '17 Dec' },
  { id: 7, title: 'Notebooks',      amount: 180, category: 'Study',  date: '15 Dec' },
  { id: 6, title: 'Canteen lunch',  amount: 120, category: 'Food',   date: '14 Dec' },
  { id: 5, title: 'Bus pass',       amount: 400, category: 'Travel', date: '12 Dec' },
  { id: 4, title: 'Pizza with friends', amount: 450, category: 'Food', date: '10 Dec' },
  { id: 3, title: 'Printouts',      amount: 60,  category: 'Study',  date: '8 Dec' },
  { id: 2, title: 'Auto fare',      amount: 150, category: 'Travel', date: '6 Dec' },
  { id: 1, title: 'Snacks',         amount: 90,  category: 'Food',   date: '3 Dec' },
];

let currentFilter = 'All';
let nextId = 9;
let lastAddedId = null;

const $ = (id) => document.getElementById(id);
const money = (n) => '₹' + n.toLocaleString('en-IN');

function levelFor(pct) {
  if (pct >= 90) return 'bad';
  if (pct >= 60) return 'warn';
  return 'good';
}

function escapeHTML(str) {
  return str.replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}

function totalFor(cat) {
  return expenses.filter((e) => e.category === cat).reduce((s, e) => s + e.amount, 0);
}

/* ---------- 1. Summary ---------- */
function renderSummary() {
  const spent = expenses.reduce((s, e) => s + e.amount, 0);
  const remaining = BUDGET - spent;
  const pct = (spent / BUDGET) * 100;

  $('budgetTotal').textContent = money(BUDGET);
  $('spent').textContent = money(spent);

  if (remaining >= 0) {
    $('remainingLabel').textContent = 'Remaining';
    $('remaining').textContent = money(remaining);
    $('remaining').style.color = '';
  } else {
    $('remainingLabel').textContent = 'Over budget by';
    $('remaining').textContent = money(Math.abs(remaining));
    $('remaining').style.color = 'var(--bad)';
  }

  const bar = $('budgetBar');
  bar.style.width = Math.min(pct, 100) + '%';
  bar.className = 'fill ' + levelFor(pct);

  if (pct >= 100) $('budgetNote').textContent = '🚨 You have used up your whole budget!';
  else if (pct >= 90) $('budgetNote').textContent = '⚠️ Almost out of money — ' + Math.round(pct) + '% used.';
  else if (pct >= 60) $('budgetNote').textContent = '🟡 Careful, ' + Math.round(pct) + '% of your budget is gone.';
  else $('budgetNote').textContent = '✅ You are on track — ' + Math.round(pct) + '% used.';
}

/* ---------- 2. Category bars ---------- */
function renderCategories(bumpCat) {
  $('categories').innerHTML = '';
  Object.keys(categories).forEach((name) => {
    const c = categories[name];
    const spent = totalFor(name);
    const pct = (spent / c.limit) * 100;

    const div = document.createElement('div');
    div.className = 'cat' + (name === bumpCat ? ' bump' : '');
    div.innerHTML = `
      <div class="cat-head"><span>${c.icon} ${name}</span><span>${money(spent)}</span></div>
      <div class="bar"><div class="fill ${levelFor(pct)}" style="width:${Math.min(pct, 100)}%"></div></div>
      <p class="cat-sub">${Math.round(pct)}% of ${money(c.limit)} limit${pct >= 100 ? ' · over limit!' : ''}</p>
    `;
    $('categories').appendChild(div);
  });
}

/* ---------- 3. Filters + list ---------- */
function renderFilters() {
  $('filters').innerHTML = '';
  ['All', ...Object.keys(categories)].forEach((name) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'chip' + (name === currentFilter ? ' active' : '');
    btn.textContent = name;
    btn.addEventListener('click', () => {
      currentFilter = name;
      renderFilters();
      renderList();
    });
    $('filters').appendChild(btn);
  });
}

function renderList() {
  const shown = currentFilter === 'All'
    ? expenses
    : expenses.filter((e) => e.category === currentFilter);

  const total = shown.reduce((s, e) => s + e.amount, 0);
  $('listInfo').textContent = `Showing ${shown.length} expense(s) · ${money(total)}`;

  const list = $('expenseList');
  list.innerHTML = '';

  if (shown.length === 0) {
    list.innerHTML = '<li class="empty">No expenses here yet 🎉</li>';
    return;
  }

  shown.forEach((e) => {
    const li = document.createElement('li');
    li.className = 'item' + (e.id === lastAddedId ? ' flash' : '');
    li.innerHTML = `
      <div class="icon">${categories[e.category].icon}</div>
      <div class="item-info">
        <div class="item-title">${escapeHTML(e.title)}</div>
        <div class="item-meta">${e.category} · ${e.date}</div>
      </div>
      <div class="item-amount">−${money(e.amount)}</div>
      <button class="del" title="Delete" data-id="${e.id}">🗑️</button>
    `;
    list.appendChild(li);
  });
}

/* ---------- Toast ---------- */
let toastTimer;
function showToast(msg) {
  const t = $('toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2200);
}

/* ---------- 4. Add expense ---------- */
function setupForm() {
  const select = $('category');
  Object.keys(categories).forEach((name) => {
    const opt = document.createElement('option');
    opt.value = name;
    opt.textContent = categories[name].icon + ' ' + name;
    select.appendChild(opt);
  });

  $('expenseForm').addEventListener('submit', (ev) => {
    ev.preventDefault();
    const title = $('title').value.trim();
    const amount = Number($('amount').value);
    const category = $('category').value;

    if (!title) { $('formError').textContent = 'Please enter what you bought.'; return; }
    if (!amount || amount <= 0) { $('formError').textContent = 'Enter an amount greater than 0.'; return; }
    $('formError').textContent = '';

    const today = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
    const newExp = { id: nextId++, title, amount, category, date: today };
    expenses.unshift(newExp);
    lastAddedId = newExp.id;

    $('title').value = '';
    $('amount').value = '';

    renderAll(category);
    showToast(`Added ${money(amount)} to ${category}`);
  });
}

/* ---------- Delete ---------- */
$('expenseList').addEventListener('click', (ev) => {
  const btn = ev.target.closest('.del');
  if (!btn) return;
  const id = Number(btn.dataset.id);
  expenses = expenses.filter((e) => e.id !== id);
  lastAddedId = null;
  renderAll();
  showToast('Expense removed');
});

function renderAll(bumpCat) {
  renderSummary();
  renderCategories(bumpCat);
  renderFilters();
  renderList();
}

setupForm();
renderAll();