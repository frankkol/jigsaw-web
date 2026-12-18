import { Injectable, signal } from '@angular/core';

export interface ProgressData {
  highestUnlockedPhase: number;
  completedPhases: number[];
  bestTimesSeconds: Record<number, number>;
  hintsEnabled: boolean;
}

@Injectable({
  providedIn: 'root'
})
export class ProgressService {

  private readonly storageKey = 'jigsaw-web-progress';

  private readonly initialState: ProgressData = {
    highestUnlockedPhase: 1,
    completedPhases: [],
    bestTimesSeconds: {},
    hintsEnabled: true
  };

  readonly state = signal<ProgressData>(this.loadState());

  get completedCount(): number {
    return this.state().completedPhases.length;
  }

  get progressPercentage(): number {
    return Math.round(
      (this.completedCount / 88) * 100
    );
  }

  isPhaseUnlocked(phase: number): boolean {
    return (
      phase >= 1 &&
      phase <= this.state().highestUnlockedPhase
    );
  }

  isPhaseCompleted(phase: number): boolean {
    return this.state().completedPhases.includes(phase);
  }

  getBestTime(phase: number): number | null {
    return this.state().bestTimesSeconds[phase] ?? null;
  }

  completePhase(phase: number, elapsedSeconds: number): void {
    if (phase < 1 || phase > 88 || !this.isPhaseUnlocked(phase)) {
      return;
    }

    this.state.update(current => {
      const completedPhases = current.completedPhases.includes(phase)
        ? current.completedPhases
        : [...current.completedPhases, phase].sort((a, b) => a - b);

      const bestTimesSeconds = { ...current.bestTimesSeconds };
      const previousBest = bestTimesSeconds[phase];

      if (
        Number.isFinite(elapsedSeconds) &&
        elapsedSeconds > 0 &&
        (previousBest === undefined || elapsedSeconds < previousBest)
      ) {
        bestTimesSeconds[phase] = Math.floor(elapsedSeconds);
      }

      const highestUnlockedPhase = Math.min(
        88,
        Math.max(current.highestUnlockedPhase, phase + 1)
      );

      return this.save({
        ...current,
        highestUnlockedPhase,
        completedPhases,
        bestTimesSeconds
      });
    });
  }

  setHintsEnabled(enabled: boolean): void {
    this.state.update(current =>
      this.save({
        ...current,
        hintsEnabled: enabled
      })
    );
  }

  private loadState(): ProgressData {
    try {
      const stored = localStorage.getItem(this.storageKey);

      if (!stored) {
        return { ...this.initialState };
      }

      const parsed = JSON.parse(stored) as Partial<ProgressData>;

      const completedPhases = Array.isArray(parsed.completedPhases)
        ? [...new Set(
            parsed.completedPhases.filter(
              (phase): phase is number =>
                Number.isInteger(phase) && phase >= 1 && phase <= 88
            )
          )].sort((a, b) => a - b)
        : [];

      const validBestTimes: Record<number, number> = {};

      if (
        parsed.bestTimesSeconds &&
        typeof parsed.bestTimesSeconds === 'object'
      ) {
        for (const [key, value] of Object.entries(parsed.bestTimesSeconds)) {
          const phase = Number(key);

          if (
            Number.isInteger(phase) &&
            phase >= 1 &&
            phase <= 88 &&
            typeof value === 'number' &&
            Number.isFinite(value) &&
            value > 0
          ) {
            validBestTimes[phase] = value;
          }
        }
      }

      const storedUnlocked = parsed.highestUnlockedPhase;

      const highestUnlockedPhase =
        typeof storedUnlocked === 'number' &&
        Number.isInteger(storedUnlocked)
          ? Math.min(88, Math.max(1, storedUnlocked))
          : 1;

      const nextUnlockedFromCompleted = completedPhases.length > 0
      ? Math.min(88, Math.max(...completedPhases) + 1)
      : 1;

      return {
        highestUnlockedPhase: Math.max(
          highestUnlockedPhase,
          nextUnlockedFromCompleted
        ),
        completedPhases,
        bestTimesSeconds: validBestTimes,
        hintsEnabled:
          typeof parsed.hintsEnabled === 'boolean'
            ? parsed.hintsEnabled
            : true
      };

    } catch {
      return { ...this.initialState };
    }
  }

  private save(data: ProgressData): ProgressData {
    try {
      localStorage.setItem(
        this.storageKey,
        JSON.stringify(data)
      );
    } catch (error) {
      console.error('Não foi possível salvar o progresso:', error);
    }

    return data;
  }
}