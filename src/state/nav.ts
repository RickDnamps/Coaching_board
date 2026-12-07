import { create } from 'zustand';

export type Route =
  | { name: 'home'; tab?: 'library' | 'mine' }
  | { name: 'editor' }
  | { name: 'compare' }
  | { name: 'team' };

export const useNav = create<{ route: Route; go: (r: Route) => void }>()((set) => ({
  route: { name: 'home' },
  go: (route) => set({ route }),
}));
