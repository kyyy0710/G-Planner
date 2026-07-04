const STORAGE_KEY = "northstar-planner-v1";
const DEFAULT_CATEGORIES = [
  "Academic",
  "Fitness",
  "Finance",
  "Work",
  "Personal",
  "Health",
  "Errands",
  "Creative",
];
const PRIORITY_ORDER = {
  urgent: 0,
  high: 1,
  medium: 2,
  low: 3,
};

const DURATION_SUGGESTION_STEP = 5;
const DURATION_SUGGESTION_MAX = 480;

const initialTasks = [
  {
    id: crypto.randomUUID(),
    title: "Complete calculus practice set",
    category: "Academic",
    priority: "high",
    dueDate: todayPlusDays(1),
    plannedStart: "",
    reminder: "",
    estimatedMinutes: 90,
    notes: "Review integration methods and check mistakes before submission.",
    status: "active",
    recurrence: "none",
    createdAt: nowStamp(),
    completedAt: "",
    reminderNotified: false,
  },
  {
    id: crypto.randomUUID(),
    title: "Prepare slides for team update",
    category: "Work",
    priority: "medium",
    dueDate: todayPlusDays(2),
    plannedStart: "",
    reminder: "",
    estimatedMinutes: 60,
    notes: "Keep the update short and focus on blockers and progress.",
    status: "active",
    recurrence: "none",
    createdAt: nowStamp(),
    completedAt: "",
    reminderNotified: false,
  },
  {
    id: crypto.randomUUID(),
    title: "Morning walk",
    category: "Fitness",
    priority: "low",
    dueDate: todayPlusDays(-1),
    plannedStart: "",
    reminder: "",
    estimatedMinutes: 30,
    notes: "Completed streak builder.",
    status: "completed",
    recurrence: "weekly_timed",
    createdAt: nowStamp(),
    completedAt: nowStamp(),
    reminderNotified: true,
  },
];

const state = {
  tasks: loadTasks(),
  filter: "all",
  search: "",
  editingId: "",
  currentMonth: monthKey(new Date()),
  selectedCalendarTaskId: "",
  selectedCalendarTaskMode: "",
};

const elements = {
  taskForm: document.getElementById("task-form"),
  taskId: document.getElementById("task-id"),
  title: document.getElementById("task-title"),
  category: document.getElementById("task-category"),
  categoryOptions: document.getElementById("category-options"),
  priority: document.getElementById("task-priority"),
  duration: document.getElementById("task-duration"),
  durationOptions: document.getElementById("duration-options"),
  durationDecrease: document.getElementById("duration-decrease"),
  durationIncrease: document.getElementById("duration-increase"),
  dueDate: document.getElementById("task-due-date"),
  plannedStart: document.getElementById("task-planned-start"),
  reminder: document.getElementById("task-reminder"),
  status: document.getElementById("task-status"),
  recurrence: document.getElementById("task-recurrence"),
  notes: document.getElementById("task-notes"),
  cancelEdit: document.getElementById("cancel-edit"),
  formTitle: document.getElementById("form-title"),
  taskList: document.getElementById("task-list"),
  searchInput: document.getElementById("search-input"),
  statusFilter: document.getElementById("status-filter"),
  metricsGrid: document.getElementById("metrics-grid"),
  nextTaskTitle: document.getElementById("next-task-title"),
  nextTaskMessage: document.getElementById("next-task-message"),
  categoryBreakdown: document.getElementById("category-breakdown"),
  insightList: document.getElementById("insight-list"),
  weeklyStats: document.getElementById("weekly-stats"),
  weeklyList: document.getElementById("weekly-list"),
  calendarGrid: document.getElementById("calendar-grid"),
  calendarLabel: document.getElementById("calendar-label"),
  todayDate: document.getElementById("today-date"),
  todayMessage: document.getElementById("today-message"),
  notifyButton: document.getElementById("notify-button"),
  testNotifyButton: document.getElementById("test-notify-button"),
  previousMonth: document.getElementById("previous-month"),
  nextMonth: document.getElementById("next-month"),
  taskCardTemplate: document.getElementById("task-card-template"),
  calendarModal: document.getElementById("calendar-modal"),
  calendarModalBody: document.getElementById("calendar-modal-body"),
  calendarModalClose: document.getElementById("calendar-modal-close"),
  notificationStack: document.getElementById("in-app-notifications"),
};

populateDurationOptions();
populateCategoryOptions();
render();
wireEvents();
checkReminders();
window.setInterval(checkReminders, 30000);

function wireEvents() {
  elements.taskForm.addEventListener("submit", handleSubmit);
  elements.taskForm.addEventListener("reset", resetForm);
  elements.cancelEdit.addEventListener("click", clearEditingState);
  elements.searchInput.addEventListener("input", (event) => {
    state.search = event.target.value.trim().toLowerCase();
    renderTaskList();
  });
  elements.statusFilter.addEventListener("click", (event) => {
    const button = event.target.closest("[data-filter]");
    if (!button) {
      return;
    }

    state.filter = button.dataset.filter;
    renderTaskList();
    renderFilterButtons();
  });
  elements.notifyButton.addEventListener("click", enableNotifications);
  elements.testNotifyButton.addEventListener("click", sendTestNotification);
  elements.durationDecrease.addEventListener("click", () => adjustDuration(-5));
  elements.durationIncrease.addEventListener("click", () => adjustDuration(5));
  elements.previousMonth.addEventListener("click", () => {
    state.currentMonth = shiftMonth(state.currentMonth, -1);
    renderCalendar();
  });
  elements.nextMonth.addEventListener("click", () => {
    state.currentMonth = shiftMonth(state.currentMonth, 1);
    renderCalendar();
  });
  elements.calendarModal.addEventListener("click", (event) => {
    if (event.target.dataset.closeModal === "true") {
      closeCalendarModal();
    }
  });
  elements.calendarModalClose.addEventListener("click", closeCalendarModal);
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !elements.calendarModal.classList.contains("hidden")) {
      closeCalendarModal();
    }
  });
}

