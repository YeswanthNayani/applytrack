// Summary numbers from GET /api/stats (computed on the server with a MongoDB aggregation).
export default function StatsCards({ stats }) {
  const items = [
    { label: 'Total', value: stats?.total },
    { label: 'Active', value: stats?.active, hint: 'wishlist, applied, interview' },
    { label: 'Interviews', value: stats?.byStatus?.interview },
    { label: 'Offers', value: stats?.byStatus?.offer },
    { label: 'Applied (30 days)', value: stats?.appliedLast30Days },
    {
      label: 'Overdue follow-ups',
      value: stats?.overdueFollowUps,
      warn: (stats?.overdueFollowUps ?? 0) > 0,
    },
  ];

  return (
    <section className="stats" aria-label="Summary">
      {items.map((item) => (
        <div key={item.label} className={`stat${item.warn ? ' stat-warn' : ''}`} title={item.hint}>
          <span className="stat-value">{item.value ?? '–'}</span>
          <span className="stat-label">{item.label}</span>
        </div>
      ))}
    </section>
  );
}
