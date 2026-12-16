export function Confirm({ title, message, confirmLabel, onConfirm, onCancel }: {
  title: string;
  message: string;
  confirmLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <div className="modal-backdrop">
      <div className="modal" role="dialog" aria-label={title}>
        <h3>{title}</h3>
        <p className="confirm-text">{message}</p>
        <div className="choices">
          <button type="button" onClick={onConfirm} data-testid="confirm-yes">{confirmLabel}</button>
          <button type="button" className="secondary" onClick={onCancel} data-testid="confirm-no">Cancel</button>
        </div>
      </div>
    </div>
  );
}
