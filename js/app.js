// ===== 数据管理 =====
const STORAGE_KEY = 'dashboard_100days';
const START_DATE = new Date('2026-04-09');
const TOTAL_DAYS = 336;

const BADGES_CONFIG = [
    { id: 'pitfall', icon: '💣', name: '避坑指南', desc: '累积记录10个"坑"', target: 10, reward: '🎁 一杯好咖啡 ☕' },
    { id: 'experiment', icon: '🧪', name: '管理实验', desc: '成功完成1次"彻底授权"', target: 1, reward: '🎁 做一件喜欢的小事 🌿' },
    { id: 'habit', icon: '🌱', name: '微习惯', desc: '连续5天完成任一微习惯', target: 5, reward: '🎁 看一部想看的电影 🎬' },
    { id: 'early', icon: '🐦', name: '早起鸟', desc: '连续7天晨间打卡', target: 7, reward: '🎁 享受一顿丰盛早餐 🥐' },
    { id: 'perfect', icon: '⭐', name: '完美周', desc: '一周7天全部打卡', target: 7, reward: '🎁 买一束花 🌸' },
];

function loadData() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) return JSON.parse(raw);
    } catch (e) { console.error('Load error:', e); }
    return { dailyLogs: [], rituals: {}, weeklyReviews: [], achievements: [], badgeProgress: {} };
}

function saveData(data) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); } catch (e) { console.error('Save error:', e); }
}

let appData = loadData();

// ===== 工具函数 =====
function getToday() { return new Date().toISOString().split('T')[0]; }

function getCountdown() {
    const diff = Math.ceil((START_DATE.getTime() + TOTAL_DAYS * 86400000 - Date.now()) / 86400000);
    return Math.max(0, diff);
}

function getStreak() {
    let streak = 0;
    const sorted = [...appData.dailyLogs].sort((a, b) => b.date.localeCompare(a.date));
    let check = getToday();
    for (const log of sorted) {
        if (log.date === check) { streak++; check = prevDay(check); }
        else if (log.date < check) break;
    }
    return streak;
}

function prevDay(d) { const dt = new Date(d); dt.setDate(dt.getDate() - 1); return dt.toISOString().split('T')[0]; }

function formatDate(d) {
    const dt = new Date(d);
    return `${dt.getFullYear()}年${dt.getMonth() + 1}月${dt.getDate()}日`;
}

function getWeekday(d) { return ['星期日','星期一','星期二','星期三','星期四','星期五','星期六'][new Date(d).getDay()]; }

function getWeekKey(d) {
    const dt = new Date(d);
    const day = dt.getDay() || 7;
    const mon = new Date(dt); mon.setDate(dt.getDate() - day + 1);
    return mon.toISOString().split('T')[0];
}

function showToast(msg) {
    const t = document.getElementById('toast');
    t.querySelector('.toast-message').textContent = msg;
    t.classList.add('show');
    setTimeout(() => t.classList.remove('show'), 2500);
}

// ===== UI 更新 =====
function updateHeader() {
    document.getElementById('countdown').textContent = getCountdown() + '天';
    document.getElementById('streak').textContent = getStreak() + '天';
    document.getElementById('current-date').textContent = formatDate(getToday());
    document.getElementById('weekday').textContent = getWeekday(getToday());
}

function updateDailyStatus() {
    const today = getToday();
    const log = appData.dailyLogs.find(l => l.date === today);
    const el = document.getElementById('check-status');
    if (log) { el.textContent = '✅ 已打卡'; el.classList.add('done'); }
    else { el.textContent = '⏳ 待打卡'; el.classList.remove('done'); }
}

function loadTodayLog() {
    const log = appData.dailyLogs.find(l => l.date === getToday());
    if (log) {
        document.getElementById('pitfall-content').value = log.pitfall?.content || '';
        document.getElementById('pitfall-conclusion').value = log.pitfall?.conclusion || '';
        document.getElementById('experiment-action').value = log.experiment?.action || '';
        document.getElementById('experiment-result').value = log.experiment?.result || '';
        document.getElementById('micro-habit').value = log.microHabit || '';
        if (log.mood) {
            selectMood(log.mood, log.moodLabel || '');
        }
    }
}

function selectMood(mood, label) {
    document.querySelectorAll('.mood-btn').forEach(b => b.classList.remove('selected'));
    const btn = document.querySelector(`.mood-btn[data-mood="${mood}"]`);
    if (btn) btn.classList.add('selected');
    document.getElementById('selected-mood').textContent = mood + ' ' + (label || '');
    document.getElementById('selected-mood').dataset.mood = mood;
    document.getElementById('selected-mood').dataset.label = label;
}

