// Helper functions
function getToday() {
    return new Date().toISOString().split('T')[0]; // YYYY-MM-DD
}

function formatDate(dateStr) {
    const date = new Date(dateStr + 'T12:00:00');
    return date.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
}

function getStartOfPeriod(period) {
    const now = new Date();
    const start = new Date(now);
    if (period === 'week') {
        const day = now.getDay();
        start.setDate(now.getDate() - day);
    } else if (period === 'month') {
        start.setDate(1);
    } else if (period === 'year') {
        start.setMonth(0, 1);
    }
    start.setHours(0, 0, 0, 0);
    return start.toISOString().split('T')[0];
}

// Get start of current week (Monday = week start)
function getCurrentWeekStart() {
    const now = new Date();
    const day = now.getDay(); // 0 = Sunday, 1 = Monday...
    const diff = now.getDate() - day + (day === 0 ? -6 : 1); // Adjust to Monday
    const monday = new Date(now);
    monday.setDate(diff);
    monday.setHours(0, 0, 0, 0);
    return monday.toISOString().split('T')[0];
}

function calculateWeeklyTotal() {
    const weekStart = getCurrentWeekStart();
    let total = 0;
    Object.keys(data).forEach(date => {
        if (date >= weekStart) {
            total += data[date] || 0;
        }
    });
    return total;
}

function updateWeeklyProgress() {
    const current = calculateWeeklyTotal();
    const target = weeklyGoal || 1;
    const percent = Math.min(100, (current / target) * 100);

    document.getElementById('weekly-current').textContent = current;
    document.getElementById('weekly-target').textContent = target;
    document.getElementById('weekly-percent').textContent = Math.round(percent) + '%';
    document.getElementById('weekly-fill').style.width = percent + '%';
    document.getElementById('weekly-goal').value = target;
}

// Streak Helper Functions
function getActiveDates() {
    return Object.keys(data)
        .filter(date => data[date] > 0)
        .sort(); // Chronological order
}

function getCurrentStreak() {
    const activeDates = getActiveDates();
    if (activeDates.length === 0) return 0;
    
    let streak = 0;
    let currentDate = new Date(today);
    
    // If today has no push-ups, start checking from yesterday
    if (!data[today] || data[today] === 0) {
        currentDate.setDate(currentDate.getDate() - 1);
    }
    
    while (true) {
        const dateStr = currentDate.toISOString().split('T')[0];
        if (data[dateStr] && data[dateStr] > 0) {
            streak++;
            currentDate.setDate(currentDate.getDate() - 1);
        } else {
            break;
        }
    }
    
    return streak;
}

function getLongestStreak() {
    const activeDates = getActiveDates();
    if (activeDates.length === 0) return 0;
    
    let maxStreak = 1;
    let currentStreak = 1;
    
    for (let i = 1; i < activeDates.length; i++) {
        const prev = new Date(activeDates[i - 1]);
        const curr = new Date(activeDates[i]);
        prev.setDate(prev.getDate() + 1);
        
        if (prev.toISOString().split('T')[0] === activeDates[i]) {
            currentStreak++;
            maxStreak = Math.max(maxStreak, currentStreak);
        } else {
            currentStreak = 1;
        }
    }
    
    return maxStreak;
}

function updateStreaks() {
    const current = getCurrentStreak();
    const longest = getLongestStreak();
    
    document.getElementById('current-streak').textContent = `🔥 Current Streak: ${current} ${current === 1 ? 'day' : 'days'}`;
    document.getElementById('longest-streak').textContent = `Best: ${longest} ${longest === 1 ? 'day' : 'days'}`;
}

