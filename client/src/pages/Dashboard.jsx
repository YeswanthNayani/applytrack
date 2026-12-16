import { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { applicationsApi, statsApi } from '../api/services.js';
import { getErrorMessage } from '../api/client.js';
import useDebounce from '../hooks/useDebounce.js';
import StatsCards from '../components/StatsCards.jsx';
import FilterBar from '../components/FilterBar.jsx';
import KanbanBoard from '../components/KanbanBoard.jsx';
import ApplicationModal from '../components/ApplicationModal.jsx';

export default function Dashboard() {
  const { user, logout } = useAuth();

  const [applications, setApplications] = useState([]);
  const [stats, setStats] = useState(null);
  const [filters, setFilters] = useState({ search: '', overdue: false });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  // null = closed, {} = add form, { application } = edit form
  const [modal, setModal] = useState(null);

  const debouncedSearch = useDebounce(filters.search, 300);

  // If the user types quickly, several requests are in flight at once and they may finish out of order.
  // We only accept the response of the most recent request.
  const latestRequest = useRef(0);

  const loadApplications = useCallback(async () => {
    const requestId = ++latestRequest.current;
    try {
      const params = { limit: 100, sort: 'newest' };
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
      if (filters.overdue) params.overdue = 'true';

      const result = await applicationsApi.list(params);
      if (requestId !== latestRequest.current) return;
      setApplications(result.data);
      setError('');
    } catch (err) {
      if (requestId === latestRequest.current) setError(getErrorMessage(err));
    } finally {
      if (requestId === latestRequest.current) setLoading(false);
    }
  }, [debouncedSearch, filters.overdue]);

  const loadStats = useCallback(async () => {
    try {
      setStats(await statsApi.get());
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }, []);

  useEffect(() => {
    loadApplications();
  }, [loadApplications]);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  // Create or update from the modal. Errors are thrown so the modal can display them.
  const handleSave = async (payload, id) => {
    if (id) await applicationsApi.update(id, payload);
    else await applicationsApi.create(payload);
    await Promise.all([loadApplications(), loadStats()]);
  };

  // Moving a card (drag & drop or dropdown): update the screen first so it feels instant,
  // then tell the server. If the server rejects it, put the card back and show why.
  const handleMove = async (id, newStatus) => {
    const current = applications.find((a) => a.id === id);
    if (!current || current.status === newStatus) return;
    const oldStatus = current.status;

    setApplications((list) => list.map((a) => (a.id === id ? { ...a, status: newStatus } : a)));
    try {
      const updated = await applicationsApi.update(id, { status: newStatus });
      setApplications((list) => list.map((a) => (a.id === id ? updated : a)));
      loadStats();
    } catch (err) {
      setApplications((list) => list.map((a) => (a.id === id ? { ...a, status: oldStatus } : a)));
      setError(getErrorMessage(err));
    }
  };

  const handleDelete = async (application) => {
    if (!window.confirm(`Delete the application to ${application.company}?`)) return;
    try {
      await applicationsApi.remove(application.id);
      await Promise.all([loadApplications(), loadStats()]);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const filtersActive = filters.search !== '' || filters.overdue;

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">✓</span>
          ApplyTrack
        </div>
        <div className="topbar-right">
          <span className="muted user-name">Hi, {user.name}</span>
          <button type="button" className="btn btn-ghost" onClick={logout}>Log out</button>
        </div>
      </header>

      <main className="content">
        <div className="page-head">
          <div>
            <h1>Your pipeline</h1>
            <p className="muted">Drag a card to another column to update its status.</p>
          </div>
          <button type="button" className="btn btn-primary" onClick={() => setModal({})}>
            + Add application
          </button>
        </div>

        {error && (
          <div className="alert alert-error" role="alert">
            <span>{error}</span>
            <button type="button" className="alert-close" onClick={() => setError('')} aria-label="Dismiss">✕</button>
          </div>
        )}

        <StatsCards stats={stats} />
        <FilterBar filters={filters} onChange={setFilters} />

        {loading ? (
          <p className="muted center-text">Loading your applications…</p>
        ) : applications.length === 0 && !filtersActive ? (
          <div className="empty-state">
            <h2>No applications yet</h2>
            <p className="muted">Add your first one and start tracking your job search.</p>
            <button type="button" className="btn btn-primary" onClick={() => setModal({})}>
              + Add your first application
            </button>
          </div>
        ) : (
          <>
            {applications.length === 0 && filtersActive && (
              <p className="muted center-text">No applications match your filters.</p>
            )}
            <KanbanBoard
              applications={applications}
              onMove={handleMove}
              onEdit={(application) => setModal({ application })}
              onDelete={handleDelete}
            />
          </>
        )}
      </main>

      {modal && (
        <ApplicationModal
          application={modal.application || null}
          onSave={handleSave}
          onClose={() => setModal(null)}
        />
      )}
    </div>
  );
}
