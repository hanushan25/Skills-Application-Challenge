// TaskManager class definition (Sprints 2 & 3)
class TaskManager {
  constructor(currentId = 0) {
    this.tasks = [];
    this.currentId = currentId;
    this.columns = [
      { id: 'todo', title: 'To Do', color: '#f8f9fa', order: 0 },
      { id: 'inprogress', title: 'In Progress', color: '#e2f0d9', order: 1 },
      { id: 'review', title: 'Review', color: '#fff2cc', order: 2 },
      { id: 'done', title: 'Done', color: '#fce4d6', order: 3 }
    ];
  }

  addTask(name, description, assignedTo, dueDate, status) {
    const task = {
      id: ++this.currentId,
      name,
      description,
      assignedTo,
      dueDate,
      status
    };
    this.tasks.push(task);
    this.save();
    return task;
  }

  deleteTask(id) {
    this.tasks = this.tasks.filter(t => t.id !== id);
    this.save();
  }

  updateTask(id, updatedFields) {
    const task = this.tasks.find(t => t.id === id);
    if (task) {
      Object.assign(task, updatedFields);
      this.save();
    }
    return task;
  }

  save() {
    localStorage.setItem('tasks', JSON.stringify(this.tasks));
    localStorage.setItem('currentId', this.currentId);
    localStorage.setItem('columns', JSON.stringify(this.columns));
  }

  load() {
    const savedTasks = localStorage.getItem('tasks');
    if (savedTasks) this.tasks = JSON.parse(savedTasks);
    
    const savedId = localStorage.getItem('currentId');
    if (savedId) this.currentId = parseInt(savedId);

    const savedCols = localStorage.getItem('columns');
    if (savedCols) {
      this.columns = JSON.parse(savedCols);
    }
  }
}

// Initialise TaskManager
const taskManager = new TaskManager();
taskManager.load();

// Generate Sample Tasks if empty
if (taskManager.tasks.length === 0) {
  taskManager.addTask("Implement Wireframes", "Create wireframes using Bootstrap library grid system.", "Ruban Raj", "2026-06-25", "todo");
  taskManager.addTask("Form Validation", "Validate all fields in the task form using custom JavaScript script.", "Ruban Raj", "2026-06-28", "inprogress");
  taskManager.addTask("Local Storage API", "Integrate LocalStorage to persist tasks across page reloads.", "Alex Jones", "2026-07-02", "todo");
  taskManager.addTask("Unit Testing Tasks", "Write unit tests for the TaskManager methods using Assert statements.", "Emily Watson", "2026-06-24", "review");
  taskManager.addTask("Client Presentation", "Prepare final slide deck for the review meeting.", "Ruban Raj", "2026-06-30", "done");
}

// DOM Elements
const taskBoardGrid = document.getElementById('taskBoardGrid');
const taskForm = document.getElementById('taskForm');
const taskModalEl = document.getElementById('taskModal');
const taskModal = new bootstrap.Modal(taskModalEl);
const columnModalEl = document.getElementById('columnModal');
const columnModal = new bootstrap.Modal(columnModalEl);
const taskSummary = document.getElementById('taskSummary');
const colCountInput = document.getElementById('colCountInput');
const columnReorderList = document.getElementById('columnReorderList');

// Filters & Controls
const searchInput = document.getElementById('searchInput');
const statusFilter = document.getElementById('statusFilter');
const dueDateSort = document.getElementById('dueDateSort');
const btnSelectAll = document.getElementById('btnSelectAll');
const btnBatchDelete = document.getElementById('btnBatchDelete');
const btnBatchStatus = document.getElementById('btnBatchStatus');
const batchStatusMenu = document.getElementById('batchStatusMenu');

// Form Fields
const taskIdInput = document.getElementById('taskIdInput');
const taskName = document.getElementById('taskName');
const taskDescription = document.getElementById('taskDescription');
const taskAssignedTo = document.getElementById('taskAssignedTo');
const taskDueDate = document.getElementById('taskDueDate');
const taskStatus = document.getElementById('taskStatus');

// Track selection
let selectedTaskIds = new Set();
let draggedTaskId = null;
let draggedColId = null;

