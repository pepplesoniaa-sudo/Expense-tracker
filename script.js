/* ========================================
   State
   ======================================== */

let expenses = [];
let editId = null;

const STORAGE_KEY = 'expenses_data';
const THEME_KEY = 'expenses_theme';


/* ========================================
   DOM References
   ======================================== */

const form = document.getElementById('expenseForm');
const nameInput = document.getElementById('expenseName');
const amountInput = document.getElementById('expenseAmount');
const categorySelect = document.getElementById('expenseCategory');
const nameError = document.getElementById('nameError');
const amountError = document.getElementById('amountError');
const expenseList = document.getElementById('expenseList');
const emptyState = document.getElementById('emptyState');
const totalDisplay = document.getElementById('totalDisplay');
const countDisplay = document.getElementById('countDisplay');
const clearAllBtn = document.getElementById('clearAllBtn');
const themeToggle = document.getElementById('themeToggle');

const editModal = document.getElementById('editModal');
const editForm = document.getElementById('editForm');
const editName = document.getElementById('editName');
const editAmount = document.getElementById('editAmount');
const editCategory = document.getElementById('editCategory');
const editNameError = document.getElementById('editNameError');
const editAmountError = document.getElementById('editAmountError');
const modalClose = document.getElementById('modalClose');
const modalCancel = document.getElementById('modalCancel');


/* ========================================
   Theme Management
   ======================================== */

function loadTheme() {
  const saved = localStorage.getItem(THEME_KEY);
  if (saved) {
    document.documentElement.setAttribute('data-theme', saved);
    return;
  }
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  document.documentElement.setAttribute('data-theme', prefersDark ? 'dark' : 'light');
}

function saveTheme(theme) {
  localStorage.setItem(THEME_KEY, theme);
}

function toggleTheme() {
  const current = document.documentElement.getAttribute('data-theme');
  const next = current === 'light' ? 'dark' : 'light';
  document.documentElement.setAttribute('data-theme', next);
  saveTheme(next);
}


/* ========================================
   localStorage: Expenses
   ======================================== */

function saveExpenses() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(expenses));
}

function loadExpenses() {
  const data = localStorage.getItem(STORAGE_KEY);
  if (data) {
    try {
      expenses = JSON.parse(data);
    } catch {
      expenses = [];
    }
  } else {
    expenses = [];
  }
}


/* ========================================
   Validation
   ======================================== */

function validateInput(name, amount, nameErrEl, amountErrEl) {
  let valid = true;

  nameErrEl.textContent = '';
  amountErrEl.textContent = '';
  nameErrEl.classList.remove('visible');
  amountErrEl.classList.remove('visible');

  const trimmedName = name.trim();

  if (!trimmedName) {
    nameErrEl.textContent = 'Please enter an expense name.';
    nameErrEl.classList.add('visible');
    valid = false;
  }

  const parsed = parseFloat(amount);

  if (isNaN(parsed) || amount === '' || amount === null) {
    amountErrEl.textContent = 'Please enter a valid amount.';
    amountErrEl.classList.add('visible');
    valid = false;
  } else if (parsed <= 0) {
    amountErrEl.textContent = 'Amount must be greater than zero.';
    amountErrEl.classList.add('visible');
    valid = false;
  }

  return valid;
}


/* ========================================
   Formatting Helpers
   ======================================== */

