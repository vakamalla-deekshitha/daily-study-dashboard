// ===== Daily Study Dashboard - script.js =====

// --- Data Layer ---
const STORAGE_KEY = 'studyDashboard_sessions';
const GOAL_KEY = 'studyDashboard_goal';

function getSessions() {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
}

function saveSessions(sessions) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions));
}

function getGoal() {
    return parseFloat(localStorage.getItem(GOAL_KEY) || '4');
}

function setGoal(hours) {
    localStorage.setItem(GOAL_KEY, hours.toString());
}

// --- Utility Functions ---
function getTodayStr() {
    return new Date().toISOString().split('T')[0];
}

function formatDuration(totalMinutes) {
    const h = Math.floor(totalMinutes / 60);
    const m = totalMinutes % 60;
    if (h === 0) return `${m}m`;
    if (m === 0) return `${h}h`;
    return `${h}h ${m}m`;
}

function formatDate(dateStr) {
    const d = new Date(dateStr + 'T00:00:00');
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function getWeekDates() {
    const dates = [];
    const today = new Date();
    const dayOfWeek = today.getDay();
    const monday = new Date(today);
    monday.setDate(today.getDate() - (dayOfWeek === 0 ? 6 : dayOfWeek - 1));

    for (let i = 0; i < 7; i++) {
        const d = new Date(monday);
        d.setDate(monday.getDate() + i);
        dates.push(d.toISOString().split('T')[0]);
    }
    return dates;
}

function getDayLabel(dateStr) {
    const d = new Date(dateStr + 'T00:00:00');
    return d.toLocaleDateString('en-US', { weekday: 'short' });
}

function showToast(message, type = 'success') {
    const toast = document.getElementById('toast');
    const toastMessage = document.getElementById('toastMessage');
    toast.className = 'toast align-items-center border-0';
    if (type === 'danger') toast.classList.add('toast-danger');
    else if (type === 'info') toast.classList.add('toast-info');
    toastMessage.textContent = message;
    const bsToast = new bootstrap.Toast(toast, { delay: 3000 });
    bsToast.show();
}

// --- Subject Colors ---
const SUBJECT_COLORS = {
    'Mathematics': '#6366f1',
    'Physics': '#3b82f6',
    'Chemistry': '#10b981',
    'Biology': '#f59e0b',
    'Computer Science': '#8b5cf6',
    'English': '#ec4899',
    'History': '#f97316',
    'Other': '#94a3b8'
};

function getSubjectColor(subject) {
    return SUBJECT_COLORS[subject] || `hsl(${Math.abs(hashCode(subject)) % 360}, 70%, 60%)`;
}

function hashCode(str) {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
        hash = ((hash << 5) - hash) + str.charCodeAt(i);
        hash |= 0;
    }
    return hash;
}

// --- Init ---
document.addEventListener('DOMContentLoaded', () => {
    updateCurrentDate();
    initGoalInput();
    initForm();
    initFilters();
    updateDashboard();
});

function updateCurrentDate() {
    const el = document.getElementById('currentDate');
    const now = new Date();
    el.textContent = now.toLocaleDateString('en-US', {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
        year: 'numeric'
    });
}

function initGoalInput() {
    const goalInput = document.getElementById('goalInput');
    const setGoalBtn = document.getElementById('setGoalBtn');
    goalInput.value = getGoal();

    setGoalBtn.addEventListener('click', () => {
        const val = parseFloat(goalInput.value);
        if (val > 0 && val <= 24) {
            setGoal(val);
            updateDashboard();
            showToast(`Daily goal set to ${val} hours!`, 'info');
        }
    });
}

function initForm() {
    const form = document.getElementById('sessionForm');
    const subjectSelect = document.getElementById('subjectSelect');
    const customGroup = document.getElementById('customSubjectGroup');

    subjectSelect.addEventListener('change', () => {
        customGroup.style.display = subjectSelect.value === 'Other' ? 'block' : 'none';
    });

    form.addEventListener('submit', (e) => {
        e.preventDefault();

        let subject = subjectSelect.value;
        if (subject === 'Other') {
            subject = document.getElementById('customSubject').value.trim();
            if (!subject) {
                showToast('Please enter a custom subject name.', 'danger');
                return;
            }
        }

        const hours = parseInt(document.getElementById('hours').value) || 0;
        const minutes = parseInt(document.getElementById('minutes').value) || 0;
        const totalMinutes = hours * 60 + minutes;

        if (totalMinutes <= 0) {
            showToast('Please enter a valid study duration.', 'danger');
            return;
        }

        const notes = document.getElementById('notes').value.trim();

        const session = {
            id: Date.now().toString(),
            date: getTodayStr(),
            subject,
            duration: totalMinutes,
            notes,
            timestamp: new Date().toISOString()
        };

        const sessions = getSessions();
        sessions.unshift(session);
        saveSessions(sessions);

        form.reset();
        document.getElementById('hours').value = '0';
        document.getElementById('minutes').value = '30';
        customGroup.style.display = 'none';

        updateDashboard();
        showToast(`Added ${formatDuration(totalMinutes)} of ${subject}!`);
    });
}

