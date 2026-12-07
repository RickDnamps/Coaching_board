import { create } from 'zustand';

export interface ToastMsg {
  id: number;
  text: string;
  kind: 'info' | 'error' | 'success';
}

export const useToasts = create<{ list: ToastMsg[] }>()(() => ({ list: [] }));

let n = 0;
export function toast(text: string, kind: ToastMsg['kind'] = 'info') {
  const id = ++n;
  useToasts.setState((s) => ({ list: [...s.list.slice(-2), { id, text, kind }] }));
  setTimeout(() => useToasts.setState((s) => ({ list: s.list.filter((t) => t.id !== id) })), 2600);
}
