export interface NoteCard {
  id: string;
  columnId: string;
  title: string;
  body: string;
  expiryDate?: string;
  pinned?: boolean;
  completed?: boolean;
}

export interface KanbanColumn {
  id: string;
  title: string;
}

export interface BoardState {
  columns: KanbanColumn[];
  notes: NoteCard[];
}

export type ThemeMode = 'light' | 'dark';
