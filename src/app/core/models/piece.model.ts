export interface PieceDefinition {
  /**
   * Identificador único da peça dentro da fase.
   */
  id: string;

  /**
   * Quantidade de linhas ocupadas pela peça
   * em sua orientação inicial.
   */
  rows: number;

  /**
   * Quantidade de colunas ocupadas pela peça
   * em sua orientação inicial.
   */
  columns: number;
}

/**
 * Representa uma peça fixa, que já começa
 * posicionada no tabuleiro.
 */
export interface FixedPiece extends PieceDefinition {
  row: number;
  column: number;
}