import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Plus } from 'lucide-react';
import { KanbanColumn } from './components/KanbanColumn';
import { NoteEditorModal } from './components/NoteEditorModal';
import { TopBar } from './components/TopBar';
import { useKanbanStore } from './hooks/useKanbanStore';
import { NoteCard } from './types/kanban';
import { getTodayDateString, isNoteExpired } from './utils/dates';

export default function App() {
  const {
    board,
    theme,
    toggleTheme,
    addNote,
    updateNote,
    deleteNote,
    clearCompletedNotes,
    moveNote,
    addColumn,
    renameColumn,
    deleteColumn,
    moveColumn,
    clearColumn,
    resetBoard,
    importBoard,
  } = useKanbanStore();

  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [draggedNoteId, setDraggedNoteId] = useState<string | null>(null);
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [isCreatingNote, setIsCreatingNote] = useState(false);

  const [isAddingColumn, setIsAddingColumn] = useState(false);
  const [newColumnTitle, setNewColumnTitle] = useState('');

  const searchInputRef = useRef<HTMLInputElement>(null);
  const addColumnInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isAddingColumn) {
      addColumnInputRef.current?.focus();
    }
  }, [isAddingColumn]);

  useEffect(() => {
    function handleGlobalKeyDown(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement ||
        Boolean(target?.isContentEditable);

      if (isTyping) return;
      if (editingNoteId || isCreatingNote) return;

      if (e.key === '/') {
        e.preventDefault();
        setIsSearchOpen(true);
      } else if (e.key === 'n' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        setIsCreatingNote(true);
      }
    }
    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, [editingNoteId, isCreatingNote]);

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const isSearchActive = normalizedQuery.length > 0;

  const filteredNotesByColumn = useMemo(() => {
    const today = getTodayDateString();
    const map = new Map<string, NoteCard[]>();
    for (const col of board.columns) {
      map.set(col.id, []);
    }

    for (const note of board.notes) {
      if (isSearchActive) {
        const haystack = `${note.title}\n${note.body}`.toLowerCase();
        if (!haystack.includes(normalizedQuery)) continue;
      }
      const list = map.get(note.columnId);
      if (list) {
        list.push(note);
      }
    }

    map.forEach((list, colId) => {
      const active = list.filter((n) => !isNoteExpired(n, today));
      const expired = list.filter((n) => isNoteExpired(n, today));
      map.set(colId, [...active, ...expired]);
    });

    return map;
  }, [board.columns, board.notes, isSearchActive, normalizedQuery]);

  const totalMatchingNotes = useMemo(() => {
    let count = 0;
    filteredNotesByColumn.forEach((list) => {
      count += list.length;
    });
    return count;
  }, [filteredNotesByColumn]);

  const completedCount = useMemo(
    () => board.notes.filter((n) => n.completed).length,
    [board.notes]
  );

  const activeEditingNote = useMemo(
    () => board.notes.find((n) => n.id === editingNoteId) ?? null,
    [board.notes, editingNoteId]
  );

  const handleDragStartNote = useCallback(
    (e: React.DragEvent<HTMLDivElement>, noteId: string) => {
      setDraggedNoteId(noteId);
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', noteId);
    },
    []
  );

  const handleDragEndNote = useCallback(() => {
    setDraggedNoteId(null);
  }, []);

  const handleDropNoteInColumn = useCallback(
    (columnId: string, targetIndex?: number) => {
      if (!draggedNoteId) return;
      moveNote(draggedNoteId, columnId, targetIndex);
      setDraggedNoteId(null);
    },
    [draggedNoteId, moveNote]
  );

  const handleAddColumnSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newColumnTitle.trim();
    if (trimmed) {
      addColumn(trimmed);
    }
    setNewColumnTitle('');
    setIsAddingColumn(false);
  };

  const handleExportBoard = useCallback(() => {
    const payload = JSON.stringify(board, null, 2);
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    const dateStamp = new Date().toISOString().slice(0, 10);
    anchor.href = url;
    anchor.download = `kanban-${dateStamp}.json`;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
  }, [board]);

  return (
    <div className="flex min-h-screen flex-col bg-neutral-50 text-neutral-950 dark:bg-neutral-950 dark:text-neutral-50">
      <TopBar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        isSearchOpen={isSearchOpen}
        onSearchOpenChange={setIsSearchOpen}
        theme={theme}
        onToggleTheme={toggleTheme}
        onNewNote={() => setIsCreatingNote(true)}
        onExportBoard={handleExportBoard}
        onImportBoard={importBoard}
        onClearCompleted={clearCompletedNotes}
        onResetBoard={resetBoard}
        totalNotes={board.notes.length}
        totalColumns={board.columns.length}
        completedCount={completedCount}
        searchInputRef={searchInputRef}
      />

      <main className="mx-auto flex w-full max-w-[1600px] flex-1 flex-col px-4 py-6 sm:px-6">
        {isSearchActive && totalMatchingNotes === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center py-20 text-center">
            <p className="text-sm text-neutral-500 dark:text-neutral-400">
              No notes match &ldquo;{searchQuery.trim()}&rdquo;
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setIsSearchOpen(false);
              }}
              className="mt-3 inline-flex h-9 items-center rounded-lg border border-neutral-200 bg-white px-4 text-xs font-medium text-neutral-800 transition-colors hover:border-neutral-400 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:border-neutral-600"
            >
              Clear
            </button>
          </div>
        ) : board.columns.length === 0 ? (
          <div className="flex flex-1 items-center justify-center py-20">
            {isAddingColumn ? (
              <form
                onSubmit={handleAddColumnSubmit}
                className="w-[260px] rounded-xl border border-neutral-200 bg-white p-3 dark:border-neutral-800 dark:bg-neutral-900"
              >
                <input
                  ref={addColumnInputRef}
                  type="text"
                  value={newColumnTitle}
                  onChange={(e) => setNewColumnTitle(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') {
                      setNewColumnTitle('');
                      setIsAddingColumn(false);
                    }
                  }}
                  placeholder="Column title..."
                  aria-label="New column title"
                  className="h-9 w-full rounded-md border border-neutral-200 bg-neutral-50 px-2.5 text-sm text-neutral-950 placeholder:text-neutral-400 focus:border-neutral-400 focus:outline-none dark:border-neutral-800 dark:bg-neutral-950 dark:text-neutral-50 dark:placeholder:text-neutral-500 dark:focus:border-neutral-600"
                />
                <div className="mt-2.5 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setNewColumnTitle('');
                      setIsAddingColumn(false);
                    }}
                    className="inline-flex h-8 items-center rounded-md px-2.5 text-xs font-medium text-neutral-500 hover:bg-neutral-100 hover:text-neutral-950 dark:text-neutral-400 dark:hover:bg-neutral-800 dark:hover:text-neutral-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="inline-flex h-8 items-center rounded-md bg-neutral-950 px-3 text-xs font-medium text-neutral-50 hover:bg-neutral-800 dark:bg-neutral-100 dark:text-neutral-950 dark:hover:bg-neutral-200"
                  >
                    Add
                  </button>
                </div>
              </form>
            ) : (
              <button
                type="button"
                onClick={() => setIsAddingColumn(true)}
                aria-label="Add column"
                className="inline-flex h-10 items-center gap-2 rounded-lg border border-dashed border-neutral-300 px-4 text-sm font-medium text-neutral-500 transition-colors duration-150 hover:border-neutral-500 hover:text-neutral-950 dark:border-neutral-700 dark:text-neutral-400 dark:hover:border-neutral-500 dark:hover:text-neutral-50"
              >
                <Plus className="h-4 w-4 shrink-0" />
                <span>Add column</span>
              </button>
            )}
          </div>
        ) : (
          <div className="flex flex-1 items-start gap-5 overflow-x-auto pb-6">
            {board.columns.map((column, idx) => (
              <KanbanColumn
                key={column.id}
                column={column}
                notes={filteredNotesByColumn.get(column.id) ?? []}
                columnIndex={idx}
                totalColumns={board.columns.length}
                draggedNoteId={draggedNoteId}
                isSearchActive={isSearchActive}
                onOpenNote={(note) => setEditingNoteId(note.id)}
                onUpdateNote={updateNote}
                onDeleteNote={deleteNote}
                onQuickAddNote={(colId, title, body) => addNote(colId, title, body)}
                onRenameColumn={renameColumn}
                onDeleteColumn={deleteColumn}
                onMoveColumn={moveColumn}
                onClearColumn={clearColumn}
                onDragStartNote={handleDragStartNote}
                onDragEndNote={handleDragEndNote}
                onDropNoteInColumn={handleDropNoteInColumn}
              />
            ))}

            {/* Add Column */}
            <div className="w-[240px] shrink-0 pt-1">
              {isAddingColumn ? (
                <form
                  onSubmit={handleAddColumnSubmit}
                  className="rounded-xl border border-neutral-200 bg-white p-3 dark:border-neutral-800 dark:bg-neutral-900"
                >
                  <input
                    ref={addColumnInputRef}
                    type="text"
                    value={newColumnTitle}
                    onChange={(e) => setNewColumnTitle(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Escape') {
                        setNewColumnTitle('');
                        setIsAddingColumn(false);
                      }
                    }}
                    placeholder="Column title..."
                    aria-label="New column title"
                    className="h-9 w-full rounded-md border border-neutral-200 bg-neutral-50 px-2.5 text-sm text-neutral-950 placeholder:text-neutral-400 focus:border-neutral-400 focus:outline-none dark:border-neutral-800 dark:bg-neutral-950 dark:text-neutral-50 dark:placeholder:text-neutral-500 dark:focus:border-neutral-600"
                  />
                  <div className="mt-2.5 flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setNewColumnTitle('');
                        setIsAddingColumn(false);
                      }}
                      className="inline-flex h-8 items-center rounded-md px-2.5 text-xs font-medium text-neutral-500 hover:bg-neutral-100 hover:text-neutral-950 dark:text-neutral-400 dark:hover:bg-neutral-800 dark:hover:text-neutral-50"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="inline-flex h-8 items-center rounded-md bg-neutral-950 px-3 text-xs font-medium text-neutral-50 hover:bg-neutral-800 dark:bg-neutral-100 dark:text-neutral-950 dark:hover:bg-neutral-200"
                    >
                      Add
                    </button>
                  </div>
                </form>
              ) : (
                <button
                  type="button"
                  onClick={() => setIsAddingColumn(true)}
                  aria-label="Add column"
                  title="Add column"
                  className="flex h-10 w-10 items-center justify-center rounded-lg border border-dashed border-neutral-200 text-neutral-500 transition-colors duration-150 hover:border-neutral-400 hover:text-neutral-900 dark:border-neutral-800 dark:text-neutral-500 dark:hover:border-neutral-600 dark:hover:text-neutral-200"
                >
                  <Plus className="h-4 w-4 shrink-0" />
                </button>
              )}
            </div>
          </div>
        )}
      </main>

      {(isCreatingNote || activeEditingNote) && (
        <NoteEditorModal
          key={activeEditingNote?.id ?? 'new-note'}
          note={activeEditingNote}
          isNew={isCreatingNote}
          columns={board.columns}
          defaultColumnId={board.columns[0]?.id ?? ''}
          onClose={() => {
            setIsCreatingNote(false);
            setEditingNoteId(null);
          }}
          onCreate={(colId, title, body, expiryDate, completed) =>
            addNote(colId, title, body, expiryDate, completed)
          }
          onUpdate={updateNote}
          onDelete={deleteNote}
        />
      )}
    </div>
  );
}
