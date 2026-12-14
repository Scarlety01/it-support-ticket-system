import { useEffect, useMemo, useState } from 'react';
import {
  LayoutDashboard, Ticket, PlusCircle, Users, Search, Menu, X,
  Monitor, Clock3, CheckCircle2, AlertCircle, Trash2, Pencil,
  RefreshCw, Headset, RotateCcw, LogOut, LockKeyhole, Bell, CheckCheck

} from 'lucide-react';
import './App.css';
const API_URL = 'https://backend-production-561e096f.up.railway.app';

const STATUSES = ['Open', 'In Progress', 'Resolved', 'Pending'];
const CATEGORIES = ['Network', 'Hardware', 'Software', 'Account', 'Other'];
const PRIORITIES = ['Low', 'Medium', 'High'];

const emptyTicketForm = {
  title: '',
  description: '',
  category: 'Network',
  priority: 'Medium',
  status: 'Open',
  requester_id: ''
};

const emptyUserForm = {
  name: '',
  email: '',
  password: '',
  department: 'General',
  role: 'Employee'
};


const API_URL = 'https://backend-production-561e096f.up.railway.app';

async function api(path, options = {}) {
  const token = localStorage.getItem('authToken');

  const response = await fetch(`${API_URL}/api${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {})
    }
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || 'Request failed');
  }

  return data;
}


  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (response.status === 401) {
      localStorage.removeItem('authToken');
      window.dispatchEvent(new Event('auth-expired'));
    }
    throw new Error(data.message || 'Request failed');
  }
  return data;
}

function App() {
  const [token, setToken] = useState(() => localStorage.getItem('authToken') || '');
  const [currentUser, setCurrentUser] = useState(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [loginLoading, setLoginLoading] = useState(false);

  const [page, setPage] = useState('Dashboard');
  const [tickets, setTickets] = useState([]);
  const [users, setUsers] = useState([]);
  const [form, setForm] = useState(emptyTicketForm);
  const [userForm, setUserForm] = useState(emptyUserForm);
  const [editingId, setEditingId] = useState(null);

  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [pageNumber, setPageNumber] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [historyTicket, setHistoryTicket] = useState(null);
  const [historyRows, setHistoryRows] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notificationOpen, setNotificationOpen] = useState(false);

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [mobileOpen, setMobileOpen] = useState(false);

  const role = currentUser?.role || '';
  const isEmployee = role === 'Employee';
  const canManageTickets = role === 'IT Support' || role === 'Admin';
  const isAdmin = role === 'Admin';
  const canViewUsers = canManageTickets;

  const notify = (message) => {
    setNotice(message);
    window.setTimeout(() => setNotice(''), 3000);
  };

  const logout = () => {
    localStorage.removeItem('authToken');
    setToken('');
    setCurrentUser(null);
    setTickets([]);
    setUsers([]);
    setPage('Dashboard');
    setError('');
    setNotice('');
    setLoginForm({ email: '', password: '' });
  };

  const loadData = async () => {
    if (!currentUser) return;
    setLoading(true);
    setError('');
    try {
      const ticketData = await api('/tickets');
      setTickets(Array.isArray(ticketData) ? ticketData : []);
      if (role === 'IT Support' || role === 'Admin') {
        const userData = await api('/users');
        setUsers(Array.isArray(userData) ? userData : []);
      } else {
        setUsers([]);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Restore the signed-in session when the page is refreshed.
  useEffect(() => {
    let active = true;
    const restoreSession = async () => {
      const savedToken = localStorage.getItem('authToken');
      if (!savedToken) {
        if (active) setAuthChecking(false);
        return;
      }
      try {
        const result = await api('/auth/me');
        const user = result.user || result;
        if (active) {
          setToken(savedToken);
          setCurrentUser(user);
        }
      } catch {
        localStorage.removeItem('authToken');
        if (active) {
          setToken('');
          setCurrentUser(null);
        }
      } finally {
        if (active) setAuthChecking(false);
      }
    };
    restoreSession();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (currentUser) loadData();
  }, [currentUser?.id, currentUser?.role]);

  useEffect(() => {
    const onExpired = () => {
      setToken('');
      setCurrentUser(null);
      setTickets([]);
      setUsers([]);
      setError('Your session expired. Please sign in again.');
    };
    window.addEventListener('auth-expired', onExpired);
    return () => window.removeEventListener('auth-expired', onExpired);
  }, []);

  const handleLogin = async (event) => {
    event.preventDefault();
    setLoginLoading(true);
    setError('');
    try {
      const result = await api('/auth/login', {
        method: 'POST',
        body: JSON.stringify(loginForm)
      });
      const receivedToken = result.token || result.accessToken;
      const user = result.user || result.data?.user;
      if (!receivedToken || !user) {
        throw new Error('Login response did not include a token and user.');
      }
      localStorage.setItem('authToken', receivedToken);
      setToken(receivedToken);
      setCurrentUser(user);
      setPage('Dashboard');
      setLoginForm({ email: '', password: '' });
      notify('Signed in successfully.');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoginLoading(false);
    }
  };

  const stats = useMemo(() => ({
    total: tickets.length,
    open: tickets.filter(t => t.status === 'Open').length,
    progress: tickets.filter(t => t.status === 'In Progress').length,
    resolved: tickets.filter(t => t.status === 'Resolved').length,
    pending: tickets.filter(t => t.status === 'Pending').length,
    highPriority: tickets.filter(t => t.priority === 'High').length,
    network: tickets.filter(t => t.category === 'Network').length,
    hardware: tickets.filter(t => t.category === 'Hardware').length
  }), [tickets]);

  const visibleTickets = useMemo(() => tickets.filter(ticket => {
    const text = [
      ticket.title || '', ticket.category || '',
      ticket.requester_name || '', ticket.description || '',
      `#${String(ticket.id).padStart(3, '0')}`
    ].join(' ').toLowerCase();
    return text.includes(search.trim().toLowerCase()) &&
      (filter === 'All' || ticket.status === filter) &&
      (categoryFilter === 'All' || ticket.category === categoryFilter) &&
      (priorityFilter === 'All' || ticket.priority === priorityFilter);
  }), [tickets, search, filter, categoryFilter, priorityFilter]);

  const totalPages = Math.max(1, Math.ceil(visibleTickets.length / pageSize));
  const paginatedTickets = visibleTickets.slice((pageNumber - 1) * pageSize, pageNumber * pageSize);

  useEffect(() => { setPageNumber(1); }, [search, filter, categoryFilter, priorityFilter, pageSize]);

  
