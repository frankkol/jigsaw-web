import { Injectable } from '@angular/core';

import { PhaseDefinition } from '../models/phase.model';
import { PieceDefinition } from '../models/piece.model';
import { BoardPiece, BoardState } from '../models/board.model';

@Injectable({
  providedIn: 'root'
})
export class BoardService {

  readonly boardSize = 8;

  /**
   * Cria o estado inicial de uma partida.
   *
   * As peças fixas já começam posicionadas.
   * As peças globais começam no inventário.
   */
  createInitialState(
    phase: PhaseDefinition,
    availablePieces: PieceDefinition[]
  ): BoardState {

    const fixedPieces: BoardPiece[] = phase.fixedPieces.map(piece => ({
      id: piece.id,
      definitionId: piece.id,
      rows: piece.rows,
      columns: piece.columns,
      row: piece.row,
      column: piece.column,
      status: 'fixed'
    }));

    const inventoryPieces: BoardPiece[] = availablePieces.map(piece => ({
      id: piece.id,
      definitionId: piece.id,
      rows: piece.rows,
      columns: piece.columns,
      row: null,
      column: null,
      status: 'inventory'
    }));

    return {
      size: this.boardSize,
      pieces: [...fixedPieces, ...inventoryPieces]
    };
  }

  /**
   * Verifica se uma peça pode ser posicionada
   * em determinada posição.
   */
  canPlace(
    state: BoardState,
    pieceId: string,
    row: number,
    column: number
  ): boolean {

    const piece = state.pieces.find(item => item.id === pieceId);

    if (!piece || piece.status !== 'inventory') {
      return false;
    }

    if (
      !Number.isInteger(row) ||
      !Number.isInteger(column) ||
      row < 0 ||
      column < 0
    ) {
      return false;
    }

    // Verifica se a peça ultrapassa os limites do tabuleiro.
    if (
      row + piece.rows > state.size ||
      column + piece.columns > state.size
    ) {
      return false;
    }

    // Verifica sobreposição com peças fixas ou posicionadas.
    return !state.pieces.some(otherPiece => {

      if (
        otherPiece.id === pieceId ||
        otherPiece.status === 'inventory'
      ) {
        return false;
      }

      return this.intersects(
        row,
        column,
        piece.rows,
        piece.columns,
        otherPiece.row!,
        otherPiece.column!,
        otherPiece.rows,
        otherPiece.columns
      );
    });
  }

  /**
   * Posiciona uma peça no tabuleiro.
   *
   * Retorna null quando a posição é inválida.
   */
  placePiece(
    state: BoardState,
    pieceId: string,
    row: number,
    column: number
  ): BoardState | null {

    if (!this.canPlace(state, pieceId, row, column)) {
      return null;
    }

    return {
      ...state,
      pieces: state.pieces.map(piece =>
        piece.id === pieceId
          ? {
              ...piece,
              row,
              column,
              status: 'placed'
            }
          : piece
      )
    };
  }

  /**
   * Retira uma peça posicionada e devolve ao inventário.
   *
   * A orientação atual é preservada.
   */
  removePiece(
    state: BoardState,
    pieceId: string
  ): BoardState | null {

    const piece = state.pieces.find(item => item.id === pieceId);

    if (!piece || piece.status !== 'placed') {
      return null;
    }

    return {
      ...state,
      pieces: state.pieces.map(item =>
        item.id === pieceId
          ? {
              ...item,
              row: null,
              column: null,
              status: 'inventory'
            }
          : item
      )
    };
  }

  /**
   * Rotaciona uma peça em 90 graus.
   *
   * Somente peças no inventário podem ser rotacionadas.
   * Peças quadradas não precisam de rotação.
   */
  rotatePiece(
    state: BoardState,
    pieceId: string
  ): BoardState | null {

    const piece = state.pieces.find(item => item.id === pieceId);

    if (
      !piece ||
      piece.status !== 'inventory' ||
      piece.rows === piece.columns
    ) {
      return null;
    }

    return {
      ...state,
      pieces: state.pieces.map(item =>
        item.id === pieceId
          ? {
              ...item,
              rows: item.columns,
              columns: item.rows
            }
          : item
      )
    };
  }

  /**
   * Retorna a peça que ocupa determinada célula.
   *
   * Retorna null quando a célula está vazia.
   */
  getPieceAt(
    state: BoardState,
    row: number,
    column: number
  ): BoardPiece | null {

    return state.pieces.find(piece => {

      if (
        piece.status === 'inventory' ||
        piece.row === null ||
        piece.column === null
      ) {
        return false;
      }

      return (
        row >= piece.row &&
        row < piece.row + piece.rows &&
        column >= piece.column &&
        column < piece.column + piece.columns
      );

    }) ?? null;
  }

  isComplete(state: BoardState): boolean {
    for (let row = 0; row < state.size; row++) {
      for (let column = 0; column < state.size; column++) {
        if (!this.getPieceAt(state, row, column)) {
          return false;
        }
      }
    }
    return true;
  }

  /**
   * Verifica se duas peças retangulares se sobrepõem.
   */
  private intersects(
    rowA: number,
    columnA: number,
    rowsA: number,
    columnsA: number,
    rowB: number,
    columnB: number,
    rowsB: number,
    columnsB: number
  ): boolean {

    return (
      rowA < rowB + rowsB &&
      rowA + rowsA > rowB &&
      columnA < columnB + columnsB &&
      columnA + columnsA > columnB
    );
  }
}