// Render Board & UI
function render() {
  // Sort columns by order
  const sortedCols = [...taskManager.columns].sort((a, b) => a.order - b.order);
  
  // Update column count inputs
  colCountInput.value = taskManager.columns.length;

  // Render Columns
  taskBoardGrid.innerHTML = '';
  sortedCols.forEach(col => {
    const colDiv = document.createElement('div');
    colDiv.className = 'col-md-3 column-wrapper';
    colDiv.draggable = true;
    colDiv.dataset.colId = col.id;
    colDiv.style.order = col.order;

    colDiv.innerHTML = `
      <div class="board-column h-100 shadow-sm" style="background-color: ${col.color || '#f8f9fa'}" data-col-id="${col.id}">
        <div class="d-flex justify-content-between align-items-center mb-3 pb-2 border-bottom">
          <h6 class="column-header-title mb-0 fw-bold" draggable="true" data-col-id="${col.id}">
            ${col.title} <span class="badge bg-secondary rounded-pill ms-1" id="badge-${col.id}">0</span>
          </h6>
          <div>
            <button class="btn btn-sm btn-link text-primary p-0 me-2" onclick="editColumnSettings('${col.id}')"><i class="bi bi-pencil-fill"></i></button>
            ${taskManager.columns.length > 1 ? `<button class="btn btn-sm btn-link text-danger p-0" onclick="deleteColumn('${col.id}')"><i class="bi bi-trash-fill"></i></button>` : ''}
          </div>
        </div>
        <div class="task-list-container d-flex flex-column gap-2" data-col-id="${col.id}">
          <!-- Tasks rendered here -->
        </div>
      </div>
    `;
    taskBoardGrid.appendChild(colDiv);
  });

  // Get search & filter values
  const searchVal = searchInput.value.toLowerCase().trim();
  const filterVal = statusFilter.value;
  const sortVal = dueDateSort.value;

  // Filter and Sort Tasks
  let filteredTasks = [...taskManager.tasks];
  
  if (searchVal) {
    filteredTasks = filteredTasks.filter(t => 
      t.name.toLowerCase().includes(searchVal) || 
      t.description.toLowerCase().includes(searchVal)
    );
  }

  if (filterVal !== 'all') {
    filteredTasks = filteredTasks.filter(t => t.status === filterVal);
  }

  if (sortVal === 'date-asc') {
    filteredTasks.sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate));
  } else if (sortVal === 'date-desc') {
    filteredTasks.sort((a, b) => new Date(b.dueDate) - new Date(a.dueDate));
  } else if (sortVal === 'name-asc') {
    filteredTasks.sort((a, b) => a.name.localeCompare(b.name));
  }

  // Populate Tasks inside columns
  const activeColIds = new Set(taskManager.columns.map(c => c.id));
  const colCounters = {};
  taskManager.columns.forEach(c => colCounters[c.id] = 0);

  filteredTasks.forEach(task => {
    // If task status isn't in active columns, map to first active column
    if (!activeColIds.has(task.status)) {
      task.status = taskManager.columns[0].id;
      taskManager.save();
    }

    colCounters[task.status]++;

    const taskList = document.querySelector(`.task-list-container[data-col-id="${task.status}"]`);
    if (taskList) {
      const isChecked = selectedTaskIds.has(task.id) ? 'checked' : '';
      const card = document.createElement('div');
      card.className = 'card task-card shadow-sm border-light';
      card.draggable = true;
      card.dataset.taskId = task.id;

      let badgeColor = 'bg-secondary';
      if (task.status === 'todo') badgeColor = 'bg-info';
      else if (task.status === 'inprogress') badgeColor = 'bg-primary';
      else if (task.status === 'review') badgeColor = 'bg-warning text-dark';
      else if (task.status === 'done') badgeColor = 'bg-success';

      card.innerHTML = `
        <div class="card-body p-3">
          <div class="d-flex align-items-start justify-content-between mb-2">
            <div class="form-check m-0">
              <input class="form-check-input task-selector" type="checkbox" data-task-id="${task.id}" ${isChecked}>
              <h6 class="card-title mb-0 fw-bold d-inline-block text-truncate" style="max-width: 140px;">${task.name}</h6>
            </div>
            <span class="badge ${badgeColor}">${task.status.toUpperCase()}</span>
          </div>
          <p class="card-text text-muted small mb-3 text-truncate-2" style="display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; height: 38px;">
            ${task.description}
          </p>
          <div class="d-flex justify-content-between align-items-center pt-2 border-top">
            <span class="small text-muted"><i class="bi bi-person me-1"></i>${task.assignedTo}</span>
            <span class="small fw-semibold text-danger"><i class="bi bi-calendar-event me-1"></i>${task.dueDate}</span>
          </div>
          <div class="d-flex justify-content-end gap-2 mt-2 pt-2 border-top">
            <button class="btn btn-xs btn-outline-secondary py-0 px-2" onclick="editTask(${task.id})"><i class="bi bi-pencil small"></i></button>
            <button class="btn btn-xs btn-outline-danger py-0 px-2" onclick="deleteTask(${task.id})"><i class="bi bi-trash small"></i></button>
          </div>
        </div>
      `;

      // Drag events
      card.addEventListener('dragstart', (e) => {
        draggedTaskId = task.id;
        card.classList.add('dragging');
      });
      card.addEventListener('dragend', () => {
        card.classList.remove('dragging');
        draggedTaskId = null;
      });

      taskList.appendChild(card);
    }
  });

  // Update counters
  taskManager.columns.forEach(col => {
    const badge = document.getElementById(`badge-${col.id}`);
    if (badge) badge.innerText = colCounters[col.id];
  });

  // Render Task Summary Counters at top
  renderSummary();

  // Render Reordering controls
  renderReorderControls();

  // Populate Dropdowns
  populateFiltersAndSelects();

  // Update batch buttons state
  updateBatchButtons();
  
  // Bind Drop zones
  bindDropZones();
}

