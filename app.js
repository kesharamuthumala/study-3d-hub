const STORAGE_KEY = 'study3dHub.sessions.v1';
const SETTINGS_KEY = 'study3dHub.settings.v1';

// Top calendar & modal elements
const topCalBtn = document.getElementById('top-calendar-btn');
const topCalLabel = document.getElementById('top-calendar-label');
const calModal = document.getElementById('calendar-modal');
const calPrevBtn = document.getElementById('cal-prev-month');
const calNextBtn = document.getElementById('cal-next-month');
const calTodayBtn = document.getElementById('cal-jump-today');
const calCloseBtn = document.getElementById('cal-close-btn');
const calMonthTitle = document.getElementById('cal-month-title');
const calGrid = document.getElementById('cal-grid');
const calSelectedDisplay = document.getElementById('cal-selected-display');
const calAddForDateBtn = document.getElementById('cal-add-for-date-btn');

// Left rail & drawer elements
const leftRail = document.getElementById('left-rail');
const leftDrawer = document.getElementById('left-drawer');
const railButtons = document.querySelectorAll('.rail-btn[data-panel]');
const closeDrawerBtn = document.getElementById('close-drawer-btn');
const drawerViews = {
  add: document.getElementById('panel-add'),
  summary: document.getElementById('panel-summary'),
  tools: document.getElementById('panel-tools'),
  about: document.getElementById('panel-about'),
};

// Add session elements
const drawerSelectedDateEl = document.getElementById('drawer-selected-date');
const form = document.getElementById('session-form');
const titleInput = document.getElementById('session-title');
const minutesInput = document.getElementById('session-minutes');
const presetChips = document.querySelectorAll('.preset-chip');
const sessionListEl = document.getElementById('session-list');
const sessionCountEl = document.getElementById('session-count');

// Summary, goal & streak elements
const streakValueEl = document.getElementById('streak-value');
const dailyGoalTextEl = document.getElementById('daily-goal-text');
const dailyGoalBarEl = document.getElementById('daily-goal-bar');
const rangeTabs = document.querySelectorAll('.range-tab');
const mostStudiedSubjectEl = document.getElementById('most-studied-subject');
const mostStudiedMetaEl = document.getElementById('most-studied-meta');
const rangeTotalTimeEl = document.getElementById('range-total-time');
const summarySubjectListEl = document.getElementById('summary-subject-list');

// Tools elements
const wallpaperSelect = document.getElementById('wallpaper-select');
const moodButtons = document.querySelectorAll('.mood-btn');
const dailyGoalInput = document.getElementById('daily-goal-input');
const saveGoalBtn = document.getElementById('save-goal-btn');
const loadSampleBtn = document.getElementById('load-sample-btn');
const exportJsonBtn = document.getElementById('export-json-btn');
const importJsonInput = document.getElementById('import-json-input');
const resetAllBtn = document.getElementById('reset-all-btn');

// Edit modal elements
const editModal = document.getElementById('edit-modal');
const editForm = document.getElementById('edit-session-form');
const editTitleInput = document.getElementById('edit-title-input');
const editMinutesInput = document.getElementById('edit-minutes-input');
const editDateInput = document.getElementById('edit-date-input');
const editCancelBtn = document.getElementById('edit-cancel-btn');

// Focus & toast elements
const focusBarEl = document.getElementById('focus-bar');
const focusBarLabelEl = document.getElementById('focus-bar-label');
const btnPause = document.getElementById('btn-pause');
const btnUnlock = document.getElementById('btn-unlock');
const btnStop = document.getElementById('btn-stop');
const doneToastEl = document.getElementById('done-toast');

let toastTimeout = null;

function showDoneToast(message) {
  if (!doneToastEl) return;
  doneToastEl.textContent = message;
  doneToastEl.classList.remove('hidden');
  if (toastTimeout) clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => {
    doneToastEl.classList.add('hidden');
  }, 4000);
}

function toISO(dateObj) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function parseISO(isoStr) {
  const [y, m, d] = isoStr.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

function formatFriendlyDate(isoStr) {
  return parseISO(isoStr).toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function loadSessions() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveSessions(sessions) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions));
}

function loadSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    return raw ? JSON.parse(raw) : { dailyGoalMinutes: 120, mood: 'night', wallpaper: 'none' };
  } catch {
    return { dailyGoalMinutes: 120, mood: 'night', wallpaper: 'none' };
  }
}

