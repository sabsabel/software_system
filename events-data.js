
const DEFAULT_EVENTS = [
    {
        id: 'default-1',
        name: 'Stride for a Cause Fun Run 2026',
        description: 'A fun run event that promotes health, unity, and community engagement among students and participants.',
        date: '2026-03-15',
        venue: 'City Park Main Grounds',
        slots: 250,
        fee: 500,
        image: 'https://images.unsplash.com/photo-1502904550040-7534597429ae?w=900&q=80',
        isDefault: true
    },
    {
        id: 'default-2',
        name: 'Midnight Marathon 2026',
        description: 'A thrilling 21KM night race through the city, testing endurance under the stars with full route lighting and hydration stations.',
        date: '2026-04-18',
        venue: 'Manila Bay Boulevard',
        slots: 400,
        fee: 600,
        image: 'https://images.unsplash.com/photo-1461896836934-ffe607ba8211?w=900&q=80',
        isDefault: true
    },
    {
        id: 'default-3',
        name: 'City Glow Night Run 2026',
        description: 'A vibrant 5KM night run featuring glow-in-the-dark gear, music stations, and a festive atmosphere for runners of all levels.',
        date: '2026-05-09',
        venue: 'Bonifacio Global City Grounds',
        slots: 350,
        fee: 450,
        image: 'https://images.unsplash.com/photo-1571008887538-b36bb32f4571?w=900&q=80',
        isDefault: true
    },
    {
        id: 'default-4',
        name: 'Sunrise Sprint Challenge 2026',
        description: 'An energizing 10KM morning run along a scenic coastal route, welcoming both competitive runners and casual joggers.',
        date: '2026-06-06',
        venue: 'Luneta Park Grounds',
        slots: 300,
        fee: 500,
        image: 'https://images.unsplash.com/photo-1571902943202-507ec2618e8f?w=900&q=80',
        isDefault: true
    },
    {
        id: 'default-5',
        name: 'Harbor Dash 5K Fun Run 2026',
        description: 'A family-friendly 5KM waterfront fun run supporting local charities, with post-run activities and a festival village.',
        date: '2026-06-27',
        venue: 'CCP Waterfront Complex',
        slots: 500,
        fee: 350,
        image: 'https://images.unsplash.com/photo-1552674605-db6ffd4facb5?w=900&q=80',
        isDefault: true
    }
];

const SAMPLE_PARTICIPANT_COUNTS = {
    'Stride for a Cause Fun Run 2026': 230,
    'Midnight Marathon 2026': 120,
    'City Glow Night Run 2026': 80,
    'Sunrise Sprint Challenge 2026': 160,
    'Harbor Dash 5K Fun Run 2026': 95
};

function fr_todayStart() {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
}

function fr_eventDateStart(dateStr) {
    if (!dateStr) return null;
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return null;
    d.setHours(0, 0, 0, 0);
    return d;
}

function getEventStatus(event) {
    const today  = fr_todayStart();
    const evDate = fr_eventDateStart(event.date);
    if (!evDate) return 'Upcoming';

    if (event.isDefault) {
        if (evDate.getTime() === today.getTime()) return 'Ongoing';
        if (evDate.getTime() > today.getTime())    return 'Upcoming';
        return ''; 
    } else {
        if (evDate.getTime() === today.getTime()) return 'Ongoing';
        if (evDate.getTime() > today.getTime())    return 'Upcoming';
        return 'Expired';
    }
}

function formatEventDate(dateStr) {
    if (!dateStr) return 'TBA';
    return new Date(dateStr).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
}

function statusBadgeClass(status) {
    const map = {
        'Upcoming':  'ev-status-upcoming',
        'Ongoing':   'ev-status-ongoing',
        'Completed': 'ev-status-completed',
        'Expired':   'ev-status-expired'
    };
    return map[status] || 'ev-status-upcoming';
}

function loadCustomEvents() {
    return JSON.parse(localStorage.getItem('events')) || [];
}

function loadPastEvents() {
    return JSON.parse(localStorage.getItem('pastEvents')) || [];
}

function loadDefaultOverrides() {
    return JSON.parse(localStorage.getItem('eventOverrides')) || {};
}

function loadDeletedDefaultIds() {
    return JSON.parse(localStorage.getItem('deletedDefaultIds')) || [];
}

function getDefaultEventsMerged() {
    const overrides  = loadDefaultOverrides();
    const deletedIds = loadDeletedDefaultIds();
    return DEFAULT_EVENTS
        .filter(ev => !deletedIds.includes(ev.id))
        .map(ev => ({ ...ev, ...(overrides[ev.id] || {}) }));
}

