'use strict';

// ── State ──
let todos = [];
let currentFilter = 'all';

// ── Persistence ──
const STORAGE_KEY = 'todo-app-v1';

function loadTodos() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) ?? [];
  } catch {
    return [];
  }
}

function saveTodos() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
}

// ── Helpers ──
function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

function filteredTodos() {
  if (currentFilter === 'active') return todos.filter(t => !t.completed);
  if (currentFilter === 'completed') return todos.filter(t => t.completed);
  return todos;
}

function activeCount() { return todos.filter(t => !t.completed).length; }
function completedCount() { return todos.filter(t => t.completed).length; }

// ── CRUD ──
function addTodo(text) {
  text = text.trim();
  if (!text) return false;
  todos.push({ id: uid(), text, completed: false, createdAt: Date.now() });
  saveTodos();
  render();
  return true;
}

function toggleTodo(id) {
  const todo = todos.find(t => t.id === id);
  if (!todo) return;
  todo.completed = !todo.completed;
  saveTodos();
  render();
}

function deleteTodo(id) {
  todos = todos.filter(t => t.id !== id);
  saveTodos();
  render();
}

function editTodo(id, text) {
  text = text.trim();
  if (!text) { deleteTodo(id); return; }
  const todo = todos.find(t => t.id === id);
  if (!todo) return;
  todo.text = text;
  saveTodos();
  render();
}

function toggleAll() {
  const allDone = todos.every(t => t.completed);
  todos.forEach(t => { t.completed = !allDone; });
  saveTodos();
  render();
}

function clearCompleted() {
  todos = todos.filter(t => !t.completed);
  saveTodos();
  render();
}

// ── DOM builders ──
function buildCheckIcon() {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('width', '12');
  svg.setAttribute('height', '12');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'white');
  svg.setAttribute('stroke-width', '3');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  const poly = document.createElementNS('http://www.w3.org/2000/svg', 'polyline');
  poly.setAttribute('points', '20 6 9 17 4 12');
  svg.appendChild(poly);
  return svg;
}


function makeTodoItem(todo) {
  const li = document.createElement('li');
  li.className = 'todo-item' + (todo.completed ? ' completed' : '');
  li.dataset.id = todo.id;

  // Checkbox
  const checkbox = document.createElement('button');
  checkbox.className = 'checkbox';
  checkbox.setAttribute('aria-label', todo.completed ? '未完了にする' : '完了にする');
  checkbox.setAttribute('type', 'button');
  if (todo.completed) checkbox.appendChild(buildCheckIcon());
  checkbox.addEventListener('click', () => toggleTodo(todo.id));

  // Text
  const span = document.createElement('span');
  span.className = 'todo-text';
  span.textContent = todo.text;
  span.addEventListener('dblclick', () => startEditing(li, todo));

  // Delete
  const delBtn = document.createElement('button');
  delBtn.className = 'delete-btn';
  delBtn.setAttribute('aria-label', '削除');
  delBtn.setAttribute('type', 'button');
  delBtn.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`;
  delBtn.addEventListener('click', () => deleteTodo(todo.id));

  li.append(checkbox, span, delBtn);
  return li;
}

function startEditing(li, todo) {
  const span = li.querySelector('.todo-text');
  const input = document.createElement('input');
  input.type = 'text';
  input.className = 'edit-input';
  input.value = todo.text;
  li.classList.add('editing');
  span.replaceWith(input);
  input.focus();
  input.select();

  let committed = false;

  function commit() {
    if (committed) return;
    committed = true;
    editTodo(todo.id, input.value);
  }

  function cancel() {
    if (committed) return;
    committed = true;
    render();
  }

  input.addEventListener('blur', commit);
  input.addEventListener('keydown', e => {
    if (e.key === 'Enter') { e.preventDefault(); input.removeEventListener('blur', commit); commit(); }
    if (e.key === 'Escape') { input.removeEventListener('blur', commit); cancel(); }
  });
}

function buildEmptyState() {
  const li = document.createElement('li');
  li.className = 'empty-state';
  li.innerHTML = `
    <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
      <path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/>
      <rect x="9" y="3" width="6" height="4" rx="2"/>
      <line x1="9" y1="12" x2="15" y2="12"/>
      <line x1="9" y1="16" x2="12" y2="16"/>
    </svg>
    <p>タスクがありません</p>
  `;
  return li;
}

// ── Render ──
function render() {
  const list = document.getElementById('todoList');
  const footer = document.getElementById('footer');
  const countEl = document.getElementById('count');
  const clearBtn = document.getElementById('clearCompleted');
  const toggleAllBtn = document.getElementById('toggleAll');
  const visible = filteredTodos();
  const active = activeCount();
  const completed = completedCount();
  const hasItems = todos.length > 0;

  // Toggle-all button
  toggleAllBtn.style.visibility = hasItems ? 'visible' : 'hidden';
  toggleAllBtn.classList.toggle('all-done', hasItems && todos.every(t => t.completed));

  // Render list items
  list.innerHTML = '';
  if (visible.length === 0) {
    list.appendChild(buildEmptyState());
  } else {
    const fragment = document.createDocumentFragment();
    visible.forEach(todo => fragment.appendChild(makeTodoItem(todo)));
    list.appendChild(fragment);
  }

  // Footer
  footer.style.display = hasItems ? 'flex' : 'none';
  countEl.textContent = `${active} 件残り`;
  clearBtn.style.display = completed > 0 ? 'block' : 'none';

  // Filter buttons
  document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.filter === currentFilter);
  });
}

// ── Theme ──
function initTheme() {
  const saved = localStorage.getItem('theme') ?? 'light';
  applyTheme(saved);
}

function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  localStorage.setItem('theme', theme);
  const sunIcon = document.querySelector('.sun-icon');
  const moonIcon = document.querySelector('.moon-icon');
  sunIcon.style.display = theme === 'dark' ? 'block' : 'none';
  moonIcon.style.display = theme === 'light' ? 'block' : 'none';
}

function toggleTheme() {
  const current = document.documentElement.getAttribute('data-theme');
  applyTheme(current === 'dark' ? 'light' : 'dark');
}

// ── Init ──
function init() {
  todos = loadTodos();
  initTheme();
  render();

  const todoInput = document.getElementById('todoInput');
  todoInput.addEventListener('keydown', e => {
    if (e.key === 'Enter') {
      if (addTodo(todoInput.value)) todoInput.value = '';
    }
  });

  document.getElementById('toggleAll').addEventListener('click', toggleAll);

  document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      currentFilter = btn.dataset.filter;
      render();
    });
  });

  document.getElementById('clearCompleted').addEventListener('click', clearCompleted);
  document.getElementById('themeToggle').addEventListener('click', toggleTheme);
}

document.addEventListener('DOMContentLoaded', init);