// ===== 徽章系统 =====
function calcBadgeProgress() {
    const p = {};
    p.pitfall = appData.dailyLogs.filter(l => l.pitfall && l.pitfall.content).length;
    p.experiment = appData.dailyLogs.filter(l => l.experiment && l.experiment.action).length;
    p.habit = getStreak();
    p.early = appData.rituals ? Object.keys(appData.rituals).filter(k => appData.rituals[k].morning).length : 0;
    // 完美周
    const weekLogs = {};
    appData.dailyLogs.forEach(l => { const wk = getWeekKey(l.date); weekLogs[wk] = (weekLogs[wk] || 0) + 1; });
    p.perfect = Math.max(...Object.values(weekLogs), 0);
    return p;
}

function renderBadges() {
    const progress = calcBadgeProgress();
    const grid = document.getElementById('badges-grid');
    grid.innerHTML = BADGES_CONFIG.map(b => {
        const cur = progress[b.id] || 0;
        const pct = Math.min(100, (cur / b.target) * 100);
        const achieved = appData.achievements.includes(b.id);
        return `<div class="badge-card${achieved ? ' achieved' : ''}">
            <div class="badge-icon">${b.icon}</div>
            <div class="badge-info">
                <h3>${b.name}</h3>
                <p class="badge-desc">${b.desc}</p>
                <div class="badge-progress">
                    <div class="progress-bar"><div class="progress-fill" style="width:${pct}%"></div></div>
                    <span class="progress-text">${cur}/${b.target}</span>
                </div>
            </div>
            <div class="badge-reward">${b.reward}</div>
            <div class="badge-status${achieved ? ' completed' : ''}">${achieved ? '🎉 已达成' : '进行中'}</div>
        </div>`;
    }).join('');

    // 已获得列表
    const list = document.getElementById('achieved-list');
    if (appData.achievements.length === 0) {
        list.innerHTML = '<p class="empty-hint">还没有获得任何徽章，继续加油！</p>';
    } else {
        list.innerHTML = appData.achievements.map(id => {
            const b = BADGES_CONFIG.find(c => c.id === id);
            return b ? `<span class="achieved-badge">${b.icon} ${b.name}</span>` : '';
        }).join('');
    }
}

function checkAchievements() {
    const progress = calcBadgeProgress();
    BADGES_CONFIG.forEach(b => {
        if ((progress[b.id] || 0) >= b.target && !appData.achievements.includes(b.id)) {
            appData.achievements.push(b.id);
            showToast(`🎉 恭喜获得「${b.name}」徽章！`);
        }
    });
    saveData(appData);
    renderBadges();
}

// ===== 仪式系统 =====
function updateRitualStatus() {
    const today = getToday();
    if (!appData.rituals[today]) appData.rituals[today] = {};
    const r = appData.rituals[today];

    const mStatus = document.getElementById('morning-status');
    const mBtn = document.getElementById('morning-btn');
    if (r.morning) {
        mStatus.innerHTML = '<span class="status-icon">✅</span><span class="status-text">已完成</span>';
        mStatus.classList.add('done');
        mBtn.classList.add('completed');
        mBtn.innerHTML = '<span>✅ 晨间启动已完成</span>';
        document.getElementById('morning-pledge').value = r.morningPledge || '';
    }

    const eStatus = document.getElementById('evening-status');
    const eBtn = document.getElementById('evening-btn');
    if (r.evening) {
        eStatus.innerHTML = '<span class="status-icon">✅</span><span class="status-text">已完成</span>';
        eStatus.classList.add('done');
        eBtn.classList.add('completed');
        eBtn.innerHTML = '<span>✅ 晚间收尾已完成</span>';
        if (r.eveningChecks) {
            r.eveningChecks.forEach((v, i) => {
                const cb = document.getElementById(`evening-check-${i + 1}`);
                if (cb) cb.checked = v;
            });
        }
    }
}

// ===== 周回顾 =====
function populateWeekSelector() {
    const sel = document.getElementById('review-week');
    const weeks = new Set();
    appData.dailyLogs.forEach(l => weeks.add(getWeekKey(l.date)));
    const sorted = [...weeks].sort().reverse();
    sel.innerHTML = '<option value="">请选择周次</option>' + sorted.map(w => {
        const end = new Date(w); end.setDate(end.getDate() + 6);
        return `<option value="${w}">${formatDate(w)} - ${formatDate(end.toISOString().split('T')[0])}</option>`;
    }).join('');
}

