export default function Notice({ title, children, onRetry }) {
  return (
    <div className="notice" role="alert">
      <div>
        <strong>{title}</strong>
        <p>{children}</p>
      </div>
      {onRetry && <button type="button" className="button" onClick={onRetry}>Try again</button>}
    </div>
  );
}
