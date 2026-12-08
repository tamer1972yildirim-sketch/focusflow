/**
 * FocusFlow — Görev ve Alışkanlık Takip Uygulaması (app.js)
 * Tasarım & Geliştirme: Tamer Yıldırım
 * Tüm veriler tarayıcının localStorage alanında saklanır.
 */

const STORAGE_KEYS = {
    TASKS: 'focusflow_tasks_v1',
    HABITS: 'focusflow_habits_v1',
    THEME: 'focusflow_theme_v1'
};

const CATEGORIES = {
    is: { label: 'İş', icon: '💼', color: '#6366f1' },
    kisisel: { label: 'Kişisel', icon: '🏠', color: '#10b981' },
    egitim: { label: 'Eğitim', icon: '📚', color: '#8b5cf6' },
    saglik: { label: 'Sağlık', icon: '💪', color: '#f43f5e' },
    alisveris: { label: 'Alışveriş', icon: '🛒', color: '#f59e0b' }
};

const PRIORITIES = {
    yuksek: { label: 'Yüksek', icon: '🔥', weight: 3 },
    orta: { label: 'Orta', icon: '⚡', weight: 2 },
    dusuk: { label: 'Düşük', icon: '🌱', weight: 1 }
};

// Uygulama Durumu (State)
const state = {
    tasks: [],
    habits: [],
    activeCategory: 'all',
    activeStatus: 'all',
    searchQuery: '',
    theme: 'dark'
};

// Yardımcı Fonksiyon: Bugünün ISO tarihini (YYYY-MM-DD) yerel saat dilimine göre döndürür
function getLocalDateKey(date = new Date()) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

// Son 7 günün listesini döndürür (6 gün önceden bugüne)
function getLast7Days() {
    const dayNames = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];
    const result = [];
    const today = new Date();
    const todayKey = getLocalDateKey(today);

    for (let i = 6; i >= 0; i--) {
        const d = new Date(today);
        d.setDate(today.getDate() - i);
        const key = getLocalDateKey(d);
        result.push({
            key,
            dayName: dayNames[d.getDay()],
            dayNumber: d.getDate(),
            isToday: key === todayKey
        });
    }
    return result;
}

// Alışkanlık için güncel seriyi (streak) hesaplar
function calculateStreak(completedDates = {}) {
    let streak = 0;
    const today = new Date();
    const todayKey = getLocalDateKey(today);

    let cursor = new Date(today);
    if (!completedDates[todayKey]) {
        cursor.setDate(cursor.getDate() - 1);
    }

    while (true) {
        const key = getLocalDateKey(cursor);
        if (completedDates[key]) {
            streak++;
            cursor.setDate(cursor.getDate() - 1);
        } else {
            break;
        }
    }
    return streak;
}

// İlk açılış için örnek başlangıç verileri
function getSeedTasks() {
    const todayKey = getLocalDateKey();
    return [
        {
            id: 'task-1',
            title: 'Haftalık sprint toplantısı notlarını ve yol haritasını hazırla',
            category: 'is',
            priority: 'yuksek',
            dueDate: todayKey,
            completed: true,
            createdAt: Date.now() - 3600000 * 4
        },
        {
            id: 'task-2',
            title: 'JavaScript localStorage ve DOM manipülasyonu modülünü tamamla',
            category: 'egitim',
            priority: 'yuksek',
            dueDate: todayKey,
            completed: false,
            createdAt: Date.now() - 3600000 * 3
        },
        {
            id: 'task-3',
            title: 'Akşam 35 dakika tempolu yürüyüş ve esneme egzersizi',
            category: 'saglik',
            priority: 'orta',
            dueDate: todayKey,
            completed: false,
            createdAt: Date.now() - 3600000 * 2
        },
        {
            id: 'task-4',
            title: 'Aylık bütçe tablosunu ve fatura ödemelerini kontrol et',
            category: 'kisisel',
            priority: 'orta',
            dueDate: '',
            completed: false,
            createdAt: Date.now() - 3600000
        }
    ];
}

