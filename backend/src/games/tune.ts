import type { GameAction, TuneView } from '@muvuki/shared';
import { Game, type GameContext } from './game.ts';
import { TUNE_SCALES } from './tune-scales.ts';

const REVEAL_MS = 9_000;
const CLOSEST = 25;
/** Distância máxima do ponto, na escala de 0 a 100, e quanto o grupo todo ganha. */
const ZONES = [
  { distance: 5, points: 100 },
  { distance: 12, points: 75 },
  { distance: 20, points: 50 },
  { distance: 30, points: 25 },
] as const;

/** Um vê o ponto secreto e dá uma dica. Os outros marcam onde acham que ele está, e vale a média. */
export class TuneGame extends Game {
  private readonly guides: string[];
  private readonly scales: readonly (readonly [string, string])[];
  private round = 0;
  private phase: TuneView['phase'] = 'clue';
  private target = 0;
  private clue: string | null = null;
  private readonly markers = new Map<string, number>();
  private readonly done = new Set<string>();
  private result: TuneView['result'] = null;

  constructor(context: GameContext, now: number) {
    super(context);
    const order = this.shuffle(context.players);
    this.guides = Array.from({ length: this.rounds }, (_, index) => order[index % order.length]!);
    this.scales = context.draw(TUNE_SCALES, this.rounds).map((scale) => scale[context.language]);
    this.start(now);
  }

  override act(playerId: string, action: GameAction, now: number): void {
    const isGuide = playerId === this.guideId;
    if (this.phase === 'clue' && isGuide && action.type === 'clue') {
      this.clue = action.text;
      this.phase = 'guessing';
      this.openAnswers(now);
      this.deadline = now + this.answerMs;
    } else if (this.phase === 'guessing' && !isGuide && !this.done.has(playerId)) {
      if (action.type === 'guess')
        this.markers.set(playerId, Math.min(100, Math.max(0, Math.round(action.value))));
      // Só confirma quem já marcou.
      if (action.type === 'seen' && this.markers.has(playerId)) {
        this.done.add(playerId);
        this.settle(now);
      }
    }
  }

  override settle(now: number): void {
    // Sem quem dê a dica, a rodada não anda.
    if (this.phase === 'clue' && !this.context.isActive(this.guideId)) return this.advance(now);
    if (this.phase !== 'guessing') return;
    const guessers = this.guessers.filter((id) => this.context.isActive(id));
    if (guessers.length && guessers.every((id) => this.done.has(id))) this.advance(now);
  }

  override advance(now: number): void {
    if (this.phase !== 'reveal') {
      this.result = this.grade();
      this.endRound();
      this.phase = 'reveal';
      this.deadline = now + REVEAL_MS;
    } else if (this.round + 1 === this.rounds) this.finished = true;
    else {
      this.round++;
      this.start(now);
    }
  }

  override view(viewer: string | null, now: number): TuneView {
    const [left, right] = this.scales[this.round]!;
    return {
      id: 'tune',
      phase: this.phase,
      participating: this.isPlaying(viewer),
      players: this.context.players,
      remainingMs: this.remaining(now),
      round: this.round + 1,
      rounds: this.rounds,
      guideId: this.guideId,
      left,
      right,
      clue: this.clue,
      target: viewer === this.guideId || this.phase === 'reveal' ? this.target : null,
      markers: [...this.markers].map(([playerId, value]) => ({ playerId, value })),
      done: [...this.done],
      result: this.result,
    };
  }

  private get guideId(): string {
    return this.guides[this.round]!;
  }

  private get guessers(): string[] {
    return this.context.players.filter((id) => id !== this.guideId);
  }

  private start(now: number): void {
    this.phase = 'clue';
    this.clue = null;
    this.result = null;
    this.markers.clear();
    this.done.clear();
    // Longe das pontas, para a dica não ser óbvia.
    this.target = 5 + Math.floor(this.context.random() * 91);
    this.deadline = now + this.answerMs;
  }

  private grade(): TuneView['result'] {
    const values = [...this.markers.values()];
    // Sem dica ou sem marcas, ninguém pontua.
    if (!values.length)
      return {
        average: null,
        entries: this.context.players.map((playerId) => ({ playerId, points: 0 })),
      };
    const average = Math.round(values.reduce((sum, value) => sum + value, 0) / values.length);
    const distance = (value: number) => Math.abs(value - this.target);
    const group = ZONES.find((zone) => distance(average) <= zone.distance)?.points ?? 0;
    const best = Math.min(...values.map(distance));
    const entries = this.context.players.map((playerId) => {
      const value = playerId === this.guideId ? average : this.markers.get(playerId);
      const isClosest =
        playerId !== this.guideId && value !== undefined && distance(value) === best;
      this.tally.add(playerId, 'accuracy', value === undefined ? 0 : 100 - distance(value));
      if (isClosest) this.tally.add(playerId, 'closest', 1);
      // Quem não marcou não ajudou.
      const points =
        value === undefined
          ? 0
          : this.awardParts(playerId, { accuracy: group, closest: isClosest ? CLOSEST : 0 });
      return { playerId, points };
    });
    return { average, entries: entries.sort((a, b) => b.points - a.points) };
  }
}