function populateDurationOptions() {
  elements.durationOptions.innerHTML = "";
  for (let minutes = DURATION_SUGGESTION_STEP; minutes <= DURATION_SUGGESTION_MAX; minutes += DURATION_SUGGESTION_STEP) {
    const option = document.createElement("option");
    option.value = String(minutes);
    option.label = formatMinutes(minutes);
    elements.durationOptions.appendChild(option);
  }
}

function adjustDuration(amount) {
  const current = Math.max(1, Number(elements.duration.value) || 0);
  elements.duration.value = String(Math.max(1, current + amount));
}

function populateCategoryOptions() {
  const customCategories = state.tasks
    .map((task) => normalizeCategory(task.category))
    .filter(Boolean)
    .filter((value, index, array) => array.indexOf(value) === index)
    .sort((left, right) => left.localeCompare(right));

  const options = [...DEFAULT_CATEGORIES, ...customCategories.filter((item) => !DEFAULT_CATEGORIES.includes(item))];
  elements.categoryOptions.innerHTML = "";

  options.forEach((category) => {
    const option = document.createElement("option");
    option.value = category;
    elements.categoryOptions.appendChild(option);
  });
}

function handleSubmit(event) {
  event.preventDefault();
  const existingTask = getExistingTask(elements.taskId.value);
  const normalizedDuration = Math.max(1, Number(elements.duration.value) || 0);

  const task = normalizeTask({
    id: elements.taskId.value || crypto.randomUUID(),
    title: elements.title.value.trim(),
    category: elements.category.value.trim(),
    priority: elements.priority.value,
    dueDate: elements.dueDate.value,
    plannedStart: elements.plannedStart.value,
    reminder: elements.reminder.value,
    estimatedMinutes: normalizedDuration,
    notes: elements.notes.value.trim(),
    status: elements.status.value,
    recurrence: elements.recurrence.value,
    createdAt: existingTask?.createdAt || nowStamp(),
    completedAt: deriveCompletedAt(elements.status.value, existingTask),
    reminderNotified: existingTask?.reminder === elements.reminder.value ? existingTask.reminderNotified : false,
  });

  if (!task.title || !task.category) {
    return;
  }

  const nextTasks = state.tasks.filter((item) => item.id !== task.id);

  if (shouldCreateRecurringTask(existingTask, task)) {
    nextTasks.unshift(createRecurringTask(task));
  }

  nextTasks.unshift(task);
  state.tasks = nextTasks;
  persistTasks();
  clearEditingState();
  render();
}

function render() {
  populateCategoryOptions();
  renderTodayMessage();
  renderMetrics();
  renderTaskList();
  renderCalendar();
  renderInsights();
  renderSuggestion();
  renderCategoryBreakdown();
  renderWeeklyReview();
  renderFilterButtons();
  refreshOpenCalendarModal();
}

function renderTodayMessage() {
  const today = new Date();
  const activeToday = state.tasks.filter((task) => task.status === "active" && isSameDate(task.dueDate, today));
  const minutesToday = activeToday.reduce((sum, task) => sum + task.estimatedMinutes, 0);

  elements.todayDate.textContent = new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  }).format(today);

  if (!activeToday.length) {
    elements.todayMessage.textContent = "No due tasks today. A good day to plan ahead or celebrate progress.";
    return;
  }

  elements.todayMessage.textContent = `${activeToday.length} task${activeToday.length > 1 ? "s" : ""} due today across ${formatMinutes(minutesToday)} of planned work.`;
}

function renderMetrics() {
  const metrics = buildMetrics();
  elements.metricsGrid.innerHTML = "";

  metrics.forEach((metric) => {
    const card = document.createElement("div");
    card.className = "metric-card";
    card.innerHTML = `<span class="summary-label">${escapeHtml(metric.label)}</span><strong>${escapeHtml(metric.value)}</strong><p class="hero-text">${escapeHtml(metric.support)}</p>`;
    elements.metricsGrid.appendChild(card);
  });
}

