import { STATUSES } from '../utils/constants.js';
import { formatDate, isSafeUrl } from '../utils/format.js';

export default function ApplicationCard({ application, isDragging, onDragStart, onDragEnd, onMove, onEdit, onDelete }) {
  const { id, company, role, status, location, jobUrl, appliedDate, followUpDate, isOverdue } = application;

  return (
    <article
      className={`card${isDragging ? ' card-dragging' : ''}${isOverdue ? ' card-overdue' : ''}`}
      draggable
      onDragStart={(e) => onDragStart(e, id)}
      onDragEnd={onDragEnd}
    >
      <header className="card-head">
        <div>
          <h3 className="card-company">{company}</h3>
          <p className="card-role">{role}</p>
        </div>
        {isSafeUrl(jobUrl) && (
          <a className="card-link" href={jobUrl} target="_blank" rel="noopener noreferrer" aria-label={`Open job posting for ${company}`} title="Open job posting">
            ↗
          </a>
        )}
      </header>

      <ul className="card-meta">
        {location && <li>📍 {location}</li>}
        {appliedDate && <li>Applied {formatDate(appliedDate)}</li>}
        {followUpDate && (
          <li className={isOverdue ? 'overdue-text' : ''}>
            {isOverdue ? '⚠ Follow-up overdue: ' : 'Follow up: '}
            {formatDate(followUpDate)}
          </li>
        )}
      </ul>

      <footer className="card-actions">
        {/* A dropdown as well as drag & drop: drag does not work on touch screens or with a keyboard. */}
        <select
          className="status-select"
          value={status}
          onChange={(e) => onMove(id, e.target.value)}
          aria-label={`Change status of ${company}`}
        >
          {STATUSES.map((s) => (
            <option key={s.key} value={s.key}>{s.label}</option>
          ))}
        </select>
        <button type="button" className="icon-btn" onClick={() => onEdit(application)} aria-label={`Edit ${company}`} title="Edit">
          ✎
        </button>
        <button type="button" className="icon-btn icon-btn-danger" onClick={() => onDelete(application)} aria-label={`Delete ${company}`} title="Delete">
          🗑
        </button>
      </footer>
    </article>
  );
}