const openHistory = async (ticket) => {
  setHistoryTicket(ticket);
  setHistoryRows([]);
  setHistoryLoading(true);
  setError('');
  setPage('Ticket History');

  try {
    const result = await api(`/tickets/${ticket.id}/history`);

    // Backend { ticket_id, history: [...] } эсвэл массив буцаасан аль ч хэлбэрийг дэмжинэ.
    const rows = Array.isArray(result)
      ? result
      : Array.isArray(result.history)
        ? result.history
        : [];

    setHistoryRows(rows);
  } catch (err) {
    setError(err.message);
  } finally {
    setHistoryLoading(false);
  }
};

  const hasActiveFilters = search.trim() !== '' || filter !== 'All' ||
    categoryFilter !== 'All' || priorityFilter !== 'All';

  const resetFilters = () => {
    setSearch('');
    setFilter('All');
    setCategoryFilter('All');
    setPriorityFilter('All');
  };

  const openCreate = () => {
    setForm(emptyTicketForm);
    setEditingId(null);
    setPage('Create Ticket');
  };

  const handleTicketSubmit = async (event) => {
    event.preventDefault();
    if (!form.title.trim()) {
      setError('Ticket title is required.');
      return;
    }
    if (editingId && !canManageTickets) {
      setError('You do not have permission to edit tickets.');
      return;
    }

    setSaving(true);
    setError('');
    try {
      const payload = {
        title: form.title.trim(),
        description: form.description.trim(),
        category: form.category,
        priority: form.priority
      };
      if (editingId && canManageTickets) {
        payload.status = form.status;
        if (form.requester_id) payload.requester_id = Number(form.requester_id);
        await api(`/tickets/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify(payload)
        });
        notify('Ticket updated successfully.');
      } else {
        await api('/tickets', {
          method: 'POST',
          body: JSON.stringify(payload)
        });
        notify('Your ticket has been submitted.');
      }
      setForm(emptyTicketForm);
      setEditingId(null);
      await loadData();
      setPage('Tickets');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (ticket) => {
    if (!canManageTickets) return;
    setForm({
      title: ticket.title || '',
      description: ticket.description || '',
      category: ticket.category || 'Other',
      priority: ticket.priority || 'Medium',
      status: ticket.status || 'Open',
      requester_id: ticket.requester_id ? String(ticket.requester_id) : ''
    });
    setEditingId(ticket.id);
    setPage('Create Ticket');
  };

  const changeStatus = async (id, status) => {
    if (!canManageTickets) return;
    try {
      await api(`/tickets/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status })
      });
      await loadData();
      notify('Ticket status updated.');
    } catch (err) {
      setError(err.message);
    }
  };

  const deleteTicket = async (id) => {
    if (!isAdmin) return;
    if (!window.confirm('Delete this ticket? This cannot be undone.')) return;
    try {
      await api(`/tickets/${id}`, { method: 'DELETE' });
      await loadData();
      notify('Ticket deleted.');
    } catch (err) {
      setError(err.message);
    }
  };

  const addUser = async (event) => {
    event.preventDefault();
    if (!isAdmin) return;
    setError('');
    try {
      await api('/users', {
        method: 'POST',
        body: JSON.stringify(userForm)
      });
      setUserForm(emptyUserForm);
      await loadData();
      notify('User added successfully.');
    } catch (err) {
      setError(err.message);
    }
  };

  const deleteUser = async (id) => {
    if (!isAdmin) return;
    if (!window.confirm('Delete this user? Related tickets will remain without a requester.')) return;
    try {
      await api(`/users/${id}`, { method: 'DELETE' });
      await loadData();
      notify('User deleted.');
    } catch (err) {
      setError(err.message);
    }
  };