function renderTaskList() {
  const tasks = getFilteredTasks();
  elements.taskList.innerHTML = "";

  if (!tasks.length) {
    elements.taskList.innerHTML = '<div class="empty-state">No tasks match this view yet. Try another filter or add a new task.</div>';
    return;
  }

  tasks.forEach((task) => {
    const fragment = elements.taskCardTemplate.content.cloneNode(true);
    const card = fragment.querySelector(".task-card");
    const categoryPill = fragment.querySelector(".category-pill");
    const priorityPill = fragment.querySelector(".priority-pill");
    const statusPill = fragment.querySelector(".status-pill");
    const title = fragment.querySelector(".task-title");
    const notes = fragment.querySelector(".task-notes");
    const stats = fragment.querySelector(".task-stats");
    const editButton = fragment.querySelector(".edit-button");
    const repeatButton = fragment.querySelector(".repeat-button");
    const completeButton = fragment.querySelector(".complete-button");
    const deleteButton = fragment.querySelector(".delete-button");

    categoryPill.textContent = task.category;
    priorityPill.textContent = capitalize(task.priority);
    statusPill.textContent = task.status === "completed" ? "Completed" : taskIsOverdue(task) ? "Overdue" : "Active";
    title.textContent = task.title;
    notes.textContent = task.notes;
    completeButton.textContent = task.status === "completed" ? "Mark active" : "Mark done";

    if (task.recurrence !== "none") {
      repeatButton.classList.remove("hidden");
      repeatButton.textContent = "Remove repeat";
      repeatButton.addEventListener("click", () => removeTaskRecurrence(task.id));
    }

    buildTaskDetails(task).forEach((detail) => {
      const chip = document.createElement("span");
      chip.className = "detail-chip";
      chip.textContent = detail;
      stats.appendChild(chip);
    });

    editButton.addEventListener("click", () => populateForm(task));
    completeButton.addEventListener("click", () => toggleTaskStatus(task.id));
    deleteButton.addEventListener("click", () => deleteTask(task.id));

    if (task.status === "completed") {
      card.style.borderColor = "rgba(121, 183, 216, 0.28)";
    }

    elements.taskList.appendChild(fragment);
  });
}

function renderCalendar() {
  elements.calendarGrid.innerHTML = "";
  const monthDate = parseMonthKey(state.currentMonth);
  elements.calendarLabel.textContent = new Intl.DateTimeFormat("en-US", {
    month: "long",
    year: "numeric",
  }).format(monthDate);

  const year = monthDate.getFullYear();
  const month = monthDate.getMonth();
  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);
  const leadingBlanks = firstDay.getDay();
  const totalCells = Math.ceil((leadingBlanks + lastDay.getDate()) / 7) * 7;

  for (let index = 0; index < totalCells; index += 1) {
    const date = new Date(year, month, index - leadingBlanks + 1);
    const cell = document.createElement("div");
    const sameMonth = date.getMonth() === month;
    const iso = toDateInputValue(date);
    const completedTasks = state.tasks.filter((task) => task.completedAt && isSameDate(task.completedAt, iso));
    const dueTasks = state.tasks.filter((task) => task.status === "active" && task.dueDate === iso);
    const dayItems = [
      ...dueTasks.map((task) => ({ kind: "due", task })),
      ...completedTasks.map((task) => ({ kind: "completed", task })),
    ];

    cell.className = `calendar-day${sameMonth ? "" : " is-outside"}${isSameDate(iso, new Date()) ? " is-today" : ""}`;
    cell.innerHTML = `<span class="calendar-date">${date.getDate()}</span>`;

    const summary = document.createElement("p");
    summary.className = "calendar-summary";
    summary.textContent = `${completedTasks.length} done • ${dueTasks.length} due`;
    cell.appendChild(summary);

    const taskList = document.createElement("div");
    taskList.className = "calendar-task-list";

    dayItems.slice(0, 2).forEach((item) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = `calendar-task-button ${item.kind === "due" ? "is-due" : "is-completed"}`;
      if (state.selectedCalendarTaskId === item.task.id && state.selectedCalendarTaskMode === item.kind) {
        button.style.border = "1px solid rgba(56, 118, 216, 0.24)";
      }
      button.textContent = item.task.title;
      button.title = item.task.title;
      button.addEventListener("click", () => openCalendarTask(item.task.id, item.kind));
      taskList.appendChild(button);
    });

    if (dayItems.length > 2) {
      const more = document.createElement("div");
      more.className = "calendar-more";
      more.textContent = `+${dayItems.length - 2} more`;
      taskList.appendChild(more);
    }

    cell.appendChild(taskList);
    elements.calendarGrid.appendChild(cell);
  }
}

function renderInsights() {
  elements.insightList.innerHTML = "";
  const activeTasks = state.tasks.filter((task) => task.status === "active");
  const completedTasks = state.tasks.filter((task) => task.status === "completed");
  const quickWins = activeTasks.filter((task) => task.estimatedMinutes <= 30);
  const deepWork = activeTasks.filter((task) => task.estimatedMinutes >= 90);
  const recurringTasks = activeTasks.filter((task) => task.recurrence !== "none");
  const noDeadline = activeTasks.filter((task) => !task.dueDate);
  const completedMinutes = completedTasks.reduce((sum, task) => sum + task.estimatedMinutes, 0);

  const insights = [
    {
      label: "Quick wins",
      value: `${quickWins.length} task${quickWins.length === 1 ? "" : "s"}`,
      support: `${formatMinutes(quickWins.reduce((sum, task) => sum + task.estimatedMinutes, 0))} ready for short bursts of focus.`,
    },
    {
      label: "Deep work",
      value: `${deepWork.length} task${deepWork.length === 1 ? "" : "s"}`,
      support: `${formatMinutes(deepWork.reduce((sum, task) => sum + task.estimatedMinutes, 0))} worth protecting as bigger blocks.`,
    },
    {
      label: "Recurring",
      value: `${recurringTasks.length} task${recurringTasks.length === 1 ? "" : "s"}`,
      support: recurringTasks.length ? "These will generate the next week’s copy when completed." : "No repeating routines set yet.",
    },
    {
      label: "Finished time",
      value: formatMinutes(completedMinutes),
      support: noDeadline.length ? `${noDeadline.length} active task${noDeadline.length === 1 ? "" : "s"} still have no deadline.` : "Everything active has a deadline right now.",
    },
  ];

  insights.forEach((insight) => {
    const card = document.createElement("div");
    card.className = "insight-card";
    card.innerHTML = `
      <h3>${escapeHtml(insight.label)}</h3>
      <div class="insight-value">${escapeHtml(insight.value)}</div>
      <p class="insight-support">${escapeHtml(insight.support)}</p>
    `;
    elements.insightList.appendChild(card);
  });
}

