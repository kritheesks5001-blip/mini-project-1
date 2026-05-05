/*** A/L Mastery Task Manager - Core Logic*/
// --- State Management ---
let tasks = JSON.parse(localStorage.getItem('al_tasks_v2')) || [];
let selectedDate = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
let currentMonth = new Date();
let activeFilter = 'all';

const QUOTES = [
    "Education is the most powerful weapon which you can use to change the world.",
    "The secret of getting ahead is getting started.",
    "Study like there's no tomorrow, because if you keep putting off your studies, there will probably be no tomorrow.",
    "Success is the sum of small efforts, repeated day in and day out.",
    "Don't let what you cannot do interfere with what you can do."
];

// --- Selectors ---
const monthDisplay = document.getElementById('monthDisplay');
const calendarDays = document.getElementById('calendarDays');
const todoForm = document.getElementById('todoForm');
const taskList = document.getElementById('taskList');
const timeBlockList = document.getElementById('timeBlockList');
const selectedDateTitle = document.getElementById('selectedDateTitle');
const emptyState = document.getElementById('emptyState');

// --- Initialization ---
function init() {
    renderCalendar();
    renderTasks();
    renderTimeBlocks();
    updateStats();
    setQuote();
    setupEventListeners();
}

// --- Calendar Logic ---
function renderCalendar() {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    
    monthDisplay.textContent = new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' }).format(currentMonth);
    
    calendarDays.innerHTML = '';
    
    const firstDay = new Date(year, month, 1).getDay();
    const lastDay = new Date(year, month + 1, 0).getDate();
    
    // Previous month empty slots
    for (let i = 0; i < firstDay; i++) {
        const div = document.createElement('div');
        div.className = 'calendar-day empty';
        calendarDays.appendChild(div);
    }
    
    // Days of month
    for (let day = 1; day <= lastDay; day++) {
        const div = document.createElement('div');
        div.className = 'calendar-day';
        const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        
        if (dateStr === selectedDate) div.classList.add('active');
        if (dateStr === new Date().toISOString().split('T')[0]) div.classList.add('today');
        
        div.textContent = day;
        div.onclick = () => selectDate(dateStr);
        calendarDays.appendChild(div);
    }
}

function selectDate(date) {
    selectedDate = date;
    const dateObj = new Date(date);
    selectedDateTitle.textContent = dateObj.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
    renderCalendar();
    renderTasks();
    renderTimeBlocks();
}

// --- Task Logic ---
function renderTasks() {
    const filtered = tasks.filter(t => {
        const matchesDate = t.date === selectedDate;
        if (activeFilter === 'pending') return matchesDate && !t.completed;
        if (activeFilter === 'completed') return matchesDate && t.completed;
        return matchesDate;
    }).sort((a, b) => a.time.localeCompare(b.time));

    taskList.innerHTML = '';
    
    if (filtered.length === 0) {
        emptyState.style.display = 'block';
    } else {
        emptyState.style.display = 'none';
        filtered.forEach(task => {
            const item = document.createElement('div');
            item.className = `task-item ${task.completed ? 'completed' : ''}`;
            item.innerHTML = `
                <div class="task-info">
                    <div class="checkbox" onclick="toggleTask(${task.id})">
                        ${task.completed ? '✓' : ''}
                    </div>
                    <div>
                        <p class="task-text">${task.text}</p>
                        <span class="task-meta">${task.time}</span>
                    </div>
                </div>
                <button class="delete-btn" onclick="deleteTask(${task.id})">&times;</button>
            `;
            taskList.appendChild(item);
        });
    }
}

// --- Time Blocking Logic ---
function renderTimeBlocks() {
    timeBlockList.innerHTML = '';
    const dayTasks = tasks.filter(t => t.date === selectedDate);
    
    // Focus hours for A/L students: 0 AM to 11.59 PM
    for (let hour = 0; hour <= 23; hour++) {
        const timeStr = `${String(hour).padStart(2, '0')}:00`;
        const slotTasks = dayTasks.filter(t => t.time.startsWith(String(hour).padStart(2, '0')));
        
        const slot = document.createElement('div');
        slot.className = 'time-slot';
        slot.innerHTML = `
            <div class="slot-time">${hour > 12 ? (hour-12) + ' PM' : hour + ' AM'}</div>
            <div class="slot-tasks">
                ${slotTasks.map(t => `<div class="block-task ${t.completed ? 'done' : ''}">${t.text}</div>`).join('')}
            </div>
        `;
        timeBlockList.appendChild(slot);
    }
}

// --- CRUD Operations ---
todoForm.onsubmit = (e) => {
    e.preventDefault();
    const text = document.getElementById('taskInput').value;
    const time = document.getElementById('taskTime').value;
    
    const newTask = {
        id: Date.now(),
        text,
        time,
        date: selectedDate,
        completed: false
    };
    
    tasks.push(newTask);
    save();
    todoForm.reset();
};

function toggleTask(id) {
    tasks = tasks.map(t => t.id === id ? { ...t, completed: !t.completed } : t);
    save();
}

function deleteTask(id) {
    tasks = tasks.filter(t => t.id !== id);
    save();
}

function save() {
    localStorage.setItem('al_tasks_v2', JSON.stringify(tasks));
    renderTasks();
    renderTimeBlocks();
    updateStats();
}

