import type { CaveCard, CaveTrap, CaveView, GameAction } from '@muvuki/shared';
import { Game, type GameContext, type RobotMove } from './game.ts';

const SHOW_MS = 3_500;
const REVEAL_MS = 7_000;
const PER_GEM = 5;
const GEMS = [1, 2, 3, 4, 5, 5, 7, 7, 9, 11, 11, 13, 14, 15, 17];
/** O tesouro foi pensado para cinco: com mais gente, cresce junto. */
const CREW = 5;
const TRAPS: readonly CaveTrap[] = [0, 1, 2, 3, 4];
const TRAP_COPIES = 3;

/** Todos entram juntos. A cada passo, quem segue divide o que aparece, e quem sai guarda o que tem. */
export class CaveGame extends Game {
  private round = 0;
  private step = 0;
  private phase: CaveView['phase'] = 'choosing';
  private deck: CaveCard[] = [];
  private path: CaveCard[] = [];
  private inside: string[] = [];
  private leavers: string[] = [];
  private bag = 0;
  private cursed = false;
  private readonly choices = new Map<string, 0 | 1>();
  private readonly banks: Map<string, number>;
  /** Cada maldição tira do baralho a armadilha que a causou. */
  private readonly removed: CaveTrap[] = [];

  constructor(context: GameContext, now: number) {
    super(context);
    this.banks = new Map(context.players.map((id) => [id, 0]));
    this.enter(now);
  }

  override act(playerId: string, action: GameAction, now: number): void {
    if (action.type !== 'choose' || this.phase !== 'choosing' || action.round !== this.step) return;
    if (action.option > 1 || !this.inside.includes(playerId) || this.choices.has(playerId)) return;
    this.choices.set(playerId, action.option as 0 | 1);
    this.settle(now);
  }

  override robotMove(id: string, skill: number): RobotMove | null {
    if (this.phase !== 'choosing' || !this.inside.includes(id) || this.choices.has(id)) return null;
    const traps = this.path.filter((card) => card.kind === 'trap').length;
    // Cada armadilha à vista aumenta o risco. Os melhores também pesam o que já carregam.
    const fear = traps * 0.16 + (this.bag / 40) * skill;
    return {
      key: `${this.step}`,
      delayMs: this.think(skill, 1_000, 3_500),
      action: () => ({ type: 'choose', round: this.step, option: this.chance(fear) ? 1 : 0 }),
    };
  }

  override settle(now: number): void {
    if (this.phase !== 'choosing') return;
    const outside = this.context.players.filter((id) => !this.inside.includes(id));
    if (this.everyoneIn(new Set([...outside, ...this.choices.keys()]))) this.walk(now);
  }

  override advance(now: number): void {
    if (this.phase === 'choosing') this.walk(now);
    else if (this.phase === 'showing') {
      if (this.cursed || !this.inside.length) this.close(now);
      else this.ask(now);
    } else if (this.round + 1 === this.rounds) this.finished = true;
    else {
      this.round++;
      this.enter(now);
    }
  }

  override view(viewer: string | null, now: number): CaveView {
    return {
      id: 'cave',
      phase: this.phase,
      participating: this.isPlaying(viewer),
      players: this.context.players,
      remainingMs: this.remaining(now),
      round: this.round + 1,
      rounds: this.rounds,
      step: this.step,
      path: this.path,
      inside: this.inside,
      decided: this.phase === 'choosing' ? [...this.choices.keys()] : [],
      leavers: this.leavers,
      bag: this.bag,
      banks: [...this.banks].map(([playerId, gems]) => ({ playerId, gems })),
      cursed: this.cursed,
      yourChoice: (viewer === null ? null : this.choices.get(viewer)) ?? null,
    };
  }

  private enter(now: number): void {
    const scale = Math.max(1, this.context.players.length / CREW);
    const traps = TRAPS.flatMap((trap) => {
      const copies = TRAP_COPIES - this.removed.filter((item) => item === trap).length;
      return Array.from({ length: copies }, (): CaveCard => ({ kind: 'trap', trap }));
    });
    const gems = GEMS.map((gem): CaveCard => {
      const value = Math.round(gem * scale);
      return { kind: 'gems', value, left: value };
    });
    this.deck = this.shuffle([...gems, ...traps]);
    this.path = [];
    this.inside = [...this.context.players];
    this.leavers = [];
    this.bag = 0;
    this.cursed = false;
    this.draw();
    this.ask(now);
  }

  private ask(now: number): void {
    this.step++;
    this.choices.clear();
    this.phase = 'choosing';
    this.deadline = now + this.answerMs;
  }

  /** Quem não decidiu sai: cair da internet não custa o tesouro. */
  private walk(now: number): void {
    this.leavers = this.inside.filter((id) => this.choices.get(id) !== 0);
    this.inside = this.inside.filter((id) => this.choices.get(id) === 0);
    if (this.leavers.length) {
      let share = this.bag;
      this.path = this.path.map((card) => {
        if (card.kind === 'trap') return card;
        share += Math.floor(card.left / this.leavers.length);
        return { ...card, left: card.left % this.leavers.length };
      });
      for (const id of this.leavers) {
        this.banks.set(id, this.banks.get(id)! + share);
        this.award(id, share * PER_GEM, 'money');
        this.tally.add(id, 'survived', 1, 1);
      }
    }
    if (this.inside.length) this.draw();
    this.phase = 'showing';
    this.deadline = now + SHOW_MS;
  }

  private draw(): void {
    const card = this.deck.pop()!;
    if (card.kind === 'trap') {
      this.cursed = this.path.some((item) => item.kind === 'trap' && item.trap === card.trap);
      if (this.cursed) this.removed.push(card.trap);
      this.path = [...this.path, card];
      return;
    }
    this.bag += Math.floor(card.value / this.inside.length);
    this.path = [...this.path, { ...card, left: card.value % this.inside.length }];
  }

  private close(now: number): void {
    for (const id of this.inside) this.tally.add(id, 'survived', 0, 1);
    this.endRound();
    this.phase = 'reveal';
    this.deadline = now + REVEAL_MS;
  }
}