function saveSettings(settings) {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

const todayISO = toISO(new Date());
let allSessions = loadSessions();
let appSettings = loadSettings();
let selectedDateISO = todayISO;
let calViewDate = new Date(parseISO(todayISO).getFullYear(), parseISO(todayISO).getMonth(), 1);
let activeSummaryRange = 'day';
let currentDrawerPanel = 'add';
let drawerOpen = true;
let editingSessionId = null;

let timerInterval = null;
let activeSessionId = null;
let remainingSeconds = 0;
let isPaused = false;

dailyGoalInput.value = String(appSettings.dailyGoalMinutes || 120);

function applyMood(moodName, retries = 20) {
  appSettings.mood = moodName;
  saveSettings(appSettings);
  moodButtons.forEach((b) => b.classList.toggle('active', b.dataset.mood === moodName));

  if (typeof window.setSceneMood === 'function') {
    window.setSceneMood(moodName);
  } else if (retries > 0) {
    setTimeout(() => applyMood(moodName, retries - 1), 100);
  }
}

function applyWallpaper(wallpaperName, retries = 20) {
  appSettings.wallpaper = wallpaperName || 'none';
  saveSettings(appSettings);
  if (wallpaperSelect) {
    wallpaperSelect.value = appSettings.wallpaper;
  }

  if (typeof window.setAnimatedWallpaper === 'function') {
    window.setAnimatedWallpaper(appSettings.wallpaper);
  } else if (retries > 0) {
    setTimeout(() => applyWallpaper(appSettings.wallpaper, retries - 1), 100);
  }
}

function playGoalDoneChime() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    const ctx = new AudioCtx();
    const notes = [523.25, 659.25, 783.99];

    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;

      const startTime = ctx.currentTime + idx * 0.16;
      gain.gain.setValueAtTime(0.001, startTime);
      gain.gain.exponentialRampToValueAtTime(0.18, startTime + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.45);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(startTime);
      osc.stop(startTime + 0.48);
    });
  } catch {
    // Ignore if audio is blocked
  }
}

function getSessionsForSelectedDate() {
  return allSessions.filter((s) => s.date === selectedDateISO);
}

function syncSceneWithSelectedDate(retries = 20) {
  const daySessions = getSessionsForSelectedDate();
  if (typeof window.renderSessionIslands === 'function') {
    window.renderSessionIslands(daySessions);
    if (activeSessionId) {
      if (typeof window.focusSessionIsland === 'function') {
        window.focusSessionIsland(activeSessionId);
      }
      if (typeof window.updateIslandTimer === 'function') {
        window.updateIslandTimer(activeSessionId, remainingSeconds, true);
      }
    }
  } else if (retries > 0) {
    setTimeout(() => syncSceneWithSelectedDate(retries - 1), 100);
  }
}

function setDrawerPanel(panelName, open = true) {
  currentDrawerPanel = panelName;
  drawerOpen = open;

  railButtons.forEach((btn) => {
    btn.classList.toggle('active', drawerOpen && btn.dataset.panel === panelName);
  });

  Object.entries(drawerViews).forEach(([key, el]) => {
    el.classList.toggle('hidden', key !== panelName);
  });

  leftDrawer.classList.toggle('hidden', !drawerOpen);

  if (panelName === 'summary') {
    renderSummary();
  }
}

