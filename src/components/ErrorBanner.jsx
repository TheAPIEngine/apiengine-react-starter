// ErrorBanner.jsx — Displays a dismissible error string. Renders nothing when message is null.
// Always populate message from e.apiMessage (set by client.js), never from e.message.

export default function ErrorBanner({ message, onDismiss }) {
  if (!message) return null;
  return (
    <div className="flex items-start gap-3 bg-red-50 border border-red-200 text-red-800 text-sm rounded-lg px-4 py-3">
      <span className="shrink-0 mt-0.5">⚠️</span>
      <span className="flex-1">{message}</span>
      {onDismiss && (
        <button
          onClick={onDismiss}
          className="shrink-0 text-red-400 hover:text-red-600 font-bold leading-none text-lg"
        >
          ×
        </button>
      )}
    </div>
  );
}