// --- UI Helpers ---
function updateStats() {
    const dayTasks = tasks.filter(t => t.date === selectedDate);
    const completed = dayTasks.filter(t => t.completed).length;
    const pending = dayTasks.length - completed;
    
    document.getElementById('countPending').textContent = pending;
    document.getElementById('countCompleted').textContent = completed;
    
    drawChart(pending, completed);
    renderWeeklyChart();
    renderMonthlyChart();
}

function renderWeeklyChart() {
    const canvas = document.getElementById('weeklyChart');
    const ctx = canvas.getContext('2d');
    const width = canvas.width;
    const height = canvas.height;
    
    ctx.clearRect(0, 0, width, height);
    
    // Get last 7 days
    const last7Days = [];
    for (let i = 6; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        last7Days.push(d.toISOString().split('T')[0]);
    }
    
    const counts = last7Days.map(date => {
        return tasks.filter(t => t.date === date && t.completed).length;
    });
    
    const maxVal = Math.max(...counts, 5);
    const barWidth = 40;
    const gap = (width - (barWidth * 7)) / 8;
    
    counts.forEach((count, i) => {
        const barHeight = (count / maxVal) * (height - 40);
        const x = gap + (i * (barWidth + gap));
        const y = height - barHeight - 20;
        
        // Draw bar
        ctx.fillStyle = i === 6 ? '#3b82f6' : '#bfdbfe';
        ctx.beginPath();
        if (ctx.roundRect) {
            ctx.roundRect(x, y, barWidth, barHeight, 4);
            ctx.fill();
        } else {
            ctx.fillRect(x, y, barWidth, barHeight);
        }
        
        // Draw label (Day initial)
        const dateObj = new Date(last7Days[i]);
        const dayLabel = dateObj.toLocaleDateString('en-US', { weekday: 'narrow' });
        ctx.fillStyle = '#64748b';
        ctx.font = '10px Inter';
        ctx.textAlign = 'center';
        ctx.fillText(dayLabel, x + barWidth / 2, height - 5);
        
        // Draw count on top
        if (count > 0) {
            ctx.fillStyle = '#1e293b';
            ctx.fillText(count, x + barWidth / 2, y - 5);
        }
    });
}

function renderMonthlyChart() {
    const canvas = document.getElementById('monthlyChart');
    const ctx = canvas.getContext('2d');
    const now = new Date();
    const currentMonthStr = now.toISOString().slice(0, 7); // YYYY-MM
    
    document.getElementById('monthLabel').textContent = now.toLocaleDateString('en-US', { month: 'long' }) + " Progress";
    
    const monthTasks = tasks.filter(t => t.date.startsWith(currentMonthStr));
    const completed = monthTasks.filter(t => t.completed).length;
    const total = monthTasks.length;
    const rate = total === 0 ? 0 : Math.round((completed / total) * 100);
    
    document.getElementById('monthTotal').textContent = total;
    document.getElementById('monthRate').textContent = rate + "%";
    
    // Draw Donut Chart
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;
    const radius = 60;
    
    // Background Circle
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius, 0, 2 * Math.PI);
    ctx.strokeStyle = '#f1f5f9';
    ctx.lineWidth = 12;
    ctx.stroke();
    
    // Progress Arc
    if (total > 0) {
        const endAngle = (completed / total) * 2 * Math.PI - Math.PI / 2;
        ctx.beginPath();
        ctx.arc(centerX, centerY, radius, -Math.PI / 2, endAngle);
        ctx.strokeStyle = '#10b981';
        ctx.lineWidth = 12;
        ctx.lineCap = 'round';
        ctx.stroke();
    }
    
    // Text in center
    ctx.fillStyle = '#1e293b';
    ctx.font = 'bold 20px Inter';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(rate + "%", centerX, centerY);
}

function drawChart(pending, completed) {
    const canvas = document.getElementById('statsChart');
    const ctx = canvas.getContext('2d');
    const total = pending + completed;
    
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    if (total === 0) {
        ctx.beginPath();
        ctx.arc(75, 75, 60, 0, 2 * Math.PI);
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 15;
        ctx.stroke();
        return;
    }
    
    const pendingAngle = (pending / total) * 2 * Math.PI;
    
    // Pending slice
    ctx.beginPath();
    ctx.arc(75, 75, 60, 0, pendingAngle);
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 15;
    ctx.stroke();
    
    // Completed slice
    ctx.beginPath();
    ctx.arc(75, 75, 60, pendingAngle, 2 * Math.PI);
    ctx.strokeStyle = '#10b981';
    ctx.lineWidth = 15;
    ctx.stroke();
}

function setQuote() {
    const quote = QUOTES[Math.floor(Math.random() * QUOTES.length)];
    document.getElementById('quoteText').textContent = `"${quote}"`;
}

function setupEventListeners() {
    document.getElementById('prevMonth').onclick = () => {
        currentMonth.setMonth(currentMonth.getMonth() - 1);
        renderCalendar();
    };
    
    document.getElementById('nextMonth').onclick = () => {
        currentMonth.setMonth(currentMonth.getMonth() + 1);
        renderCalendar();
    };
    
    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.onclick = () => {
            document.querySelector('.filter-btn.active').classList.remove('active');
            btn.classList.add('active');
            activeFilter = btn.dataset.filter;
            renderTasks();
        };
    });
}

// Start the app
init();
selectDate(selectedDate); // Sync UI
