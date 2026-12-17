import { useEffect, useRef, useState } from 'react';
import {
  CheckSquare,
  Download,
  Moon,
  MoreHorizontal,
  Plus,
  RotateCcw,
  Search,
  Sun,
  Upload,
  X,
} from 'lucide-react';
import { ThemeMode } from '../types/kanban';

interface TopBarProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  isSearchOpen: boolean;
  onSearchOpenChange: (open: boolean) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onNewNote: () => void;
  onExportBoard: () => void;
  onImportBoard: (jsonText: string) => boolean;
  onClearCompleted: () => void;
  onResetBoard: () => void;
  totalNotes: number;
  totalColumns: number;
  completedCount: number;
  searchInputRef: React.RefObject<HTMLInputElement | null>;
}

export function TopBar({
  searchQuery,
  onSearchChange,
  isSearchOpen,
  onSearchOpenChange,
  theme,
  onToggleTheme,
  onNewNote,
  onExportBoard,
  onImportBoard,
  onClearCompleted,
  onResetBoard,
  totalNotes,
  totalColumns,
  completedCount,
  searchInputRef,
}: TopBarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [importFeedback, setImportFeedback] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isSearchOpen) {
      searchInputRef.current?.focus();
    }
  }, [isSearchOpen, searchInputRef]);

  useEffect(() => {
    function handleOutsideClick(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
        setConfirmReset(false);
      }
    }
    if (menuOpen) {
      document.addEventListener('mousedown', handleOutsideClick);
    }
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [menuOpen]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const ok = onImportBoard(text);
      setImportFeedback(ok ? 'Imported' : 'Invalid file');
      setTimeout(() => setImportFeedback(null), 2000);
      setMenuOpen(false);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const closeSearch = () => {
    onSearchChange('');
    onSearchOpenChange(false);
  };

  return (
    <header className="sticky top-0 z-30 border-b border-neutral-200 bg-neutral-50/90 backdrop-blur-sm dark:border-neutral-800 dark:bg-neutral-950/90">
      <div className="mx-auto flex h-14 max-w-[1600px] items-center justify-between gap-4 px-4 sm:gap-8 sm:px-6">
        <div className="flex items-center shrink-0">
          <span className="text-base font-semibold tracking-tight text-neutral-950 whitespace-nowrap dark:text-neutral-50">
            Kanban
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {importFeedback && (
            <span className="hidden sm:inline-block text-xs text-neutral-500 dark:text-neutral-400 whitespace-nowrap">
              {importFeedback}
            </span>
          )}

          {isSearchOpen ? (
            <div className="relative flex items-center">
              <Search
                className="pointer-events-none absolute left-3 h-4 w-4 text-neutral-400 dark:text-neutral-500"
                aria-hidden="true"
              />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                onBlur={() => {
                  if (!searchQuery.trim()) {
                    onSearchOpenChange(false);
                  }
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    closeSearch();
                  }
                }}
                placeholder="Search..."
                aria-label="Search notes"
                className="h-10 w-44 rounded-lg border border-neutral-200 bg-white pl-9 pr-8 text-sm text-neutral-900 placeholder:text-neutral-400 transition-all duration-150 focus:border-neutral-400 focus:outline-none sm:w-64 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-100 dark:placeholder:text-neutral-500 dark:focus:border-neutral-600"
              />
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={closeSearch}
                aria-label="Close search"
                className="absolute right-1.5 flex h-7 w-7 items-center justify-center rounded-md text-neutral-400 hover:text-neutral-900 dark:text-neutral-500 dark:hover:text-neutral-100"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => onSearchOpenChange(true)}
              aria-label="Search notes"
              title="Search (/)"
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-neutral-200 bg-white text-neutral-700 transition-colors duration-150 hover:border-neutral-300 hover:text-neutral-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300 dark:hover:border-neutral-700 dark:hover:text-neutral-50 dark:focus-visible:outline-neutral-100"
            >
              <Search className="h-4 w-4" />
            </button>
          )}

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
            title={theme === 'light' ? 'Dark mode' : 'Light mode'}
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-neutral-200 bg-white text-neutral-700 transition-colors duration-150 hover:border-neutral-300 hover:text-neutral-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300 dark:hover:border-neutral-700 dark:hover:text-neutral-50 dark:focus-visible:outline-neutral-100"
          >
            {theme === 'light' ? (
              <Moon className="h-4 w-4" />
            ) : (
              <Sun className="h-4 w-4" />
            )}
          </button>

          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => {
                setMenuOpen((v) => !v);
                setConfirmReset(false);
              }}
              aria-label="Board options"
              aria-expanded={menuOpen}
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-neutral-200 bg-white text-neutral-700 transition-colors duration-150 hover:border-neutral-300 hover:text-neutral-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300 dark:hover:border-neutral-700 dark:hover:text-neutral-50 dark:focus-visible:outline-neutral-100"
            >
              <MoreHorizontal className="h-4 w-4" />
            </button>

            {menuOpen && (
              <div className="absolute right-0 mt-2 w-48 rounded-lg border border-neutral-200 bg-white p-1.5 shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
                <button
                  type="button"
                  onClick={() => {
                    onClearCompleted();
                    setMenuOpen(false);
                  }}
                  disabled={completedCount === 0}
                  className="flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-left text-sm text-neutral-700 transition-colors hover:bg-neutral-100 hover:text-neutral-950 disabled:cursor-not-allowed disabled:opacity-40 dark:text-neutral-300 dark:hover:bg-neutral-800 dark:hover:text-neutral-50"
                >
                  <CheckSquare className="h-4 w-4 shrink-0" />
                  <span className="whitespace-nowrap">Clear ticked</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onExportBoard();
                    setMenuOpen(false);
                  }}
                  className="flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-left text-sm text-neutral-700 transition-colors hover:bg-neutral-100 hover:text-neutral-950 dark:text-neutral-300 dark:hover:bg-neutral-800 dark:hover:text-neutral-50"
                >
                  <Download className="h-4 w-4 shrink-0" />
                  <span className="whitespace-nowrap">Export JSON</span>
                </button>

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-left text-sm text-neutral-700 transition-colors hover:bg-neutral-100 hover:text-neutral-950 dark:text-neutral-300 dark:hover:bg-neutral-800 dark:hover:text-neutral-50"
                >
                  <Upload className="h-4 w-4 shrink-0" />
                  <span className="whitespace-nowrap">Import JSON</span>
                </button>

                <div className="my-1 border-t border-neutral-200 dark:border-neutral-800" />

                {!confirmReset ? (
                  <button
                    type="button"
                    onClick={() => setConfirmReset(true)}
                    disabled={totalNotes === 0 && totalColumns === 0}
                    className="flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-left text-sm text-neutral-700 transition-colors hover:bg-neutral-100 hover:text-neutral-950 disabled:cursor-not-allowed disabled:opacity-40 dark:text-neutral-300 dark:hover:bg-neutral-800 dark:hover:text-neutral-50"
                  >
                    <RotateCcw className="h-4 w-4 shrink-0" />
                    <span className="whitespace-nowrap">Clear board</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      onResetBoard();
                      setConfirmReset(false);
                      setMenuOpen(false);
                    }}
                    className="flex w-full items-center justify-between rounded-md bg-neutral-950 px-3 py-2 text-left text-sm font-medium text-neutral-50 transition-colors hover:bg-neutral-800 dark:bg-neutral-100 dark:text-neutral-950 dark:hover:bg-neutral-200"
                  >
                    <span className="whitespace-nowrap">Confirm clear</span>
                    <RotateCcw className="h-3.5 w-3.5 shrink-0" />
                  </button>
                )}
              </div>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleFileChange}
              className="hidden"
            />
          </div>

          <button
            type="button"
            onClick={onNewNote}
            aria-label="New note"
            title="New note (N)"
            className="flex h-10 w-10 items-center justify-center rounded-lg bg-neutral-950 text-neutral-50 transition-colors duration-150 hover:bg-neutral-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900 shrink-0 dark:bg-neutral-50 dark:text-neutral-950 dark:hover:bg-neutral-200 dark:focus-visible:outline-neutral-100"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>
      </div>
    </header>
  );
}