function getSeedHabits() {
    const last7 = getLast7Days();
    const todayKey = last7[6].key;
    const yesterdayKey = last7[5].key;
    const twoDaysAgoKey = last7[4].key;

    return [
        {
            id: 'habit-1',
            title: 'Günde 2.5 Litre Su İç',
            category: 'saglik',
            completedDates: {
                [twoDaysAgoKey]: true,
                [yesterdayKey]: true,
                [todayKey]: true
            }
        },
        {
            id: 'habit-2',
            title: '30 Dakika Kitap Oku',
            category: 'kisisel',
            completedDates: {
                [twoDaysAgoKey]: true,
                [yesterdayKey]: true
            }
        },
        {
            id: 'habit-3',
            title: '1 Saat Kodlama & Algoritma Pratiği',
            category: 'egitim',
            completedDates: {
                [yesterdayKey]: true,
                [todayKey]: true
            }
        }
    ];
}

// LocalStorage Yükleme & Kaydetme
function loadFromStorage() {
    try {
        const savedTheme = localStorage.getItem(STORAGE_KEYS.THEME);
        state.theme = savedTheme === 'light' ? 'light' : 'dark';
        applyTheme(state.theme);

        const rawTasks = localStorage.getItem(STORAGE_KEYS.TASKS);
        if (rawTasks === null) {
            state.tasks = getSeedTasks();
            saveTasks();
        } else {
            state.tasks = JSON.parse(rawTasks);
        }

        const rawHabits = localStorage.getItem(STORAGE_KEYS.HABITS);
        if (rawHabits === null) {
            state.habits = getSeedHabits();
            saveHabits();
        } else {
            state.habits = JSON.parse(rawHabits);
        }
    } catch (error) {
        console.error('Veriler localStorage üzerinden okunurken hata oluştu:', error);
        state.tasks = getSeedTasks();
        state.habits = getSeedHabits();
    }
}

function saveTasks() {
    localStorage.setItem(STORAGE_KEYS.TASKS, JSON.stringify(state.tasks));
}

function saveHabits() {
    localStorage.setItem(STORAGE_KEYS.HABITS, JSON.stringify(state.habits));
}

// Tema Yönetimi (Mobil üst durum çubuğu rengi dahil)
function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem(STORAGE_KEYS.THEME, theme);

    const metaTheme = document.getElementById('metaThemeColor');
    if (metaTheme) {
        metaTheme.setAttribute('content', theme === 'light' ? '#f1f5f9' : '#0b0f19');
    }
}

function toggleTheme() {
    state.theme = state.theme === 'dark' ? 'light' : 'dark';
    applyTheme(state.theme);
    showToast(state.theme === 'dark' ? '🌙 Karanlık tema aktif' : '☀️ Aydınlık tema aktif');
}

// Bildirim (Toast) Gösterimi
function showToast(message) {
    const container = document.getElementById('toastContainer');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.textContent = message;
    container.appendChild(toast);

    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateY(8px)';
        toast.style.transition = 'all 0.2s ease';
        setTimeout(() => toast.remove(), 220);
    }, 2400);
}

// XSS Korumalı Metin Kaçışı
function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
}

// Tarih Biçimlendirme (YYYY-MM-DD -> 30 Eki)
function formatShortDate(dateStr) {
    if (!dateStr) return '';
    const parts = dateStr.split('-');
    if (parts.length !== 3) return dateStr;
    const date = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    return date.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' });
}

// ============================================================================
// Görev (Todo) İşlemleri
// ============================================================================
function addTask(title, category, priority, dueDate) {
    const cleanTitle = title.trim();
    if (!cleanTitle) return;

    const newTask = {
        id: 'task-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
        title: cleanTitle,
        category: CATEGORIES[category] ? category : 'kisisel',
        priority: PRIORITIES[priority] ? priority : 'orta',
        dueDate: dueDate || '',
        completed: false,
        createdAt: Date.now()
    };

    state.tasks.unshift(newTask);
    saveTasks();
    renderAll();
    showToast('✅ Yeni görev eklendi');
}

function toggleTask(taskId) {
    const task = state.tasks.find(t => t.id === taskId);
    if (!task) return;

    task.completed = !task.completed;
    saveTasks();
    renderAll();
}

function deleteTask(taskId) {
    state.tasks = state.tasks.filter(t => t.id !== taskId);
    saveTasks();
    renderAll();
    showToast('🗑️ Görev silindi');
}

