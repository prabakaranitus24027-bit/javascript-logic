/**
 * State-Driven To-Do List Application
 * Features: Full CRUD, LocalStorage Persistence, Event Delegation, Filtering
 */
document.addEventListener('DOMContentLoaded', () => {
  // ==========================================
  // 1. STATE & STORAGE MANAGEMENT
  // ==========================================
  
  // Initialize state from LocalStorage or fall back to empty array
  let todos = JSON.parse(localStorage.getItem('app_todos')) || [];
  let currentFilter = 'all'; // Supported options: 'all' | 'active' | 'completed'

  // DOM Cache
  const todoForm = document.getElementById('todo-form');
  const todoInput = document.getElementById('todo-input');
  const todoList = document.getElementById('todo-list');
  const filterContainer = document.querySelector('.filters');
  const itemsCountLabel = document.getElementById('items-count');
  const clearCompletedBtn = document.getElementById('clear-completed');

  // Sync state with browser storage
  const persistState = () => {
    localStorage.setItem('app_todos', JSON.stringify(todos));
  };

  // Helper to prevent Cross-Site Scripting (XSS)
  const sanitizeHTML = (str) => {
    const temp = document.createElement('div');
    temp.textContent = str;
    return temp.innerHTML;
  };

  // ==========================================
  // 2. CORE RENDER ENGINE
  // ==========================================
  
  const render = () => {
    // Filter items based on active view state
    const filteredTodos = todos.filter((todo) => {
      if (currentFilter === 'active') return !todo.completed;
      if (currentFilter === 'completed') return todo.completed;
      return true;
    });

    // Clear current DOM container before re-rendering
    todoList.innerHTML = '';

    // Render list elements dynamically
    filteredTodos.forEach((todo) => {
      const li = document.createElement('li');
      li.className = `todo-item ${todo.completed ? 'completed' : ''}`;
      li.dataset.id = todo.id;

      li.innerHTML = `
        <div class="todo-content">
          <input 
            type="checkbox" 
            class="todo-toggle" 
            ${todo.completed ? 'checked' : ''} 
            aria-label="Mark task complete"
          >
          <span class="todo-text">${sanitizeHTML(todo.text)}</span>
        </div>
        <button class="btn-delete" aria-label="Delete task">&times;</button>
      `;

      todoList.appendChild(li);
    });

    // Update active count badge
    const activeCount = todos.filter((t) => !t.completed).length;
    itemsCountLabel.textContent = `${activeCount} ${activeCount === 1 ? 'item' : 'items'} left`;

    // Update active state class on filter buttons
    document.querySelectorAll('.filter-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.filter === currentFilter);
    });

    // Toggle clear completed button visibility based on complete items presence
    const hasCompleted = todos.some((t) => t.completed);
    clearCompletedBtn.style.display = hasCompleted ? 'block' : 'none';
  };

  // ==========================================
  // 3. CRUD METHODS
  // ==========================================

  // CREATE
  const addTodo = (text) => {
    const trimmed = text.trim();
    if (!trimmed) return;

    const newTodo = {
      id: crypto.randomUUID(), // Unique Identifier
      text: trimmed,
      completed: false,
      createdAt: new Date().toISOString()
    };

    todos.push(newTodo);
    persistState();
    render();
  };

  // UPDATE: Toggle Status
  const toggleTodo = (id) => {
    todos = todos.map((todo) =>
      todo.id === id ? { ...todo, completed: !todo.completed } : todo
    );
    persistState();
    render();
  };

  // UPDATE: Inline Text Edit
  const updateTodoText = (id, newText) => {
    const trimmed = newText.trim();
    if (!trimmed) {
      deleteTodo(id); // Delete if edit cleared out text
      return;
    }

    todos = todos.map((todo) =>
      todo.id === id ? { ...todo, text: trimmed } : todo
    );
    persistState();
    render();
  };

  // DELETE: Single Item
  const deleteTodo = (id) => {
    todos = todos.filter((todo) => todo.id !== id);
    persistState();
    render();
  };

  // DELETE: Clear Completed Tasks
  const clearCompleted = () => {
    todos = todos.filter((todo) => !todo.completed);
    persistState();
    render();
  };

  // ==========================================
  // 4. DELEGATED EVENT LISTENERS & HANDLERS
  // ==========================================

  // Form Submission (Add Item)
  todoForm.addEventListener('submit', (e) => {
    e.preventDefault();
    addTodo(todoInput.value);
    todoInput.value = '';
  });

  // Delegated Event Listener for List Controls (Toggle & Delete)
  todoList.addEventListener('click', (e) => {
    const parentItem = e.target.closest('.todo-item');
    if (!parentItem) return;

    const id = parentItem.dataset.id;

    if (e.target.classList.contains('todo-toggle')) {
      toggleTodo(id);
    } else if (e.target.classList.contains('btn-delete')) {
      deleteTodo(id);
    }
  });

  // Delegated Event Listener for Inline Editing (Double-Click)
  todoList.addEventListener('dblclick', (e) => {
    if (!e.target.classList.contains('todo-text')) return;

    const parentItem = e.target.closest('.todo-item');
    const id = parentItem.dataset.id;
    const currentText = e.target.textContent;

    // Create edit input node dynamically
    const editInput = document.createElement('input');
    editInput.type = 'text';
    editInput.className = 'todo-edit-input';
    editInput.value = currentText;

    parentItem.classList.add('editing');
    e.target.replaceWith(editInput);
    editInput.focus();

    // Commit changes on blur or Enter key
    const handleSave = () => {
      editInput.removeEventListener('blur', handleSave);
      updateTodoText(id, editInput.value);
    };

    editInput.addEventListener('blur', handleSave);
    editInput.addEventListener('keydown', (evt) => {
      if (evt.key === 'Enter') {
        editInput.blur();
      } else if (evt.key === 'Escape') {
        editInput.removeEventListener('blur', handleSave);
        render(); // Cancel edit and revert UI
      }
    });
  });

  // Delegated Event Listener for Filter Switching
  filterContainer.addEventListener('click', (e) => {
    if (e.target.classList.contains('filter-btn')) {
      currentFilter = e.target.dataset.filter;
      render();
    }
  });

  // Clear Completed Handler
  clearCompletedBtn.addEventListener('click', clearCompleted);

  // Initial App Render Initialization
  render();
});