function renderSuggestion() {
  const next = suggestNextTask();
  if (!next) {
    elements.nextTaskTitle.textContent = "No active tasks yet";
    elements.nextTaskMessage.textContent = "Add your first task and I will help you choose what to tackle next.";
    return;
  }

  elements.nextTaskTitle.textContent = next.title;
  elements.nextTaskMessage.textContent = `${next.category} • ${capitalize(next.priority)} priority • ${formatMinutes(next.estimatedMinutes)} • ${suggestionReason(next)}`;
}

function renderCategoryBreakdown() {
  elements.categoryBreakdown.innerHTML = "";
  const activeTasks = state.tasks.filter((task) => task.status === "active");
  const grouped = groupByCategory(activeTasks);
  const entries = Object.entries(grouped).sort((left, right) => right[1].minutes - left[1].minutes);
  const maxMinutes = Math.max(...entries.map(([, item]) => item.minutes), 1);

  if (!entries.length) {
    elements.categoryBreakdown.innerHTML = '<div class="empty-state">No category workload yet.</div>';
    return;
  }

  entries.forEach(([category, info]) => {
    const row = document.createElement("div");
    row.className = "category-row";
    row.innerHTML = `
      <div class="category-row-header">
        <strong>${escapeHtml(category)}</strong>
        <span>${info.count} task${info.count === 1 ? "" : "s"} • ${formatMinutes(info.minutes)}</span>
      </div>
      <div class="bar-track">
        <div class="bar-fill" style="width: ${Math.max((info.minutes / maxMinutes) * 100, info.minutes ? 8 : 0)}%"></div>
      </div>
    `;
    elements.categoryBreakdown.appendChild(row);
  });
}

function renderWeeklyReview() {
  elements.weeklyStats.innerHTML = "";
  elements.weeklyList.innerHTML = "";

  const weekStart = getStartOfWeek(new Date());
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekEnd.getDate() + 6);
  const completedThisWeek = state.tasks.filter((task) => task.completedAt && isWithinDateRange(task.completedAt, weekStart, weekEnd));
  const dueThisWeek = state.tasks.filter((task) => task.status === "active" && task.dueDate && isWithinDateRange(task.dueDate, weekStart, weekEnd));
  const recurringTasks = state.tasks.filter((task) => task.status === "active" && task.recurrence !== "none");

  const stats = [
    {
      label: "Completed this week",
      value: String(completedThisWeek.length),
      support: `${formatWeekRange(weekStart, weekEnd)}`,
    },
    {
      label: "Time finished",
      value: formatMinutes(completedThisWeek.reduce((sum, task) => sum + task.estimatedMinutes, 0)),
      support: "Estimated duration completed this week.",
    },
    {
      label: "Due this week",
      value: String(dueThisWeek.length),
      support: dueThisWeek.length ? "Still coming up before the week ends." : "No remaining due dates this week.",
    },
    {
      label: "Repeating routines",
      value: String(recurringTasks.length),
      support: recurringTasks.length ? "Recurring tasks currently active." : "Add a repeat rule when you want routines to continue.",
    },
  ];

  stats.forEach((metric) => {
    const card = document.createElement("div");
    card.className = "metric-card";
    card.innerHTML = `<span class="summary-label">${escapeHtml(metric.label)}</span><strong>${escapeHtml(metric.value)}</strong><p class="hero-text">${escapeHtml(metric.support)}</p>`;
    elements.weeklyStats.appendChild(card);
  });

  if (!completedThisWeek.length) {
    elements.weeklyList.innerHTML = '<div class="empty-state">No completed tasks this week yet. As you finish tasks, they will appear here day by day.</div>';
    return;
  }

  const grouped = groupTasksByCompletionDay(completedThisWeek);
  grouped.forEach((group) => {
    const dayCard = document.createElement("div");
    dayCard.className = "weekly-day-card";
    dayCard.innerHTML = `
      <div class="weekly-day-top">
        <div>
          <h3>${escapeHtml(group.label)}</h3>
          <p class="weekly-note">${group.tasks.length} completed • ${formatMinutes(group.tasks.reduce((sum, task) => sum + task.estimatedMinutes, 0))}</p>
        </div>
      </div>
    `;

    const list = document.createElement("div");
    list.className = "weekly-task-list";
    group.tasks.forEach((task) => {
      const item = document.createElement("div");
      item.className = "weekly-task-item";
      item.innerHTML = `
        <strong>${escapeHtml(task.title)}</strong>
        <div class="weekly-task-meta">
          <span class="detail-chip">${escapeHtml(task.category)}</span>
          <span class="detail-chip">${escapeHtml(formatMinutes(task.estimatedMinutes))}</span>
          <span class="detail-chip">${escapeHtml(formatDateTime(task.completedAt))}</span>
        </div>
      `;
      list.appendChild(item);
    });

    dayCard.appendChild(list);
    elements.weeklyList.appendChild(dayCard);
  });
}