// Drag Column Events
function bindDropZones() {
  const containers = document.querySelectorAll('.task-list-container');
  containers.forEach(container => {
    container.addEventListener('dragover', (e) => {
      e.preventDefault();
      const col = container.closest('.board-column');
      col.classList.add('drag-over');
    });

    container.addEventListener('dragleave', () => {
      const col = container.closest('.board-column');
      col.classList.remove('drag-over');
    });

    container.addEventListener('drop', (e) => {
      e.preventDefault();
      const col = container.closest('.board-column');
      col.classList.remove('drag-over');
      const targetColId = container.dataset.colId;
      if (draggedTaskId !== null) {
        taskManager.updateTask(draggedTaskId, { status: targetColId });
        render();
      }
    });
  });

  // Column Reordering Drag & Drop
  const headers = document.querySelectorAll('.column-header-title');
  headers.forEach(header => {
    header.addEventListener('dragstart', (e) => {
      draggedColId = header.dataset.colId;
      header.closest('.column-wrapper').classList.add('dragging');
    });
    header.addEventListener('dragend', () => {
      const wrapper = document.querySelector('.column-wrapper.dragging');
      if (wrapper) wrapper.classList.remove('dragging');
      draggedColId = null;
    });
  });

  const columns = document.querySelectorAll('.column-wrapper');
  columns.forEach(col => {
    col.addEventListener('dragover', (e) => {
      e.preventDefault();
    });
    col.addEventListener('drop', (e) => {
      e.preventDefault();
      const targetColId = col.dataset.colId;
      if (draggedColId && draggedColId !== targetColId) {
        const draggedCol = taskManager.columns.find(c => c.id === draggedColId);
        const targetCol = taskManager.columns.find(c => c.id === targetColId);
        if (draggedCol && targetCol) {
          const tempOrder = draggedCol.order;
          draggedCol.order = targetCol.order;
          targetCol.order = tempOrder;
          taskManager.save();
          render();
        }
      }
    });
  });
}

