import { STATUE_SPEED, type GameAction, type StatueView } from '@muvuki/shared';
import { Game, type GameContext, type RobotMove } from './game.ts';

const GREEN_MIN_MS = 1_800;
const GREEN_SPREAD_MS = 3_000;
/** A boneca se vira: é o tempo de soltar o botão. */
const TURN_MS = 800;
const RED_MS = 1_800;
const REVEAL_MS = 7_000;
const GOAL = 100;
/** Por ordem de chegada. */
const PLACES = [100, 75, 50];
/** O que vale o caminho andado de quem não chegou. */
const WALKED = 0.4;

interface Runner {
  progress: number;
  running: boolean;
  /** Pego nesta parada. */
  caught: boolean;
  place: number | null;
}

/** Batatinha frita: segure para correr e solte antes de a boneca olhar. */
export class StatueGame extends Game {
  private round = 0;
  private step = 0;
  private phase: StatueView['phase'] = 'green';
  private readonly runners = new Map<string, Runner>();
  /** Quando a etapa troca. O prazo pode ser antes, com alguém chegando. */
  private phaseEnd = 0;
  private roundEnd = 0;
  private movedAt = 0;

  constructor(context: GameContext, now: number) {
    super(context);
    this.build(now);
  }

  /** `option`: 1 corre e 0 para. */
  override act(playerId: string, action: GameAction, now: number): void | 'silent' {
    const runner = this.runners.get(playerId);
    if (action.type !== 'choose' || action.round !== this.round + 1) return;
    if (!runner || runner.place !== null || this.phase === 'reveal') return;
    const running = action.option === 1;
    if (running === runner.running) return 'silent';
    this.move(now);
    if (this.phase === 'red') {
      if (running) this.catch(runner);
      return;
    }
    // Chegou neste instante, antes de o prazo vencer.
    if (runner.place !== null) return this.plan(now);
    runner.running = running;
    this.plan(now);
  }

  override robotMove(id: string, skill: number): RobotMove | null {
    const runner = this.runners.get(id)!;
    if (runner.place !== null) return null;
    const move = (option: number) => ({ type: 'choose', round: this.round + 1, option }) as const;
    if (this.phase === 'green' && !runner.running)
      return { key: `${this.step}`, delayMs: this.think(skill, 300, 900), action: () => move(1) };
    if (this.phase !== 'turning' || !runner.running) return null;
    // Os mais fracos às vezes soltam tarde demais.
    return {
      key: `${this.step}`,
      delayMs: this.chance(0.75 + skill * 0.25) ? this.think(skill, 200, 350) : TURN_MS * 2,
      action: () => move(0),
    };
  }

  /** Quem caiu para de correr. */
  override settle(now: number): void {
    if (this.phase === 'reveal') return;
    for (const [id, runner] of this.runners) {
      if (!runner.running || this.context.isActive(id)) continue;
      this.move(now);
      runner.running = false;
      this.plan(now);
    }
  }

  override advance(now: number): void {
    if (this.phase === 'reveal') {
      if (this.round + 1 === this.rounds) this.finished = true;
      else {
        this.round++;
        this.build(now);
      }
      return;
    }
    this.move(now);
    const arrived = [...this.runners.values()].filter(({ place }) => place !== null).length;
    const goal = Math.min(PLACES.length, Math.ceil(this.runners.size / 2));
    if (arrived >= goal || now >= this.roundEnd) return this.close(now);
    if (now >= this.phaseEnd) this.change(now);
    this.plan(now);
  }

  override view(viewer: string | null, now: number): StatueView {
    const isMoving = this.phase === 'green' || this.phase === 'turning';
    const ahead = isMoving ? (now - this.movedAt) * STATUE_SPEED : 0;
    return {
      id: 'statue',
      phase: this.phase,
      participating: this.isPlaying(viewer),
      players: this.context.players,
      // O tempo entregaria quando a boneca se vira.
      remainingMs: this.phase === 'reveal' ? this.remaining(now) : null,
      round: this.round + 1,
      rounds: this.rounds,
      leftMs: Math.max(0, this.roundEnd - now),
      runners: [...this.runners].map(([playerId, runner]) => ({
        playerId,
        ...runner,
        progress: Math.min(GOAL, runner.progress + (runner.running ? ahead : 0)),
      })),
    };
  }

  private build(now: number): void {
    for (const id of this.context.players)
      this.runners.set(id, { progress: 0, running: false, caught: false, place: null });
    this.roundEnd = now + this.answerMs;
    this.phase = 'red';
    this.change(now);
    this.plan(now);
  }

  /** Anda com quem está correndo até agora. */
  private move(now: number): void {
    const distance = this.phase === 'red' ? 0 : (now - this.movedAt) * STATUE_SPEED;
    this.movedAt = now;
    const arrived = [...this.runners.values()].filter(({ place }) => place !== null).length;
    for (const [id, runner] of this.runners) {
      if (!runner.running) continue;
      runner.progress += distance;
      // Uma folga pequena para a soma de frações.
      if (runner.progress < GOAL - 0.01) continue;
      runner.progress = GOAL;
      runner.running = false;
      // Quem chega no mesmo instante divide a posição.
      runner.place = arrived + 1;
      this.award(id, PLACES[runner.place - 1] ?? 0, 'win');
      this.tally.add(id, 'place', runner.place);
    }
  }

  private change(now: number): void {
    this.step++;
    if (this.phase === 'red') {
      this.phase = 'green';
      this.phaseEnd = now + GREEN_MIN_MS + Math.floor(this.context.random() * GREEN_SPREAD_MS);
      for (const runner of this.runners.values()) runner.caught = false;
    } else if (this.phase === 'green') {
      this.phase = 'turning';
      this.phaseEnd = now + TURN_MS;
    } else {
      this.phase = 'red';
      this.phaseEnd = now + RED_MS;
      for (const runner of this.runners.values()) if (runner.running) this.catch(runner);
    }
    this.movedAt = now;
  }

  private catch(runner: Runner): void {
    runner.caught = true;
    runner.running = false;
    runner.progress = 0;
  }

  /** O próximo prazo: a troca de etapa, o fim da rodada ou a chegada de alguém. */
  private plan(now: number): void {
    const arrivals = [...this.runners.values()]
      .filter(({ running }) => running && this.phase !== 'red')
      .map(({ progress }) => now + Math.ceil((GOAL - progress) / STATUE_SPEED));
    const isDone = [...this.runners.values()].every(({ place }) => place !== null);
    this.deadline = isDone ? now : Math.min(this.phaseEnd, this.roundEnd, ...arrivals);
  }

  private close(now: number): void {
    for (const [id, { place, progress }] of this.runners)
      if (place === null) this.award(id, Math.round(progress * WALKED), 'cells');
    for (const runner of this.runners.values()) runner.running = false;
    this.endRound();
    this.phase = 'reveal';
    this.deadline = now + REVEAL_MS;
  }
}