function initFilters() {
    document.getElementById('historyFilter').addEventListener('change', updateHistoryTable);

    document.getElementById('clearAllBtn').addEventListener('click', () => {
        if (confirm('Are you sure you want to clear all study sessions? This cannot be undone.')) {
            saveSessions([]);
            updateDashboard();
            showToast('All sessions cleared.', 'danger');
        }
    });
}

// --- Dashboard Update ---
function updateDashboard() {
    updateStats();
    updateGoalProgress();
    updateWeeklyChart();
    updateSubjectChart();
    updateHistoryTable();
}

function updateStats() {
    const sessions = getSessions();
    const today = getTodayStr();
    const todaySessions = sessions.filter(s => s.date === today);
    const todayMinutes = todaySessions.reduce((sum, s) => sum + s.duration, 0);

    document.getElementById('todayTotal').textContent = formatDuration(todayMinutes);
    document.getElementById('sessionCount').textContent = todaySessions.length;

    const goalHours = getGoal();
    document.getElementById('dailyGoalDisplay').textContent = `${goalHours}h`;

    const goalMinutes = goalHours * 60;
    const percent = goalMinutes > 0 ? Math.min(100, Math.round((todayMinutes / goalMinutes) * 100)) : 0;
    document.getElementById('completionPercent').textContent = `${percent}%`;
}

function updateGoalProgress() {
    const sessions = getSessions();
    const today = getTodayStr();
    const todayMinutes = sessions.filter(s => s.date === today).reduce((sum, s) => sum + s.duration, 0);
    const goalMinutes = getGoal() * 60;
    const percent = goalMinutes > 0 ? Math.min(100, Math.round((todayMinutes / goalMinutes) * 100)) : 0;

    const bar = document.getElementById('goalProgressBar');
    bar.style.width = `${percent}%`;
    bar.textContent = `${percent}%`;

    if (percent >= 100) {
        bar.classList.remove('bg-warning', 'bg-danger');
        bar.style.background = 'linear-gradient(135deg, #10b981, #34d399)';
    } else if (percent >= 50) {
        bar.style.background = 'linear-gradient(135deg, #6366f1, #3b82f6)';
    } else {
        bar.style.background = 'linear-gradient(135deg, #f59e0b, #f97316)';
    }

    document.getElementById('goalProgressText').textContent =
        `${todayMinutes} / ${Math.round(goalMinutes)} minutes`;
}

// --- Charts ---
let weeklyChartInstance = null;
let subjectChartInstance = null;