const loadNotifications = async () => {
  try {
    const data = await api('/notifications');
    setNotifications(
      Array.isArray(data.notifications) ? data.notifications : []
    );
    setUnreadCount(Number(data.unreadCount || 0));
  } catch (err) {
    console.error('Notifications error:', err);
  }
};

const markNotificationRead = async (id) => {
  try {
    await api(`/notifications/${id}/read`, {
      method: 'PATCH'
    });
    await loadNotifications();
  } catch (err) {
    notify(err.message);
  }
};

const markAllNotificationsRead = async () => {
  try {
    await api('/notifications/read-all', {
      method: 'PATCH'
    });
    await loadNotifications();
  } catch (err) {
    notify(err.message);
  }
};
useEffect(() => {
  if (!currentUser) return;

  loadNotifications();

  const interval = window.setInterval(() => {
    loadNotifications();
  }, 30000);

  return () => window.clearInterval(interval);
}, [currentUser]);

  const navItems = [
    { name: 'Dashboard', icon: LayoutDashboard },
    { name: 'Tickets', icon: Ticket },
    { name: 'Create Ticket', icon: PlusCircle },
    ...(canViewUsers ? [{ name: 'Users', icon: Users }] : [])
  ];

  if (authChecking) {
    return <div className="auth-loading"><RefreshCw className="spin" /> Checking your session...</div>;
  }

  if (!token || !currentUser) {
    return (
      <div className="login-page">
        <section className="login-card">
          <div className="login-brand-icon"><Headset size={28} /></div>
          <span className="eyebrow">IT SUPPORT PORTAL</span>
          <h1>Welcome back</h1>
          <p>Sign in to manage your IT support requests.</p>

          {error && <div className="alert error-alert"><AlertCircle size={18} /><span>{error}</span></div>}

          <form className="login-form" onSubmit={handleLogin}>
            <label className="field">
              Email address
              <input
                type="email"
                autoComplete="username"
                required
                value={loginForm.email}
                onChange={e => setLoginForm({ ...loginForm, email: e.target.value })}
                placeholder="you@example.com"
              />
            </label>
            <label className="field">
              Password
              <input
                type="password"
                autoComplete="current-password"
                required
                value={loginForm.password}
                onChange={e => setLoginForm({ ...loginForm, password: e.target.value })}
                placeholder="Enter your password"
              />
            </label>
            <button className="primary-button login-submit" disabled={loginLoading}>
              <LockKeyhole size={17} />
              {loginLoading ? 'Signing in...' : 'Sign in'}
            </button>
          </form>
          <div className="login-footnote">Use the account provided by your IT administrator.</div>
        </section>
      </div>
    );
  }

  return (
    <div className="app-shell">
      {mobileOpen && <button className="mobile-backdrop" onClick={() => setMobileOpen(false)} aria-label="Close menu" />}

      <aside className={`sidebar ${mobileOpen ? 'sidebar-open' : ''}`}>
        <div className="brand">
          <div className="brand-icon"><Headset size={22} /></div>
          <div><strong>IT Support</strong><span>Ticket Management</span></div>
          <button className="mobile-close" onClick={() => setMobileOpen(false)} aria-label="Close"><X /></button>
        </div>

        <div className="nav-label">WORKSPACE</div>
        <nav>
          {navItems.map(item => {
            const Icon = item.icon;
            return (
              <button
                key={item.name}
                className={`nav-item ${page === item.name ? 'active' : ''}`}
                onClick={() => { setPage(item.name); setMobileOpen(false); }}
              >
                <Icon size={18} />
                <span>{item.name}</span>
                {item.name === 'Tickets' && <span className="nav-count">{tickets.length}</span>}
              </button>
            );
          })}
        </nav>

        <div className="sidebar-bottom">
          <div className="support-card">
            <div className="support-icon"><Monitor size={18} /></div>
            <strong>Need help?</strong>
            <span>Contact your IT team for assistance.</span>
          </div>
          <div className="profile">
            <div className="avatar">{(currentUser.name || 'U').charAt(0).toUpperCase()}</div>
            <div className="profile-details">
              <strong>{currentUser.name}</strong>
              <span>{currentUser.role}</span>
            </div>
            <button className="icon-button logout-button" onClick={logout} title="Sign out" aria-label="Sign out"><LogOut size={17} /></button>
          </div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <button className="menu-button" onClick={() => setMobileOpen(true)} aria-label="Open menu"><Menu /></button>
          <div className="breadcrumb">Workspace <span>/</span> <strong>{page}</strong></div>
          <div className="topbar-actions">
            <span className="system-status"><i /> System online</span>

<div className="notification-wrapper">
  <button
    className="notification-button"
    onClick={() => {
      setNotificationOpen(!notificationOpen);
      if (!notificationOpen) loadNotifications();
    }}
    aria-label="Notifications"
  >
    <Bell size={20} />
    {unreadCount > 0 && (
      <span className="notification-badge">
        {unreadCount > 99 ? '99+' : unreadCount}
      </span>
    )}
  </button>

  {notificationOpen && (
    <div className="notification-dropdown">
      <div className="notification-header">
        <strong>Notifications</strong>
        {unreadCount > 0 && (
          <button onClick={markAllNotificationsRead}>
            <CheckCheck size={15} />
            Mark all read
          </button>
        )}
      </div>

      {notifications.length === 0 ? (
        <p className="notification-empty">No notifications yet.</p>
      ) : (
        <div className="notification-list">
          {notifications.map(item => (
            <button
              key={item.id}
              className={`notification-item ${!item.is_read ? 'unread' : ''}`}
              onClick={() => {
                if (!item.is_read) markNotificationRead(item.id);
              }}
            >
              <span className="notification-message">{item.message}</span>
              <small>
                {new Date(item.created_at).toLocaleString()}
              </small>
            </button>
          ))}
        </div>
      )}
    </div>
  )}
</div>

            <span className="top-user-name">{currentUser.name}</span>
            <div className="top-avatar">{(currentUser.name || 'U').charAt(0).toUpperCase()}</div>
          </div>
        </header>

        <div className="page-content">
          {error && <div className="alert error-alert"><AlertCircle size={18} /><span>{error}</span><button onClick={() => setError('')}><X size={16} /></button></div>}
          {notice && <div className="alert success-alert"><CheckCircle2 size={18} />{notice}</div>}

          {page === 'Dashboard' && (
            <>
              <div className="page-heading">
                <div><span className="eyebrow">OVERVIEW</span><h1>{isEmployee ? 'My Support Dashboard' : 'IT Support Dashboard'}</h1><p>{isEmployee ? 'Track the progress of your support requests.' : 'Monitor and manage IT support requests.'}</p></div>
                <button className="primary-button" onClick={openCreate}><PlusCircle size={17} /> Create Ticket</button>
              </div>
              <section className="stats-grid">
                <StatCard title="Total Tickets" value={stats.total} icon={Ticket} tone="blue" />
                <StatCard title="Open Tickets" value={stats.open} icon={AlertCircle} tone="orange" />
                <StatCard title="In Progress" value={stats.progress} icon={Clock3} tone="purple" />
                <StatCard title="Resolved" value={stats.resolved} icon={CheckCircle2} tone="green" />
                <StatCard title="Pending Tickets" value={stats.pending} icon={Clock3} tone="pink" />
              </section>
              <section className="stats-grid secondary-stats">
                <StatCard title="High Priority" value={stats.highPriority} icon={AlertCircle} tone="orange" />
                <StatCard title="Network Issues" value={stats.network} icon={Monitor} tone="blue" />
                <StatCard title="Hardware Issues" value={stats.hardware} icon={Ticket} tone="purple" />
              </section>
              <section className="panel">
                <div className="panel-heading">
                  <div><h2>{isEmployee ? 'My Recent Tickets' : 'Recent Tickets'}</h2><p>Latest support requests</p></div>
                  <button className="text-button" onClick={() => setPage('Tickets')}>View all tickets →</button>
                </div>
                <TicketTable tickets={tickets.slice(0, 5)} canManage={canManageTickets} canDelete={isAdmin} onStatus={changeStatus} onEdit={startEdit} onDelete={deleteTicket} onHistory={openHistory} />
              </section>
            </>
          )}

          {page === 'Tickets' && (
            <>
              <div className="page-heading">
                <div><span className="eyebrow">TICKET MANAGEMENT</span><h1>{isEmployee ? 'My Tickets' : 'All Tickets'}</h1><p>{isEmployee ? 'View the requests you have submitted.' : 'Search, filter and manage support requests.'}</p></div>
                <button className="primary-button" onClick={openCreate}><PlusCircle size={17} /> Create Ticket</button>
              </div>
              <section className="panel">
                <div className="filter-heading">
                  <div><h2>Filter Tickets</h2><p>Find tickets using the filters below.</p></div>
                  <span className="result-count">{visibleTickets.length} of {tickets.length} tickets</span>
                </div>
                <div className="toolbar">
                  <div className="search-box"><Search size={17} /><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search by title, ID, category or requester..." /></div>
                  <select value={filter} onChange={e => setFilter(e.target.value)} aria-label="Filter by status"><option value="All">All Statuses</option>{STATUSES.map(s => <option key={s}>{s}</option>)}</select>
                  <select value={categoryFilter} onChange={e => setCategoryFilter(e.target.value)} aria-label="Filter by category"><option value="All">All Categories</option>{CATEGORIES.map(c => <option key={c}>{c}</option>)}</select>
                  <select value={priorityFilter} onChange={e => setPriorityFilter(e.target.value)} aria-label="Filter by priority"><option value="All">All Priorities</option>{PRIORITIES.map(p => <option key={p}>{p}</option>)}</select>
                  <button className="secondary-button reset-button" onClick={resetFilters} disabled={!hasActiveFilters}><RotateCcw size={15} /> Reset</button>
                  <button className="secondary-button refresh-button" onClick={loadData} disabled={loading}><RefreshCw size={15} className={loading ? 'spin' : ''} /> Refresh</button>
                </div>
                <TicketTable tickets={paginatedTickets} canManage={canManageTickets} canDelete={isAdmin} onStatus={changeStatus} onEdit={startEdit} onDelete={deleteTicket} onHistory={openHistory} />
                <div className="pagination-bar">
                  <span>Showing {visibleTickets.length ? (pageNumber - 1) * pageSize + 1 : 0}–{Math.min(pageNumber * pageSize, visibleTickets.length)} of {visibleTickets.length}</span>
                  <label>Rows <select value={pageSize} onChange={e => setPageSize(Number(e.target.value))}><option value="5">5</option><option value="10">10</option><option value="20">20</option></select></label>
                  <button className="secondary-button" disabled={pageNumber <= 1} onClick={() => setPageNumber(p => p - 1)}>Previous</button>
                  <span>Page {pageNumber} / {totalPages}</span>
                  <button className="secondary-button" disabled={pageNumber >= totalPages} onClick={() => setPageNumber(p => p + 1)}>Next</button>
                </div>
              </section>
            </>
          )}

          {page === 'Create Ticket' && (
            <>
              <div className="page-heading"><div><span className="eyebrow">TICKET FORM</span><h1>{editingId ? 'Edit Ticket' : 'Create New Ticket'}</h1><p>{isEmployee ? 'Describe the issue you need help with.' : 'Enter the details of the support request.'}</p></div></div>
              <section className="panel form-panel">
                <form onSubmit={handleTicketSubmit} className="form-grid">
                  <label className="field full-field">Ticket title *
                    <input required maxLength="200" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="e.g. Cannot connect to office Wi-Fi" />
                  </label>
                  <label className="field full-field">Description
                    <textarea rows="4" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Describe the issue..." />
                  </label>
                  <label className="field">Category
                    <select value={form.category} onChange={e => setForm({ ...form, category: e.target.value })}>{CATEGORIES.map(c => <option key={c}>{c}</option>)}</select>
                  </label>
                  <label className="field">Priority
                    <select value={form.priority} onChange={e => setForm({ ...form, priority: e.target.value })}>{PRIORITIES.map(p => <option key={p}>{p}</option>)}</select>
                  </label>

                  {canManageTickets && editingId && (
                    <>
                      <label className="field">Status
                        <select value={form.status} onChange={e => setForm({ ...form, status: e.target.value })}>{STATUSES.map(s => <option key={s}>{s}</option>)}</select>
                      </label>
                      <label className="field">Requester
                        <select value={form.requester_id} onChange={e => setForm({ ...form, requester_id: e.target.value })}>
                          <option value="">Unassigned</option>{users.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
                        </select>
                      </label>
                    </>
                  )}
                  <div className="form-actions full-field">
                    <button type="button" className="secondary-button" onClick={() => { setForm(emptyTicketForm); setEditingId(null); setPage('Tickets'); }}>Cancel</button>
                    <button className="primary-button" disabled={saving}>{saving ? 'Saving...' : editingId ? 'Save Changes' : 'Submit Ticket'}</button>
                  </div>
                </form>
              </section>
            </>
          )}

          {page === 'Ticket History' && historyTicket && (
            <section className="panel">
              <div className="panel-heading">
                <div><span className="eyebrow">AUDIT TRAIL</span><h2>Ticket #{String(historyTicket.id).padStart(3, '0')} History</h2><p>{historyTicket.title}</p></div>
                <button className="secondary-button" onClick={() => setPage('Tickets')}>Back to tickets</button>
              </div>
              {historyLoading ? <div className="loading">Loading activity...</div> : (
                <div className="activity-list">
                  {historyRows.map(row => <article className="activity-item" key={row.id}>
                    <div className="activity-dot" />
                    <div><strong>{row.actor_name || 'Former user'} · {row.action.replaceAll('_', ' ')}</strong>
                      <p>{row.old_value ? `${row.old_value} → ` : ''}{row.new_value || '—'}</p>
                      <time>{new Date(row.created_at).toLocaleString()}</time>
                    </div>
                  </article>)}
                  {!historyRows.length && <p className="empty-state">No activity has been recorded yet.</p>}
                </div>
              )}
            </section>
          )}

          {page === 'Users' && canViewUsers && (
            <>
              <div className="page-heading"><div><span className="eyebrow">DIRECTORY</span><h1>Users</h1><p>Manage employees and support team members.</p></div></div>
              {isAdmin && (
                <section className="panel form-panel">
                  <div className="panel-heading"><div><h2>Add User</h2><p>Create a user account for the ticket portal.</p></div></div>
                  <form className="user-form" onSubmit={addUser}>
                    <label className="field">Full name<input required value={userForm.name} onChange={e => setUserForm({ ...userForm, name: e.target.value })} placeholder="Full name" /></label>
                    <label className="field">Email<input required type="email" value={userForm.email} onChange={e => setUserForm({ ...userForm, email: e.target.value })} placeholder="name@example.com" /></label>
                    <label className="field">Temporary password<input required type="password" minLength="8" autoComplete="new-password" value={userForm.password} onChange={e => setUserForm({ ...userForm, password: e.target.value })} placeholder="At least 8 characters" /></label>
                    <label className="field">Department<input value={userForm.department} onChange={e => setUserForm({ ...userForm, department: e.target.value })} /></label>
                    <label className="field">Role<select value={userForm.role} onChange={e => setUserForm({ ...userForm, role: e.target.value })}><option>Employee</option><option>IT Support</option><option>Admin</option></select></label>
                    <button className="primary-button"><PlusCircle size={16} /> Add User</button>
                  </form>
                </section>
              )}
              <section className="panel">
                <div className="panel-heading"><div><h2>Team Directory</h2><p>{users.length} registered users</p></div></div>
                <div className="table-wrap"><table>
                  <thead><tr><th>USER</th><th>EMAIL</th><th>DEPARTMENT</th><th>ROLE</th>{isAdmin && <th>ACTION</th>}</tr></thead>
                  <tbody>
                    {users.map(user => <tr key={user.id}>
                      <td><div className="user-cell"><span className="small-avatar">{(user.name || 'U').charAt(0).toUpperCase()}</span><strong>{user.name}</strong></div></td>
                      <td>{user.email}</td><td>{user.department}</td><td><span className="role-pill">{user.role}</span></td>
                      {isAdmin && <td><button className="icon-button danger" onClick={() => deleteUser(user.id)} aria-label={`Delete ${user.name}`}><Trash2 size={16} /></button></td>}
                    </tr>)}
                    {users.length === 0 && <tr><td colSpan={isAdmin ? 5 : 4} className="empty-state">No users found.</td></tr>}
                  </tbody>
                </table></div>
              </section>
            </>
          )}

          {loading && <div className="loading"><RefreshCw className="spin" size={18} /> Loading data...</div>}
        </div>
      </main>
    </div>
  );
}

