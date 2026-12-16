import { useMemo, useState } from 'react';
import ApplicationCard from './ApplicationCard.jsx';
import { STATUSES } from '../utils/constants.js';

// Drag & drop uses the browser's built-in HTML5 API (no extra library).
// Dropping a card on a column simply calls onMove(id, newStatus), which sends a PATCH to the API.
export default function KanbanBoard({ applications, onMove, onEdit, onDelete }) {
  const [draggingId, setDraggingId] = useState(null);
  const [overStatus, setOverStatus] = useState(null);

  // { wishlist: [...], applied: [...], ... }
  const columns = useMemo(() => {
    const grouped = Object.fromEntries(STATUSES.map((s) => [s.key, []]));
    applications.forEach((app) => grouped[app.status]?.push(app));
    return grouped;
  }, [applications]);

  const handleDragStart = (e, id) => {
    e.dataTransfer.setData('text/plain', id);
    e.dataTransfer.effectAllowed = 'move';
    setDraggingId(id);
  };

  const handleDragEnd = () => {
    setDraggingId(null);
    setOverStatus(null);
  };

  const handleDrop = (e, status) => {
    e.preventDefault();
    const id = e.dataTransfer.getData('text/plain');
    const dropped = applications.find((a) => a.id === id);
    if (dropped && dropped.status !== status) onMove(id, status);
    handleDragEnd();
  };

  return (
    <div className="board">
      {STATUSES.map(({ key, label }) => (
        <section
          key={key}
          className={`column column-${key}${overStatus === key ? ' column-over' : ''}`}
          onDragOver={(e) => {
            e.preventDefault(); // required, otherwise the browser refuses the drop
            e.dataTransfer.dropEffect = 'move';
            if (overStatus !== key) setOverStatus(key);
          }}
          onDragLeave={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget)) setOverStatus(null);
          }}
          onDrop={(e) => handleDrop(e, key)}
          aria-label={`${label} column`}
        >
          <header className="column-head">
            <h2>{label}</h2>
            <span className="count">{columns[key].length}</span>
          </header>
          <div className="column-body">
            {columns[key].map((app) => (
              <ApplicationCard
                key={app.id}
                application={app}
                isDragging={draggingId === app.id}
                onDragStart={handleDragStart}
                onDragEnd={handleDragEnd}
                onMove={onMove}
                onEdit={onEdit}
                onDelete={onDelete}
              />
            ))}
            {columns[key].length === 0 && <p className="column-empty">Drop a card here</p>}
          </div>
        </section>
      ))}
    </div>
  );
}
