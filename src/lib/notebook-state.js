export const initialNotebook = { notes: null, hasMore: false, phase: 'loading', error: '' };

export function notebookReducer(state, action) {
  switch (action.type) {
    case 'reload':
      // A successful empty result is also worth keeping on screen during refocus.
      if (state.notes !== null) return { ...state, phase: 'background' };
      return { ...state, phase: 'loading', error: '' };
    case 'pull':
      return { ...state, phase: 'refreshing', error: '' };
    case 'more':
      return { ...state, phase: 'more', error: '' };
    case 'received':
      return {
        notes: state.phase === 'more' ? [...state.notes, ...action.page.notes] : action.page.notes,
        hasMore: action.page.hasMore,
        phase: 'ready',
        error: '',
      };
    case 'failed':
      return { ...state, phase: 'ready', error: action.error };
    case 'cancelled':
      return { ...state, phase: state.notes === null ? 'loading' : 'ready' };
    default:
      return state;
  }
}