function showWeekSummary(weekKey) {
    const summary = document.getElementById('week-summary');
    if (!weekKey) { summary.innerHTML = '<p class="empty-hint">请选择周次查看记录</p>'; return; }
    const end = new Date(weekKey); end.setDate(end.getDate() + 6);
    const endKey = end.toISOString().split('T')[0];
    const logs = appData.dailyLogs.filter(l => l.date >= weekKey && l.date <= endKey);
    if (logs.length === 0) { summary.innerHTML = '<p class="empty-hint">本周暂无记录</p>'; return; }
    summary.innerHTML = logs.map(l => {
        let content = '';
        if (l.pitfall?.content) content += `💣 ${l.pitfall.content} `;
        if (l.experiment?.action) content += `🧪 ${l.experiment.action} `;
        if (l.microHabit) content += `🌱 ${l.microHabit} `;
        return `<div class="day-record"><div class="day-record-date">${formatDate(l.date)} ${l.mood || ''}</div><div class="day-record-content">${content || '无内容'}</div></div>`;
    }).join('');
    // 加载已有回顾
    const review = appData.weeklyReviews.find(r => r.weekKey === weekKey);
    if (review) {
        document.getElementById('review-highlights').value = review.highlights || '';
        document.getElementById('review-summary').value = review.summary || '';
        if (review.rewards) {
            document.querySelectorAll('input[name="reward"]').forEach(cb => {
                cb.checked = review.rewards.includes(cb.value);
            });
        }
    }
}

// ===== 历史记录 =====
function renderHistory(filter = 'all', search = '') {
    const list = document.getElementById('history-list');
    let logs = [...appData.dailyLogs].sort((a, b) => b.date.localeCompare(a.date));
    if (search) {
        const s = search.toLowerCase();
        logs = logs.filter(l =>
            (l.pitfall?.content || '').toLowerCase().includes(s) ||
            (l.pitfall?.conclusion || '').toLowerCase().includes(s) ||
            (l.experiment?.action || '').toLowerCase().includes(s) ||
            (l.experiment?.result || '').toLowerCase().includes(s) ||
            (l.microHabit || '').toLowerCase().includes(s)
        );
    }
    if (filter === 'pitfall') logs = logs.filter(l => l.pitfall?.content);
    if (filter === 'experiment') logs = logs.filter(l => l.experiment?.action);
    if (filter === 'habit') logs = logs.filter(l => l.microHabit);
    if (logs.length === 0) { list.innerHTML = '<p class="empty-hint">暂无记录</p>'; return; }
    list.innerHTML = logs.map(l => {
        const tags = [];
        if (l.pitfall?.content) tags.push('<span class="history-tag pitfall">避坑</span>');
        if (l.experiment?.action) tags.push('<span class="history-tag experiment">实验</span>');
        if (l.microHabit) tags.push('<span class="history-tag habit">习惯</span>');
        let content = '';
        if (l.pitfall?.content) content += `💣 ${l.pitfall.content}`;
        if (l.pitfall?.conclusion) content += ` → 💡${l.pitfall.conclusion}`;
        if (l.experiment?.action) content += ` 🧪 ${l.experiment.action}`;
        if (l.microHabit) content += ` 🌱 ${l.microHabit}`;
        return `<div class="history-item" data-date="${l.date}">
            <div class="history-item-date"><span>${formatDate(l.date)} ${getWeekday(l.date)}</span><span class="history-item-mood">${l.mood || ''}</span></div>
            <div class="history-item-tags">${tags.join('')}</div>
            <div class="history-item-content">${content}</div></div>`;
    }).join('');
}

