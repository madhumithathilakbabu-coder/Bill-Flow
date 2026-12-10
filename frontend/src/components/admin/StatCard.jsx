export default function StatCard({ title, value, note, icon: Icon }) {
  return (
    <div className="sa-stat-card">
      <div className="sa-stat-top">
        <span>{title}</span>
        {Icon && <Icon size={22} />}
      </div>

      <h2>{value}</h2>
      <small>{note}</small>
    </div>
  );
}