function renderFilterButtons() {
  elements.statusFilter.querySelectorAll("[data-filter]").forEach((button) => {
    button.classList.toggle("is-active", button.dataset.filter === state.filter);
  });
}

function buildMetrics() {
  const activeTasks = state.tasks.filter((task) => task.status === "active");
  const completedTasks = state.tasks.filter((task) => task.status === "completed");
  const today = new Date();
  const todayHours = activeTasks
    .filter((task) => isSameDate(task.dueDate, today) || isSameDate(task.plannedStart, today))
    .reduce((sum, task) => sum + task.estimatedMinutes, 0);
  const overdueCount = activeTasks.filter(taskIsOverdue).length;
  const streak = computeCompletionStreak(completedTasks);

  return [
    {
      label: "Active tasks",
      value: String(activeTasks.length),
      support: overdueCount ? `${overdueCount} overdue and ready for attention.` : "Nothing overdue right now.",
    },
    {
      label: "Planned today",
      value: formatMinutes(todayHours),
      support: todayHours > 480 ? "A heavy day. Consider splitting or rescheduling a task." : "A realistic view of today's workload.",
    },
    {
      label: "Completed",
      value: String(completedTasks.length),
      support: "Your achievement calendar grows as you finish goals.",
    },
    {
      label: "Current streak",
      value: `${streak} day${streak === 1 ? "" : "s"}`,
      support: streak ? "Keep the momentum moving." : "Complete one task to start a new streak.",
    },
  ];
}

function buildTaskDetails(task) {
  const details = [formatMinutes(task.estimatedMinutes)];

  if (task.dueDate) {
    details.push(`Due ${formatDate(task.dueDate)}`);
  }
  if (task.plannedStart) {
    details.push(`Starts ${formatDateTime(task.plannedStart)}`);
  }
  if (task.reminder) {
    details.push(`Reminder ${formatDateTime(task.reminder)}`);
  }
  if (task.recurrence !== "none") {
    details.push(recurrenceLabel(task.recurrence));
  }
  if (task.completedAt) {
    details.push(`Finished ${formatDateTime(task.completedAt)}`);
  }

  return details;
}

function getFilteredTasks() {
  return [...state.tasks]
    .filter((task) => {
      if (state.filter === "active") {
        return task.status === "active";
      }
      if (state.filter === "completed") {
        return task.status === "completed";
      }
      return true;
    })
    .filter((task) => {
      if (!state.search) {
        return true;
      }

      const haystack = [task.title, task.category, task.notes, task.priority, recurrenceLabel(task.recurrence)].join(" ").toLowerCase();
      return haystack.includes(state.search);
    })
    .sort(sortTasks);
}

function populateForm(task) {
  state.editingId = task.id;
  elements.formTitle.textContent = "Edit task";
  elements.cancelEdit.classList.remove("hidden");
  elements.taskId.value = task.id;
  elements.title.value = task.title;
  elements.category.value = task.category;
  elements.priority.value = task.priority;
  elements.duration.value = String(task.estimatedMinutes);
  elements.dueDate.value = task.dueDate;
  elements.plannedStart.value = task.plannedStart;
  elements.reminder.value = task.reminder;
  elements.status.value = task.status;
  elements.recurrence.value = task.recurrence;
  elements.notes.value = task.notes;
  elements.title.focus();
}

function clearEditingState() {
  state.editingId = "";
  elements.formTitle.textContent = "Add a new task";
  elements.cancelEdit.classList.add("hidden");
  elements.taskId.value = "";
  elements.taskForm.reset();
  applyDefaultFormValues();
}

function resetForm() {
  window.setTimeout(() => {
    state.editingId = "";
    elements.formTitle.textContent = "Add a new task";
    elements.cancelEdit.classList.add("hidden");
    elements.taskId.value = "";
    applyDefaultFormValues();
  }, 0);
}

function toggleTaskStatus(taskId) {
  const updatedTasks = [];

  state.tasks.forEach((task) => {
    if (task.id !== taskId) {
      updatedTasks.push(task);
      return;
    }

    const nextStatus = task.status === "completed" ? "active" : "completed";
    const updatedTask = {
      ...task,
      status: nextStatus,
      completedAt: nextStatus === "completed" ? nowStamp() : "",
    };

    if (task.status === "active" && nextStatus === "completed" && task.recurrence !== "none") {
      updatedTasks.unshift(createRecurringTask(updatedTask));
    }

    updatedTasks.push(updatedTask);
  });

  state.tasks = updatedTasks;
  persistTasks();
  render();
}

function deleteTask(taskId) {
  state.tasks = state.tasks.filter((task) => task.id !== taskId);
  if (state.editingId === taskId) {
    clearEditingState();
  }
  if (state.selectedCalendarTaskId === taskId) {
    closeCalendarModal(false);
  }
  persistTasks();
  render();
}