function formatCurrency(value) {
  return '\u20A6' + Number(value).toLocaleString('en-NG', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function formatDate(dateStr) {
  const d = new Date(dateStr);
  const now = new Date();
  const opts = { month: 'short', day: 'numeric' };

  if (d.getFullYear() === now.getFullYear()) {
    return d.toLocaleDateString('en-US', opts);
  }
  return d.toLocaleDateString('en-US', { ...opts, year: 'numeric' });
}

function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}


/* ========================================
   Render
   ======================================== */

function calculateTotal() {
  return expenses.reduce((sum, e) => sum + Number(e.amount), 0);
}

function renderExpenses() {
  const total = calculateTotal();
  totalDisplay.textContent = formatCurrency(total);
  countDisplay.textContent = expenses.length;

  if (expenses.length === 0) {
    emptyState.style.display = 'flex';
    return;
  }

  emptyState.style.display = 'none';

  const existingItems = expenseList.querySelectorAll('.expense-item, .expense-divider');
  const fragment = document.createDocumentFragment();

  expenses.forEach((exp, idx) => {
    const item = document.createElement('div');
    item.className = 'expense-item';
    item.setAttribute('role', 'listitem');
    item.dataset.id = exp.id;

    const catHtml = exp.category
      ? `<span class="expense-category">${escapeHtml(exp.category)}</span>`
      : '';

    item.innerHTML = `
      <div class="expense-info">
        <span class="expense-name">${escapeHtml(exp.name)}</span>
        <div class="expense-meta">
          ${catHtml}
          <span class="expense-date">${formatDate(exp.date)}</span>
        </div>
      </div>
      <div class="expense-right">
        <span class="expense-amount">${formatCurrency(exp.amount)}</span>
        <button type="button" class="btn-icon" data-edit="${exp.id}" aria-label="Edit ${escapeHtml(exp.name)}">
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
            <path d="M11.5 2.5a1.414 1.414 0 0 1 2 2L5 13l-3 1 1-3 8.5-8.5z"/>
          </svg>
        </button>
        <button type="button" class="btn-icon btn-icon-danger" data-delete="${exp.id}" aria-label="Delete ${escapeHtml(exp.name)}">
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round">
            <path d="M2 4h12M5.5 4V2.5a.5.5 0 0 1 .5-.5h4a.5.5 0 0 1 .5.5V4M12.5 4v9.5a1 1 0 0 1-1 1h-7a1 1 0 0 1-1-1V4"/>
          </svg>
        </button>
      </div>
    `;

    fragment.appendChild(item);

    if (idx < expenses.length - 1) {
      const divider = document.createElement('div');
      divider.className = 'expense-divider';
      fragment.appendChild(divider);
    }
  });

  expenseList.innerHTML = '';
  expenseList.appendChild(fragment);

  attachItemListeners();
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}


/* ========================================
   Event Delegation for Edit/Delete
   ======================================== */

function attachItemListeners() {
  expenseList.addEventListener('click', function handler(e) {
    const editBtn = e.target.closest('[data-edit]');
    const deleteBtn = e.target.closest('[data-delete]');

    if (editBtn) {
      e.preventDefault();
      const id = editBtn.getAttribute('data-edit');
      openEditModal(id);
    }

    if (deleteBtn) {
      e.preventDefault();
      const id = deleteBtn.getAttribute('data-delete');
      deleteExpense(id);
    }
  }, { once: false });
}


/* ========================================
   CRUD: Add
   ======================================== */

function addExpense(name, amount, category) {
  const expense = {
    id: generateId(),
    name: name.trim(),
    amount: parseFloat(amount),
    category: category || '',
    date: new Date().toISOString(),
  };

  expenses.unshift(expense);
  saveExpenses();
  renderExpenses();
}


/* ========================================
   CRUD: Edit
   ======================================== */

function editExpense(id, name, amount, category) {
  const idx = expenses.findIndex(e => e.id === id);
  if (idx === -1) return;

  expenses[idx] = {
    ...expenses[idx],
    name: name.trim(),
    amount: parseFloat(amount),
    category: category || '',
  };

  saveExpenses();
  renderExpenses();
}


/* ========================================
   CRUD: Delete
   ======================================== */

function deleteExpense(id) {
  const item = expenseList.querySelector(`[data-id="${id}"]`);
  if (item) {
    item.classList.add('removing');
    item.addEventListener('animationend', () => {
      expenses = expenses.filter(e => e.id !== id);
      saveExpenses();
      renderExpenses();
    }, { once: true });
  } else {
    expenses = expenses.filter(e => e.id !== id);
    saveExpenses();
    renderExpenses();
  }
}


/* ========================================
   Modal
   ======================================== */

function openEditModal(id) {
  const expense = expenses.find(e => e.id === id);
  if (!expense) return;

  editId = id;
  editName.value = expense.name;
  editAmount.value = expense.amount;
  editCategory.value = expense.category || '';

  editNameError.textContent = '';
  editAmountError.textContent = '';
  editNameError.classList.remove('visible');
  editAmountError.classList.remove('visible');

  editModal.removeAttribute('hidden');
  requestAnimationFrame(() => {
    editModal.classList.add('active');
  });
  editName.focus();
}

function closeEditModal() {
  editModal.classList.remove('active');
  editModal.addEventListener('transitionend', () => {
    editModal.setAttribute('hidden', '');
    editId = null;
  }, { once: true });
}


/* ========================================
   Form Submission: Add
   ======================================== */

form.addEventListener('submit', (e) => {
  e.preventDefault();

  const name = nameInput.value;
  const amount = amountInput.value;
  const category = categorySelect.value;

  if (!validateInput(name, amount, nameError, amountError)) return;

  addExpense(name, amount, category);

  form.reset();
  categorySelect.value = '';
  nameInput.focus();
});


/* ========================================
   Form Submission: Edit
   ======================================== */

editForm.addEventListener('submit', (e) => {
  e.preventDefault();

  const name = editName.value;
  const amount = editAmount.value;
  const category = editCategory.value;

  if (!validateInput(name, amount, editNameError, editAmountError)) return;

  editExpense(editId, name, amount, category);
  closeEditModal();
});


/* ========================================
   Modal Close Handlers
   ======================================== */

modalClose.addEventListener('click', closeEditModal);
modalCancel.addEventListener('click', closeEditModal);

editModal.addEventListener('click', (e) => {
  if (e.target === editModal) closeEditModal();
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && editModal.classList.contains('active')) {
    closeEditModal();
  }
});


/* ========================================
   Clear All
   ======================================== */

clearAllBtn.addEventListener('click', () => {
  if (expenses.length === 0) return;

  const items = expenseList.querySelectorAll('.expense-item');
  let completed = 0;

  if (items.length === 0) {
    expenses = [];
    saveExpenses();
    renderExpenses();
    return;
  }

  items.forEach(item => {
    item.classList.add('removing');
    item.addEventListener('animationend', () => {
      completed++;
      if (completed === items.length) {
        expenses = [];
        saveExpenses();
        renderExpenses();
      }
    }, { once: true });
  });
});


/* ========================================
   Theme Toggle
   ======================================== */

themeToggle.addEventListener('click', toggleTheme);


/* ========================================
   Init
   ======================================== */

function init() {
  loadTheme();
  loadExpenses();
  renderExpenses();
}

init();