function clearCompletedTasks() {
    const completedCount = state.tasks.filter(t => t.completed).length;
    if (completedCount === 0) {
        showToast('ℹ️ Silinecek tamamlanmış görev yok');
        return;
    }

    state.tasks = state.tasks.filter(t => !t.completed);
    saveTasks();
    renderAll();
    showToast(`🧹 ${completedCount} tamamlanan görev temizlendi`);
}

// ============================================================================
// Alışkanlık (Habit) İşlemleri
// ============================================================================
function addHabit(title, category) {
    const cleanTitle = title.trim();
    if (!cleanTitle) return;

    const newHabit = {
        id: 'habit-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
        title: cleanTitle,
        category: CATEGORIES[category] ? category : 'saglik',
        completedDates: {}
    };

    state.habits.push(newHabit);
    saveHabits();
    renderAll();
    showToast('🌱 Yeni alışkanlık eklendi');
}

function toggleHabitDay(habitId, dateKey) {
    const habit = state.habits.find(h => h.id === habitId);
    if (!habit) return;

    if (!habit.completedDates) {
        habit.completedDates = {};
    }

    if (habit.completedDates[dateKey]) {
        delete habit.completedDates[dateKey];
    } else {
        habit.completedDates[dateKey] = true;
    }

    saveHabits();
    renderAll();
}

function deleteHabit(habitId) {
    state.habits = state.habits.filter(h => h.id !== habitId);
    saveHabits();
    renderAll();
    showToast('🗑️ Alışkanlık silindi');
}

// ============================================================================
// Arayüz (DOM) Render Fonksiyonları
// ============================================================================
function renderHeaderDate() {
    const dateEl = document.getElementById('currentDateText');
    if (!dateEl) return;
    const now = new Date();
    const formatted = now.toLocaleDateString('tr-TR', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric'
    });
    dateEl.textContent = formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

function renderProgressOverview() {
    const totalTasks = state.tasks.length;
    const completedTasks = state.tasks.filter(t => t.completed).length;
    const percent = totalTasks === 0 ? 0 : Math.round((completedTasks / totalTasks) * 100);

    const percentEl = document.getElementById('taskProgressPercent');
    const barFillEl = document.getElementById('taskProgressBarFill');
    const barContainerEl = document.getElementById('taskProgressBarContainer');
    const statsEl = document.getElementById('taskProgressStats');
    const motivationEl = document.getElementById('progressMotivationText');

    if (percentEl) percentEl.textContent = `${percent}%`;
    if (barFillEl) barFillEl.style.width = `${percent}%`;
    if (barContainerEl) barContainerEl.setAttribute('aria-valuenow', String(percent));
    if (statsEl) statsEl.textContent = `${completedTasks} / ${totalTasks} görev tamamlandı`;

    if (motivationEl) {
        if (totalTasks === 0) {
            motivationEl.textContent = 'Günü planlamak için ilk görevini ekle!';
        } else if (percent === 0) {
            motivationEl.textContent = 'Başlamak bitirmenin yarısıdır, hadi başlayalım! 🚀';
        } else if (percent < 50) {
            motivationEl.textContent = 'Güzel bir başlangıç yaptın, tempoyu koru! 💪';
        } else if (percent < 100) {
            motivationEl.textContent = 'Harika gidiyorsun, hedefe çok yaklaştın! 🔥';
        } else {
            motivationEl.textContent = 'Tebrikler! Tüm görevlerini başarıyla tamamladın! 🏆';
        }
    }

    const miniStatsContainer = document.getElementById('categoryMiniStats');
    if (miniStatsContainer) {
        miniStatsContainer.innerHTML = Object.entries(CATEGORIES).map(([key, cat]) => {
            const catTasks = state.tasks.filter(t => t.category === key);
            const catDone = catTasks.filter(t => t.completed).length;
            const catTotal = catTasks.length;
            const catPercent = catTotal === 0 ? 0 : Math.round((catDone / catTotal) * 100);

            return `
                <div class="cat-stat-box">
                    <div class="cat-stat-top">
                        <span>${cat.icon} ${cat.label}</span>
                        <span>%${catPercent}</span>
                    </div>
                    <div class="cat-stat-Numbers">${catDone}/${catTotal}</div>
                    <div class="cat-mini-bar">
                        <div class="cat-mini-bar-fill" style="width: ${catPercent}%; background: ${cat.color};"></div>
                    </div>
                </div>
            `;
        }).join('');
    }
}

