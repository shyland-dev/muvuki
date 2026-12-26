import { INKS, type BossView, type GameAction } from '@muvuki/shared';
import type { ChoiceRound } from './choice.ts';
import { colorRound, mathRound, oddRound } from './choice-games.ts';
import { Game, type GameContext, type RobotMove } from './game.ts';

const DEFENSE_MS = 7_000;
const REVEAL_MS = 7_000;
/** Quem erra espera: tocar sem pensar não pode ferir o chefão. */
const LOCK_MS = 1_200;
/** Vida do chefão por jogador, e quanto ela cresce a cada um. */
const LIFE = 6;
const LIFE_STEP = 2;
const FULL = 100;
/** Energia perdida pelo grupo, dividida pelo número de jogadores. */
const WRONG = 16;
const UNBLOCKED = 30;
/** Cada ataque tira mais que o anterior, mesmo defendido: a luta não pode durar para sempre. */
const DRAIN = 4;
const RECOVERY = 25;
const PER_HIT = 10;
const PER_BLOCK = 15;
const PER_BOSS = 100;

interface Fighter {
  step: number;
  question: ChoiceRound;
  lockedUntil: number;
  hits: number;
  blocks: number;
}

/** Todos contra o chefão: acertos tiram a vida dele, e a defesa depende de o grupo olhar para a TV. */
export class BossGame extends Game {
  private readonly fighters: Map<string, Fighter>;
  private round = 0;
  private phase: BossView['phase'] = 'fighting';
  private life = 0;
  private energy = FULL;
  private wave = 0;
  private attackColor = 0;
  private readonly defenses = new Map<string, number>();
  private won: boolean | null = null;

  constructor(context: GameContext, now: number) {
    super(context);
    this.fighters = new Map(
      context.players.map((id) => [
        id,
        { step: 1, question: this.ask(), lockedUntil: 0, hits: 0, blocks: 0 },
      ]),
    );
    this.meet(now);
  }

  override act(playerId: string, action: GameAction, now: number): void {
    if (action.type !== 'choose' || action.round !== this.stepOf(playerId)) return;
    if (this.phase === 'defending') {
      if (this.defenses.has(playerId)) return;
      this.defenses.set(playerId, action.option);
      this.settle(now);
    } else if (this.phase === 'fighting') this.answer(playerId, action.option, now);
  }

  override robotMove(id: string, skill: number): RobotMove | null {
    const round = this.stepOf(id);
    if (this.phase === 'reveal' || this.defenses.has(id)) return null;
    const isDefense = this.phase === 'defending';
    const { options, correct } = this.fighters.get(id)!.question;
    return {
      key: `${round}`,
      delayMs: isDefense ? this.think(skill, 1_000, 3_000) : this.think(skill, 2_200, 4_500),
      action: () => ({
        type: 'choose',
        round,
        option: isDefense
          ? this.pick(this.colors, [this.attackColor], 0.6 + skill * 0.4)
          : this.pick(options.length, correct!, skill),
      }),
    };
  }

  override settle(now: number): void {
    if (this.phase === 'defending' && this.everyoneIn(this.defenses)) this.advance(now);
  }

  override advance(now: number): void {
    if (this.phase === 'fighting') {
      this.phase = 'defending';
      this.wave++;
      this.defenses.clear();
      this.attackColor = Math.floor(this.context.random() * this.colors);
      this.deadline = now + DEFENSE_MS;
    } else if (this.phase === 'defending') this.strike(now);
    else if (!this.won || this.round + 1 === this.rounds) this.finished = true;
    else {
      this.round++;
      this.energy = Math.min(FULL, this.energy + RECOVERY);
      this.meet(now);
    }
  }

  override view(viewer: string | null, now: number): BossView {
    const fighter = this.isPlaying(viewer) ? this.fighters.get(viewer)! : null;
    const isFighting = this.phase === 'fighting';
    return {
      id: 'boss',
      phase: this.phase,
      participating: this.isPlaying(viewer),
      players: this.context.players,
      remainingMs: this.remaining(now),
      round: this.round + 1,
      rounds: this.rounds,
      life: this.life,
      maxLife: this.maxLife,
      energy: Math.ceil(this.energy),
      // Quem está no celular precisa olhar para a TV.
      attackColor: viewer === null && this.phase === 'defending' ? this.attackColor : null,
      defended: [...this.defenses.keys()],
      step: fighter ? this.stepOf(viewer!) : 0,
      challenge:
        fighter && isFighting
          ? {
              prompt: fighter.question.prompt,
              options: fighter.question.options,
              ink: fighter.question.ink ?? null,
            }
          : null,
      lockedMs: fighter ? Math.max(0, fighter.lockedUntil - now) : 0,
      fighters: this.context.players.map((playerId) => {
        const { hits, blocks } = this.fighters.get(playerId)!;
        return { playerId, hits, blocks, points: this.points.get(playerId)! };
      }),
      won: this.won,
    };
  }

  private get colors(): number {
    return INKS[this.context.language].length;
  }

  private get maxLife(): number {
    return this.context.players.length * (LIFE + LIFE_STEP * this.round);
  }

  /** Negativo na defesa, para uma resposta atrasada da luta não valer nela. */
  private stepOf(playerId: string): number {
    return this.phase === 'defending' ? -this.wave : this.fighters.get(playerId)!.step;
  }

  private ask(): ChoiceRound {
    const kinds = [
      () => mathRound(this.context, this.round * 2),
      () => colorRound(this.context),
      () => oddRound(this.context),
    ];
    return kinds[Math.floor(this.context.random() * kinds.length)]!();
  }

  private meet(now: number): void {
    this.phase = 'fighting';
    this.won = null;
    this.wave = 0;
    this.defenses.clear();
    this.life = this.maxLife;
    this.deadline = now + this.answerMs;
  }

  private answer(playerId: string, option: number, now: number): void {
    const fighter = this.fighters.get(playerId)!;
    if (now < fighter.lockedUntil || option >= fighter.question.options.length) return;
    const isRight = fighter.question.correct!.includes(option);
    this.tally.add(playerId, 'right', isRight ? 1 : 0, 1);
    fighter.step++;
    fighter.question = this.ask();
    if (isRight) {
      fighter.hits++;
      this.life--;
      this.award(playerId, PER_HIT);
      if (this.life <= 0) this.end(true, now);
    } else {
      fighter.lockedUntil = now + LOCK_MS;
      this.hurt(WRONG / this.context.players.length, now);
    }
  }

  /** O ataque: quem não tocou na cor certa deixa o grupo apanhar. */
  private strike(now: number): void {
    let damage = DRAIN * this.wave;
    for (const id of this.context.players) {
      if (this.defenses.get(id) === this.attackColor) {
        this.fighters.get(id)!.blocks++;
        this.award(id, PER_BLOCK);
        this.tally.add(id, 'blocks', 1);
      } else damage += UNBLOCKED / this.context.players.length;
    }
    this.phase = 'fighting';
    this.defenses.clear();
    this.deadline = now + this.answerMs;
    this.hurt(damage, now);
  }

  private hurt(damage: number, now: number): void {
    this.energy = Math.max(0, this.energy - damage);
    if (this.energy <= 0) this.end(false, now);
  }

  private end(won: boolean, now: number): void {
    this.won = won;
    if (won) for (const id of this.context.players) this.award(id, PER_BOSS);
    this.endRound();
    this.phase = 'reveal';
    this.deadline = now + REVEAL_MS;
  }
}
