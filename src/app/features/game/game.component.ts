import {
  Component,
  DestroyRef,
  ElementRef,
  HostListener,
  ViewChild,
  computed,
  inject,
  signal
} from '@angular/core';

import { ActivatedRoute, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { ProgressService } from '../../core/services/progress.service';
import { PhaseService } from '../../core/services/phase.service';
import { BoardService } from '../../core/services/board.service';

import { PhaseDefinition } from '../../core/models/phase.model';
import { BoardPiece, BoardState } from '../../core/models/board.model';

type GameAccessStatus = 'missing' | 'invalid' | 'locked' | 'available';

interface DragPreview {
  pieceId: string;
  row: number;
  column: number;
  valid: boolean;
}

interface PointerInteraction {
  pieceId: string;
  pointerId: number;
  startX: number;
  startY: number;
  grabRow: number;
  grabColumn: number;
  moved: boolean;
}

@Component({
  selector: 'app-game',
  standalone: true,
  imports: [RouterLink],
  styleUrl: './game.component.css',
  template: `
    <main class="game-page">

      <header class="game-header">
        <a routerLink="/progress" class="back-link">
          ← Voltar às fases
        </a>

        <div class="phase-info">
          <h1>Jigsaw Web</h1>

          @if (accessStatus() === 'available') {
            <p>Fase {{ phaseNumber() }}</p>
          }
        </div>
      </header>

      @if (accessStatus() === 'missing') {
        <section class="message-card">
          <h2>Nenhuma fase selecionada</h2>
          <p>Escolha uma fase para começar a jogar.</p>
          <a routerLink="/progress" class="primary-button">
            Ver fases
          </a>
        </section>
      }

      @if (accessStatus() === 'invalid') {
        <section class="message-card">
          <h2>Fase inválida</h2>
          <p>A fase informada não existe ou não é válida.</p>
          <a routerLink="/progress" class="primary-button">
            Voltar às fases
          </a>
        </section>
      }

      @if (accessStatus() === 'locked') {
        <section class="message-card">
          <h2>Fase bloqueada</h2>
          <p>Conclua as fases anteriores para desbloquear esta fase.</p>
          <a routerLink="/progress" class="primary-button">
            Voltar às fases
          </a>
        </section>
      }

      @if (accessStatus() === 'available') {
        <section class="game-content">

          <div class="game-toolbar">
            <div>
              <span class="toolbar-label">Tempo</span>
              <strong>{{ formatTime(elapsedSeconds()) }}</strong>
            </div>

            <div>
              <span class="toolbar-label">Melhor tempo</span>
              <strong>
                {{ bestTimeSeconds() === null
                  ? '--:--'
                  : formatTime(bestTimeSeconds()!) }}
              </strong>
            </div>

            <div>
              <span class="toolbar-label">Tabuleiro</span>
              <strong>8 × 8</strong>
            </div>
          </div>

          @if (isCompleted()) {
            <div class="completion-message" role="status" aria-live="polite">
              @if (phaseNumber() === 88) {
                <h2>Parabéns! Você venceu o JigSaw Web!</h2>
                <p>Você concluiu todas as 88 fases!</p>
              } @else {
                <h2>Fase concluída!</h2>
                <p>Parabéns! Você completou o desafio.</p>
                <p>Tempo: {{ formatTime(elapsedSeconds()) }}</p>
              }

              <p>
                Melhor tempo:
                {{ formatTime(bestTimeSeconds()!) }}
              </p>

              <a routerLink="/progress" class="primary-button">
                Voltar às fases
              </a>
            </div>
          }

          @if (boardState(); as board) {
            <section class="board-section">
              <h2>Tabuleiro</h2>

              <div
                #boardElement
                class="board"
                role="group"
                aria-label="Tabuleiro do jogo com 8 linhas e 8 colunas"
              >
                @for (cell of boardCells(); track cell) {
                  <div class="board-cell"></div>
                }

                @for (piece of placedPieces(); track piece.id) {
                  <button
                    type="button"
                    class="board-piece"
                    [class.fixed-piece]="piece.status === 'fixed'"
                    [class.playable-piece]="piece.status === 'placed'"
                    [style.gridRow]="
                      (piece.row! + 1) + ' / span ' + piece.rows
                    "
                    [style.gridColumn]="
                      (piece.column! + 1) + ' / span ' + piece.columns
                    "
                    [style.backgroundColor]="getPieceColor(piece)"
                    [style.gridTemplateColumns]="
                      'repeat(' + piece.columns + ', minmax(0, 1fr))'
                    "
                    [style.gridTemplateRows]="
                      'repeat(' + piece.rows + ', minmax(0, 1fr))'
                    "
                    [disabled]="piece.status === 'fixed'"
                    (click)="removePiece(piece.id)"
                    [attr.aria-label]="
                      piece.status === 'fixed'
                        ? 'Peça matriz fixa'
                        : 'Remover peça posicionada'
                    "
                  >
                    @for (cell of getPieceCells(piece); track cell) {
                      <span class="piece-cell"></span>
                    }
                  </button>
                }

                @if (dragPreview(); as preview) {
                  @if (getInventoryPiece(preview.pieceId); as piece) {
                    <div
                      class="drag-preview"
                      [class.valid-preview]="preview.valid"
                      [class.invalid-preview]="!preview.valid"
                      [style.gridRow]="
                        (preview.row + 1) + ' / span ' + piece.rows
                      "
                      [style.gridColumn]="
                        (preview.column + 1) + ' / span ' + piece.columns
                      "
                      [style.backgroundColor]="getPieceColor(piece)"
                      [style.gridTemplateColumns]="
                        'repeat(' + piece.columns + ', minmax(0, 1fr))'
                      "
                      [style.gridTemplateRows]="
                        'repeat(' + piece.rows + ', minmax(0, 1fr))'
                      "
                    >
                      @for (cell of getPieceCells(piece); track cell) {
                        <span class="piece-cell"></span>
                      }
                    </div>
                  }
                }
              </div>

              <p class="board-instruction">
                Arraste uma peça do inventário para o tabuleiro.
                Clique em uma peça posicionada para removê-la.
              </p>
            </section>

            <section class="inventory-section">
              <h2>Peças disponíveis</h2>

              <div class="inventory">
                @for (piece of inventoryPieces(); track piece.id) {
                  <button
                    type="button"
                    class="inventory-piece"
                    [class.selected-piece]="selectedPieceId() === piece.id"
                    [style.backgroundColor]="getPieceColor(piece)"
                    [style.gridTemplateColumns]="
                      'repeat(' + piece.columns + ', 24px)'
                    "
                    [style.gridTemplateRows]="
                      'repeat(' + piece.rows + ', 24px)'
                    "
                    [attr.aria-label]="
                      'Peça com ' + piece.rows + ' linhas e ' +
                      piece.columns + ' colunas. Clique para girar ou arraste para posicionar.'
                    "
                    (pointerdown)="startPieceInteraction($event, piece)"
                  >
                    @for (cell of getPieceCells(piece); track cell) {
                      <span class="piece-cell"></span>
                    }
                  </button>
                }
              </div>

              <p class="inventory-instruction">
                Clique em uma peça para girá-la ou arraste-a até o tabuleiro.
                Peças quadradas não podem ser giradas.
              </p>
            </section>
          }

        </section>
      }

    </main>
  `
})
export class GameComponent {

  @ViewChild('boardElement')
  private boardElement?: ElementRef<HTMLDivElement>;

  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);

  private readonly progressService = inject(ProgressService);
  private readonly phaseService = inject(PhaseService);
  private readonly boardService = inject(BoardService);

  readonly isCompleted = signal(false);

  private pointerInteraction: PointerInteraction | null = null;

  private readonly pieceColors: Record<string, string> = {
    'piece-1x4': '#fee06d',
    'piece-1x5': '#667dde',
    'piece-2x2': '#f34450',
    'piece-2x3': '#e3e5fa',
    'piece-2x4': '#fee06d',
    'piece-2x5': '#667dde',
    'piece-3x3': '#f34450',
    'piece-3x4': '#e3e5fa'
  };

  readonly phaseNumber = signal<number | null>(null);

  readonly accessStatus = signal<GameAccessStatus>('missing');

  readonly phaseDefinition = signal<PhaseDefinition | null>(null);

  readonly bestTimeSeconds = signal<number | null>(null);

  readonly elapsedSeconds = signal(0);

  private timerStartedAt: number | null = null;

  private timerInterval: ReturnType<typeof setInterval> | null = null;

  readonly boardState = signal<BoardState | null>(null);

  readonly selectedPieceId = signal<string | null>(null);

  readonly dragPreview = signal<DragPreview | null>(null);

  readonly boardCells = computed(() =>
    Array.from(
      { length: this.boardService.boardSize ** 2 },
      (_, index) => index
    )
  );

  readonly placedPieces = computed(() =>
    this.boardState()?.pieces.filter(
      piece => piece.status !== 'inventory'
    ) ?? []
  );

  readonly inventoryPieces = computed(() =>
    this.boardState()?.pieces.filter(
      piece => piece.status === 'inventory'
    ) ?? []
  );

  constructor() {
    this.destroyRef.onDestroy(() => {
      this.stopTimer();
    });

    this.route.queryParamMap
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(params => {

        const phaseParam = params.get('phase');

        this.phaseNumber.set(null);
        this.phaseDefinition.set(null);
        this.boardState.set(null);
        this.bestTimeSeconds.set(null);
        this.selectedPieceId.set(null);
        this.dragPreview.set(null);
        this.pointerInteraction = null;
        this.resetTimer();
        this.isCompleted.set(false);

        if (phaseParam === null) {
          this.accessStatus.set('missing');
          return;
        }

        if (!/^\d+$/.test(phaseParam)) {
          this.accessStatus.set('invalid');
          return;
        }

        const phase = Number(phaseParam);

        if (
          !Number.isInteger(phase) ||
          phase < 1 ||
          phase > 88
        ) {
          this.accessStatus.set('invalid');
          return;
        }

        // if (!this.progressService.isPhaseUnlocked(phase)) {
        //   this.accessStatus.set('locked');
        //   return;
        // }

        const configuration = this.phaseService.getPhase(phase);

        if (!configuration) {
          this.accessStatus.set('invalid');
          return;
        }

        const availablePieces = this.phaseService.getAvailablePieces();

        this.phaseNumber.set(phase);
        this.phaseDefinition.set(configuration);

        this.boardState.set(
          this.boardService.createInitialState(
            configuration,
            availablePieces
          )
        );

        this.bestTimeSeconds.set(
          this.progressService.getBestTime(phase)
        );

        this.accessStatus.set('available');
      });
  }

  startPieceInteraction(
    event: PointerEvent,
    piece: BoardPiece
  ): void {
    if (this.isCompleted()) {
      return;
    }
    if (piece.status !== 'inventory') {
      return;
    }

    this.startTimer();

    event.preventDefault();

    const element = event.currentTarget as HTMLElement;
    const rect = element.getBoundingClientRect();

    const cellWidth = (rect.width - 2) / piece.columns;
    const cellHeight = (rect.height - 2) / piece.rows;

    const grabColumn = Math.min(
      piece.columns - 1,
      Math.max(0, Math.floor((event.clientX - rect.left - 1) / cellWidth))
    );

    const grabRow = Math.min(
      piece.rows - 1,
      Math.max(0, Math.floor((event.clientY - rect.top - 1) / cellHeight))
    );

    this.pointerInteraction = {
      pieceId: piece.id,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      grabRow,
      grabColumn,
      moved: false
    };

    this.selectedPieceId.set(piece.id);
    this.dragPreview.set(null);
  }

  @HostListener('document:pointermove', ['$event'])
  onPointerMove(event: PointerEvent): void {
    const interaction = this.pointerInteraction;

    if (!interaction || interaction.pointerId !== event.pointerId) {
      return;
    }

    const distance = Math.hypot(
      event.clientX - interaction.startX,
      event.clientY - interaction.startY
    );

    if (distance > 5) {
      interaction.moved = true;
    }

    if (!interaction.moved) {
      return;
    }

    this.updateDragPreview(
      event.clientX,
      event.clientY,
      interaction
    );
  }

  @HostListener('document:pointerup', ['$event'])
  onPointerUp(event: PointerEvent): void {
    const interaction = this.pointerInteraction;

    if (!interaction || interaction.pointerId !== event.pointerId) {
      return;
    }

    this.pointerInteraction = null;

    if (!interaction.moved) {
      this.rotatePiece(interaction.pieceId);
      this.selectedPieceId.set(null);
      this.dragPreview.set(null);
      return;
    }

    const preview = this.dragPreview();

    if (preview?.valid) {
      const currentState = this.boardState();

      if (currentState) {
        const newState = this.boardService.placePiece(
          currentState,
          interaction.pieceId,
          preview.row,
          preview.column
        );

        if (newState) {
          this.boardState.set(newState);
          this.selectedPieceId.set(null);

          if (this.boardService.isComplete(newState)) {
            this.stopTimer();

            const phase = this.phaseNumber();
            const elapsed = this.elapsedSeconds();

            if (phase !== null) {
              this.progressService.completePhase(phase, elapsed);

              this.bestTimeSeconds.set(
                this.progressService.getBestTime(phase)
              );
            }

            this.isCompleted.set(true);
          }
        }
      }
    }

    // Se o posicionamento for inválido, a peça continua no inventário
    // e permanece selecionada para uma nova tentativa.
    this.dragPreview.set(null);
  }

  @HostListener('document:pointercancel', ['$event'])
  onPointerCancel(event: PointerEvent): void {
    if (this.pointerInteraction?.pointerId !== event.pointerId) {
      return;
    }

    this.pointerInteraction = null;
    this.dragPreview.set(null);
  }

  private updateDragPreview(
    clientX: number,
    clientY: number,
    interaction: PointerInteraction
  ): void {
    const board = this.boardElement?.nativeElement;
    const currentState = this.boardState();

    if (this.isCompleted()) {
      return;
    }

    if (!board || !currentState) {
      this.dragPreview.set(null);
      return;
    }

    const rect = board.getBoundingClientRect();

    const border = 2;
    const gap = 2;
    const size = currentState.size;

    const cellSize = (
      rect.width - border * 2 - gap * (size - 1)
    ) / size;

    const relativeX = clientX - rect.left - border;
    const relativeY = clientY - rect.top - border;

    const targetColumn = Math.floor(relativeX / (cellSize + gap));
    const targetRow = Math.floor(relativeY / (cellSize + gap));

    if (
      targetRow < 0 ||
      targetRow >= size ||
      targetColumn < 0 ||
      targetColumn >= size
    ) {
      this.dragPreview.set(null);
      return;
    }

    const row = targetRow - interaction.grabRow;
    const column = targetColumn - interaction.grabColumn;

    const piece = currentState.pieces.find(
      item => item.id === interaction.pieceId
    );

    if (!piece || piece.status !== 'inventory') {
      this.dragPreview.set(null);
      return;
    }

    const valid = this.boardService.canPlace(
      currentState,
      interaction.pieceId,
      row,
      column
    );

    this.dragPreview.set({
      pieceId: interaction.pieceId,
      row: Math.max(0, Math.min(row, size - 1)),
      column: Math.max(0, Math.min(column, size - 1)),
      valid
    });
  }

  getInventoryPiece(pieceId: string): BoardPiece | undefined {
    return this.inventoryPieces().find(piece => piece.id === pieceId);
  }

  getPieceCells(piece: BoardPiece): number[] {
    return Array.from(
      { length: piece.rows * piece.columns },
      (_, index) => index
    );
  }

  getPieceColor(piece: BoardPiece): string {
    if (piece.status === 'fixed') {
      return '#9799a6';
    }

    return this.pieceColors[piece.definitionId] ?? '#e3e5fa';
  }

  removePiece(pieceId: string): void {
    const currentState = this.boardState();

    if (this.isCompleted()) {
      return;
    }

    if (!currentState) {
      return;
    }

    const newState = this.boardService.removePiece(
      currentState,
      pieceId
    );

    if (newState) {
      this.boardState.set(newState);
    }
  }

  rotatePiece(pieceId: string): void {
    const currentState = this.boardState();

    if (this.isCompleted()) {
      return;
    }

    if (!currentState) {
      return;
    }

    const newState = this.boardService.rotatePiece(
      currentState,
      pieceId
    );

    if (newState) {
      this.boardState.set(newState);
    }
  }

  private startTimer(): void {
    // Impede iniciar o cronômetro mais de uma vez.
    if (this.timerStartedAt !== null || this.isCompleted()) {
      return;
    }

    this.timerStartedAt = Date.now();

    this.timerInterval = setInterval(() => {
      if (this.timerStartedAt === null) {
        return;
      }

      this.elapsedSeconds.set(
        Math.floor((Date.now() - this.timerStartedAt) / 1000)
      );
    }, 1000);
  }

  private stopTimer(): void {
    if (this.timerStartedAt !== null) {
      this.elapsedSeconds.set(
        Math.floor((Date.now() - this.timerStartedAt) / 1000)
      );
    }

    if (this.timerInterval !== null) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }

    this.timerStartedAt = null;
  }

  private resetTimer(): void {
    this.stopTimer();
    this.elapsedSeconds.set(0);
  }

  formatTime(totalSeconds: number): string {
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;

    return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  }
}