function computeStreakDays(completedSessions) {
  const daysWithStudy = new Set(completedSessions.map((s) => s.date));
  let streak = 0;
  const cursor = parseISO(todayISO);

  if (!daysWithStudy.has(toISO(cursor))) {
    cursor.setDate(cursor.getDate() - 1);
  }

  while (daysWithStudy.has(toISO(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

function isInRange(sessionDateISO, range) {
  const sDate = parseISO(sessionDateISO);
  const ref = parseISO(selectedDateISO);

  if (range === 'day') {
    return sessionDateISO === selectedDateISO;
  }
  if (range === 'month') {
    return (
      sDate.getFullYear() === ref.getFullYear() &&
      sDate.getMonth() === ref.getMonth()
    );
  }
  const dayOfWeek = (ref.getDay() + 6) % 7;
  const weekStart = new Date(ref);
  weekStart.setDate(ref.getDate() - dayOfWeek);
  weekStart.setHours(0, 0, 0, 0);

  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekStart.getDate() + 6);
  weekEnd.setHours(23, 59, 59, 999);

  return sDate >= weekStart && sDate <= weekEnd;
}

function renderSummary() {
  const completedAll = allSessions.filter((s) => s.completed);
  const goalMins = Math.max(15, Number(appSettings.dailyGoalMinutes) || 120);

  const studiedSelectedDay = completedAll
    .filter((s) => s.date === selectedDateISO)
    .reduce((sum, s) => sum + (Number(s.minutes) || 0), 0);

  const streakCount = computeStreakDays(completedAll);
  streakValueEl.textContent = `${streakCount} ${streakCount === 1 ? 'day' : 'days'}`;
  dailyGoalTextEl.textContent = `${studiedSelectedDay} / ${goalMins}m`;
  const pct = Math.min(100, Math.round((studiedSelectedDay / goalMins) * 100));
  dailyGoalBarEl.style.width = `${pct}%`;

  const allSubjectTotals = new Map();
  completedAll.forEach((s) => {
    allSubjectTotals.set(s.title, (allSubjectTotals.get(s.title) || 0) + (Number(s.minutes) || 0));
  });

  if (allSubjectTotals.size === 0) {
    mostStudiedSubjectEl.textContent = 'No completed sessions yet';
    mostStudiedMetaEl.textContent = 'Finish a session timer to see your top subject';
  } else {
    let topSubject = '';
    let topMins = -1;
    allSubjectTotals.forEach((mins, subj) => {
      if (mins > topMins) {
        topMins = mins;
        topSubject = subj;
      }
    });
    mostStudiedSubjectEl.textContent = topSubject;
    mostStudiedMetaEl.textContent = `${topMins} mins total studied`;
  }

  const rangedCompleted = completedAll.filter((s) => isInRange(s.date, activeSummaryRange));
  const rangeTotals = new Map();
  let totalRangeMins = 0;

  rangedCompleted.forEach((s) => {
    const mins = Number(s.minutes) || 0;
    totalRangeMins += mins;
    rangeTotals.set(s.title, (rangeTotals.get(s.title) || 0) + mins);
  });

  rangeTotalTimeEl.textContent = `${totalRangeMins} mins`;
  summarySubjectListEl.innerHTML = '';

  const sortedEntries = Array.from(rangeTotals.entries()).sort((a, b) => b[1] - a[1]);

  if (sortedEntries.length === 0) {
    const li = document.createElement('li');
    li.className = 'session-meta';
    li.textContent = `No completed study time recorded for this ${activeSummaryRange}.`;
    summarySubjectListEl.appendChild(li);
  } else {
    sortedEntries.forEach(([subj, mins]) => {
      const li = document.createElement('li');
      li.className = 'summary-row';
      li.innerHTML = `<span>${subj}</span><span class="summary-row-time">${mins} mins</span>`;
      summarySubjectListEl.appendChild(li);
    });
  }
}

function renderCalendarModal() {
  const year = calViewDate.getFullYear();
  const month = calViewDate.getMonth();

  calMonthTitle.textContent = calViewDate.toLocaleDateString(undefined, {
    month: 'long',
    year: 'numeric',
  });
  calSelectedDisplay.textContent = formatFriendlyDate(selectedDateISO);
  calGrid.innerHTML = '';

  const firstDayOfMonth = new Date(year, month, 1);
  const startOffset = (firstDayOfMonth.getDay() + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  for (let i = 0; i < startOffset; i++) {
    const blank = document.createElement('div');
    blank.className = 'cal-day-btn empty';
    calGrid.appendChild(blank);
  }

  for (let day = 1; day <= daysInMonth; day++) {
    const dStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    const daySessions = allSessions.filter((s) => s.date === dStr);

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'cal-day-btn';
    if (dStr === todayISO) btn.classList.add('today');
    if (dStr === selectedDateISO) btn.classList.add('selected');

    const numSpan = document.createElement('span');
    numSpan.textContent = String(day);
    btn.appendChild(numSpan);

    if (daySessions.length > 0) {
      const badge = document.createElement('span');
      badge.className = 'cal-dot-badge';
      badge.textContent = `${daySessions.length}`;
      btn.appendChild(badge);
    }

    btn.addEventListener('click', () => {
      selectedDateISO = dStr;
      calSelectedDisplay.textContent = formatFriendlyDate(selectedDateISO);
      renderUI();
      renderCalendarModal();
    });

    calGrid.appendChild(btn);
  }
}

function openEditModal(sessionId) {
  const session = allSessions.find((s) => s.id === sessionId);
  if (!session) return;

  editingSessionId = session.id;
  editTitleInput.value = session.title;
  editMinutesInput.value = String(session.minutes);
  editDateInput.value = session.date;
  editModal.classList.remove('hidden');
  editTitleInput.focus();
}

function closeEditModal() {
  editingSessionId = null;
  editModal.classList.add('hidden');
}

function renderUI() {
  const isToday = selectedDateISO === todayISO;
  topCalLabel.textContent = isToday
    ? `Today • ${formatFriendlyDate(selectedDateISO)}`
    : formatFriendlyDate(selectedDateISO);

  drawerSelectedDateEl.textContent = formatFriendlyDate(selectedDateISO);

  const daySessions = getSessionsForSelectedDate();
  sessionCountEl.textContent = String(daySessions.length);
  sessionListEl.innerHTML = '';

  if (daySessions.length === 0) {
    const empty = document.createElement('li');
    empty.className = 'session-meta';
    empty.textContent = 'No islands for this date yet. Add one above or load a sample day in More.';
    sessionListEl.appendChild(empty);
  } else {
    daySessions.forEach((session) => {
      const li = document.createElement('li');
      li.className = `session-item${session.completed ? ' completed' : ''}`;

      const info = document.createElement('div');
      info.className = 'session-info';

      const titleDiv = document.createElement('div');
      titleDiv.className = 'session-title';
      titleDiv.textContent = session.title;

      const metaDiv = document.createElement('div');
      metaDiv.className = 'session-meta';
      metaDiv.textContent = session.completed
        ? `${session.minutes} mins • Goal Done`
        : `${session.minutes} mins • Start on island`;

      info.appendChild(titleDiv);
      info.appendChild(metaDiv);

      const actions = document.createElement('div');
      actions.className = 'session-item-actions';

      const editBtn = document.createElement('button');
      editBtn.type = 'button';
      editBtn.className = 'btn-icon';
      editBtn.title = 'Edit or reschedule session';
      editBtn.textContent = '✎';
      editBtn.addEventListener('click', () => openEditModal(session.id));

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'btn-delete';
      delBtn.title = 'Remove session island';
      delBtn.textContent = '✕';
      delBtn.addEventListener('click', () => deleteSession(session.id));

      actions.appendChild(editBtn);
      actions.appendChild(delBtn);

      li.appendChild(info);
      li.appendChild(actions);
      sessionListEl.appendChild(li);
    });
  }

  if (currentDrawerPanel === 'summary') {
    renderSummary();
  }

  syncSceneWithSelectedDate();
}

function clearTimerInterval() {
  if (timerInterval !== null) {
    clearInterval(timerInterval);
    timerInterval = null;
  }
}

function setFocusModeUI(active) {
  leftRail.classList.toggle('hidden', active);
  leftDrawer.classList.toggle('hidden', active || !drawerOpen);
  topCalBtn.classList.toggle('hidden', active);
  focusBarEl.classList.toggle('hidden', !active);
}

function startSession(sessionId) {
  const session = allSessions.find((s) => s.id === sessionId);
  if (!session || session.completed) return;

  clearTimerInterval();
  activeSessionId = session.id;
  remainingSeconds = Math.max(1, Number(session.minutes) || 25) * 60;
  isPaused = false;

  calModal.classList.add('hidden');
  closeEditModal();
  setFocusModeUI(true);
  focusBarLabelEl.textContent = `Focusing: ${session.title}`;
  btnPause.textContent = 'Pause';

  if (typeof window.focusSessionIsland === 'function') {
    window.focusSessionIsland(session.id);
  }
  if (typeof window.updateIslandTimer === 'function') {
    window.updateIslandTimer(session.id, remainingSeconds, true);
  }

  timerInterval = setInterval(() => {
    if (isPaused) return;

    remainingSeconds -= 1;

    if (typeof window.updateIslandTimer === 'function') {
      window.updateIslandTimer(activeSessionId, remainingSeconds, true);
    }

    if (remainingSeconds <= 0) {
      completeActiveSession();
    }
  }, 1000);
}

function completeActiveSession() {
  clearTimerInterval();
  const finishedId = activeSessionId;
  const finishedSession = allSessions.find((s) => s.id === finishedId);

  activeSessionId = null;
  isPaused = false;
  setFocusModeUI(false);

  if (finishedId) {
    allSessions = allSessions.map((s) =>
      s.id === finishedId ? { ...s, completed: true } : s
    );
    saveSessions(allSessions);
  }

  showDoneToast(`Goal Done! "${finishedSession ? finishedSession.title : 'Session'}" completed.`);
  playGoalDoneChime();

  if (typeof window.celebrateIslandCompletion === 'function' && finishedId) {
    window.celebrateIslandCompletion(finishedId);
  }
  if (typeof window.unlockCamera === 'function') {
    window.unlockCamera();
  }

  renderUI();
}

function stopActiveSession() {
  clearTimerInterval();
  activeSessionId = null;
  isPaused = false;
  setFocusModeUI(false);

  if (typeof window.unlockCamera === 'function') {
    window.unlockCamera();
  }

  renderUI();
}

function deleteSession(sessionId) {
  if (activeSessionId === sessionId) {
    stopActiveSession();
  }
  allSessions = allSessions.filter((s) => s.id !== sessionId);
  saveSessions(allSessions);
  renderUI();
}

window.onIslandStartClick = (sessionId) => {
  startSession(sessionId);
};

// Rail & drawer listeners
railButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    const targetPanel = btn.dataset.panel;
    if (drawerOpen && currentDrawerPanel === targetPanel) {
      setDrawerPanel(targetPanel, false);
    } else {
      setDrawerPanel(targetPanel, true);
    }
  });
});