function renderSummary() {
  taskSummary.innerHTML = '';
  taskManager.columns.forEach(col => {
    const count = taskManager.tasks.filter(t => t.status === col.id).length;
    let cardClass = 'bg-white';
    
    const colSummary = document.createElement('div');
    colSummary.className = 'col-sm-6 col-lg-3';
    colSummary.innerHTML = `
      <div class="card border-0 shadow-sm ${cardClass} h-100">
        <div class="card-body d-flex align-items-center justify-content-between p-3">
          <div>
            <span class="text-muted small text-uppercase fw-bold">${col.title}</span>
            <h3 class="fw-bold mb-0 mt-1">${count}</h3>
          </div>
          <div class="rounded-circle p-3 d-flex align-items-center justify-content-center" style="background-color: ${col.color}; width: 50px; height: 50px;">
            <i class="bi bi-check-circle-fill text-dark"></i>
          </div>
        </div>
      </div>
    `;
    taskSummary.appendChild(colSummary);
  });
}

function renderReorderControls() {
  columnReorderList.innerHTML = '';
  // Sort columns by order
  const sortedCols = [...taskManager.columns].sort((a, b) => a.order - b.order);
  sortedCols.forEach((col, index) => {
    const colControl = document.createElement('div');
    colControl.className = 'col-sm-6 col-md-3';
    colControl.innerHTML = `
      <div class="input-group input-group-sm">
        <span class="input-group-text" style="background-color: ${col.color}">${col.title}</span>
        <input type="number" class="form-control text-center column-order-input" data-col-id="${col.id}" value="${index + 1}" min="1" max="${taskManager.columns.length}">
      </div>
    `;
    columnReorderList.appendChild(colControl);
  });

  // Reorder index box inputs
  document.querySelectorAll('.column-order-input').forEach(input => {
    input.addEventListener('change', (e) => {
      const colId = input.dataset.colId;
      const targetIndex = parseInt(input.value) - 1;
      const sortedCols = [...taskManager.columns].sort((a, b) => a.order - b.order);
      const targetCol = sortedCols[targetIndex];
      const currentCol = taskManager.columns.find(c => c.id === colId);
      
      if (currentCol && targetCol && currentCol.id !== targetCol.id) {
        const tempOrder = currentCol.order;
        currentCol.order = targetCol.order;
        targetCol.order = tempOrder;
        taskManager.save();
        render();
      }
    });
  });
}

function populateFiltersAndSelects() {
  // Populate filter status select
  const currentFilterVal = statusFilter.value;
  statusFilter.innerHTML = '<option value="all">Filter by Status: All</option>';
  
  // Populate form status select
  const currentFormStatusVal = taskStatus.value;
  taskStatus.innerHTML = '';
  
  // Populate batch Move dropdown
  batchStatusMenu.innerHTML = '';

  taskManager.columns.forEach(col => {
    // filter dropdown
    const optFilter = document.createElement('option');
    optFilter.value = col.id;
    optFilter.innerText = col.title;
    statusFilter.appendChild(optFilter);

    // form status
    const optForm = document.createElement('option');
    optForm.value = col.id;
    optForm.innerText = col.title;
    taskStatus.appendChild(optForm);

    // batch dropdown
    const li = document.createElement('li');
    li.innerHTML = `<a class="dropdown-item" href="#" onclick="batchMoveTo('${col.id}')">${col.title}</a>`;
    batchStatusMenu.appendChild(li);
  });

  statusFilter.value = currentFilterVal || 'all';
  if (currentFormStatusVal) {
    taskStatus.value = currentFormStatusVal;
  }
}

// Validation Functions
function validateField(field, condition, feedbackId) {
  if (condition) {
    field.classList.remove('is-invalid');
    field.classList.add('is-valid');
    return true;
  } else {
    field.classList.remove('is-valid');
    field.classList.add('is-invalid');
    return false;
  }
}

function validateForm() {
  const nameValid = validateField(taskName, taskName.value.trim().length >= 5);
  const descValid = validateField(taskDescription, taskDescription.value.trim().length >= 15);
  const assignValid = validateField(taskAssignedTo, taskAssignedTo.value.trim().length >= 5);
  
  // Due date validation (must not be in the past)
  const today = new Date();
  today.setHours(0,0,0,0);
  const selectedDate = new Date(taskDueDate.value);
  selectedDate.setHours(0,0,0,0);
  const dateValid = validateField(taskDueDate, taskDueDate.value !== '' && selectedDate >= today);

  const statusValid = validateField(taskStatus, taskStatus.value !== '');

  return nameValid && descValid && assignValid && dateValid && statusValid;
}

