export default function PageHeader({
  title,
  subtitle,
  action,
  onAction
}) {
  return (
    <div className="sa-page-header">
      <div>
        <h1>{title}</h1>
        <p>{subtitle}</p>
      </div>

      {action && (
        <button className="sa-primary-btn" onClick={onAction}>
          + {action}
        </button>
      )}
    </div>
  );
}