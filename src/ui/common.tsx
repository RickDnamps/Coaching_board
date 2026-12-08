import { useEffect, useRef, type ReactNode } from 'react';
import { create } from 'zustand';
import { useToasts } from '../state/toast';

export function Sheet({ open, onClose, children, wide }: { open: boolean; onClose: () => void; children: ReactNode; wide?: boolean }) {
  // onClose change à chaque rendu du parent : on garde la dernière version sans se réinscrire,
  // sinon la feuille changerait de place dans la pile du bouton retour.
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  });
  useEffect(() => {
    if (!open) return;
    const close = () => closeRef.current();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close();
    window.addEventListener('keydown', onKey);
    const unregister = pushBack(close);
    return () => {
      window.removeEventListener('keydown', onKey);
      unregister();
    };
  }, [open]);
  if (!open) return null;
  return (
    <div className="scrim" onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="sheet" style={wide ? { width: 'min(760px, 100%)' } : undefined}>
        {children}
      </div>
    </div>
  );
}

export function Toasts() {
  const list = useToasts((s) => s.list);
  return (
    <div className="toasts">
      {list.map((t) => (
        <div key={t.id} className={'toast ' + t.kind}>
          {t.text}
        </div>
      ))}
    </div>
  );
}

export function Switch({ on, onChange }: { on: boolean; onChange: (v: boolean) => void }) {
  return <button className={'switch' + (on ? ' on' : '')} onClick={() => onChange(!on)} aria-pressed={on} />;
}

// --- Pile du bouton « retour » (Android) -----------------------------------
const backStack: (() => void)[] = [];
/** Enregistre une action pour le bouton retour ; renvoie la fonction de désinscription. */
export function pushBack(fn: () => void): () => void {
  backStack.push(fn);
  return () => {
    const i = backStack.lastIndexOf(fn);
    if (i >= 0) backStack.splice(i, 1);
  };
}
/** Exécute la dernière action de retour. Renvoie false s'il n'y en a pas. */
export function popBack(): boolean {
  const fn = backStack[backStack.length - 1];
  if (!fn) return false;
  fn();
  return true;
}

// --- Petite boîte de saisie (remplace window.prompt) --------------------------
interface PromptState {
  open: boolean;
  title: string;
  value: string;
  placeholder?: string;
  /** Un champ vidé renvoie '' (effacer) au lieu de null (annuler). */
  allowEmpty?: boolean;
  resolve?: (v: string | null) => void;
}
export const usePrompt = create<PromptState>()(() => ({ open: false, title: '', value: '' }));

export function askText(title: string, value = '', placeholder?: string, opts: { allowEmpty?: boolean } = {}): Promise<string | null> {
  return new Promise((resolve) => usePrompt.setState({ open: true, title, value, placeholder, allowEmpty: !!opts.allowEmpty, resolve }));
}

export function PromptHost() {
  const s = usePrompt();
  const close = (v: string | null) => {
    s.resolve?.(v);
    usePrompt.setState({ open: false, resolve: undefined });
  };
  return (
    <Sheet open={s.open} onClose={() => close(null)}>
      <h3 className="display">{s.title}</h3>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          close(s.value.trim() || (s.allowEmpty ? '' : null));
        }}
      >
        <div className="field">
          <input
            className="text-input"
            autoFocus
            value={s.value}
            placeholder={s.placeholder}
            onChange={(e) => usePrompt.setState({ value: e.target.value })}
          />
        </div>
        <div className="row end">
          <button type="button" className="btn ghost" onClick={() => close(null)}>
            Annuler
          </button>
          <button type="submit" className="btn primary">
            OK
          </button>
        </div>
      </form>
    </Sheet>
  );
}

// --- Confirmation -------------------------------------------------------------
interface ConfirmState {
  open: boolean;
  title: string;
  text?: string;
  ok: string;
  danger?: boolean;
  resolve?: (v: boolean) => void;
}
export const useConfirm = create<ConfirmState>()(() => ({ open: false, title: '', ok: 'OK' }));
export function confirmBox(title: string, text?: string, ok = 'Confirmer', danger = false): Promise<boolean> {
  return new Promise((resolve) => useConfirm.setState({ open: true, title, text, ok, danger, resolve }));
}
export function ConfirmHost() {
  const s = useConfirm();
  const close = (v: boolean) => {
    s.resolve?.(v);
    useConfirm.setState({ open: false, resolve: undefined });
  };
  return (
    <Sheet open={s.open} onClose={() => close(false)}>
      <h3 className="display">{s.title}</h3>
      {s.text && <p className="sub">{s.text}</p>}
      <div className="row end">
        <button className="btn ghost" onClick={() => close(false)}>
          Annuler
        </button>
        <button className={'btn ' + (s.danger ? 'danger' : 'primary')} onClick={() => close(true)}>
          {s.ok}
        </button>
      </div>
    </Sheet>
  );
}
