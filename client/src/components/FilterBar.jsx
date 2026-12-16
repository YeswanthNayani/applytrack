// Search + "overdue only" toggle. The parent owns the state; this component only reports changes.
export default function FilterBar({ filters, onChange }) {
  const hasFilters = filters.search !== '' || filters.overdue;

  return (
    <div className="filter-bar">
      <input
        type="search"
        className="search-input"
        placeholder="Search company or role…"
        aria-label="Search applications"
        value={filters.search}
        onChange={(e) => onChange({ ...filters, search: e.target.value })}
        maxLength={100}
      />
      <label className="toggle">
        <input
          type="checkbox"
          checked={filters.overdue}
          onChange={(e) => onChange({ ...filters, overdue: e.target.checked })}
        />
        <span>Overdue follow-ups only</span>
      </label>
      {hasFilters && (
        <button type="button" className="btn btn-ghost" onClick={() => onChange({ search: '', overdue: false })}>
          Clear
        </button>
      )}
    </div>
  );
}