function removeTaskRecurrence(taskId) {
  state.tasks = state.tasks.map((task) => (
    task.id === taskId ? { ...task, recurrence: "none" } : task
  ));
  persistTasks();
  render();
}

function openCalendarTask(taskId, mode) {
  state.selectedCalendarTaskId = taskId;
  state.selectedCalendarTaskMode = mode;
  renderCalendar();
  renderCalendarModal();
  elements.calendarModal.classList.remove("hidden");
  elements.calendarModal.setAttribute("aria-hidden", "false");
}

function closeCalendarModal(shouldRerender = true) {
  elements.calendarModal.classList.add("hidden");
  elements.calendarModal.setAttribute("aria-hidden", "true");
  state.selectedCalendarTaskId = "";
  state.selectedCalendarTaskMode = "";
  if (shouldRerender) {
    renderCalendar();
  }
}

function refreshOpenCalendarModal() {
  if (elements.calendarModal.classList.contains("hidden")) {
    return;
  }

  const task = getExistingTask(state.selectedCalendarTaskId);
  if (!task) {
    closeCalendarModal(false);
    return;
  }

  renderCalendarModal();
}

function renderCalendarModal() {
  const task = getExistingTask(state.selectedCalendarTaskId);
  if (!task) {
    elements.calendarModalBody.innerHTML = "";
    return;
  }

  const mode = state.selectedCalendarTaskMode || (task.status === "completed" ? "completed" : "due");
  const detailItems = [
    task.category,
    `${capitalize(task.priority)} priority`,
    formatMinutes(task.estimatedMinutes),
  ];

  if (task.recurrence !== "none") {
    detailItems.push(recurrenceLabel(task.recurrence));
  }
  if (task.dueDate) {
    detailItems.push(`Due ${formatDate(task.dueDate)}`);
  }
  if (task.plannedStart) {
    detailItems.push(`Starts ${formatDateTime(task.plannedStart)}`);
  }
  if (task.reminder) {
    detailItems.push(`Reminder ${formatDateTime(task.reminder)}`);
  }
  if (task.completedAt) {
    detailItems.push(`Finished ${formatDateTime(task.completedAt)}`);
  }

  elements.calendarModalBody.innerHTML = `
    <div class="task-meta-row">
      <span class="status-pill">${escapeHtml(mode === "completed" ? "Completed task" : "Due task")}</span>
    </div>
    <h3>${escapeHtml(task.title)}</h3>
    <div class="modal-meta">
      ${detailItems.map((item) => `<span class="detail-chip">${escapeHtml(item)}</span>`).join("")}
    </div>
    <p class="modal-copy">${escapeHtml(task.notes || "No extra notes saved for this task yet.")}</p>
  `;
}

function persistTasks() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state.tasks));
}

function loadTasks() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return cloneTasks(initialTasks).map(normalizeTask);
    }

    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(normalizeTask) : cloneTasks(initialTasks).map(normalizeTask);
  } catch (error) {
    return cloneTasks(initialTasks).map(normalizeTask);
  }
}

function getExistingTask(taskId) {
  return state.tasks.find((task) => task.id === taskId);
}

function normalizeTask(task) {
  return {
    id: task.id || crypto.randomUUID(),
    title: task.title || "",
    category: normalizeCategory(task.category) || "General",
    priority: task.priority || "medium",
    dueDate: task.dueDate || "",
    plannedStart: task.plannedStart || "",
    reminder: task.reminder || "",
    estimatedMinutes: Math.max(1, Number(task.estimatedMinutes) || 60),
    notes: task.notes || "",
    status: task.status === "completed" ? "completed" : "active",
    recurrence: normalizeRecurrence(task.recurrence),
    createdAt: task.createdAt || nowStamp(),
    completedAt: task.completedAt || "",
    reminderNotified: Boolean(task.reminderNotified),
  };
}

function normalizeRecurrence(value) {
  if (value === "weekly" || value === "weekly_timed") {
    return value;
  }
  return "none";
}

function deriveCompletedAt(status, existingTask) {
  if (status !== "completed") {
    return "";
  }

  return existingTask?.completedAt || nowStamp();
}

function shouldCreateRecurringTask(existingTask, nextTask) {
  return Boolean(
    existingTask &&
    existingTask.status === "active" &&
    nextTask.status === "completed" &&
    nextTask.recurrence !== "none",
  );
}

function createRecurringTask(task) {
  const shiftedDueDate = task.dueDate ? shiftDateOnly(task.dueDate, 7) : "";
  const shiftedPlannedStart = task.plannedStart ? shiftDateTimeLocal(task.plannedStart, 7) : "";
  const shiftedReminder = task.reminder ? shiftDateTimeLocal(task.reminder, 7) : "";

  return normalizeTask({
    id: crypto.randomUUID(),
    title: task.title,
    category: task.category,
    priority: task.priority,
    dueDate: shiftedDueDate || (task.plannedStart ? toDateInputValue(shiftedPlannedStart) : ""),
    plannedStart: task.recurrence === "weekly_timed" ? shiftedPlannedStart : "",
    reminder: task.recurrence === "weekly_timed" ? shiftedReminder : "",
    estimatedMinutes: task.estimatedMinutes,
    notes: task.notes,
    status: "active",
    recurrence: task.recurrence,
    createdAt: nowStamp(),
    completedAt: "",
    reminderNotified: false,
  });
}