// Calendar generation
function generateCalendar() {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();
    
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const startDate = new Date(firstDay);
    startDate.setDate(startDate.getDate() - firstDay.getDay());
    
    const daysContainer = document.getElementById('calendar-days');
    daysContainer.innerHTML = '';
    
    document.getElementById('calendar-month').textContent = 
        now.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    
    let date = new Date(startDate);
    const totalCells = Math.ceil((lastDay.getDate() + firstDay.getDay()) / 7) * 7;
    let cellCount = 0;
    
    while (cellCount < totalCells) {
        const dayEl = document.createElement('div');
        dayEl.classList.add('day');
        
        const dateStr = date.toISOString().split('T')[0];
        const reps = data[dateStr] || 0;
        
        if (date.getMonth() !== month) {
            dayEl.classList.add('other-month');
            const dateSpan = document.createElement('span');
            dateSpan.classList.add('day-date');
            dateSpan.textContent = date.getDate();
            dayEl.appendChild(dateSpan);
        } else {
            const dateSpan = document.createElement('span');
            dateSpan.classList.add('day-date');
            dateSpan.textContent = date.getDate();
            dayEl.appendChild(dateSpan);
            
            if (reps > 0) {
                dayEl.classList.add('has-reps');
                if (reps >= 100) dayEl.classList.add('reps-100');
                else if (reps >= 50) dayEl.classList.add('reps-50');
                else if (reps >= 30) dayEl.classList.add('reps-30');
                else if (reps >= 20) dayEl.classList.add('reps-20');
                else if (reps >= 10) dayEl.classList.add('reps-10');
                
                const repsSpan = document.createElement('span');
                repsSpan.classList.add('day-reps');
                repsSpan.textContent = `Push Ups: ${reps}`;
                dayEl.appendChild(repsSpan);
            }
        }
        
        if (dateStr === today) {
            dayEl.classList.add('today');
        }
        
        if (date.getMonth() === month) {
            dayEl.style.cursor = 'pointer';
            dayEl.addEventListener('click', () => openEditModal(dateStr, reps));
        }
        
        daysContainer.appendChild(dayEl);
        
        date.setDate(date.getDate() + 1);
        cellCount++;
    }
}

// Edit Modal Logic
let currentEditDate = null;

function openEditModal(dateStr, currentReps) {
    currentEditDate = dateStr;
    document.getElementById('edit-date-display').textContent = formatDate(dateStr);
    document.getElementById('edit-reps').value = currentReps;
    document.getElementById('edit-modal').style.display = 'flex';
    document.getElementById('edit-reps').focus();
}

function closeEditModal() {
    document.getElementById('edit-modal').style.display = 'none';
    currentEditDate = null;
}

function saveEdit() {
    if (!currentEditDate) return;
    
    const reps = parseInt(document.getElementById('edit-reps').value) || 0;
    
    if (reps > 0) {
        data[currentEditDate] = reps;
    } else {
        delete data[currentEditDate];
    }
    
    localStorage.setItem('pushups', JSON.stringify(data));
    closeEditModal();
    updateAll();
}

// Dark Mode Toggle
function toggleTheme() {
    document.body.classList.toggle('dark');
    const isDark = document.body.classList.contains('dark');
    localStorage.setItem('theme', isDark ? 'dark' : 'light');
    document.getElementById('theme-btn').textContent = isDark ? '☀️ Light Mode' : '🌙 Dark Mode';
}

// Load saved data
let data = JSON.parse(localStorage.getItem('pushups')) || {};
let goal = parseInt(localStorage.getItem('pushupGoal')) || 10000;
let weeklyGoal = parseInt(localStorage.getItem('weeklyGoal')) || Math.ceil(goal / 52);
let today = getToday();

// DOM elements
const progressCircle = document.querySelector('.progress-ring .progress');
const percentageEl = document.getElementById('percentage');
const currentTotalEl = document.getElementById('current-total');
const totalEl = document.getElementById('total');
const goalDisplay = document.getElementById('goal-display');
const goalInput = document.getElementById('goal');
const todayDateEl = document.getElementById('today-date');
const statToday = document.getElementById('stat-today');
const statWeek = document.getElementById('stat-week');
const statMonth = document.getElementById('stat-month');
const statYear = document.getElementById('stat-year');

// Initialize
goalInput.value = goal;
goalDisplay.textContent = goal;
todayDateEl.textContent = formatDate(today);
document.getElementById('weekly-goal').value = weeklyGoal;