// ===== 事件绑定 =====
function init() {
    updateHeader();
    updateDailyStatus();
    loadTodayLog();
    renderBadges();
    updateRitualStatus();
    populateWeekSelector();
    renderHistory();

    // Tab 切换
    document.querySelectorAll('.nav-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
            document.querySelectorAll('.tab-content').forEach(t => t.classList.remove('active'));
            btn.classList.add('active');
            document.getElementById(btn.dataset.tab + '-tab').classList.add('active');
        });
    });

    // 心情选择
    document.querySelectorAll('.mood-btn').forEach(btn => {
        btn.addEventListener('click', () => selectMood(btn.dataset.mood, btn.dataset.label));
    });

    // 保存每日记录
    document.getElementById('save-daily').addEventListener('click', () => {
        const today = getToday();
        const moodEl = document.getElementById('selected-mood');
        const log = {
            date: today,
            pitfall: {
                content: document.getElementById('pitfall-content').value.trim(),
                conclusion: document.getElementById('pitfall-conclusion').value.trim(),
            },
            experiment: {
                action: document.getElementById('experiment-action').value.trim(),
                result: document.getElementById('experiment-result').value.trim(),
            },
            microHabit: document.getElementById('micro-habit').value.trim(),
            mood: moodEl.dataset.mood || '',
            moodLabel: moodEl.dataset.label || '',
        };
        const idx = appData.dailyLogs.findIndex(l => l.date === today);
        if (idx >= 0) appData.dailyLogs[idx] = log;
        else appData.dailyLogs.push(log);
        saveData(appData);
        updateDailyStatus();
        updateHeader();
        checkAchievements();
        showToast('✅ 今日记录已保存！');
    });

    // 晨间仪式
    document.getElementById('morning-btn').addEventListener('click', () => {
        const today = getToday();
        if (!appData.rituals[today]) appData.rituals[today] = {};
        if (appData.rituals[today].morning) return;
        appData.rituals[today].morning = true;
        appData.rituals[today].morningPledge = document.getElementById('morning-pledge').value.trim();
        saveData(appData);
        updateRitualStatus();
        checkAchievements();
        showToast('🌅 晨间启动完成！加油！');
    });

    // 晚间仪式
    document.getElementById('evening-btn').addEventListener('click', () => {
        const today = getToday();
        if (!appData.rituals[today]) appData.rituals[today] = {};
        if (appData.rituals[today].evening) return;
        appData.rituals[today].evening = true;
        appData.rituals[today].eveningChecks = [
            document.getElementById('evening-check-1').checked,
            document.getElementById('evening-check-2').checked,
            document.getElementById('evening-check-3').checked,
        ];
        saveData(appData);
        updateRitualStatus();
        showToast('🌙 晚间收尾完成！切换回自己的时间吧~');
    });

    // 周回顾 - 选择周次
    document.getElementById('review-week').addEventListener('change', (e) => {
        showWeekSummary(e.target.value);
    });

    // 保存周回顾
    document.getElementById('save-review').addEventListener('click', () => {
        const weekKey = document.getElementById('review-week').value;
        if (!weekKey) { showToast('⚠️ 请先选择周次'); return; }
        const rewards = [...document.querySelectorAll('input[name="reward"]:checked')].map(cb => cb.value);
        const review = {
            weekKey,
            highlights: document.getElementById('review-highlights').value.trim(),
            summary: document.getElementById('review-summary').value.trim(),
            rewards,
        };
        const idx = appData.weeklyReviews.findIndex(r => r.weekKey === weekKey);
        if (idx >= 0) appData.weeklyReviews[idx] = review;
        else appData.weeklyReviews.push(review);
        saveData(appData);
        showToast('📊 周回顾已保存！');
    });

    // 历史筛选
    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            renderHistory(btn.dataset.filter, document.getElementById('history-search').value);
        });
    });

    // 历史搜索
    document.getElementById('history-search').addEventListener('input', (e) => {
        const active = document.querySelector('.filter-btn.active');
        renderHistory(active?.dataset.filter || 'all', e.target.value);
    });

    // 历史点击
    document.getElementById('history-list').addEventListener('click', (e) => {
        const item = e.target.closest('.history-item');
        if (item) {
            const date = item.dataset.date;
            const log = appData.dailyLogs.find(l => l.date === date);
            if (log) {
                document.getElementById('pitfall-content').value = log.pitfall?.content || '';
                document.getElementById('pitfall-conclusion').value = log.pitfall?.conclusion || '';
                document.getElementById('experiment-action').value = log.experiment?.action || '';
                document.getElementById('experiment-result').value = log.experiment?.result || '';
                document.getElementById('micro-habit').value = log.microHabit || '';
                if (log.mood) selectMood(log.mood, log.moodLabel || '');
                // 切换到今日记录
                document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
                document.querySelectorAll('.tab-content').forEach(t => t.classList.remove('active'));
                document.querySelector('[data-tab="daily"]').classList.add('active');
                document.getElementById('daily-tab').classList.add('active');
            }
        }
    });

    // 导出
    document.getElementById('export-data').addEventListener('click', () => {
        const blob = new Blob([JSON.stringify(appData, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a'); a.href = url; a.download = `dashboard_${getToday()}.json`;
        a.click(); URL.revokeObjectURL(url);
        showToast('📤 数据已导出！');
    });

    // 导入
    document.getElementById('import-data').addEventListener('click', () => {
        document.getElementById('import-file').click();
    });
    document.getElementById('import-file').addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (ev) => {
            try {
                appData = JSON.parse(ev.target.result);
                saveData(appData);
                updateHeader(); updateDailyStatus(); loadTodayLog(); renderBadges(); updateRitualStatus(); populateWeekSelector(); renderHistory();
                showToast('📥 数据导入成功！');
            } catch { showToast('❌ 文件格式错误！'); }
        };
        reader.readAsText(file);
        e.target.value = '';
    });

    // 清空
    document.getElementById('clear-data').addEventListener('click', () => {
        if (confirm('⚠️ 确定要清空所有数据吗？此操作不可撤销！')) {
            appData = { dailyLogs: [], rituals: {}, weeklyReviews: [], achievements: [], badgeProgress: {} };
            saveData(appData);
            updateHeader(); updateDailyStatus(); loadTodayLog(); renderBadges(); updateRitualStatus(); populateWeekSelector(); renderHistory();
            showToast('🗑️ 数据已清空');
        }
    });
}

document.addEventListener('DOMContentLoaded', init);
