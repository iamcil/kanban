import { useEffect, useRef, useState } from 'react';
import { Calendar, Check, Copy, Pin, Trash2, X } from 'lucide-react';
import { KanbanColumn, NoteCard } from '../types/kanban';

interface NoteEditorModalProps {
  note: NoteCard | null;
  isNew: boolean;
  columns: KanbanColumn[];
  defaultColumnId: string;
  onClose: () => void;
  onCreate: (
    columnId: string,
    title: string,
    body: string,
    expiryDate?: string,
    completed?: boolean
  ) => void;
  onUpdate: (id: string, patch: Partial<Omit<NoteCard, 'id'>>) => void;
  onDelete: (id: string) => void;
  onDuplicate: (id: string) => void;
}

export function NoteEditorModal({
  note,
  isNew,
  columns,
  defaultColumnId,
  onClose,
  onCreate,
  onUpdate,
  onDelete,
  onDuplicate,
}: NoteEditorModalProps) {
  const [title, setTitle] = useState(note?.title ?? '');
  const [body, setBody] = useState(note?.body ?? '');
  const [expiryDate, setExpiryDate] = useState(note?.expiryDate ?? '');
  const [columnId, setColumnId] = useState(note?.columnId ?? defaultColumnId);
  const [pinned, setPinned] = useState(Boolean(note?.pinned));
  const [completed, setCompleted] = useState(Boolean(note?.completed));
  const [confirmDelete, setConfirmDelete] = useState(false);

  const titleInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    titleInputRef.current?.focus();
  }, []);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        if (!isNew && note) {
          onUpdate(note.id, {
            title: title.trim() || 'Untitled note',
            body: body.trimEnd(),
            expiryDate: expiryDate || '',
            columnId,
            pinned,
            completed,
          });
        }
        onClose();
      }
      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && isNew) {
        e.preventDefault();
        if (title.trim() || body.trim()) {
          onCreate(columnId, title, body, expiryDate, completed);
        }
        onClose();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    isNew,
    note,
    title,
    body,
    expiryDate,
    columnId,
    pinned,
    completed,
    onClose,
    onCreate,
    onUpdate,
  ]);

  const handleSaveAndClose = () => {
    if (isNew) {
      if (title.trim() || body.trim()) {
        onCreate(columnId, title, body, expiryDate, completed);
      }
    } else if (note) {
      onUpdate(note.id, {
        title: title.trim() || 'Untitled note',
        body: body.trimEnd(),
        expiryDate: expiryDate || '',
        columnId,
        pinned,
        completed,
      });
    }
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-950/40 p-4 backdrop-blur-[2px] dark:bg-black/70"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) {
          handleSaveAndClose();
        }
      }}
      role="dialog"
      aria-modal="true"
      aria-label={isNew ? 'Create note' : 'Edit note'}
    >
      <div className="flex max-h-[88vh] w-full max-w-2xl flex-col rounded-xl border border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-900">
        {/* Top Modal Controls */}
        <div className="flex items-center justify-between gap-3 border-b border-neutral-200 px-5 py-3 dark:border-neutral-800">
          <div className="flex items-center gap-3 min-w-0">
            {columns.length > 0 && (
              <>
                <label htmlFor="note-column-select" className="sr-only">
                  Column
                </label>
                <select
                  id="note-column-select"
                  value={columnId}
                  onChange={(e) => {
                    const nextCol = e.target.value;
                    setColumnId(nextCol);
                    if (!isNew && note) {
                      onUpdate(note.id, { columnId: nextCol });
                    }
                  }}
                  className="h-8 max-w-[160px] truncate rounded-md border border-neutral-200 bg-neutral-50 px-2.5 text-xs font-medium text-neutral-800 focus:border-neutral-400 focus:outline-none dark:border-neutral-800 dark:bg-neutral-950 dark:text-neutral-200 dark:focus:border-neutral-600"
                >
                  {columns.map((col) => (
                    <option key={col.id} value={col.id}>
                      {col.title}
                    </option>
                  ))}
                </select>
              </>
            )}

            <div className="flex items-center gap-1.5 rounded-md border border-neutral-200 bg-neutral-50 px-2 h-8 dark:border-neutral-800 dark:bg-neutral-950">
              <Calendar
                className="h-3.5 w-3.5 shrink-0 text-neutral-400 dark:text-neutral-500"
                aria-hidden="true"
              />
              <label htmlFor="note-expiry-input" className="sr-only">
                Expiry date
              </label>
              <input
                id="note-expiry-input"
                type="date"
                value={expiryDate}
                onChange={(e) => {
                  const val = e.target.value;
                  setExpiryDate(val);
                  if (!isNew && note) {
                    onUpdate(note.id, { expiryDate: val });
                  }
                }}
                title="Expiry date"
                className="bg-transparent font-mono text-xs tabular-nums text-neutral-700 focus:outline-none dark:text-neutral-300"
              />
              {expiryDate && (
                <button
                  type="button"
                  onClick={() => {
                    setExpiryDate('');
                    if (!isNew && note) {
                      onUpdate(note.id, { expiryDate: '' });
                    }
                  }}
                  aria-label="Clear expiry date"
                  className="flex h-5 w-5 items-center justify-center rounded text-neutral-400 hover:text-neutral-900 dark:text-neutral-500 dark:hover:text-neutral-100"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {!isNew && note && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    const nextPinned = !pinned;
                    setPinned(nextPinned);
                    onUpdate(note.id, { pinned: nextPinned });
                  }}
                  aria-label={pinned ? 'Unpin note' : 'Pin note'}
                  title={pinned ? 'Unpin' : 'Pin'}
                  className={`flex h-8 w-8 items-center justify-center rounded-md transition-colors ${
                    pinned
                      ? 'bg-neutral-950 text-neutral-50 dark:bg-neutral-100 dark:text-neutral-950'
                      : 'text-neutral-500 hover:bg-neutral-100 hover:text-neutral-950 dark:text-neutral-400 dark:hover:bg-neutral-800 dark:hover:text-neutral-50'
                  }`}
                >
                  <Pin className="h-3.5 w-3.5" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onDuplicate(note.id);
                    onClose();
                  }}
                  aria-label="Duplicate note"
                  title="Duplicate"
                  className="flex h-8 w-8 items-center justify-center rounded-md text-neutral-500 transition-colors hover:bg-neutral-100 hover:text-neutral-950 dark:text-neutral-400 dark:hover:bg-neutral-800 dark:hover:text-neutral-50"
                >
                  <Copy className="h-3.5 w-3.5" />
                </button>

                {!confirmDelete ? (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    aria-label="Delete note"
                    title="Delete"
                    className="flex h-8 w-8 items-center justify-center rounded-md text-neutral-500 transition-colors hover:bg-neutral-100 hover:text-neutral-950 dark:text-neutral-400 dark:hover:bg-neutral-800 dark:hover:text-neutral-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      onDelete(note.id);
                      onClose();
                    }}
                    className="inline-flex h-8 items-center gap-1 rounded-md bg-neutral-950 px-2.5 text-xs font-medium text-neutral-50 hover:bg-neutral-800 dark:bg-neutral-100 dark:text-neutral-950 dark:hover:bg-neutral-200 whitespace-nowrap"
                  >
                    <span>Confirm delete</span>
                  </button>
                )}
              </>
            )}

            <button
              type="button"
              onClick={handleSaveAndClose}
              aria-label="Close editor"
              className="flex h-8 w-8 items-center justify-center rounded-md text-neutral-500 transition-colors hover:bg-neutral-100 hover:text-neutral-950 dark:text-neutral-400 dark:hover:bg-neutral-800 dark:hover:text-neutral-50"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Editor Body */}
        <div className="flex flex-1 flex-col overflow-y-auto px-6 py-5">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                const nextCompleted = !completed;
                setCompleted(nextCompleted);
                if (!isNew && note) {
                  onUpdate(note.id, { completed: nextCompleted });
                }
              }}
              aria-label={completed ? 'Mark note incomplete' : 'Mark note complete'}
              aria-pressed={completed}
              title={completed ? 'Completed' : 'Mark complete'}
              className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900 dark:focus-visible:outline-neutral-100 ${
                completed
                  ? 'border-neutral-900 bg-neutral-900 text-neutral-50 dark:border-neutral-100 dark:bg-neutral-100 dark:text-neutral-950'
                  : 'border-neutral-300 bg-transparent hover:border-neutral-700 dark:border-neutral-700 dark:hover:border-neutral-300'
              }`}
            >
              {completed && <Check className="h-3.5 w-3.5 stroke-[2.5]" />}
            </button>

            <input
              ref={titleInputRef}
              type="text"
              value={title}
              onChange={(e) => {
                const val = e.target.value;
                setTitle(val);
                if (!isNew && note) {
                  onUpdate(note.id, { title: val.trim() || 'Untitled note' });
                }
              }}
              placeholder="Title"
              aria-label="Note title"
              className={`w-full bg-transparent text-xl font-semibold tracking-tight placeholder:text-neutral-400 focus:outline-none dark:placeholder:text-neutral-600 ${
                completed
                  ? 'line-through text-neutral-400 dark:text-neutral-500'
                  : 'text-neutral-950 dark:text-neutral-50'
              }`}
            />
          </div>

          <textarea
            value={body}
            onChange={(e) => {
              const val = e.target.value;
              setBody(val);
              if (!isNew && note) {
                onUpdate(note.id, { body: val });
              }
            }}
            placeholder="Start writing..."
            aria-label="Note content"
            rows={12}
            className="mt-4 min-h-[260px] w-full flex-1 resize-none bg-transparent text-[15px] leading-relaxed text-neutral-800 placeholder:text-neutral-400 focus:outline-none dark:text-neutral-200 dark:placeholder:text-neutral-600"
          />
        </div>

        {/* Minimal Modal Footer */}
        <div className="flex items-center justify-end gap-2 border-t border-neutral-200 px-6 py-3 dark:border-neutral-800">
          {isNew && (
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-9 items-center rounded-lg px-3.5 text-sm font-medium text-neutral-600 transition-colors hover:bg-neutral-100 hover:text-neutral-950 dark:text-neutral-400 dark:hover:bg-neutral-800 dark:hover:text-neutral-50"
            >
              Cancel
            </button>
          )}
          <button
            type="button"
            onClick={handleSaveAndClose}
            className="inline-flex h-9 items-center rounded-lg bg-neutral-950 px-4 text-sm font-medium text-neutral-50 transition-colors hover:bg-neutral-800 dark:bg-neutral-50 dark:text-neutral-950 dark:hover:bg-neutral-200 whitespace-nowrap"
          >
            {isNew ? 'Save' : 'Done'}
          </button>
        </div>
      </div>
    </div>
  );
}
