/**
 * Core Application client-side router and state manager for TaskFlow Pro
 */
document.addEventListener('DOMContentLoaded', () => {
  // 1. Session verification
  const token = API.getToken();
  const currentUser = API.getUser();

  if (!token || !currentUser) {
    API.clearSession();
    window.location.href = 'index.html';
    return;
  }

  // 2. Global State variables
  let tasksState = {
    tasks: [],
    page: 1,
    limit: 10,
    totalPages: 1,
    totalTasks: 0,
    search: '',
    status: '',
    priority: '',
    sortBy: 'created_at:desc'
  };

  // 3. Setup Navigation & Layout Interactivity
  const sidebar = document.getElementById('sidebar');
  const sidebarToggle = document.getElementById('sidebarToggle');
  const sidebarItems = document.querySelectorAll('.sidebar-item');
  const viewSections = document.querySelectorAll('.view-section');
  const pageTitle = document.getElementById('pageTitle');

  // Sidebar mobile toggle
  if (sidebarToggle) {
    sidebarToggle.addEventListener('click', () => {
      sidebar.classList.toggle('active');
    });
  }

  // Handle section routing
  sidebarItems.forEach(item => {
    item.addEventListener('click', (e) => {
      e.preventDefault();
      const targetView = item.getAttribute('data-target');
      
      // Update sidebar state
      sidebarItems.forEach(si => si.classList.remove('active'));
      item.classList.add('active');

      // Update visibility of main views
      viewSections.forEach(section => {
        section.style.display = 'none';
      });
      document.getElementById(targetView).style.display = 'block';

      // Update page title
      const linkText = item.querySelector('span').innerText;
      pageTitle.innerText = linkText;

      // Close sidebar on mobile
      sidebar.classList.remove('active');

      // Load relevant view data
      loadViewData(targetView);
    });
  });

  // Load appropriate data when tab changes
  function loadViewData(viewId) {
    hideAppAlert();
    switch (viewId) {
      case 'dashboard-view':
        loadDashboardStats();
        break;
      case 'tasks-view':
        tasksState.page = 1;
        loadTasks();
        break;
      case 'profile-view':
        loadUserProfile();
        break;
      case 'admin-view':
        loadAdminPortal();
        break;
    }
  }

  // Global App Alerts
  const appAlertBox = document.getElementById('appAlertBox');
  const appAlertText = document.getElementById('appAlertText');

  function showAppAlert(message, type = 'error') {
    if (!appAlertBox) return;
    appAlertBox.className = `alert alert-${type}`;
    appAlertText.innerText = message;
    appAlertBox.style.display = 'flex';
    // Auto-scroll to alert
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function hideAppAlert() {
    if (appAlertBox) appAlertBox.style.display = 'none';
  }

  // 4. Load initial Profile details in Header/Sidebar
  function initHeaderAndNav() {
    const user = API.getUser();
    if (!user) return;
    
    // Set avatars and text
    const initial = user.name ? user.name.charAt(0).toUpperCase() : 'U';
    document.getElementById('navAvatar').innerText = initial;
    document.getElementById('headerAvatar').innerText = initial;
    document.getElementById('navName').innerText = user.name;
    
    const roleBadgeText = user.role === 'admin' ? 'Admin' : 'Developer';
    document.getElementById('navRole').innerText = roleBadgeText;

    // Show/hide admin panel option
    const adminLink = document.getElementById('adminMenuLink');
    if (adminLink) {
      if (user.role === 'admin') {
        adminLink.style.display = 'block';
      } else {
        adminLink.style.display = 'none';
      }
    }
  }

  // Log out button
  document.getElementById('logoutBtn').addEventListener('click', () => {
    API.clearSession();
    window.location.href = 'index.html';
  });

  // 5. Dashboard View logic
  async function loadDashboardStats() {
    try {
      const stats = await API.getTaskStats();
      
      // Update metrics
      document.getElementById('statsTotal').innerText = stats.totalTasks || 0;
      document.getElementById('statsCompleted').innerText = stats.completedTasks || 0;
      document.getElementById('statsPending').innerText = stats.pendingTasks || 0;
      
      const completionRate = stats.totalTasks > 0 
        ? Math.round((stats.completedTasks / stats.totalTasks) * 100) 
        : 0;
      document.getElementById('statsRate').innerText = `${completionRate}%`;

      // Draw trend chart
      const trendData = stats.trend || { labels: [], completed: [], created: [] };
      // Fallback dummy labels if none exist
      if (trendData.labels.length === 0) {
        trendData.labels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
        trendData.completed = [0, 0, 0, 0, 0, 0, 0];
        trendData.created = [0, 0, 0, 0, 0, 0, 0];
      }
      DashboardCharts.initTrendChart(
        'trendChart',
        trendData.labels,
        trendData.completed,
        trendData.created
      );

      // Draw priority distribution chart
      const priorities = stats.priorities || { low: 0, medium: 0, high: 0 };
      DashboardCharts.initPriorityChart(
        'priorityChart',
        priorities.low,
        priorities.medium,
        priorities.high
      );

      // Render recent active tasks
      const recentTasksBody = document.getElementById('recentTasksBody');
      if (stats.recentTasks && stats.recentTasks.length > 0) {
        recentTasksBody.innerHTML = '';
        stats.recentTasks.forEach(task => {
          recentTasksBody.appendChild(createTaskRow(task, true));
        });
      } else {
        recentTasksBody.innerHTML = `
          <tr>
            <td colspan="6" style="text-align: center; padding: 24px; color: var(--text-secondary);">
              No active tasks found. Go to "My Tasks" to add one!
            </td>
          </tr>
        `;
      }
      lucide.createIcons();

    } catch (err) {
      showAppAlert(err.message || 'Failed to load dashboard metrics.');
    }
  }

  // Helper: Create Table Row for Task
  function createTaskRow(task, isRecentView = false) {
    const tr = document.createElement('tr');
    tr.id = `task-row-${task.id}`;
    if (task.status === 'completed') {
      tr.classList.add('task-completed');
    }

    const priorityBadgeClass = `badge-priority-${task.priority}`;
    const statusBadgeClass = task.status === 'completed' 
      ? 'badge-status-completed' 
      : task.status === 'in_progress' 
        ? 'badge-status-progress' 
        : 'badge-status-todo';
    
    const statusLabel = task.status === 'completed' 
      ? 'Completed' 
      : task.status === 'in_progress' 
        ? 'In Progress' 
        : 'To Do';

    // Due Date Format
    let dueDateHTML = '<span class="task-date">No due date</span>';
    if (task.dueDate) {
      const date = new Date(task.dueDate);
      const today = new Date();
      today.setHours(0,0,0,0);
      const isOverdue = date < today && task.status !== 'completed';
      
      const formattedDate = date.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        timeZone: 'UTC'
      });
      dueDateHTML = `
        <span class="task-date ${isOverdue ? 'task-date-overdue' : ''}">
          <i data-lucide="calendar" style="width: 14px; height: 14px;"></i>
          ${formattedDate}
        </span>
      `;
    }

    // Description truncate
    const descHTML = isRecentView ? '' : `<td><div style="max-width: 250px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;" title="${task.description || ''}">${task.description || '<span style="color: var(--text-muted);">No description</span>'}</div></td>`;

    tr.innerHTML = `
      <td class="checkbox-col">
        <label class="checkbox-container">
          <input type="checkbox" class="task-checkbox" data-id="${task.id}" ${task.status === 'completed' ? 'checked' : ''}>
          <span class="checkmark"></span>
        </label>
      </td>
      <td class="task-title-cell">${escapeHTML(task.title)}</td>
      ${descHTML}
      <td><span class="badge ${priorityBadgeClass}">${task.priority}</span></td>
      <td><span class="badge ${statusBadgeClass}">${statusLabel}</span></td>
      <td>${dueDateHTML}</td>
      <td>
        <div class="table-actions">
          <button class="action-btn edit-task-btn" data-id="${task.id}" title="Edit Task">
            <i data-lucide="edit-3"></i>
          </button>
          <button class="action-btn action-btn-danger delete-task-btn" data-id="${task.id}" title="Delete Task">
            <i data-lucide="trash-2"></i>
          </button>
        </div>
      </td>
    `;

    // Attach Event Listeners inside row
    const checkbox = tr.querySelector('.task-checkbox');
    checkbox.addEventListener('change', async (e) => {
      try {
        const isChecked = e.target.checked;
        const newStatus = isChecked ? 'completed' : 'todo';
        await API.updateTask(task.id, { status: newStatus });
        
        // Refresh appropriate view
        if (isRecentView) {
          loadDashboardStats();
        } else {
          loadTasks();
        }
      } catch (err) {
        showAppAlert(err.message || 'Failed to toggle task completion.');
        e.target.checked = !e.target.checked; // Revert checkbox
      }
    });

    const editBtn = tr.querySelector('.edit-task-btn');
    editBtn.addEventListener('click', () => {
      openEditModal(task.id);
    });

    const deleteBtn = tr.querySelector('.delete-task-btn');
    deleteBtn.addEventListener('click', async () => {
      if (confirm(`Are you sure you want to delete "${task.title}"?`)) {
        try {
          await API.deleteTask(task.id);
          if (isRecentView) {
            loadDashboardStats();
          } else {
            loadTasks();
          }
        } catch (err) {
          showAppAlert(err.message || 'Failed to delete task.');
        }
      }
    });

    return tr;
  }

  // 6. Tasks View Grid & Controls
  const taskSearchInput = document.getElementById('taskSearchInput');
  const filterStatus = document.getElementById('filterStatus');
  const filterPriority = document.getElementById('filterPriority');
  const sortBy = document.getElementById('sortBy');

  // Search/Filters listener
  if (taskSearchInput) {
    // Debounce search
    let searchTimeout;
    taskSearchInput.addEventListener('input', (e) => {
      clearTimeout(searchTimeout);
      searchTimeout = setTimeout(() => {
        tasksState.search = e.target.value;
        tasksState.page = 1;
        loadTasks();
      }, 400);
    });

    filterStatus.addEventListener('change', (e) => {
      tasksState.status = e.target.value;
      tasksState.page = 1;
      loadTasks();
    });

    filterPriority.addEventListener('change', (e) => {
      tasksState.priority = e.target.value;
      tasksState.page = 1;
      loadTasks();
    });

    sortBy.addEventListener('change', (e) => {
      tasksState.sortBy = e.target.value;
      tasksState.page = 1;
      loadTasks();
    });
  }

  // Pagination buttons
  const prevPageBtn = document.getElementById('prevPageBtn');
  const nextPageBtn = document.getElementById('nextPageBtn');

  if (prevPageBtn) {
    prevPageBtn.addEventListener('click', () => {
      if (tasksState.page > 1) {
        tasksState.page--;
        loadTasks();
      }
    });

    nextPageBtn.addEventListener('click', () => {
      if (tasksState.page < tasksState.totalPages) {
        tasksState.page++;
        loadTasks();
      }
    });
  }

  async function loadTasks() {
    try {
      const response = await API.getTasks({
        page: tasksState.page,
        limit: tasksState.limit,
        search: tasksState.search,
        status: tasksState.status,
        priority: tasksState.priority,
        sortBy: tasksState.sortBy
      });

      tasksState.tasks = response.data;
      tasksState.totalTasks = response.total;
      tasksState.totalPages = response.totalPages;

      // Render table rows
      const tasksBody = document.getElementById('tasksBody');
      tasksBody.innerHTML = '';

      if (tasksState.tasks.length > 0) {
        tasksState.tasks.forEach(task => {
          tasksBody.appendChild(createTaskRow(task, false));
        });
      } else {
        tasksBody.innerHTML = `
          <tr>
            <td colspan="7" style="text-align: center; padding: 40px; color: var(--text-secondary);">
              <div class="empty-state">
                <i data-lucide="clipboard" class="empty-state-icon"></i>
                <h3 class="empty-state-title">No Tasks Found</h3>
                <p class="empty-state-desc">We couldn't find any tasks matching your filters. Create a new task or adjust your filters.</p>
              </div>
            </td>
          </tr>
        `;
      }
      lucide.createIcons();

      // Update Pagination UI
      updatePaginationControls();

    } catch (err) {
      showAppAlert(err.message || 'Failed to fetch tasks.');
    }
  }

  function updatePaginationControls() {
    const start = (tasksState.page - 1) * tasksState.limit + 1;
    const end = Math.min(start + tasksState.tasks.length - 1, tasksState.totalTasks);
    
    const infoText = tasksState.totalTasks > 0 
      ? `Showing ${start}-${end} of ${tasksState.totalTasks} tasks`
      : 'Showing 0-0 of 0 tasks';
    
    document.getElementById('paginationInfo').innerText = infoText;
    
    prevPageBtn.disabled = tasksState.page <= 1;
    nextPageBtn.disabled = tasksState.page >= tasksState.totalPages;
  }

  // 7. Modals: Create & Edit Task
  const addTaskModal = document.getElementById('addTaskModal');
  const editTaskModal = document.getElementById('editTaskModal');
  const addTaskForm = document.getElementById('addTaskForm');
  const editTaskForm = document.getElementById('editTaskForm');

  // Trigger Add Modal
  const openAddButtons = [
    document.getElementById('addTaskBtn'),
    document.getElementById('dashboardQuickAddTaskBtn')
  ];

  openAddButtons.forEach(btn => {
    if (btn) {
      btn.addEventListener('click', () => {
        openModal('addTaskModal');
      });
    }
  });

  // Modal open helper
  window.openModal = function(modalId) {
    const modal = document.getElementById(modalId);
    modal.classList.add('active');
  };

  // Modal close helper
  window.closeModal = function(modalId) {
    const modal = document.getElementById(modalId);
    modal.classList.remove('active');
    // Clear forms when closing
    if (modalId === 'addTaskModal') {
      addTaskForm.reset();
    } else if (modalId === 'editTaskModal') {
      editTaskForm.reset();
    }
  };

  // Create task submission
  addTaskForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    hideAppAlert();

    const title = document.getElementById('taskTitle').value.trim();
    const description = document.getElementById('taskDesc').value.trim();
    const priority = document.getElementById('taskPriority').value;
    const status = document.getElementById('taskStatus').value;
    const dueDateInput = document.getElementById('taskDueDate').value;

    if (!title) {
      showAppAlert('Task title is required.');
      return;
    }

    try {
      const taskData = {
        title,
        description,
        priority,
        status,
        dueDate: dueDateInput ? new Date(dueDateInput).toISOString() : null
      };

      await API.createTask(taskData);
      closeModal('addTaskModal');
      
      // Refresh current view
      const activeSection = document.querySelector('.sidebar-item.active').getAttribute('data-target');
      if (activeSection === 'dashboard-view') {
        loadDashboardStats();
      } else {
        loadTasks();
      }

    } catch (err) {
      showAppAlert(err.message || 'Failed to create task.');
    }
  });

  // Edit task fetch and open
  async function openEditModal(taskId) {
    try {
      const task = await API.getTask(taskId);
      
      document.getElementById('editTaskId').value = task.id;
      document.getElementById('editTaskTitle').value = task.title;
      document.getElementById('editTaskDesc').value = task.description || '';
      document.getElementById('editTaskPriority').value = task.priority;
      document.getElementById('editTaskStatus').value = task.status;
      
      if (task.dueDate) {
        // Format to YYYY-MM-DD for date input
        const date = new Date(task.dueDate);
        const yyyy = date.getUTCFullYear();
        const mm = String(date.getUTCMonth() + 1).padStart(2, '0');
        const dd = String(date.getUTCDate()).padStart(2, '0');
        document.getElementById('editTaskDueDate').value = `${yyyy}-${mm}-${dd}`;
      } else {
        document.getElementById('editTaskDueDate').value = '';
      }

      openModal('editTaskModal');
    } catch (err) {
      showAppAlert(err.message || 'Failed to fetch task details.');
    }
  }

  // Edit task submission
  editTaskForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    hideAppAlert();

    const id = document.getElementById('editTaskId').value;
    const title = document.getElementById('editTaskTitle').value.trim();
    const description = document.getElementById('editTaskDesc').value.trim();
    const priority = document.getElementById('editTaskPriority').value;
    const status = document.getElementById('editTaskStatus').value;
    const dueDateInput = document.getElementById('editTaskDueDate').value;

    if (!title) {
      showAppAlert('Task title is required.');
      return;
    }

    try {
      const taskData = {
        title,
        description,
        priority,
        status,
        dueDate: dueDateInput ? new Date(dueDateInput).toISOString() : null
      };

      await API.updateTask(id, taskData);
      closeModal('editTaskModal');
      
      // Refresh current view
      const activeSection = document.querySelector('.sidebar-item.active').getAttribute('data-target');
      if (activeSection === 'dashboard-view') {
        loadDashboardStats();
      } else {
        loadTasks();
      }

    } catch (err) {
      showAppAlert(err.message || 'Failed to update task.');
    }
  });

  // 8. Profile View Logic
  function loadUserProfile() {
    const user = API.getUser();
    if (!user) return;

    // Load static values
    const initial = user.name ? user.name.charAt(0).toUpperCase() : 'U';
    document.getElementById('profileAvatarBig').innerText = initial;
    document.getElementById('profileNameBig').innerText = user.name;
    document.getElementById('profileEmailBig').innerText = user.email;
    
    const roleLabel = user.role === 'admin' ? 'SYSTEM ADMINISTRATOR' : 'SOFTWARE DEVELOPER';
    const badgeElement = document.getElementById('profileRoleBadge');
    badgeElement.innerText = roleLabel;
    badgeElement.className = user.role === 'admin' ? 'badge badge-role-admin' : 'badge badge-role-user';

    // Account creation date formatting
    const createdDate = user.createdAt ? new Date(user.createdAt).toLocaleDateString('en-US', {
      month: 'long',
      day: 'numeric',
      year: 'numeric'
    }) : 'N/A';
    document.getElementById('profileCreatedDate').innerText = createdDate;

    // Populate form fields
    document.getElementById('profileNameInput').value = user.name;
    document.getElementById('profileEmailInput').value = user.email;
  }

  // Update Account Details Form Submit
  const profileDetailsForm = document.getElementById('profileDetailsForm');
  profileDetailsForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    hideAppAlert();

    const name = document.getElementById('profileNameInput').value.trim();
    const saveBtn = document.getElementById('saveProfileBtn');

    if (!name) {
      showAppAlert('Name is required.');
      return;
    }

    try {
      saveBtn.disabled = true;
      saveBtn.innerText = 'Saving Changes...';

      const updatedUser = await API.updateProfile(name);
      
      // Update session caching
      const sessionUser = API.getUser();
      sessionUser.name = updatedUser.name;
      localStorage.setItem('tf_user', JSON.stringify(sessionUser));

      // Refresh headers
      initHeaderAndNav();
      loadUserProfile();

      showAppAlert('Account details updated successfully!', 'success');
    } catch (err) {
      showAppAlert(err.message || 'Failed to update profile.');
    } finally {
      saveBtn.disabled = false;
      saveBtn.innerText = 'Save Profile Changes';
    }
  });

  // Change Password Form Submit
  const profilePasswordForm = document.getElementById('profilePasswordForm');
  profilePasswordForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    hideAppAlert();

    const oldPassword = document.getElementById('oldPassword').value;
    const newPassword = document.getElementById('newPassword').value;
    const saveBtn = document.getElementById('savePasswordBtn');

    if (!oldPassword || !newPassword) {
      showAppAlert('Both fields are required.');
      return;
    }

    if (newPassword.length < 6) {
      showAppAlert('New password must be at least 6 characters.');
      return;
    }

    try {
      saveBtn.disabled = true;
      saveBtn.innerText = 'Updating Password...';

      await API.changePassword(oldPassword, newPassword);

      profilePasswordForm.reset();
      showAppAlert('Password updated successfully!', 'success');
    } catch (err) {
      showAppAlert(err.message || 'Failed to change password.');
    } finally {
      saveBtn.disabled = false;
      saveBtn.innerText = 'Update Password';
    }
  });

  // 9. Admin Portal Logic (Only accessible to Admins)
  async function loadAdminPortal() {
    const user = API.getUser();
    if (user.role !== 'admin') {
      showAppAlert('Access denied. Admin privileges required.');
      return;
    }

    try {
      const users = await API.adminGetUsers();
      
      // Compute global stats
      let totalTasks = 0;
      let completedTasks = 0;
      
      users.forEach(u => {
        totalTasks += (u.tasksCount || 0);
        completedTasks += (u.completedTasksCount || 0);
      });

      document.getElementById('adminUsersCount').innerText = users.length;
      document.getElementById('adminTasksCount').innerText = totalTasks;

      const globalRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
      document.getElementById('adminCompletionRate').innerText = `${globalRate}%`;

      // Render User List Table
      const adminUsersBody = document.getElementById('adminUsersBody');
      adminUsersBody.innerHTML = '';

      users.forEach(u => {
        const tr = document.createElement('tr');
        const formattedDate = u.createdAt ? new Date(u.createdAt).toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
          year: 'numeric'
        }) : 'N/A';

        const roleBadge = u.role === 'admin' 
          ? `<span class="badge badge-role-admin">Admin</span>`
          : `<span class="badge badge-role-user">User</span>`;

        const verificationStatus = u.isVerified
          ? `<span class="badge badge-status-completed" style="font-size: 10px; padding: 2px 6px;">Verified</span>`
          : `<span class="badge badge-status-todo" style="font-size: 10px; padding: 2px 6px;">Pending</span>`;

        tr.innerHTML = `
          <td>
            <div style="font-weight: 600;">${escapeHTML(u.name)}</div>
          </td>
          <td>${escapeHTML(u.email)}</td>
          <td>${roleBadge}</td>
          <td>${formattedDate}</td>
          <td>${verificationStatus}</td>
          <td style="text-align: right;">
            <div class="table-actions" style="justify-content: flex-end;">
              <button class="btn btn-secondary btn-sm inspect-user-btn" data-id="${u.id}" data-name="${u.name}" style="padding: 4px 8px; font-size: 11px; width: auto;">
                Inspect Tasks (${u.tasksCount || 0})
              </button>
              <button class="action-btn action-btn-danger delete-user-btn" data-id="${u.id}" title="Delete User" ${u.id === user.id ? 'disabled style="opacity: 0.3; cursor: not-allowed;"' : ''}>
                <i data-lucide="trash-2"></i>
              </button>
            </div>
          </td>
        `;

        // Action attachments
        tr.querySelector('.inspect-user-btn').addEventListener('click', () => {
          inspectUserTasks(u.id, u.name);
        });

        const delBtn = tr.querySelector('.delete-user-btn');
        if (u.id !== user.id) {
          delBtn.addEventListener('click', async () => {
            if (confirm(`CRITICAL ACTION: Are you sure you want to delete user "${u.name}"? All associated tasks will be permanently removed.`)) {
              try {
                await API.adminDeleteUser(u.id);
                loadAdminPortal();
              } catch (err) {
                showAppAlert(err.message || 'Failed to delete user.');
              }
            }
          });
        }

        adminUsersBody.appendChild(tr);
      });
      
      lucide.createIcons();

    } catch (err) {
      showAppAlert(err.message || 'Failed to load user directory.');
    }
  }

  // Admin inspect task list logic
  async function inspectUserTasks(userId, userName) {
    try {
      const inspectUserBody = document.getElementById('inspectUserBody');
      inspectUserBody.innerHTML = `
        <tr>
          <td colspan="5" style="text-align: center; color: var(--text-secondary);">Fetching tasks...</td>
        </tr>
      `;
      
      document.getElementById('inspectUserModalTitle').innerText = `Tasks of ${escapeHTML(userName)}`;
      openModal('inspectUserModal');

      const tasks = await API.adminGetUserTasks(userId);
      inspectUserBody.innerHTML = '';

      if (tasks.length > 0) {
        tasks.forEach(t => {
          const tr = document.createElement('tr');
          const priorityBadgeClass = `badge-priority-${t.priority}`;
          const statusBadgeClass = t.status === 'completed' 
            ? 'badge-status-completed' 
            : t.status === 'in_progress' 
              ? 'badge-status-progress' 
              : 'badge-status-todo';
          const statusLabel = t.status === 'completed' ? 'Completed' : t.status === 'in_progress' ? 'In Progress' : 'To Do';

          const dueDate = t.dueDate ? new Date(t.dueDate).toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric'
          }) : 'No due date';

          const createdDate = t.createdAt ? new Date(t.createdAt).toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric'
          }) : 'N/A';

          tr.innerHTML = `
            <td style="font-weight: 500;">${escapeHTML(t.title)}</td>
            <td><span class="badge ${priorityBadgeClass}">${t.priority}</span></td>
            <td><span class="badge ${statusBadgeClass}">${statusLabel}</span></td>
            <td>${dueDate}</td>
            <td>${createdDate}</td>
          `;
          inspectUserBody.appendChild(tr);
        });
      } else {
        inspectUserBody.innerHTML = `
          <tr>
            <td colspan="5" style="text-align: center; padding: 24px; color: var(--text-secondary);">
              This user hasn't created any tasks yet.
            </td>
          </tr>
        `;
      }
    } catch (err) {
      showAppAlert(err.message || 'Failed to inspect user tasks.');
      closeModal('inspectUserModal');
    }
  }

  // Helper function to escape HTML special characters
  function escapeHTML(str) {
    if (!str) return '';
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  // 10. Start application load
  initHeaderAndNav();
  loadDashboardStats();
});