closeDrawerBtn.addEventListener('click', () => {
  setDrawerPanel(currentDrawerPanel, false);
});

presetChips.forEach((chip) => {
  chip.addEventListener('click', () => {
    minutesInput.value = chip.dataset.mins;
  });
});

rangeTabs.forEach((tab) => {
  tab.addEventListener('click', () => {
    activeSummaryRange = tab.dataset.range;
    rangeTabs.forEach((t) => t.classList.toggle('active', t === tab));
    renderSummary();
  });
});

// Wallpaper, mood, goal & backup listeners
if (wallpaperSelect) {
  wallpaperSelect.addEventListener('change', () => {
    applyWallpaper(wallpaperSelect.value);
  });
}

moodButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    applyMood(btn.dataset.mood);
  });
});

saveGoalBtn.addEventListener('click', () => {
  const val = Math.max(15, Math.min(900, Number(dailyGoalInput.value) || 120));
  appSettings.dailyGoalMinutes = val;
  dailyGoalInput.value = String(val);
  saveSettings(appSettings);
  renderSummary();
  showDoneToast(`Daily goal updated to ${val} mins.`);
});

loadSampleBtn.addEventListener('click', () => {
  const samples = [
    { id: `s_sample_1_${Date.now()}`, title: 'Circuit Analysis', minutes: 45, date: selectedDateISO, completed: false },
    { id: `s_sample_2_${Date.now() + 1}`, title: 'Thermodynamics', minutes: 30, date: selectedDateISO, completed: false },
    { id: `s_sample_3_${Date.now() + 2}`, title: 'C# & Git Practice', minutes: 25, date: selectedDateISO, completed: false },
  ];
  allSessions = [...allSessions, ...samples];
  saveSessions(allSessions);
  renderUI();
  showDoneToast('Loaded 3 sample study islands for the selected date.');
});

