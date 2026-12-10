export default function Alert({ type = 'error', message, onClose }) {
  if (!message) return null;
  const alertType = ['success', 'warning'].includes(type) ? type : 'error';
  return (
    <div
      className={`app-alert app-alert-${alertType} mb-4 flex items-start justify-between gap-3 px-4 py-3 text-sm`}
      role="alert"
    >
      <span>{message}</span>
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Dismiss alert"
          className="ios-icon-btn text-lg leading-none opacity-70 hover:opacity-100"
        >
          ×
        </button>
      )}
    </div>
  );
}
