export interface CardField {
  id: string;
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
  text: string;
  readOnly?: boolean;
}

export interface CardButton {
  id: string;
  name: string;
  label: string;
  x: number;
  y: number;
  width: number;
  height: number;
  script: string;
  visible: boolean;
}

export interface Card {
  id: string;
  name: string;
  bitmap?: string;
  fields: CardField[];
  buttons: CardButton[];
}

export interface Stack {
  id: string;
  name: string;
  currentCardIndex: number;
  flags: Record<string, string>;
  cards: Card[];
}

export type ThemeMode = 'classic' | 'crt';
export type StudioMode = 'browse' | 'author';
