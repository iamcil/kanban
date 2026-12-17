import { Check, Trash2 } from 'lucide-react';
import { NoteCard } from '../types/kanban';
import { formatExpiryLabel, isNoteExpired } from '../utils/dates';

interface NoteCardItemProps {
  note: NoteCard;
  isDragging: boolean;
  isDragDisabled: boolean;
  onOpen: (note: NoteCard) => void;
  onUpdateNote: (id: string, patch: Partial<Omit<NoteCard, 'id'>>) => void;
  onDeleteNote: (id: string) => void;
  onDragStart: (e: React.DragEvent<HTMLDivElement>, noteId: string) => void;
  onDragEnd: () => void;
  onDragOverCard: (e: React.DragEvent<HTMLDivElement>) => void;
  onDropOnCard: (e: React.DragEvent<HTMLDivElement>) => void;
}

export function NoteCardItem({
  note,
  isDragging,
  isDragDisabled,
  onOpen,
  onUpdateNote,
  onDeleteNote,
  onDragStart,
  onDragEnd,
  onDragOverCard,
  onDropOnCard,
}: NoteCardItemProps) {
  const expired = isNoteExpired(note);
  const completed = Boolean(note.completed);
  const expiryInfo = note.expiryDate ? formatExpiryLabel(note.expiryDate) : null;

  return (
    <div
      role="button"
      tabIndex={0}
      draggable={!isDragDisabled}
      onDragStart={(e) => onDragStart(e, note.id)}
      onDragEnd={onDragEnd}
      onDragOver={onDragOverCard}
      onDrop={onDropOnCard}
      onClick={() => onOpen(note)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onOpen(note);
        }
      }}
      aria-label={`Open note ${note.title}${completed ? ' (completed)' : ''}${
        expired ? ' (expired)' : ''
      }`}
      className={`group relative cursor-pointer select-none rounded-lg border p-3.5 text-left transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900 dark:focus-visible:outline-neutral-100 ${
        expired
          ? 'border-neutral-200/70 bg-neutral-100/75 hover:border-neutral-300 dark:border-neutral-800/60 dark:bg-neutral-900/40 dark:hover:border-neutral-700'
          : 'border-neutral-200 bg-white hover:border-neutral-400 dark:border-neutral-800 dark:bg-neutral-900 dark:hover:border-neutral-600'
      } ${isDragging ? 'opacity-40 scale-[0.98]' : 'opacity-100'}`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 flex-1 items-start gap-2.5">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onUpdateNote(note.id, { completed: !completed });
            }}
            onKeyDown={(e) => e.stopPropagation()}
            aria-label={completed ? 'Mark note incomplete' : 'Mark note complete'}
            aria-pressed={completed}
            title={completed ? 'Completed' : 'Mark complete'}
            className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900 dark:focus-visible:outline-neutral-100 ${
              completed
                ? 'border-neutral-900 bg-neutral-900 text-neutral-50 dark:border-neutral-100 dark:bg-neutral-100 dark:text-neutral-950'
                : expired
                ? 'border-neutral-300 bg-transparent hover:border-neutral-500 dark:border-neutral-700 dark:hover:border-neutral-500'
                : 'border-neutral-300 bg-transparent hover:border-neutral-700 dark:border-neutral-700 dark:hover:border-neutral-300'
            }`}
          >
            {completed && <Check className="h-3 w-3 stroke-[2.5]" />}
          </button>

          <h3
            className={`min-w-0 flex-1 text-[15px] font-medium leading-snug line-clamp-2 ${
              completed
                ? 'line-through text-neutral-400 dark:text-neutral-500'
                : expired
                ? 'text-neutral-400 dark:text-neutral-500'
                : 'text-neutral-950 dark:text-neutral-50'
            }`}
          >
            {note.title}
          </h3>
        </div>

        {/* Hover-only expiry label (if set) + trash delete button */}
        <div className="flex items-center gap-1.5 shrink-0 opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-within:opacity-100">
          {expiryInfo && (
            <span className="font-mono text-[11px] tabular-nums text-neutral-400 whitespace-nowrap dark:text-neutral-500">
              {expiryInfo.label}
            </span>
          )}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onDeleteNote(note.id);
            }}
            onKeyDown={(e) => e.stopPropagation()}
            aria-label={`Delete note ${note.title}`}
            title="Delete note"
            className="flex h-6 w-6 items-center justify-center rounded text-neutral-400 transition-colors hover:bg-neutral-200/70 hover:text-neutral-950 dark:text-neutral-500 dark:hover:bg-neutral-800 dark:hover:text-neutral-100"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {note.body.trim() && (
        <p
          className={`mt-1.5 pl-6.5 whitespace-pre-line text-sm leading-relaxed line-clamp-3 ${
            expired || completed
              ? 'text-neutral-400 dark:text-neutral-600'
              : 'text-neutral-600 dark:text-neutral-400'
          }`}
        >
          {note.body}
        </p>
      )}
    </div>
  );
}