// Apply saved theme
const savedTheme = localStorage.getItem('theme');
if (savedTheme === 'dark') {
    document.body.classList.add('dark');
    document.getElementById('theme-btn').textContent = '☀️ Light Mode';
}

function calculateTotals() {
    const todayTotal = data[today] || 0;
    const weekStart = getStartOfPeriod('week');
    const monthStart = getStartOfPeriod('month');
    const yearStart = getStartOfPeriod('year');

    let weekTotal = 0, monthTotal = 0, yearTotal = 0;

    Object.keys(data).forEach(date => {
        const reps = data[date];
        yearTotal += reps;
        if (date >= monthStart) monthTotal += reps;
        if (date >= weekStart) weekTotal += reps;
    });

    return { todayTotal, weekTotal, monthTotal, yearTotal };
}

function updateProgress() {
    const { yearTotal } = calculateTotals();
    const percentage = goal > 0 ? Math.min(100, (yearTotal / goal) * 100) : 0;
    const circumference = 628;
    const offset = circumference - (percentage / 100) * circumference;

    progressCircle.style.strokeDashoffset = offset;
    percentageEl.textContent = Math.round(percentage) + '%';
    currentTotalEl.textContent = yearTotal;
    totalEl.textContent = yearTotal;
}

function updateStats() {
    const { todayTotal, weekTotal, monthTotal, yearTotal } = calculateTotals();
    statToday.textContent = todayTotal;
    statWeek.textContent = weekTotal;
    statMonth.textContent = monthTotal;
    statYear.textContent = yearTotal;
}

function updateHistory() {
    const list = document.getElementById('history');
    list.innerHTML = '';
    Object.keys(data).sort().reverse().forEach(date => {
        const li = document.createElement('li');
        li.textContent = `${formatDate(date)}: ${data[date]} push-ups`;
        list.appendChild(li);
    });
}

function updateAll() {
    updateProgress();
    updateStats();
    updateHistory();
    generateCalendar();
    updateWeeklyProgress();
    updateStreaks(); // Update streaks too
}

// Events
document.getElementById('log').addEventListener('click', () => {
    const repsInput = document.getElementById('reps');
    const reps = parseInt(repsInput.value) || 0;
    if (reps > 0) {
        data[today] = (data[today] || 0) + reps;
        localStorage.setItem('pushups', JSON.stringify(data));
        repsInput.value = '';
        updateAll();
    }
});

document.getElementById('save-goal').addEventListener('click', () => {
    goal = parseInt(goalInput.value) || 10000;
    localStorage.setItem('pushupGoal', goal);
    goalDisplay.textContent = goal;
    
    if (!localStorage.getItem('weeklyGoal')) {
        weeklyGoal = Math.ceil(goal / 52);
        localStorage.setItem('weeklyGoal', weeklyGoal);
    }
    
    updateAll();
});

document.getElementById('save-weekly-goal').addEventListener('click', () => {
    const newGoal = parseInt(document.getElementById('weekly-goal').value) || Math.ceil(goal / 52);
    if (newGoal > 0) {
        weeklyGoal = newGoal;
        localStorage.setItem('weeklyGoal', weeklyGoal);
        updateWeeklyProgress();
    }
});

document.getElementById('theme-btn').addEventListener('click', toggleTheme);

// Modal events
document.getElementById('save-edit').addEventListener('click', saveEdit);
document.getElementById('cancel-edit').addEventListener('click', closeEditModal);
document.getElementById('delete-edit').addEventListener('click', () => {
    if (currentEditDate) {
        delete data[currentEditDate];
        localStorage.setItem('pushups', JSON.stringify(data));
        closeEditModal();
        updateAll();
    }
});

document.getElementById('edit-modal').addEventListener('click', (e) => {
    if (e.target === document.getElementById('edit-modal')) {
        closeEditModal();
    }
});

document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && document.getElementById('edit-modal').style.display === 'flex') {
        closeEditModal();
    }
});

// Initial load
updateAll();