function applyDefaultFormValues() {
  elements.category.value = "";
  elements.priority.value = "medium";
  elements.duration.value = "60";
  elements.status.value = "active";
  elements.recurrence.value = "none";
}

function cloneTasks(tasks) {
  return tasks.map((task) => ({ ...task }));
}

function groupByCategory(tasks) {
  return tasks.reduce((groups, task) => {
    const key = task.category || "General";
    if (!groups[key]) {
      groups[key] = { count: 0, minutes: 0 };
    }
    groups[key].count += 1;
    groups[key].minutes += task.estimatedMinutes;
    return groups;
  }, {});
}

function groupTasksByCompletionDay(tasks) {
  const grouped = tasks.reduce((map, task) => {
    const key = toDateInputValue(task.completedAt);
    if (!map.has(key)) {
      map.set(key, []);
    }
    map.get(key).push(task);
    return map;
  }, new Map());

  return [...grouped.entries()]
    .sort((left, right) => right[0].localeCompare(left[0]))
    .map(([key, groupTasks]) => ({
      key,
      label: new Intl.DateTimeFormat("en-US", {
        weekday: "long",
        month: "short",
        day: "numeric",
      }).format(parseDateValue(key)),
      tasks: groupTasks.sort((left, right) => right.completedAt.localeCompare(left.completedAt)),
    }));
}

function suggestNextTask() {
  const activeTasks = state.tasks.filter((task) => task.status === "active");
  if (!activeTasks.length) {
    return null;
  }

  return [...activeTasks].sort((left, right) => {
    const overdueGap = Number(taskIsOverdue(right)) - Number(taskIsOverdue(left));
    if (overdueGap !== 0) {
      return overdueGap;
    }

    const priorityGap = PRIORITY_ORDER[left.priority] - PRIORITY_ORDER[right.priority];
    if (priorityGap !== 0) {
      return priorityGap;
    }

    return left.estimatedMinutes - right.estimatedMinutes;
  })[0];
}

function suggestionReason(task) {
  if (taskIsOverdue(task)) {
    return "already overdue, so clearing it first will reduce pressure.";
  }
  if (task.priority === "urgent" || task.priority === "high") {
    return "high priority and worth protecting time for.";
  }
  return "a manageable next step to keep your momentum steady.";
}

function recurrenceLabel(recurrence) {
  if (recurrence === "weekly") {
    return "Repeats next week";
  }
  if (recurrence === "weekly_timed") {
    return "Repeats next week at the same timing";
  }
  return "Does not repeat";
}

function computeCompletionStreak(completedTasks) {
  const completedDates = new Set(
    completedTasks
      .map((task) => toDateInputValue(task.completedAt))
      .filter(Boolean),
  );
  let streak = 0;
  const cursor = new Date();

  while (true) {
    const key = toDateInputValue(cursor);
    if (!completedDates.has(key)) {
      break;
    }
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  return streak;
}

function taskIsOverdue(task) {
  if (task.status === "completed" || !task.dueDate) {
    return false;
  }
  return task.dueDate < toDateInputValue(new Date());
}

function sortTasks(left, right) {
  if (left.status !== right.status) {
    return left.status === "active" ? -1 : 1;
  }

  if (left.status === "active" && taskIsOverdue(left) !== taskIsOverdue(right)) {
    return taskIsOverdue(left) ? -1 : 1;
  }

  const priorityGap = PRIORITY_ORDER[left.priority] - PRIORITY_ORDER[right.priority];
  if (priorityGap !== 0) {
    return priorityGap;
  }

  const leftDue = left.dueDate || "9999-12-31";
  const rightDue = right.dueDate || "9999-12-31";
  if (leftDue !== rightDue) {
    return leftDue.localeCompare(rightDue);
  }

  return right.createdAt.localeCompare(left.createdAt);
}

function checkReminders() {
  const now = new Date();
  let changed = false;

  state.tasks = state.tasks.map((task) => {
    if (
      task.status === "active" &&
      task.reminder &&
      !task.reminderNotified &&
      new Date(task.reminder) <= now
    ) {
      showInAppNotification({
        title: `Reminder: ${task.title}`,
        body: `${task.category} • ${formatMinutes(task.estimatedMinutes)}`,
      });
      dispatchSystemNotification({
        title: `Reminder: ${task.title}`,
        body: `${task.category} • ${formatMinutes(task.estimatedMinutes)}`,
        tag: `reminder-${task.id}`,
      });
      changed = true;
      return {
        ...task,
        reminderNotified: true,
      };
    }

    return task;
  });

  if (changed) {
    persistTasks();
    renderTaskList();
  }
}

async function enableNotifications() {
  if (!("Notification" in window)) {
    elements.notifyButton.textContent = "Browser notifications are not supported here";
    elements.notifyButton.disabled = true;
    showInAppNotification({
      title: "Notifications not supported",
      body: "This browser does not support system notifications.",
    });
    return;
  }

  const permission = await Notification.requestPermission();
  if (permission === "granted") {
    elements.notifyButton.textContent = "Phone notifications enabled";
    showInAppNotification({
      title: "Notifications enabled",
      body: "Northstar can now show system notifications on supported devices.",
    });
    checkReminders();
    return;
  }

  elements.notifyButton.textContent = "Permission not granted";
  showInAppNotification({
    title: "Notifications blocked",
    body: "You will still see reminders inside the app, but phone notifications are turned off.",
  });
}

async function sendTestNotification() {
  showInAppNotification({
    title: "Northstar test",
    body: "This is how reminders appear inside the app.",
  });

  const sent = await dispatchSystemNotification({
    title: "Northstar test",
    body: "If you allowed permission, this should also appear as a system notification.",
    tag: "northstar-test",
  });

  if (!sent) {
    showInAppNotification({
      title: "System notification not sent",
      body: "Allow notification permission and open the app from a hosted HTTPS link to test phone notifications fully.",
    });
  }
}

function formatMinutes(minutes) {
  if (!minutes) {
    return "0 min";
  }

  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  if (!hours) {
    return `${remainingMinutes} min`;
  }
  if (!remainingMinutes) {
    return `${hours} hr`;
  }
  return `${hours} hr ${remainingMinutes} min`;
}

function formatDate(dateString) {
  if (!dateString) {
    return "";
  }
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
  }).format(parseDateValue(dateString));
}