function StatCard({ title, value, icon: Icon, tone }) {
  return <article className="stat-card"><div className={`stat-icon ${tone}`}><Icon size={19} /></div><span>{title}</span><strong>{value}</strong></article>;
}

function TicketTable({ tickets, canManage, canDelete, onStatus, onEdit, onDelete, onHistory }) {
  return (
    <div className="table-wrap">
      <table>
        <thead><tr><th>TICKET</th><th>CATEGORY</th><th>REQUESTER</th><th>PRIORITY</th><th>STATUS</th><th>ACTIONS</th></tr></thead>
        <tbody>
          {tickets.map(ticket => <tr key={ticket.id}>
            <td><div className="ticket-cell"><strong>#{String(ticket.id).padStart(3, '0')}</strong><span>{ticket.title}</span></div></td>
            <td><span className="category-pill">{ticket.category}</span></td>
            <td>{ticket.requester_name || 'Unassigned'}</td>
            <td><span className={`priority ${(ticket.priority || 'medium').toLowerCase()}`}>{ticket.priority}</span></td>
            <td>
              {canManage ? (
                <select className={`status-select ${(ticket.status || 'open').toLowerCase().replace(' ', '-')}`} value={ticket.status} onChange={e => onStatus(ticket.id, e.target.value)} aria-label={`Change status for ticket ${ticket.id}`}>
                  {STATUSES.map(s => <option key={s}>{s}</option>)}
                </select>
              ) : <span className={`status-label ${(ticket.status || 'open').toLowerCase().replace(' ', '-')}`}>{ticket.status}</span>}
            </td>
            <td><div className="actions">
              <button className="icon-button" onClick={() => onHistory(ticket)} aria-label="View ticket history" title="History"><Clock3 size={15} /></button>{canManage && <button className="icon-button" onClick={() => onEdit(ticket)} aria-label="Edit ticket"><Pencil size={15} /></button>}
              {canDelete && <button className="icon-button danger" onClick={() => onDelete(ticket.id)} aria-label="Delete ticket"><Trash2 size={15} /></button>}
            </div></td>
          </tr>)}
          {tickets.length === 0 && <tr><td colSpan={6} className="empty-state"><div className="empty-state-content"><Ticket size={28} /><strong>No tickets found</strong><span>Try changing your search or filter settings.</span></div></td></tr>}
        </tbody>
      </table>
    </div>
  );
}

export default App;
