export default function EmptyState({ title, description, action }) {
  return (
    <div className="empty-state">
      <div className="empty-gauge" aria-hidden="true"><span /></div>
      <h2>{title}</h2>
      <p>{description}</p>
      {action}
    </div>
  );
}
