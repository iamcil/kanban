import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Eraser,
  MoreHorizontal,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import { KanbanColumn as KanbanColumnType, NoteCard } from '../types/kanban';
import { NoteCardItem } from './NoteCardItem';

interface KanbanColumnProps {
  column: KanbanColumnType;
  notes: NoteCard[];
  columnIndex: number;
  totalColumns: number;
  draggedNoteId: string | null;
  isSearchActive: boolean;
  onOpenNote: (note: NoteCard) => void;
  onUpdateNote: (id: string, patch: Partial<Omit<NoteCard, 'id'>>) => void;
  onQuickAddNote: (columnId: string, title: string, body: string) => void;
  onRenameColumn: (columnId: string, title: string) => void;
  onDeleteColumn: (columnId: string) => void;
  onMoveColumn: (columnId: string, direction: 'left' | 'right') => void;
  onClearColumn: (columnId: string) => void;
  onDragStartNote: (e: React.DragEvent<HTMLDivElement>, noteId: string) => void;
  onDragEndNote: () => void;
  onDropNoteInColumn: (columnId: string, targetIndex?: number) => void;
}

export function KanbanColumn({
  column,
  notes,
  columnIndex,
  totalColumns,
  draggedNoteId,
  isSearchActive,
  onOpenNote,
  onUpdateNote,
  onQuickAddNote,
  onRenameColumn,
  onDeleteColumn,
  onMoveColumn,
  onClearColumn,
  onDragStartNote,
  onDragEndNote,
  onDropNoteInColumn,
}: KanbanColumnProps) {
  const [isRenaming, setIsRenaming] = useState(false);
  const [draftTitle, setDraftTitle] = useState(column.title);
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [isComposing, setIsComposing] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newBody, setNewBody] = useState('');
  const [isDragOver, setIsDragOver] = useState(false);
  const [dropTargetIndex, setDropTargetIndex] = useState<number | null>(null);

  const menuRef = useRef<HTMLDivElement>(null);
  const renameInputRef = useRef<HTMLInputElement>(null);
  const composerInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setDraftTitle(column.title);
  }, [column.title]);

  useEffect(() => {
    if (isRenaming) {
      renameInputRef.current?.focus();
      renameInputRef.current?.select();
    }
  }, [isRenaming]);

  useEffect(() => {
    if (isComposing) {
      composerInputRef.current?.focus();
    }
  }, [isComposing]);

  useEffect(() => {
    function handleOutsideClick(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
        setConfirmDelete(false);
      }
    }
    if (menuOpen) {
      document.addEventListener('mousedown', handleOutsideClick);
    }
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [menuOpen]);

  const commitRename = () => {
    const trimmed = draftTitle.trim();
    if (trimmed && trimmed !== column.title) {
      onRenameColumn(column.id, trimmed);
    } else {
      setDraftTitle(column.title);
    }
    setIsRenaming(false);
  };

  const handleComposerSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() && !newBody.trim()) {
      setIsComposing(false);
      return;
    }
    onQuickAddNote(column.id, newTitle, newBody);
    setNewTitle('');
    setNewBody('');
    composerInputRef.current?.focus();
  };

  const handleColumnDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    if (!draggedNoteId || isSearchActive) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (!isDragOver) setIsDragOver(true);
  };

  const handleColumnDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node)) {
      setIsDragOver(false);
      setDropTargetIndex(null);
    }
  };

  const handleColumnDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(false);
    const targetIdx = dropTargetIndex;
    setDropTargetIndex(null);
    onDropNoteInColumn(column.id, targetIdx ?? undefined);
  };

  return (
    <section
      aria-label={`${column.title} column`}
      onDragOver={handleColumnDragOver}
      onDragLeave={handleColumnDragLeave}
      onDrop={handleColumnDrop}
      className={`flex w-[320px] sm:w-[340px] shrink-0 flex-col rounded-xl p-2.5 transition-colors duration-150 ${
        isDragOver
          ? 'bg-neutral-100/90 ring-1 ring-neutral-300 dark:bg-neutral-900/80 dark:ring-neutral-700'
          : 'bg-transparent'
      }`}
    >
      {/* Column Header */}
      <div className="mb-3 flex items-center justify-between gap-2 border-b border-neutral-200 pb-2.5 dark:border-neutral-800">
        <div className="flex min-w-0 flex-1 items-center gap-2">
          {isRenaming ? (
            <input
              ref={renameInputRef}
              type="text"
              value={draftTitle}
              onChange={(e) => setDraftTitle(e.target.value)}
              onBlur={commitRename}
              onKeyDown={(e) => {
                if (e.key === 'Enter') commitRename();
                if (e.key === 'Escape') {
                  setDraftTitle(column.title);
                  setIsRenaming(false);
                }
              }}
              aria-label="Rename column"
              className="h-7 w-full rounded border border-neutral-300 bg-white px-2 text-sm font-semibold text-neutral-950 focus:outline-none dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-50"
            />
          ) : (
            <button
              type="button"
              onClick={() => setIsRenaming(true)}
              title="Click to rename column"
              className="min-w-0 truncate text-left text-sm font-semibold tracking-tight text-neutral-900 hover:text-neutral-600 focus-visible:outline-none dark:text-neutral-100 dark:hover:text-neutral-300"
            >
              {column.title}
            </button>
          )}
          <span className="font-mono text-xs tabular-nums text-neutral-400 dark:text-neutral-500 shrink-0">
            {notes.length}
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setIsComposing((v) => !v)}
            aria-label={`Add note to ${column.title}`}
            title="Add note"
            className="flex h-8 w-8 items-center justify-center rounded-md text-neutral-500 transition-colors hover:bg-neutral-200/70 hover:text-neutral-950 dark:text-neutral-400 dark:hover:bg-neutral-800 dark:hover:text-neutral-50"
          >
            <Plus className="h-4 w-4" />
          </button>

          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => {
                setMenuOpen((v) => !v);
                setConfirmDelete(false);
              }}
              aria-label={`Column options for ${column.title}`}
              aria-expanded={menuOpen}
              className="flex h-8 w-8 items-center justify-center rounded-md text-neutral-500 transition-colors hover:bg-neutral-200/70 hover:text-neutral-950 dark:text-neutral-400 dark:hover:bg-neutral-800 dark:hover:text-neutral-50"
            >
              <MoreHorizontal className="h-4 w-4" />
            </button>

            {menuOpen && (
              <div className="absolute right-0 z-20 mt-1.5 w-44 rounded-lg border border-neutral-200 bg-white p-1.5 shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    setIsRenaming(true);
                  }}
                  className="flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-left text-sm text-neutral-700 transition-colors hover:bg-neutral-100 hover:text-neutral-950 dark:text-neutral-300 dark:hover:bg-neutral-800 dark:hover:text-neutral-50"
                >
                  <Pencil className="h-3.5 w-3.5 shrink-0" />
                  <span className="whitespace-nowrap">Rename</span>
                </button>

                <button
                  type="button"
                  disabled={columnIndex === 0}
                  onClick={() => {
                    onMoveColumn(column.id, 'left');
                    setMenuOpen(false);
                  }}
                  className="flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-left text-sm text-neutral-700 transition-colors hover:bg-neutral-100 hover:text-neutral-950 disabled:cursor-not-allowed disabled:opacity-40 dark:text-neutral-300 dark:hover:bg-neutral-800 dark:hover:text-neutral-50"
                >
                  <ArrowLeft className="h-3.5 w-3.5 shrink-0" />
                  <span className="whitespace-nowrap">Move left</span>
                </button>

                <button
                  type="button"
                  disabled={columnIndex === totalColumns - 1}
                  onClick={() => {
                    onMoveColumn(column.id, 'right');
                    setMenuOpen(false);
                  }}
                  className="flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-left text-sm text-neutral-700 transition-colors hover:bg-neutral-100 hover:text-neutral-950 disabled:cursor-not-allowed disabled:opacity-40 dark:text-neutral-300 dark:hover:bg-neutral-800 dark:hover:text-neutral-50"
                >
                  <ArrowRight className="h-3.5 w-3.5 shrink-0" />
                  <span className="whitespace-nowrap">Move right</span>
                </button>

                <button
                  type="button"
                  disabled={notes.length === 0}
                  onClick={() => {
                    onClearColumn(column.id);
                    setMenuOpen(false);
                  }}
                  className="flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-left text-sm text-neutral-700 transition-colors hover:bg-neutral-100 hover:text-neutral-950 disabled:cursor-not-allowed disabled:opacity-40 dark:text-neutral-300 dark:hover:bg-neutral-800 dark:hover:text-neutral-50"
                >
                  <Eraser className="h-3.5 w-3.5 shrink-0" />
                  <span className="whitespace-nowrap">Clear notes</span>
                </button>

                {totalColumns > 1 && (
                  <>
                    <div className="my-1 border-t border-neutral-200 dark:border-neutral-800" />
                    {!confirmDelete ? (
                      <button
                        type="button"
                        onClick={() => {
                          if (notes.length === 0) {
                            onDeleteColumn(column.id);
                            setMenuOpen(false);
                          } else {
                            setConfirmDelete(true);
                          }
                        }}
                        className="flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-left text-sm text-neutral-700 transition-colors hover:bg-neutral-100 hover:text-neutral-950 dark:text-neutral-300 dark:hover:bg-neutral-800 dark:hover:text-neutral-50"
                      >
                        <Trash2 className="h-3.5 w-3.5 shrink-0" />
                        <span className="whitespace-nowrap">Delete</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteColumn(column.id);
                          setMenuOpen(false);
                          setConfirmDelete(false);
                        }}
                        className="flex w-full items-center justify-between rounded-md bg-neutral-950 px-3 py-2 text-left text-sm font-medium text-neutral-50 transition-colors hover:bg-neutral-800 dark:bg-neutral-100 dark:text-neutral-950 dark:hover:bg-neutral-200"
                      >
                        <span className="whitespace-nowrap">Confirm delete</span>
                        <Trash2 className="h-3.5 w-3.5 shrink-0" />
                      </button>
                    )}
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Inline Quick Composer */}
      {isComposing && (
        <form
          onSubmit={handleComposerSubmit}
          className="mb-2.5 rounded-lg border border-neutral-300 bg-white p-3 dark:border-neutral-700 dark:bg-neutral-900"
        >
          <input
            ref={composerInputRef}
            type="text"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                setIsComposing(false);
                setNewTitle('');
                setNewBody('');
              }
            }}
            placeholder="Title..."
            aria-label="New note title"
            className="w-full bg-transparent text-[15px] font-medium text-neutral-950 placeholder:text-neutral-400 focus:outline-none dark:text-neutral-50 dark:placeholder:text-neutral-500"
          />
          <textarea
            value={newBody}
            onChange={(e) => setNewBody(e.target.value)}
            onKeyDown={(e) => {
              if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                handleComposerSubmit(e);
              }
              if (e.key === 'Escape') {
                setIsComposing(false);
                setNewTitle('');
                setNewBody('');
              }
            }}
            placeholder="Write a note..."
            aria-label="New note body"
            rows={2}
            className="mt-1.5 w-full resize-none bg-transparent text-sm leading-relaxed text-neutral-700 placeholder:text-neutral-400 focus:outline-none dark:text-neutral-300 dark:placeholder:text-neutral-500"
          />
          <div className="mt-2.5 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setIsComposing(false);
                setNewTitle('');
                setNewBody('');
              }}
              aria-label="Cancel new note"
              className="inline-flex h-8 items-center rounded-md px-2.5 text-xs font-medium text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900 dark:text-neutral-400 dark:hover:bg-neutral-800 dark:hover:text-neutral-100"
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
      )}

      {/* Notes Stack */}
      <div className="flex flex-1 flex-col gap-2.5">
        {notes.map((note, idx) => (
          <div key={note.id} className="relative">
            {isDragOver && dropTargetIndex === idx && draggedNoteId !== note.id && (
              <div className="mb-2 h-0.5 w-full rounded-full bg-neutral-900 dark:bg-neutral-100" />
            )}
            <NoteCardItem
              note={note}
              isDragging={draggedNoteId === note.id}
              isDragDisabled={isSearchActive}
              onOpen={onOpenNote}
              onUpdateNote={onUpdateNote}
              onDragStart={onDragStartNote}
              onDragEnd={onDragEndNote}
              onDragOverCard={(e) => {
                if (!draggedNoteId || isSearchActive) return;
                e.preventDefault();
                e.stopPropagation();
                const rect = e.currentTarget.getBoundingClientRect();
                const midY = rect.top + rect.height / 2;
                const nextIdx = e.clientY < midY ? idx : idx + 1;
                if (dropTargetIndex !== nextIdx) {
                  setDropTargetIndex(nextIdx);
                }
                if (!isDragOver) setIsDragOver(true);
              }}
              onDropOnCard={(e) => {
                e.preventDefault();
                e.stopPropagation();
                const rect = e.currentTarget.getBoundingClientRect();
                const midY = rect.top + rect.height / 2;
                const targetIdx = e.clientY < midY ? idx : idx + 1;
                setIsDragOver(false);
                setDropTargetIndex(null);
                onDropNoteInColumn(column.id, targetIdx);
              }}
            />
          </div>
        ))}

        {isDragOver &&
          dropTargetIndex !== null &&
          dropTargetIndex >= notes.length && (
            <div className="h-0.5 w-full rounded-full bg-neutral-900 dark:bg-neutral-100" />
          )}

        {notes.length === 0 && !isComposing && (
          <button
            type="button"
            onClick={() => setIsComposing(true)}
            aria-label={`Add note to ${column.title}`}
            className="flex min-h-[72px] w-full items-center justify-center rounded-lg border border-dashed border-neutral-200 text-neutral-400 transition-colors duration-150 hover:border-neutral-400 hover:text-neutral-700 dark:border-neutral-800 dark:text-neutral-600 dark:hover:border-neutral-600 dark:hover:text-neutral-300"
          >
            <Plus className="h-4 w-4" />
          </button>
        )}
      </div>
    </section>
  );
}
