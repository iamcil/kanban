import { useCallback, useEffect, useState } from 'react';
import { BoardState, KanbanColumn, NoteCard, ThemeMode } from '../types/kanban';
import { getTodayDateString, isNoteExpired } from '../utils/dates';

const BOARD_STORAGE_KEY = 'kanban_board_v1';
const LEGACY_BOARD_STORAGE_KEY = 'mononote_board_v1';
const THEME_STORAGE_KEY = 'kanban_theme_v1';

const createId = (): string => {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
};

const DEFAULT_BOARD: BoardState = {
  columns: [],
  notes: [],
};

function sanitizeDateString(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  return /^\d{4}-\d{2}-\d{2}$/.test(trimmed) ? trimmed : undefined;
}

function orderNotesWithExpiredLast(
  columns: KanbanColumn[],
  notes: NoteCard[]
): NoteCard[] {
  const today = getTodayDateString();
  const result: NoteCard[] = [];
  for (const col of columns) {
    const colNotes = notes.filter((n) => n.columnId === col.id);
    const active = colNotes.filter((n) => !isNoteExpired(n, today));
    const expired = colNotes.filter((n) => isNoteExpired(n, today));
    result.push(...active, ...expired);
  }
  return result;
}

function loadInitialBoard(): BoardState {
  try {
    const raw =
      localStorage.getItem(BOARD_STORAGE_KEY) ??
      localStorage.getItem(LEGACY_BOARD_STORAGE_KEY);
    if (!raw) return DEFAULT_BOARD;
    const parsed = JSON.parse(raw) as Partial<BoardState>;
    if (Array.isArray(parsed.columns) && Array.isArray(parsed.notes)) {
      const validCols: KanbanColumn[] = parsed.columns
        .filter((c) => c && typeof c.id === 'string' && typeof c.title === 'string')
        .map((c) => ({ id: c.id, title: c.title.trim() || 'Untitled' }));

      const colIds = new Set(validCols.map((c) => c.id));
      const validNotes: NoteCard[] = parsed.notes
        .filter(
          (n) =>
            n &&
            typeof n.id === 'string' &&
            typeof n.columnId === 'string' &&
            colIds.has(n.columnId) &&
            typeof n.title === 'string'
        )
        .map((n) => ({
          id: n.id,
          columnId: n.columnId,
          title: n.title,
          body: typeof n.body === 'string' ? n.body : '',
          expiryDate: sanitizeDateString(n.expiryDate),
          pinned: Boolean(n.pinned),
          completed: Boolean(n.completed),
        }));

      return {
        columns: validCols,
        notes: orderNotesWithExpiredLast(validCols, validNotes),
      };
    }
  } catch {
    // Ignore malformed local storage
  }
  return DEFAULT_BOARD;
}

function loadInitialTheme(): ThemeMode {
  try {
    const saved =
      localStorage.getItem(THEME_STORAGE_KEY) ??
      localStorage.getItem('mononote_theme_v1');
    if (saved === 'light' || saved === 'dark') return saved;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-color-scheme: dark)').matches
    ) {
      return 'dark';
    }
  } catch {
    // Ignore storage access errors
  }
  return 'light';
}