function processEventExpiration() {
    const customEvents = loadCustomEvents();
    const pastEvents   = loadPastEvents();

    const stillActive = [];
    let moved = false;

    customEvents.forEach(ev => {
        if (getEventStatus(ev) === 'Expired') {
            pastEvents.push({ ...ev, status: 'Expired', expiredOn: new Date().toISOString() });
            moved = true;
        } else {
            stillActive.push(ev);
        }
    });

    if (moved) {
        localStorage.setItem('events', JSON.stringify(stillActive));
        localStorage.setItem('pastEvents', JSON.stringify(pastEvents));
    }

    return { active: stillActive, past: pastEvents };
}

function getActiveEvents() {
    processEventExpiration();
    const defaults = getDefaultEventsMerged();
    const customEvents = loadCustomEvents();
    return [...defaults, ...customEvents].map(ev => ({
        ...ev,
        status: getEventStatus(ev)
    }));
}
function getPastEvents() {
    processEventExpiration();
    return loadPastEvents();
}

function fr_isEventOver(eventName) {
    if (!eventName) return false;

    const active = getActiveEvents();
    const activeMatch = active.find(ev => ev.name === eventName);
    if (activeMatch) {
        return activeMatch.status === 'Expired';
    }
    const past = getPastEvents();
    return past.some(ev => ev.name === eventName);
}

function getParticipantCount(eventName) {
    const activities = JSON.parse(localStorage.getItem('userActivities')) || [];
    const real = activities.filter(a => a.event === eventName).length;
    if (real > 0) return real;
    return SAMPLE_PARTICIPANT_COUNTS[eventName] || 0;
}

function getRealParticipantCount(eventName) {
    const activities = JSON.parse(localStorage.getItem('userActivities')) || [];
    return activities.filter(a => a.event === eventName && a.status !== 'REJECTED').length;
}

function fr_safeAmount(value) {
    const n = parseFloat(value);
    return (value === undefined || value === null || value === '' || isNaN(n)) ? 0 : n;
}

function fr_getPaymentStatus(activity) {
    if (activity.paymentStatus) return activity.paymentStatus;
    switch (activity.status) {
        case 'REJECTED': return 'Failed';
        case 'ACCEPTED':
        case 'FINISH':   return 'Paid';
        default:         return 'Pending'; 
    }
}

const PAYMENT_STATUS_COLORS = {
    Paid:     '#28a745',
    Pending:  '#f0a800',
    Refunded: '#007bff',
    Failed:   '#d9534f'
};

function getPaymentSummary() {
    const activities = JSON.parse(localStorage.getItem('userActivities')) || [];
    const buckets = {
        Paid:     { count: 0, amount: 0 },
        Pending:  { count: 0, amount: 0 },
        Refunded: { count: 0, amount: 0 },
        Failed:   { count: 0, amount: 0 }
    };

    activities.forEach(a => {
        const bucket = fr_getPaymentStatus(a);
        if (!buckets[bucket]) buckets[bucket] = { count: 0, amount: 0 };
        buckets[bucket].count  += 1;
        buckets[bucket].amount += fr_safeAmount(a.amount);
    });

    const totalTransactions = activities.length;
    const netCollected = buckets.Paid.amount - buckets.Refunded.amount;

    return { buckets, totalTransactions, netCollected };
}

function fr_generateRefundRef() {
    return 'RF-' + Date.now().toString(36).toUpperCase() + '-' + Math.floor(100 + Math.random() * 900);
}

function fr_getCurrentActorName() {
    try {
        const cu = JSON.parse(localStorage.getItem('currentUser'));
        if (cu && (cu.firstName || cu.surname)) return (cu.firstName + ' ' + cu.surname).trim();
        if (cu && cu.email) return cu.email;
    } catch (e) {  }
    return localStorage.getItem('username') || 'System Manager';
}

function fr_logRefundHistory(entry) {
    const history = JSON.parse(localStorage.getItem('refundHistory')) || [];
    history.push({
        id: 'rh-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
        at: new Date().toISOString(),
        ...entry
    });
    localStorage.setItem('refundHistory', JSON.stringify(history));
    return history;
}

function getRefundHistory(filterFn) {
    const history = JSON.parse(localStorage.getItem('refundHistory')) || [];
    return filterFn ? history.filter(filterFn) : history;
}
function fr_getReadNotificationIds(userEmail) {
    const all = JSON.parse(localStorage.getItem('readRefundNotifications')) || {};
    return all[userEmail] || [];
}

function fr_getAllUserRefundNotifications(userEmail) {
    return getRefundHistory(h => h.action === 'Refunded' && h.userEmail === userEmail)
        .sort((a, b) => new Date(b.at) - new Date(a.at));
}

function fr_getUnreadRefundNotifications(userEmail) {
    const readIds = fr_getReadNotificationIds(userEmail);
    return fr_getAllUserRefundNotifications(userEmail).filter(n => !readIds.includes(n.id));
}

