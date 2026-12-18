import { Injectable } from '@angular/core';

import { PHASES } from '../data/phases.data';
import { AVAILABLE_PIECES } from '../data/pieces.data';

import { PhaseDefinition } from '../models/phase.model';
import { PieceDefinition } from '../models/piece.model';

@Injectable({
  providedIn: 'root'
})
export class PhaseService {

  getPhase(phaseId: number): PhaseDefinition | undefined {
    return PHASES.find(phase => phase.id === phaseId);
  }

  getAllPhases(): PhaseDefinition[] {
    return PHASES;
  }

  getAvailablePieces(): PieceDefinition[] {
    return AVAILABLE_PIECES;
  }

  hasPhase(phaseId: number): boolean {
    return this.getPhase(phaseId) !== undefined;
  }
}