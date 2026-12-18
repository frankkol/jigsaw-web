import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ProgressService } from '../../core/services/progress.service';

type PhaseStatus = 'available' | 'completed' | 'locked';

interface Phase {
  number: number;
  status: PhaseStatus;
}

interface Level {
  id: number;
  name: string;
  stars: number;
  startPhase: number;
  totalPhases: number;
  phases: Phase[];
}

@Component({
  selector: 'app-progress',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './progress.component.html',
  styleUrl: './progress.component.css'
})
export class ProgressComponent {

  private readonly progressService = inject(ProgressService);

  readonly totalPhases = 88;

  private readonly levelDefinitions = [
    { id: 1, name: 'Iniciante', stars: 1, startPhase: 1, totalPhases: 8 },
    { id: 2, name: 'Intermediário', stars: 2, startPhase: 9, totalPhases: 14 },
    { id: 3, name: 'Avançado', stars: 3, startPhase: 23, totalPhases: 22 },
    { id: 4, name: 'Especialista', stars: 4, startPhase: 45, totalPhases: 22 },
    { id: 5, name: 'Mestre', stars: 5, startPhase: 67, totalPhases: 22 }
  ];

  get levels(): Level[] {
    return this.levelDefinitions.map(level => ({
      ...level,
      phases: Array.from(
        { length: level.totalPhases },
        (_, index) => {
          const number = level.startPhase + index;

          return {
            number,
            status: this.getPhaseStatus(number)
          };
        }
      )
    }));
  }

  get completedCount(): number {
    return this.progressService.completedCount;
  }

  get progressPercentage(): number {
    return this.progressService.progressPercentage;
  }

  getPhaseStatus(number: number): PhaseStatus {
    if (this.progressService.isPhaseCompleted(number)) {
      return 'completed';
    }

    if (this.progressService.isPhaseUnlocked(number)) {
      return 'available';
    }

    return 'locked';
  }
}