function renderTasks() {
    const taskListEl = document.getElementById('taskList');
    const emptyStateEl = document.getElementById('taskEmptyState');
    const countBadgeEl = document.getElementById('filteredTaskCount');

    const query = state.searchQuery.trim().toLocaleLowerCase('tr-TR');
    const filtered = state.tasks.filter(task => {
        const matchesCat = state.activeCategory === 'all' || task.category === state.activeCategory;
        const matchesStatus =
            state.activeStatus === 'all' ||
            (state.activeStatus === 'active' && !task.completed) ||
            (state.activeStatus === 'completed' && task.completed);
        const matchesSearch = !query || task.title.toLocaleLowerCase('tr-TR').includes(query);

        return matchesCat && matchesStatus && matchesSearch;
    });

    filtered.sort((a, b) => {
        if (a.completed !== b.completed) {
            return a.completed ? 1 : -1;
        }
        const weightA = PRIORITIES[a.priority]?.weight || 1;
        const weightB = PRIORITIES[b.priority]?.weight || 1;
        if (weightB !== weightA) {
            return weightB - weightA;
        }
        return b.createdAt - a.createdAt;
    });

    if (countBadgeEl) {
        countBadgeEl.textContent = String(filtered.length);
    }

    if (filtered.length === 0) {
        taskListEl.innerHTML = '';
        emptyStateEl.hidden = false;
        return;
    }

    emptyStateEl.hidden = true;

    taskListEl.innerHTML = filtered.map(task => {
        const cat = CATEGORIES[task.category] || CATEGORIES.kisisel;
        const prio = PRIORITIES[task.priority] || PRIORITIES.orta;
        const formattedDate = formatShortDate(task.dueDate);

        return `
            <li class="task-item ${task.completed ? 'completed' : ''}" data-task-id="${escapeHtml(task.id)}">
                <div class="task-left">
                    <label class="custom-checkbox" title="Tamamlandı olarak işaretle">
                        <input type="checkbox" class="task-toggle-checkbox" ${task.completed ? 'checked' : ''} aria-label="${escapeHtml(task.title)}">
                        <span class="checkmark">
                            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round">
                                <polyline points="20 6 9 17 4 12"></polyline>
                            </svg>
                        </span>
                    </label>

                    <div class="task-content">
                        <span class="task-title">${escapeHtml(task.title)}</span>
                        <div class="task-badges">
                            <span class="badge badge-cat-${escapeHtml(task.category)}">${cat.icon} ${cat.label}</span>
                            <span class="badge badge-priority-${escapeHtml(task.priority)}">${prio.icon} ${prio.label}</span>
                            ${formattedDate ? `<span class="badge badge-date">📅 ${escapeHtml(formattedDate)}</span>` : ''}
                        </div>
                    </div>
                </div>

                <div class="task-actions">
                    <button type="button" class="icon-btn delete-task-btn" title="Görevi Sil" aria-label="Görevi Sil">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <polyline points="3 6 5 6 21 6"></polyline>
                            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                        </svg>
                    </button>
                </div>
            </li>
        `;
    }).join('');
}