function updateWeeklyChart() {
    const sessions = getSessions();
    const weekDates = getWeekDates();

    const labels = weekDates.map(d => getDayLabel(d));
    const data = weekDates.map(date => {
        const dayMinutes = sessions.filter(s => s.date === date).reduce((sum, s) => sum + s.duration, 0);
        return +(dayMinutes / 60).toFixed(1);
    });

    const todayIndex = weekDates.indexOf(getTodayStr());

    const backgroundColors = weekDates.map((_, i) =>
        i === todayIndex ? 'rgba(99, 102, 241, 0.8)' : 'rgba(99, 102, 241, 0.3)'
    );
    const borderColors = weekDates.map((_, i) =>
        i === todayIndex ? '#818cf8' : 'rgba(99, 102, 241, 0.5)'
    );

    const ctx = document.getElementById('weeklyChart').getContext('2d');

    if (weeklyChartInstance) weeklyChartInstance.destroy();

    weeklyChartInstance = new Chart(ctx, {
        type: 'bar',
        data: {
            labels,
            datasets: [{
                label: 'Hours Studied',
                data,
                backgroundColor: backgroundColors,
                borderColor: borderColors,
                borderWidth: 2,
                borderRadius: 8,
                borderSkipped: false,
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                tooltip: {
                    backgroundColor: 'rgba(15, 15, 35, 0.9)',
                    titleColor: '#e2e8f0',
                    bodyColor: '#94a3b8',
                    borderColor: 'rgba(99, 102, 241, 0.3)',
                    borderWidth: 1,
                    cornerRadius: 10,
                    padding: 12,
                    callbacks: {
                        label: ctx => `${ctx.raw} hours`
                    }
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: { color: '#94a3b8', font: { family: 'Inter' } },
                    grid: { color: 'rgba(255,255,255,0.05)' },
                    title: { display: true, text: 'Hours', color: '#94a3b8', font: { family: 'Inter' } }
                },
                x: {
                    ticks: { color: '#94a3b8', font: { family: 'Inter', weight: '600' } },
                    grid: { display: false }
                }
            }
        }
    });
}

function updateSubjectChart() {
    const sessions = getSessions();
    const today = getTodayStr();
    const todaySessions = sessions.filter(s => s.date === today);

    const subjectMap = {};
    todaySessions.forEach(s => {
        subjectMap[s.subject] = (subjectMap[s.subject] || 0) + s.duration;
    });

    const labels = Object.keys(subjectMap);
    const data = Object.values(subjectMap);
    const colors = labels.map(s => getSubjectColor(s));

    const ctx = document.getElementById('subjectChart').getContext('2d');

    if (subjectChartInstance) subjectChartInstance.destroy();

    if (labels.length === 0) {
        subjectChartInstance = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: ['No sessions yet'],
                datasets: [{
                    data: [1],
                    backgroundColor: ['rgba(255,255,255,0.05)'],
                    borderWidth: 0
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { display: false }, tooltip: { enabled: false } },
                cutout: '65%'
            }
        });
        return;
    }

    subjectChartInstance = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels,
            datasets: [{
                data,
                backgroundColor: colors.map(c => c + '33'),
                borderColor: colors,
                borderWidth: 2,
                hoverOffset: 8
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            cutout: '65%',
            plugins: {
                legend: {
                    position: 'right',
                    labels: {
                        color: '#e2e8f0',
                        font: { family: 'Inter', size: 12 },
                        padding: 15,
                        usePointStyle: true,
                        pointStyleWidth: 10
                    }
                },
                tooltip: {
                    backgroundColor: 'rgba(15, 15, 35, 0.9)',
                    titleColor: '#e2e8f0',
                    bodyColor: '#94a3b8',
                    borderColor: 'rgba(99, 102, 241, 0.3)',
                    borderWidth: 1,
                    cornerRadius: 10,
                    padding: 12,
                    callbacks: {
                        label: ctx => `${ctx.label}: ${formatDuration(ctx.raw)}`
                    }
                }
            }
        }
    });
}

// --- History Table ---
function updateHistoryTable() {
    const sessions = getSessions();
    const filter = document.getElementById('historyFilter').value;
    const today = getTodayStr();
    const now = new Date();

    let filtered = sessions;
    if (filter === 'today') {
        filtered = sessions.filter(s => s.date === today);
    } else if (filter === 'week') {
        const weekDates = getWeekDates();
        filtered = sessions.filter(s => weekDates.includes(s.date));
    } else if (filter === 'month') {
        const monthStr = now.toISOString().slice(0, 7);
        filtered = sessions.filter(s => s.date.startsWith(monthStr));
    }

    const tbody = document.getElementById('historyBody');

    if (filtered.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="5" class="text-center text-muted py-4">
                    <i class="bi bi-inbox fs-1 d-block mb-2"></i>
                    No study sessions found for this period.
                </td>
            </tr>`;
        return;
    }

    tbody.innerHTML = filtered.map(s => `
        <tr class="session-row">
            <td>
                <span class="text-white fw-medium">${formatDate(s.date)}</span>
            </td>
            <td>
                <span class="subject-badge" style="background: ${getSubjectColor(s.subject)}20; color: ${getSubjectColor(s.subject)}; border-color: ${getSubjectColor(s.subject)}40;">
                    ${s.subject}
                </span>
            </td>
            <td>
                <span class="duration-badge">
                    <i class="bi bi-clock"></i> ${formatDuration(s.duration)}
                </span>
            </td>
            <td class="notes-cell" title="${s.notes || ''}">${s.notes || '<span class="text-muted">—</span>'}</td>
            <td>
                <button class="btn btn-delete btn-sm" onclick="deleteSession('${s.id}')">
                    <i class="bi bi-trash3"></i>
                </button>
            </td>
        </tr>
    `).join('');
}

function deleteSession(id) {
    const sessions = getSessions().filter(s => s.id !== id);
    saveSessions(sessions);
    updateDashboard();
    showToast('Session deleted.', 'danger');
}