function fr_markRefundNotificationsRead(userEmail) {
    const all = JSON.parse(localStorage.getItem('readRefundNotifications')) || {};
    all[userEmail] = fr_getAllUserRefundNotifications(userEmail).map(n => n.id);
    localStorage.setItem('readRefundNotifications', JSON.stringify(all));
}

function fr_initNotifBell(userEmail) {
    const btn      = document.getElementById('notif-bell-btn');
    const dropdown = document.getElementById('notif-dropdown');
    const list     = document.getElementById('notif-list');
    const badge    = document.getElementById('notif-badge');
    if (!btn || !dropdown || !list || !userEmail) return;

    function render() {
        const unread = fr_getUnreadRefundNotifications(userEmail);
        const all    = fr_getAllUserRefundNotifications(userEmail);

        if (badge) {
            if (unread.length > 0) {
                badge.textContent   = unread.length > 9 ? '9+' : String(unread.length);
                badge.style.display = 'inline-flex';
            } else {
                badge.style.display = 'none';
            }
        }

        if (all.length === 0) {
            list.innerHTML = '<div class="notif-empty">No notifications yet.</div>';
            return;
        }

        list.innerHTML = all.slice(0, 10).map(n => {
            const when = new Date(n.at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
            return `
                <a class="notif-item" href="payment.html">
                    <i class="ti ti-receipt-refund"></i>
                    <div>
                        <p class="notif-item-title">Refund processed — ${n.event}</p>
                        <p class="notif-item-sub">&#8369;${fr_safeAmount(n.amount).toLocaleString()} &bull; ${when}</p>
                    </div>
                </a>`;
        }).join('');
    }

    btn.addEventListener('click', function (e) {
        e.stopPropagation();
        dropdown.classList.toggle('open');
        if (dropdown.classList.contains('open')) {
            fr_markRefundNotificationsRead(userEmail);
        }
        render();
    });

    document.addEventListener('click', function (e) {
        if (!dropdown.contains(e.target) && e.target !== btn) dropdown.classList.remove('open');
    });

    window.addEventListener('storage', function (e) {
        if (e.key === null || e.key === 'refundHistory' || e.key === 'readRefundNotifications') render();
    });

    render();
}
function fr_togglePasswordVisibility(inputId, btn) {
    const input = document.getElementById(inputId);
    if (!input) return;
    const nowVisible = input.type === 'password';
    input.type = nowVisible ? 'text' : 'password';
    btn.classList.toggle('is-visible', nowVisible);
    btn.setAttribute('aria-label', nowVisible ? 'Hide password' : 'Show password');
    btn.setAttribute('aria-pressed', nowVisible ? 'true' : 'false');
}

function fr_updateCurrentUser(patch) {
    const currentUser = JSON.parse(localStorage.getItem('currentUser'));
    if (!currentUser) return null;

    const updated = Object.assign({}, currentUser, patch);
    localStorage.setItem('currentUser', JSON.stringify(updated));

    if (currentUser.email !== 'admin@funrun.com') {
        const users = JSON.parse(localStorage.getItem('registeredUsers')) || [];
        const idx = users.findIndex(u => u.email === currentUser.email);
        if (idx !== -1) {
            users[idx] = Object.assign({}, users[idx], patch);
            localStorage.setItem('registeredUsers', JSON.stringify(users));
        }
    }

    const displayName = (updated.username && updated.username.trim())
        ? updated.username
        : (updated.firstName + ' ' + (updated.surname || '')).trim();
    localStorage.setItem('username', displayName);

    return updated;
}

function fr_verifyCurrentPassword(email, password) {
    if (email === 'admin@funrun.com') return password === 'admin123';
    const users = JSON.parse(localStorage.getItem('registeredUsers')) || [];
    const user = users.find(u => u.email === email);
    return !!user && user.password === password;
}

const FR_WATCHED_KEYS = ['userActivities', 'events', 'pastEvents', 'eventOverrides', 'deletedDefaultIds', 'userCertificates', 'refundHistory'];

function fr_watchForUpdates(callback, options) {
    const pollMs = (options && options.pollMs) || 15000;

    window.addEventListener('storage', function (e) {
        if (e.key === null || FR_WATCHED_KEYS.includes(e.key)) {
            callback('storage:' + (e.key || 'all'));
        }
    });

    let lastSnapshot = JSON.stringify(loadCustomEvents()) + '|' + JSON.stringify(loadPastEvents());
    setInterval(function () {
        processEventExpiration();
        const snapshot = JSON.stringify(loadCustomEvents()) + '|' + JSON.stringify(loadPastEvents());
        if (snapshot !== lastSnapshot) {
            lastSnapshot = snapshot;
            callback('expiry-check');
        }
    }, pollMs);
}
