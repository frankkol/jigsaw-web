export type BoardPieceStatus = 'fixed' | 'inventory' | 'placed';

export interface BoardPiece {
  /**
   * Identificador único desta instância da peça.
   */
  id: string;

  /**
   * Identificador da definição global da peça.
   */
  definitionId: string;

  /**
   * Dimensões atuais da peça.
   * Podem mudar quando uma peça é rotacionada.
   */
  rows: number;
  columns: number;

  /**
   * Posição no tabuleiro.
   * Será null enquanto a peça estiver no inventário.
   */
  row: number | null;
  column: number | null;

  status: BoardPieceStatus;
}

export interface BoardState {
  size: number;
  pieces: BoardPiece[];
}