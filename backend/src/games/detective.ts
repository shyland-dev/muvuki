import { DETECTIVE, type DetectiveView, type GameAction } from '@muvuki/shared';
import { Game, type GameContext, type RobotMove } from './game.ts';

const REVEAL_MS = 11_000;
const MOVE_MS = 6_000;
const START_CARDS = 3;
const PER_CASE = 150;
/** Quem não resolve ganha pelo que descobriu. */
const PER_CARD = 4;
const { perKind, visits } = DETECTIVE;
const CARDS = Array.from({ length: perKind * 3 }, (_, card) => card);
const kindOf = (card: number) => Math.floor(card / perKind);

type Solution = [number, number, number];

/** Cada carta que não é da solução está escondida em uma sala. Visitar a sala revela uma delas. */
export class DetectiveGame extends Game {
  private round = 0;
  private step = 0;
  private visit = 0;
  private phase: DetectiveView['phase'] = 'choosing';
  private solution: Solution = [0, 0, 0];
  /** Sala em que cada carta inocente está escondida. */
  private hidden = new Map<number, number>();
  private known = new Map<string, Set<number>>();
  private finds = new Map<string, { card: number; from: string | null }[]>();
  private readonly rooms = new Map<string, number>();
  private readonly accusations = new Map<string, readonly number[]>();
  private places = new Map<string, number>();
  private readonly wrong = new Set<string>();
  private winners: string[] = [];

  constructor(context: GameContext, now: number) {
    super(context);
    this.start(now);
  }

  override act(playerId: string, action: GameAction, now: number): void {
    if (this.phase !== 'choosing' || this.hasChosen(playerId)) return;
    if (action.type === 'choose' && action.round === this.step && action.option < perKind)
      this.rooms.set(playerId, action.option);
    else if (action.type === 'combo' && action.round === this.step) {
      const isValid = action.values.length === 3 && action.values.every((value) => value < perKind);
      if (!isValid || this.wrong.has(playerId)) return;
      this.accusations.set(
        playerId,
        action.values.map((value, kind) => kind * perKind + value),
      );
    } else return;
    this.settle(now);
  }

  /** Acusa quando só sobra uma carta de cada tipo ou, na última visita, no palpite. */
  override robotMove(id: string, skill: number): RobotMove | null {
    if (this.phase !== 'choosing' || this.hasChosen(id)) return null;
    return {
      key: `${this.step}`,
      delayMs: this.think(skill, 2_000, 4_000),
      action: () => {
        const left = [0, 1, 2].map((kind) =>
          CARDS.filter((card) => kindOf(card) === kind && !this.known.get(id)!.has(card)),
        );
        const isSure = left.every((cards) => cards.length === 1);
        if (!this.wrong.has(id) && (isSure || this.visit === visits))
          return {
            type: 'combo',
            round: this.step,
            values: left.map((cards) => this.shuffle(cards)[0]! % perKind),
          };
        const room = Math.floor(this.context.random() * perKind);
        return { type: 'choose', round: this.step, option: room };
      },
    };
  }

  override settle(now: number): void {
    if (this.phase !== 'choosing') return;
    if (this.everyoneIn({ has: (id) => this.hasChosen(id) })) this.advance(now);
  }

  override advance(now: number): void {
    if (this.phase === 'choosing') this.search(now);
    else if (this.phase === 'moving') {
      if (this.winners.length || this.visit === visits) this.close(now);
      else this.open(now);
    } else if (this.round + 1 === this.rounds) this.finished = true;
    else {
      this.round++;
      this.start(now);
    }
  }

  override view(viewer: string | null, now: number): DetectiveView {
    const id = viewer ?? '';
    return {
      id: 'detective',
      phase: this.phase,
      participating: this.isPlaying(viewer),
      players: this.context.players,
      remainingMs: this.remaining(now),
      round: this.round + 1,
      rounds: this.rounds,
      step: this.step,
      visit: this.visit,
      chosen: this.context.players.filter((player) => this.hasChosen(player)),
      places: this.context.players.map((playerId) => ({
        playerId,
        room: this.places.get(playerId) ?? null,
      })),
      wrong: [...this.wrong],
      yourKnown: [...(this.known.get(id) ?? [])],
      yourFinds: this.finds.get(id) ?? [],
      yourChoice: this.accusations.has(id) ? 'accusation' : (this.rooms.get(id) ?? null),
      solution: this.phase === 'reveal' ? this.solution : null,
      winners: this.phase === 'reveal' ? this.winners : [],
    };
  }

  private hasChosen(id: string): boolean {
    return this.rooms.has(id) || this.accusations.has(id);
  }

  private search(now: number): void {
    // Todos aprendem do que se sabia antes da visita: a ordem não muda nada.
    const before = new Map([...this.known].map(([id, cards]) => [id, new Set(cards)]));
    this.finds = new Map();
    this.places = new Map(this.rooms);
    for (const [id, room] of this.rooms) {
      const found = [...this.hidden].filter(([, place]) => place === room).map(([card]) => card);
      this.learn(id, found, null);
      const others = [...this.rooms].filter(([other, place]) => place === room && other !== id);
      const [mate] = this.shuffle(others);
      if (mate) this.learn(id, [...before.get(mate[0])!], mate[0]);
    }
    for (const [id, cards] of this.accusations) {
      const isRight = cards.every((card, kind) => card === this.solution[kind]);
      if (isRight) this.winners.push(id);
      else this.wrong.add(id);
    }
    this.phase = 'moving';
    this.deadline = now + MOVE_MS;
  }

  /** Uma carta nova entre estas, se houver. */
  private learn(id: string, cards: readonly number[], from: string | null): void {
    const known = this.known.get(id)!;
    const [card] = this.shuffle(cards.filter((item) => !known.has(item)));
    if (card === undefined) return;
    known.add(card);
    this.finds.set(id, [...(this.finds.get(id) ?? []), { card, from }]);
  }

  private open(now: number): void {
    this.step++;
    this.visit++;
    this.rooms.clear();
    this.accusations.clear();
    this.phase = 'choosing';
    this.deadline = now + this.answerMs;
  }

  private close(now: number): void {
    for (const [id, cards] of this.known) {
      const isRight = this.winners.includes(id);
      if (isRight) this.award(id, PER_CASE, 'win');
      else this.award(id, cards.size * PER_CARD, 'clues');
      this.tally.add(id, 'right', isRight ? 1 : 0, 1);
    }
    this.endRound();
    this.phase = 'reveal';
    this.deadline = now + REVEAL_MS;
  }

  private start(now: number): void {
    this.solution = [0, 1, 2].map(
      (kind) => kind * perKind + Math.floor(this.context.random() * perKind),
    ) as Solution;
    const innocent = this.shuffle(CARDS.filter((card) => !this.solution.includes(card)));
    this.hidden = new Map(innocent.map((card, index) => [card, index % perKind]));
    this.known = new Map(
      this.context.players.map((id) => [id, new Set(this.shuffle(innocent).slice(0, START_CARDS))]),
    );
    this.finds = new Map();
    this.places = new Map();
    this.wrong.clear();
    this.winners = [];
    this.visit = 0;
    this.open(now);
  }
}