function renderHabits() {
    const habitListEl = document.getElementById('habitList');
    const emptyStateEl = document.getElementById('habitEmptyState');
    const habitCountBadge = document.getElementById('habitCountBadge');
    const habitDailyPercentEl = document.getElementById('habitDailyPercent');
    const habitProgressBarFill = document.getElementById('habitProgressBarFill');
    const habitProgressStatsEl = document.getElementById('habitProgressStats');
    const bestStreakEl = document.getElementById('bestStreakCount');

    const last7Days = getLast7Days();
    const todayKey = last7Days[6].key;

    const totalHabits = state.habits.length;
    const completedTodayCount = state.habits.filter(h => h.completedDates && h.completedDates[todayKey]).length;
    const habitTodayPercent = totalHabits === 0 ? 0 : Math.round((completedTodayCount / totalHabits) * 100);

    if (habitCountBadge) habitCountBadge.textContent = String(totalHabits);
    if (habitDailyPercentEl) habitDailyPercentEl.textContent = `${habitTodayPercent}%`;
    if (habitProgressBarFill) habitProgressBarFill.style.width = `${habitTodayPercent}%`;
    if (habitProgressStatsEl) {
        habitProgressStatsEl.textContent = `Bugünkü alışkanlıklar: ${completedTodayCount} / ${totalHabits}`;
    }

    let maxStreak = 0;
    state.habits.forEach(habit => {
        const s = calculateStreak(habit.completedDates);
        if (s > maxStreak) maxStreak = s;
    });
    if (bestStreakEl) bestStreakEl.textContent = String(maxStreak);

    if (totalHabits === 0) {
        habitListEl.innerHTML = '';
        emptyStateEl.hidden = false;
        return;
    }

    emptyStateEl.hidden = true;

    habitListEl.innerHTML = state.habits.map(habit => {
        const cat = CATEGORIES[habit.category] || CATEGORIES.saglik;
        const streak = calculateStreak(habit.completedDates);

        const daysHtml = last7Days.map(day => {
            const isDone = Boolean(habit.completedDates && habit.completedDates[day.key]);
            return `
                <button
                    type="button"
                    class="habit-day-btn ${isDone ? 'done' : ''} ${day.isToday ? 'is-today' : ''}"
                    data-habit-id="${escapeHtml(habit.id)}"
                    data-date-key="${day.key}"
                    title="${day.key} (${isDone ? 'Tamamlandı' : 'Tamamlanmadı'})"
                >
                    <span class="day-name">${day.dayName}</span>
                    <span class="day-num">${isDone ? '✓' : day.dayNumber}</span>
                </button>
            `;
        }).join('');

        return `
            <div class="habit-card" data-habit-id="${escapeHtml(habit.id)}">
                <div class="habit-card-top">
                    <div class="habit-info">
                        <span class="badge badge-cat-${escapeHtml(habit.category)}">${cat.icon}</span>
                        <span class="habit-title" title="${escapeHtml(habit.title)}">${escapeHtml(habit.title)}</span>
                    </div>
                    <div class="habit-meta-right">
                        <span class="habit-streak-badge" title="Kesintisiz seri">🔥 ${streak} gün</span>
                        <button type="button" class="icon-btn delete-habit-btn" data-habit-id="${escapeHtml(habit.id)}" title="Alışkanlığı Sil" aria-label="Alışkanlığı Sil">
                            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <polyline points="3 6 5 6 21 6"></polyline>
                                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                            </svg>
                        </button>
                    </div>
                </div>
                <div class="habit-days-grid">
                    ${daysHtml}
                </div>
            </div>
        `;
    }).join('');
}

function renderAll() {
    renderProgressOverview();
    renderTasks();
    renderHabits();
}

// ============================================================================
// PWA: iOS Ana Ekran PNG Simgesi Üretici & Service Worker Kaydı
// ============================================================================
function generateAppleTouchIcon() {
    const link = document.getElementById('appleTouchIcon');
    if (!link) return;

    const size = 180;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Arka plan gradyanı (FocusFlow koyu-mor-indigo)
    const grad = ctx.createLinearGradient(0, 0, size, size);
    grad.addColorStop(0, '#4f46e5');
    grad.addColorStop(0.55, '#6366f1');
    grad.addColorStop(1, '#8b5cf6');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    // Hafif parıltı dairesi
    const glow = ctx.createRadialGradient(size * 0.25, size * 0.2, 8, size * 0.25, size * 0.2, size * 0.75);
    glow.addColorStop(0, 'rgba(255, 255, 255, 0.24)');
    glow.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, size, size);

    // Katman çizgileri (FocusFlow logosu)
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Üst elmas
    ctx.beginPath();
    ctx.moveTo(90, 38);
    ctx.lineTo(138, 62);
    ctx.lineTo(90, 86);
    ctx.lineTo(42, 62);
    ctx.closePath();
    ctx.stroke();

    // Orta katman
    ctx.beginPath();
    ctx.moveTo(42, 92);
    ctx.lineTo(90, 116);
    ctx.lineTo(138, 92);
    ctx.stroke();

    // Alt katman
    ctx.beginPath();
    ctx.moveTo(42, 120);
    ctx.lineTo(90, 144);
    ctx.lineTo(138, 120);
    ctx.stroke();

    // Sağ alt zümrüt onay rozeti
    ctx.fillStyle = '#10b981';
    ctx.beginPath();
    ctx.arc(134, 134, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();

    // Onay işareti (✓)
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(123, 134);
    ctx.lineTo(131, 142);
    ctx.lineTo(146, 126);
    ctx.stroke();

    link.href = canvas.toDataURL('image/png');
}

