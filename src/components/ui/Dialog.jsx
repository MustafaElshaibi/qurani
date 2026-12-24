import { useEffect, useRef } from "react";
import { useT } from "../../i18n/useT";
import { Button } from "./Button";

// The browser's own dialog: focus stays inside, Escape closes it.
export const Dialog = ({ open, onClose, label, className = "", children }) => {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (open && !el.open) el.showModal();
    if (!open && el.open) el.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      aria-label={label}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      className={`bg-surface text-ink ${className}`}
    >
      {open && children}
    </dialog>
  );
};

export const Confirm = ({ open, title, body, action, onConfirm, onClose }) => {
  const { t } = useT();
  return (
    <Dialog open={open} onClose={onClose} label={title} className="w-[min(26rem,calc(100vw-2rem))] rounded-2xl p-6">
      <h2 className="font-display text-xl font-semibold">{title}</h2>
      <p className="mt-2 text-sm text-muted">{body}</p>
      <div className="mt-6 flex justify-end gap-2">
        <Button look="quiet" onClick={onClose}>
          {t("cancel")}
        </Button>
        <Button
          look="danger"
          onClick={() => {
            onConfirm();
            onClose();
          }}
        >
          {action}
        </Button>
      </div>
    </Dialog>
  );
};