function formatDateTime(dateString) {
  if (!dateString) {
    return "";
  }
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(parseDateValue(dateString));
}

function formatWeekRange(start, end) {
  return `${formatDate(toDateInputValue(start))} - ${formatDate(toDateInputValue(end))}`;
}

function normalizeCategory(label) {
  if (!label) {
    return "";
  }
  return label
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0].toUpperCase() + part.slice(1).toLowerCase())
    .join(" ");
}

function capitalize(value) {
  return value ? value[0].toUpperCase() + value.slice(1) : "";
}

function monthKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function parseMonthKey(key) {
  const [year, month] = key.split("-").map(Number);
  return new Date(year, month - 1, 1);
}

function shiftMonth(key, amount) {
  const date = parseMonthKey(key);
  date.setMonth(date.getMonth() + amount);
  return monthKey(date);
}

function todayPlusDays(offset) {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  return toDateInputValue(date);
}

function shiftDateOnly(dateString, amount) {
  if (!dateString) {
    return "";
  }
  const date = parseDateValue(dateString);
  date.setDate(date.getDate() + amount);
  return toDateInputValue(date);
}

function shiftDateTimeLocal(dateString, amount) {
  if (!dateString) {
    return "";
  }
  const date = parseDateValue(dateString);
  date.setDate(date.getDate() + amount);
  return toDateTimeLocalValue(date);
}

function toDateInputValue(date) {
  if (!date) {
    return "";
  }
  if (typeof date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return date;
  }
  const local = new Date(date);
  if (Number.isNaN(local.getTime())) {
    return "";
  }
  local.setMinutes(local.getMinutes() - local.getTimezoneOffset());
  return local.toISOString().slice(0, 10);
}

function toDateTimeLocalValue(date) {
  const local = new Date(date);
  local.setMinutes(local.getMinutes() - local.getTimezoneOffset());
  return local.toISOString().slice(0, 16);
}

function isSameDate(dateLike, comparison) {
  if (!dateLike) {
    return false;
  }

  const left = toDateInputValue(dateLike);
  const right = comparison instanceof Date ? toDateInputValue(comparison) : comparison;
  return left === right;
}

function getStartOfWeek(date) {
  const start = new Date(date);
  const day = start.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  start.setDate(start.getDate() + diff);
  start.setHours(0, 0, 0, 0);
  return start;
}

function isWithinDateRange(dateLike, start, end) {
  const value = parseDateValue(typeof dateLike === "string" && dateLike.length > 10 ? dateLike : toDateInputValue(dateLike));
  const startDay = new Date(start);
  const endDay = new Date(end);
  endDay.setHours(23, 59, 59, 999);
  return value >= startDay && value <= endDay;
}

function nowStamp() {
  return new Date().toISOString();
}

function showInAppNotification({ title, body }) {
  const toast = document.createElement("div");
  toast.className = "notification-toast";
  toast.innerHTML = `
    <div class="notification-toast-top">
      <strong>${escapeHtml(title)}</strong>
      <button class="toast-close" type="button" aria-label="Dismiss notification">x</button>
    </div>
    <p>${escapeHtml(body)}</p>
  `;

  const dismiss = () => {
    toast.remove();
  };

  toast.querySelector(".toast-close").addEventListener("click", dismiss);
  elements.notificationStack.prepend(toast);
  window.setTimeout(dismiss, 8000);
}

async function dispatchSystemNotification({ title, body, tag }) {
  if (!("Notification" in window) || Notification.permission !== "granted") {
    return false;
  }

  try {
    if ("serviceWorker" in navigator) {
      const registration = await navigator.serviceWorker.ready;
      await registration.showNotification(title, {
        body,
        icon: "./icon.svg",
        badge: "./icon.svg",
        tag,
        data: {
          url: "./index.html",
        },
      });
      return true;
    }
  } catch (error) {
    // Fall back to the window API below.
  }

  try {
    new Notification(title, {
      body,
      icon: "./icon.svg",
      tag,
    });
    return true;
  } catch (error) {
    return false;
  }
}

function parseDateValue(value) {
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [year, month, day] = value.split("-").map(Number);
    return new Date(year, month - 1, day);
  }
  return new Date(value);
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}