export function useKanbanStore() {
  const [board, setBoard] = useState<BoardState>(loadInitialBoard);
  const [theme, setTheme] = useState<ThemeMode>(loadInitialTheme);

  useEffect(() => {
    try {
      localStorage.setItem(BOARD_STORAGE_KEY, JSON.stringify(board));
    } catch {
      // Ignore quota errors
    }
  }, [board]);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage errors
    }
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  }, []);

  const addNote = useCallback(
    (
      columnId: string,
      title: string,
      body = '',
      expiryDate?: string,
      completed = false
    ): string => {
      const id = createId();
      const cleanTitle = title.trim();
      if (!cleanTitle && !body.trim()) return '';

      setBoard((prev) => {
        let targetCols = prev.columns;
        let resolvedColumnId = columnId;

        if (targetCols.length === 0 || !targetCols.some((c) => c.id === columnId)) {
          if (targetCols.length === 0) {
            const defaultCol: KanbanColumn = {
              id: `col-${createId()}`,
              title: 'Notes',
            };
            targetCols = [defaultCol];
            resolvedColumnId = defaultCol.id;
          } else {
            resolvedColumnId = targetCols[0].id;
          }
        }

        const newNote: NoteCard = {
          id,
          columnId: resolvedColumnId,
          title: cleanTitle || 'Untitled note',
          body: body.trimEnd(),
          expiryDate: sanitizeDateString(expiryDate),
          pinned: false,
          completed,
        };

        return {
          columns: targetCols,
          notes: orderNotesWithExpiredLast(targetCols, [newNote, ...prev.notes]),
        };
      });

      return id;
    },
    []
  );

  const updateNote = useCallback(
    (id: string, patch: Partial<Omit<NoteCard, 'id'>>) => {
      setBoard((prev) => {
        const nextNotes = prev.notes.map((note) => {
          if (note.id !== id) return note;
          const nextExpiry =
            patch.expiryDate !== undefined
              ? sanitizeDateString(patch.expiryDate)
              : note.expiryDate;
          return {
            ...note,
            ...patch,
            expiryDate: nextExpiry,
          };
        });
        return {
          ...prev,
          notes: orderNotesWithExpiredLast(prev.columns, nextNotes),
        };
      });
    },
    []
  );

  const deleteNote = useCallback((id: string) => {
    setBoard((prev) => ({
      ...prev,
      notes: prev.notes.filter((note) => note.id !== id),
    }));
  }, []);

  const duplicateNote = useCallback((id: string): string => {
    const newId = createId();
    setBoard((prev) => {
      const idx = prev.notes.findIndex((n) => n.id === id);
      if (idx === -1) return prev;
      const source = prev.notes[idx];
      const copy: NoteCard = {
        ...source,
        id: newId,
        title: `${source.title} (Copy)`,
      };
      const nextNotes = [...prev.notes];
      nextNotes.splice(idx + 1, 0, copy);
      return {
        ...prev,
        notes: orderNotesWithExpiredLast(prev.columns, nextNotes),
      };
    });
    return newId;
  }, []);

  const moveNote = useCallback(
    (noteId: string, targetColumnId: string, targetIndex?: number) => {
      setBoard((prev) => {
        const movingNote = prev.notes.find((n) => n.id === noteId);
        if (!movingNote) return prev;

        const remaining = prev.notes.filter((n) => n.id !== noteId);
        const updatedNote: NoteCard = {
          ...movingNote,
          columnId: targetColumnId,
        };

        if (targetIndex === undefined) {
          return {
            ...prev,
            notes: orderNotesWithExpiredLast(prev.columns, [
              ...remaining,
              updatedNote,
            ]),
          };
        }

        const targetColNotes = orderNotesWithExpiredLast(
          [{ id: targetColumnId, title: '' }],
          remaining.filter((n) => n.columnId === targetColumnId)
        );
        const otherNotes = remaining.filter((n) => n.columnId !== targetColumnId);
        const clampedIndex = Math.max(0, Math.min(targetIndex, targetColNotes.length));
        targetColNotes.splice(clampedIndex, 0, updatedNote);

        return {
          ...prev,
          notes: orderNotesWithExpiredLast(prev.columns, [
            ...otherNotes,
            ...targetColNotes,
          ]),
        };
      });
    },
    []
  );

  const addColumn = useCallback((title: string): string => {
    const clean = title.trim();
    if (!clean) return '';
    const id = `col-${createId()}`;
    setBoard((prev) => ({
      ...prev,
      columns: [...prev.columns, { id, title: clean }],
    }));
    return id;
  }, []);

  const renameColumn = useCallback((columnId: string, title: string) => {
    const clean = title.trim();
    if (!clean) return;
    setBoard((prev) => ({
      ...prev,
      columns: prev.columns.map((c) =>
        c.id === columnId ? { ...c, title: clean } : c
      ),
    }));
  }, []);

  const deleteColumn = useCallback((columnId: string) => {
    setBoard((prev) => ({
      columns: prev.columns.filter((c) => c.id !== columnId),
      notes: prev.notes.filter((n) => n.columnId !== columnId),
    }));
  }, []);

  const moveColumn = useCallback(
    (columnId: string, direction: 'left' | 'right') => {
      setBoard((prev) => {
        const idx = prev.columns.findIndex((c) => c.id === columnId);
        if (idx === -1) return prev;
        const targetIdx = direction === 'left' ? idx - 1 : idx + 1;
        if (targetIdx < 0 || targetIdx >= prev.columns.length) return prev;
        const nextCols = [...prev.columns];
        const [removed] = nextCols.splice(idx, 1);
        nextCols.splice(targetIdx, 0, removed);
        return { ...prev, columns: nextCols };
      });
    },
    []
  );

  const clearColumn = useCallback((columnId: string) => {
    setBoard((prev) => ({
      ...prev,
      notes: prev.notes.filter((n) => n.columnId !== columnId),
    }));
  }, []);

  const resetBoard = useCallback(() => {
    setBoard({
      columns: [],
      notes: [],
    });
  }, []);

  const importBoard = useCallback((rawJson: string): boolean => {
    try {
      const parsed = JSON.parse(rawJson) as Partial<BoardState>;
      if (!Array.isArray(parsed.columns) || !Array.isArray(parsed.notes)) {
        return false;
      }
      const cols: KanbanColumn[] = parsed.columns
        .filter((c) => c && typeof c.id === 'string' && typeof c.title === 'string')
        .map((c) => ({ id: c.id, title: c.title.trim() || 'Untitled' }));

      const colSet = new Set(cols.map((c) => c.id));
      const notes: NoteCard[] = parsed.notes
        .filter(
          (n) =>
            n &&
            typeof n.id === 'string' &&
            typeof n.columnId === 'string' &&
            colSet.has(n.columnId) &&
            typeof n.title === 'string'
        )
        .map((n) => ({
          id: n.id,
          columnId: n.columnId,
          title: n.title,
          body: typeof n.body === 'string' ? n.body : '',
          expiryDate: sanitizeDateString(n.expiryDate),
          pinned: Boolean(n.pinned),
          completed: Boolean(n.completed),
        }));

      setBoard({
        columns: cols,
        notes: orderNotesWithExpiredLast(cols, notes),
      });
      return true;
    } catch {
      return false;
    }
  }, []);

  return {
    board,
    theme,
    toggleTheme,
    addNote,
    updateNote,
    deleteNote,
    duplicateNote,
    moveNote,
    addColumn,
    renameColumn,
    deleteColumn,
    moveColumn,
    clearColumn,
    resetBoard,
    importBoard,
  };
}