function registerServiceWorker() {
    if ('serviceWorker' in navigator) {
        window.addEventListener('load', () => {
            navigator.serviceWorker.register('./sw.js').catch(err => {
                console.warn('Service Worker kaydı başarısız:', err);
            });
        });
    }
}

// ============================================================================
// Olay Dinleyicileri (Event Listeners)
// ============================================================================
function initEventListeners() {
    const themeToggleBtn = document.getElementById('themeToggleBtn');
    if (themeToggleBtn) {
        themeToggleBtn.addEventListener('click', toggleTheme);
    }

    const taskForm = document.getElementById('taskForm');
    if (taskForm) {
        taskForm.addEventListener('submit', e => {
            e.preventDefault();
            const titleInput = document.getElementById('taskTitleInput');
            const categorySelect = document.getElementById('taskCategorySelect');
            const prioritySelect = document.getElementById('taskPrioritySelect');
            const dueDateInput = document.getElementById('taskDueDateInput');

            addTask(
                titleInput.value,
                categorySelect.value,
                prioritySelect.value,
                dueDateInput.value
            );

            titleInput.value = '';
            titleInput.focus();
        });
    }

    const taskList = document.getElementById('taskList');
    if (taskList) {
        taskList.addEventListener('change', e => {
            if (e.target.classList.contains('task-toggle-checkbox')) {
                const item = e.target.closest('.task-item');
                if (item) toggleTask(item.dataset.taskId);
            }
        });

        taskList.addEventListener('click', e => {
            const deleteBtn = e.target.closest('.delete-task-btn');
            if (deleteBtn) {
                const item = deleteBtn.closest('.task-item');
                if (item) deleteTask(item.dataset.taskId);
            }
        });
    }

    const clearCompletedBtn = document.getElementById('clearCompletedBtn');
    if (clearCompletedBtn) {
        clearCompletedBtn.addEventListener('click', clearCompletedTasks);
    }

    const categoryTabs = document.getElementById('categoryFilterTabs');
    if (categoryTabs) {
        categoryTabs.addEventListener('click', e => {
            const tab = e.target.closest('.category-tab');
            if (!tab) return;

            state.activeCategory = tab.dataset.category;
            categoryTabs.querySelectorAll('.category-tab').forEach(btn => {
                btn.classList.toggle('active', btn === tab);
            });
            renderTasks();
        });
    }

    const statusButtons = document.getElementById('statusFilterButtons');
    if (statusButtons) {
        statusButtons.addEventListener('click', e => {
            const btn = e.target.closest('.status-btn');
            if (!btn) return;

            state.activeStatus = btn.dataset.status;
            statusButtons.querySelectorAll('.status-btn').forEach(b => {
                b.classList.toggle('active', b === btn);
            });
            renderTasks();
        });
    }

    const taskSearchInput = document.getElementById('taskSearchInput');
    if (taskSearchInput) {
        taskSearchInput.addEventListener('input', e => {
            state.searchQuery = e.target.value;
            renderTasks();
        });
    }

    const habitForm = document.getElementById('habitForm');
    if (habitForm) {
        habitForm.addEventListener('submit', e => {
            e.preventDefault();
            const titleInput = document.getElementById('habitTitleInput');
            const categorySelect = document.getElementById('habitCategorySelect');

            addHabit(titleInput.value, categorySelect.value);
            titleInput.value = '';
        });
    }

    const habitList = document.getElementById('habitList');
    if (habitList) {
        habitList.addEventListener('click', e => {
            const dayBtn = e.target.closest('.habit-day-btn');
            if (dayBtn) {
                toggleHabitDay(dayBtn.dataset.habitId, dayBtn.dataset.dateKey);
                return;
            }

            const deleteBtn = e.target.closest('.delete-habit-btn');
            if (deleteBtn) {
                deleteHabit(deleteBtn.dataset.habitId);
            }
        });
    }
}

// Uygulamayı Başlat
document.addEventListener('DOMContentLoaded', () => {
    renderHeaderDate();
    loadFromStorage();
    initEventListeners();
    renderAll();
    generateAppleTouchIcon();
    registerServiceWorker();
});