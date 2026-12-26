import { create } from 'zustand'

interface DataRevisionState {
  revision: number
  bump: () => void
}

export const useDataRevisionStore = create<DataRevisionState>((set) => ({
  revision: 0,
  bump: () => set((state) => ({ revision: state.revision + 1 })),
}))

export function bumpDataRevision(): void {
  useDataRevisionStore.getState().bump()
}