// Add/Edit Task Submit
taskForm.addEventListener('submit', (e) => {
  e.preventDefault();
  
  if (validateForm()) {
    const id = taskIdInput.value;
    const name = taskName.value.trim();
    const desc = taskDescription.value.trim();
    const assign = taskAssignedTo.value.trim();
    const date = taskDueDate.value;
    const status = taskStatus.value;

    if (id) {
      // Edit mode
      taskManager.updateTask(parseInt(id), {
        name,
        description: desc,
        assignedTo: assign,
        dueDate: date,
        status
      });
    } else {
      // Add mode
      taskManager.addTask(name, desc, assign, date, status);
    }

    taskModal.hide();
    taskForm.reset();
    document.querySelectorAll('.is-valid, .is-invalid').forEach(el => {
      el.classList.remove('is-valid', 'is-invalid');
    });
    render();
  }
});

// Edit Task
window.editTask = function(id) {
  const task = taskManager.tasks.find(t => t.id === id);
  if (task) {
    taskIdInput.value = task.id;
    taskName.value = task.name;
    taskDescription.value = task.description;
    taskAssignedTo.value = task.assignedTo;
    taskDueDate.value = task.dueDate;
    taskStatus.value = task.status;
    
    document.getElementById('taskModalLabel').innerText = 'Edit Task';
    taskModal.show();
  }
}

// Reset modal on close/open
document.getElementById('btnAddTaskModal').addEventListener('click', () => {
  taskIdInput.value = '';
  taskForm.reset();
  document.getElementById('taskModalLabel').innerText = 'Add New Task';
  document.querySelectorAll('.is-valid, .is-invalid').forEach(el => {
    el.classList.remove('is-valid', 'is-invalid');
  });
});

// Delete Task
window.deleteTask = function(id) {
  if (confirm("Are you sure you want to delete this task?")) {
    taskManager.deleteTask(id);
    selectedTaskIds.delete(id);
    render();
  }
}

// Edit Column Settings
window.editColumnSettings = function(colId) {
  const col = taskManager.columns.find(c => c.id === colId);
  if (col) {
    document.getElementById('editColIdInput').value = col.id;
    document.getElementById('editColTitle').value = col.title;
    document.getElementById('editColColor').value = col.color || '#f8f9fa';
    document.getElementById('editColColorText').value = col.color || '#f8f9fa';
    columnModal.show();
  }
}

