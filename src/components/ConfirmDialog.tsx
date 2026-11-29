'use client';

import { useEffect, useId, useRef, useState, type ReactNode } from 'react';

type ConfirmDialogProps = {
  open: boolean;
  title: string;
  message: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  /** Acción destructiva (retirar, eliminar…): el foco inicial queda en «Cancelar». */
  destructive?: boolean;
  /** Si devuelve una promesa, los botones se bloquean hasta que termine. */
  onConfirm: () => void | Promise<void>;
  onCancel: () => void;
};

/**
 * Confirmación modal accesible. Reemplaza a window.confirm: usa <dialog>, así que
 * el navegador atrapa el foco, cierra con Esc y marca el resto de la página como
 * inerte. Quien lo usa controla `open`: tras confirmar o cancelar debe ponerlo en false.
 */
export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Confirmar',
  cancelLabel = 'Cancelar',
  destructive = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const [busy, setBusy] = useState(false);
  const titleId = useId();
  const messageId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  const confirm = async () => {
    setBusy(true);
    try {
      await onConfirm();
    } finally {
      setBusy(false);
    }
  };

  return (
    <dialog
      ref={ref}
      className="avd"
      aria-labelledby={titleId}
      aria-describedby={messageId}
      // Esc: se evita el cierre nativo y se avisa, para que `open` siga siendo la única fuente de verdad.
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onCancel();
      }}
      onClick={(event) => {
        if (event.target === ref.current && !busy) onCancel();
      }}
    >
      <div className="in2">
        <h2 id={titleId}>{title}</h2>
        <div id={messageId} className="mu">{message}</div>
        <div className="actsrow">
          <button
            className="btn2"
            type="button"
            autoFocus={destructive}
            disabled={busy}
            onClick={onCancel}
          >
            {cancelLabel}
          </button>
          <button
            className={destructive ? 'btn danger' : 'btn'}
            type="button"
            autoFocus={!destructive}
            disabled={busy}
            onClick={() => void confirm()}
          >
            {busy ? 'Un momento…' : confirmLabel}
          </button>
        </div>
      </div>
    </dialog>
  );
}
