import { useEffect, useState } from 'react';
import { STATUSES } from '../utils/constants.js';
import { fromInputDate, toInputDate } from '../utils/format.js';
import { getErrorMessage } from '../api/client.js';

const EMPTY_FORM = {
  company: '',
  role: '',
  status: 'applied',
  location: '',
  jobUrl: '',
  appliedDate: '',
  followUpDate: '',
  notes: '',
};

// Used for both "Add" (application is null) and "Edit".
// onSave(payload, id?) must return a promise; if it throws, the error is shown inside the modal.
export default function ApplicationModal({ application, onSave, onClose }) {
  const isEdit = Boolean(application);
  const [form, setForm] = useState(() =>
    application
      ? {
          company: application.company,
          role: application.role,
          status: application.status,
          location: application.location || '',
          jobUrl: application.jobUrl || '',
          appliedDate: toInputDate(application.appliedDate),
          followUpDate: toInputDate(application.followUpDate),
          notes: application.notes || '',
        }
      : EMPTY_FORM
  );
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  // Close with the Escape key
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const handleChange = (e) => setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  // Dates: when editing, a cleared date must be sent as null so the server removes it.
  // When creating, an empty date is simply left out and the server applies its default.
  const dateValue = (value) => (value ? fromInputDate(value) : isEdit ? null : undefined);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      await onSave(
        {
          company: form.company,
          role: form.role,
          status: form.status,
          location: form.location,
          jobUrl: form.jobUrl,
          notes: form.notes,
          appliedDate: dateValue(form.appliedDate),
          followUpDate: dateValue(form.followUpDate),
        },
        application?.id
      );
      onClose();
    } catch (err) {
      setError(getErrorMessage(err));
      setSaving(false);
    }
  };

  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
        <header className="modal-head">
          <h2 id="modal-title">{isEdit ? 'Edit application' : 'Add application'}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">✕</button>
        </header>

        {error && <div className="alert alert-error" role="alert">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-grid">
            <label className="field">
              <span>Company *</span>
              <input name="company" value={form.company} onChange={handleChange} required maxLength={100} autoFocus />
            </label>
            <label className="field">
              <span>Role *</span>
              <input name="role" value={form.role} onChange={handleChange} required maxLength={100} />
            </label>
            <label className="field">
              <span>Status</span>
              <select name="status" value={form.status} onChange={handleChange}>
                {STATUSES.map((s) => (
                  <option key={s.key} value={s.key}>{s.label}</option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>Location</span>
              <input name="location" value={form.location} onChange={handleChange} maxLength={100} placeholder="Remote, Bengaluru…" />
            </label>
            <label className="field">
              <span>Applied date</span>
              <input type="date" name="appliedDate" value={form.appliedDate} onChange={handleChange} />
              {!isEdit && <small className="hint">Leave empty to use today (not for wishlist)</small>}
            </label>
            <label className="field">
              <span>Follow-up date</span>
              <input type="date" name="followUpDate" value={form.followUpDate} onChange={handleChange} />
            </label>
            <label className="field field-wide">
              <span>Job posting URL</span>
              <input type="url" name="jobUrl" value={form.jobUrl} onChange={handleChange} maxLength={500} placeholder="https://…" />
            </label>
            <label className="field field-wide">
              <span>Notes</span>
              <textarea name="notes" value={form.notes} onChange={handleChange} rows={4} maxLength={2000} />
            </label>
          </div>

          <footer className="modal-actions">
            <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving…' : isEdit ? 'Save changes' : 'Add application'}
            </button>
          </footer>
        </form>
      </div>
    </div>
  );
}