// Sync Color inputs
document.getElementById('editColColor').addEventListener('input', (e) => {
  document.getElementById('editColColorText').value = e.target.value;
});
document.getElementById('editColColorText').addEventListener('input', (e) => {
  if (e.target.value.match(/^#[0-9a-fA-F]{6}$/)) {
    document.getElementById('editColColor').value = e.target.value;
  }
});
document.querySelectorAll('.color-picker-swatch').forEach(swatch => {
  swatch.addEventListener('click', () => {
    const color = swatch.dataset.color;
    document.getElementById('editColColor').value = color;
    document.getElementById('editColColorText').value = color;
  });
});

// Save Column changes
document.getElementById('btnSaveColumn').addEventListener('click', () => {
  const colId = document.getElementById('editColIdInput').value;
  const newTitle = document.getElementById('editColTitle').value.trim();
  const newColor = document.getElementById('editColColor').value;

  if (newTitle) {
    const col = taskManager.columns.find(c => c.id === colId);
    if (col) {
      col.title = newTitle;
      col.color = newColor;
      taskManager.save();
      columnModal.hide();
      render();
    }
  }
});

// Delete Column
window.deleteColumn = function(colId) {
  if (taskManager.columns.length <= 1) return;
  if (confirm("Are you sure you want to delete this column? Tasks in this column will be moved to the first column.")) {
    taskManager.columns = taskManager.columns.filter(c => c.id !== colId);
    
    // Adjust orders
    taskManager.columns.forEach((c, index) => c.order = index);
    taskManager.save();
    render();
  }
}

// Column Count settings
document.getElementById('btnIncCol').addEventListener('click', () => {
  const count = taskManager.columns.length;
  if (count < 6) {
    const newId = 'col_' + Date.now();
    taskManager.columns.push({
      id: newId,
      title: 'New List ' + (count + 1),
      color: '#e2f0d9',
      order: count
    });
    taskManager.save();
    render();
  }
});

document.getElementById('btnDecCol').addEventListener('click', () => {
  const count = taskManager.columns.length;
  if (count > 1) {
    taskManager.columns.pop();
    taskManager.save();
    render();
  }
});

colCountInput.addEventListener('change', () => {
  const targetCount = parseInt(colCountInput.value);
  if (targetCount >= 1 && targetCount <= 6) {
    while (taskManager.columns.length < targetCount) {
      const idx = taskManager.columns.length;
      taskManager.columns.push({
        id: 'col_' + Date.now() + '_' + idx,
        title: 'New List ' + (idx + 1),
        color: '#e2f0d9',
        order: idx
      });
    }
    while (taskManager.columns.length > targetCount) {
      taskManager.columns.pop();
    }
    taskManager.save();
    render();
  }
});

// Selection & Batch Actions
document.addEventListener('change', (e) => {
  if (e.target.classList.contains('task-selector')) {
    const taskId = parseInt(e.target.dataset.taskId);
    if (e.target.checked) {
      selectedTaskIds.add(taskId);
    } else {
      selectedTaskIds.delete(taskId);
    }
    updateBatchButtons();
  }
});

function updateBatchButtons() {
  const count = selectedTaskIds.size;
  btnBatchDelete.disabled = count === 0;
  btnBatchStatus.disabled = count === 0;
  
  if (count > 0) {
    btnBatchDelete.innerText = `Delete Selected (${count})`;
    btnBatchStatus.innerText = `Move Selected (${count})`;
  } else {
    btnBatchDelete.innerText = 'Delete Selected';
    btnBatchStatus.innerText = 'Move Selected';
  }
}

btnSelectAll.addEventListener('click', () => {
  const allCheckBoxes = document.querySelectorAll('.task-selector');
  const allChecked = Array.from(allCheckBoxes).every(cb => cb.checked);
  
  allCheckBoxes.forEach(cb => {
    const id = parseInt(cb.dataset.taskId);
    cb.checked = !allChecked;
    if (!allChecked) {
      selectedTaskIds.add(id);
    } else {
      selectedTaskIds.delete(id);
    }
  });
  updateBatchButtons();
});

btnBatchDelete.addEventListener('click', () => {
  if (confirm(`Are you sure you want to delete ${selectedTaskIds.size} selected tasks?`)) {
    selectedTaskIds.forEach(id => taskManager.deleteTask(id));
    selectedTaskIds.clear();
    render();
  }
});

window.batchMoveTo = function(statusColId) {
  selectedTaskIds.forEach(id => {
    taskManager.updateTask(id, { status: statusColId });
  });
  selectedTaskIds.clear();
  render();
}

// Search and Filter Listeners
searchInput.addEventListener('input', render);
statusFilter.addEventListener('change', render);
dueDateSort.addEventListener('change', render);

// --- Sprint 3: Simple Console-based Unit Tests ---
function runUnitTests() {
  console.log("=== Running TaskManager Unit Tests ===");
  const testManager = new TaskManager();
  
  // Test 1: Add task
  const t1 = testManager.addTask("Test Task 1", "This is an integration test description", "Tester 1", "2026-06-25", "todo");
  const testAdd = testManager.tasks.length === 1 && testManager.tasks[0].name === "Test Task 1";
  console.log("Test 1 (Add Task):", testAdd ? "PASSED" : "FAILED");
  
  // Test 2: Update task
  testManager.updateTask(t1.id, { name: "Updated Test Task 1", status: "inprogress" });
  const testUpdate = testManager.tasks[0].name === "Updated Test Task 1" && testManager.tasks[0].status === "inprogress";
  console.log("Test 2 (Update Task):", testUpdate ? "PASSED" : "FAILED");
  
  // Test 3: Delete task
  testManager.deleteTask(t1.id);
  const testDelete = testManager.tasks.length === 0;
  console.log("Test 3 (Delete Task):", testDelete ? "PASSED" : "FAILED");

  console.log("=== Unit Tests Completed ===");
}

// Run tests automatically on load
runUnitTests();

// Initial Render
render();
