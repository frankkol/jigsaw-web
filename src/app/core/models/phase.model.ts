import { FixedPiece } from './piece.model';

export interface PhaseDefinition {
  /**
   * Identificador global da fase (1 a 88).
   */
  id: number;

  /**
   * Nível de dificuldade (1 a 5).
   */
  level: number;

  /**
   * Peças fixas que já começam posicionadas
   * no tabuleiro.
   */
  fixedPieces: FixedPiece[];
}