exportJsonBtn.addEventListener('click', () => {
  const payload = JSON.stringify({ sessions: allSessions, settings: appSettings }, null, 2);
  const blob = new Blob([payload], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `study-3d-hub-backup-${todayISO}.json`;
  a.click();
  URL.revokeObjectURL(url);
});

importJsonInput.addEventListener('change', (e) => {
  const file = e.target.files && e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(String(reader.result));
      if (Array.isArray(parsed.sessions)) {
        allSessions = parsed.sessions;
        saveSessions(allSessions);
      }
      if (parsed.settings && typeof parsed.settings === 'object') {
        appSettings = { ...appSettings, ...parsed.settings };
        saveSettings(appSettings);
        dailyGoalInput.value = String(appSettings.dailyGoalMinutes || 120);
        applyMood(appSettings.mood || 'night');
        applyWallpaper(appSettings.wallpaper || 'none');
      }
      renderUI();
      showDoneToast('Backup imported successfully.');
    } catch {
      showDoneToast('Invalid backup JSON file.');
    }
    importJsonInput.value = '';
  };
  reader.readAsText(file);
});

resetAllBtn.addEventListener('click', () => {
  stopActiveSession();
  allSessions = [];
  saveSessions(allSessions);
  renderUI();
  showDoneToast('All sessions cleared.');
});

// Edit modal listeners
editForm.addEventListener('submit', (e) => {
  e.preventDefault();
  if (!editingSessionId) return;
  const nextTitle = editTitleInput.value.trim();
  const nextMins = Math.max(1, Number(editMinutesInput.value) || 25);
  const nextDate = editDateInput.value || selectedDateISO;
  if (!nextTitle) return;

  allSessions = allSessions.map((s) =>
    s.id === editingSessionId
      ? { ...s, title: nextTitle, minutes: nextMins, date: nextDate }
      : s
  );
  saveSessions(allSessions);
  selectedDateISO = nextDate;
  closeEditModal();
  renderUI();
});

editCancelBtn.addEventListener('click', closeEditModal);
editModal.addEventListener('click', (e) => {
  if (e.target === editModal) closeEditModal();
});

// Calendar modal listeners
topCalBtn.addEventListener('click', () => {
  const sel = parseISO(selectedDateISO);
  calViewDate = new Date(sel.getFullYear(), sel.getMonth(), 1);
  renderCalendarModal();
  calModal.classList.remove('hidden');
});

calCloseBtn.addEventListener('click', () => {
  calModal.classList.add('hidden');
});

calModal.addEventListener('click', (e) => {
  if (e.target === calModal) {
    calModal.classList.add('hidden');
  }
});

calPrevBtn.addEventListener('click', () => {
  calViewDate = new Date(calViewDate.getFullYear(), calViewDate.getMonth() - 1, 1);
  renderCalendarModal();
});

calNextBtn.addEventListener('click', () => {
  calViewDate = new Date(calViewDate.getFullYear(), calViewDate.getMonth() + 1, 1);
  renderCalendarModal();
});

calTodayBtn.addEventListener('click', () => {
  selectedDateISO = todayISO;
  const sel = parseISO(todayISO);
  calViewDate = new Date(sel.getFullYear(), sel.getMonth(), 1);
  renderUI();
  renderCalendarModal();
});

calAddForDateBtn.addEventListener('click', () => {
  calModal.classList.add('hidden');
  setDrawerPanel('add', true);
  titleInput.focus();
});

// Form submit
form.addEventListener('submit', (e) => {
  e.preventDefault();
  const title = titleInput.value.trim();
  const minutes = Number(minutesInput.value);

  if (!title || !minutes || minutes < 1) return;

  const newSession = {
    id: `s_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    title,
    minutes,
    date: selectedDateISO,
    completed: false,
  };

  allSessions.push(newSession);
  saveSessions(allSessions);

  titleInput.value = '';
  titleInput.focus();
  renderUI();
});

btnPause.addEventListener('click', () => {
  if (!activeSessionId) return;
  isPaused = !isPaused;
  btnPause.textContent = isPaused ? 'Resume' : 'Pause';
});

btnUnlock.addEventListener('click', () => {
  if (typeof window.unlockCamera === 'function') {
    window.unlockCamera();
  }
});

btnStop.addEventListener('click', stopActiveSession);

// Keyboard shortcuts: Space to pause/resume active timer, Escape to close modals or unlock camera
window.addEventListener('keydown', (e) => {
  const tag = document.activeElement && document.activeElement.tagName;
  const isTyping = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';

  if (e.code === 'Space' && !isTyping && activeSessionId) {
    e.preventDefault();
    isPaused = !isPaused;
    btnPause.textContent = isPaused ? 'Resume' : 'Pause';
  } else if (e.key === 'Escape') {
    if (!editModal.classList.contains('hidden')) {
      closeEditModal();
    } else if (!calModal.classList.contains('hidden')) {
      calModal.classList.add('hidden');
    } else if (typeof window.unlockCamera === 'function') {
      window.unlockCamera();
    }
  }
});

applyMood(appSettings.mood || 'night');
applyWallpaper(appSettings.wallpaper || 'none');
setDrawerPanel('add', true);
renderUI();