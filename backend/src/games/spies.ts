import { SPIES, type GameAction, type SpiesView, type SpyOwner, type Team } from '@muvuki/shared';
import { ActionError, Game, plain, splitTeams, type GameContext, type Sides } from './game.ts';
import { WORD_SETS } from './impostor-words.ts';

const REVEAL_MS = 10_000;
const PER_WORD = 10;
const PER_ROUND = 100;
/** Vezes seguidas sem nenhum voto, até a rodada acabar sem vencedor. */
const MAX_IDLE = 4;
/** Quem começa tem uma palavra a mais. */
const OWNERS: readonly SpyOwner[] = [
  ...Array<SpyOwner>(4).fill('neutral'),
  ...Array<SpyOwner>(5).fill(0),
  ...Array<SpyOwner>(5).fill(1),
  'bomb',
];

interface Word {
  readonly text: string;
  readonly owner: SpyOwner;
  opened: boolean;
}

/** Dois times: a dica do capitão leva o time às próprias palavras, longe da bomba. */
export class SpiesGame extends Game {
  private readonly sides: Sides;
  private round = 0;
  private step = 0;
  private phase: SpiesView['phase'] = 'clue';
  private captains: [string, string] = ['', ''];
  private turn: Team = 0;
  private words: Word[] = [];
  private clue: SpiesView['clue'] = null;
  private tries = 0;
  private idle = 0;
  private readonly votes = new Map<string, number>();
  private winner: Team | null = null;

  constructor(context: GameContext, now: number) {
    super(context);
    // Cada time precisa de um capitão e de alguém para adivinhar.
    const chosen = splitTeams(context);
    this.sides = chosen.every((side) => side.length > 1)
      ? chosen
      : splitTeams({ ...context, teamOf: () => null });
    this.start(now);
  }

  override act(playerId: string, action: GameAction, now: number): void {
    const isCaptain = this.captains[this.turn] === playerId;
    if (action.type === 'clue') {
      if (this.phase !== 'clue' || !isCaptain) return;
      const text = plain(action.text);
      if (!text) return;
      if (this.words.some((word) => !word.opened && text.includes(plain(word.text))))
        throw new ActionError('clue_reveals_word');
      this.clue = { text: action.text, count: action.count ?? 1 };
      this.tries = this.clue.count;
      this.phase = 'guessing';
      this.openVotes(now);
      return;
    }
    if (action.type !== 'choose' || this.phase !== 'guessing' || isCaptain) return;
    if (action.round !== this.step || !this.sides[this.turn].includes(playerId)) return;
    if (action.option !== SPIES.stop && this.words[action.option]?.opened !== false) return;
    this.votes.set(playerId, action.option);
    this.idle = 0;
    this.settle(now);
  }

  /** Abre com a maioria dos que estão na sala. Sem ela, dá para conversar e trocar o voto. */
  override settle(now: number): void {
    // Quem só caiu pode voltar, e já viu as palavras: o posto só passa se a pessoa saiu.
    if (this.phase === 'clue' && this.context.hasLeft(this.captains[this.turn]))
      this.replaceCaptain(this.turn);
    if (this.phase !== 'guessing') return;
    const voters = this.guessers().filter((id) => this.context.isActive(id));
    if (!voters.length) return;
    const [option, count] = this.mostVoted();
    if (option !== null && count > voters.length / 2) this.open(option, now);
  }

  override advance(now: number): void {
    if (this.phase !== 'reveal') {
      if (!this.votes.size && ++this.idle === MAX_IDLE) this.close(null, now);
      else this.open(this.mostVoted()[0] ?? SPIES.stop, now);
    } else if (this.round + 1 === this.rounds) this.finished = true;
    else {
      this.round++;
      this.start(now);
    }
  }

  override view(viewer: string | null, now: number): SpiesView {
    const sees = this.phase === 'reveal' || (viewer !== null && this.captains.includes(viewer));
    return {
      id: 'spies',
      phase: this.phase,
      participating: this.isPlaying(viewer),
      players: this.context.players,
      remainingMs: this.remaining(now),
      round: this.round + 1,
      rounds: this.rounds,
      step: this.step,
      sides: this.sides,
      captains: this.captains,
      turn: this.turn,
      words: this.words.map(({ text, owner, opened }) => ({
        text,
        opened,
        owner: sees || opened ? owner : null,
      })),
      left: [this.left(0), this.left(1)],
      clue: this.clue,
      tries: this.tries,
      votes: [...this.votes].map(([playerId, option]) => ({ playerId, option })),
      winner: this.winner,
    };
  }

  private guessers(): string[] {
    return this.sides[this.turn].filter((id) => id !== this.captains[this.turn]);
  }

  private left(team: Team): number {
    return this.words.filter((word) => word.owner === team && !word.opened).length;
  }

  /** Empate: vale quem recebeu o primeiro voto antes. */
  private mostVoted(): readonly [number | null, number] {
    const counts = new Map<number, number>();
    for (const option of this.votes.values()) counts.set(option, (counts.get(option) ?? 0) + 1);
    return [...counts].sort((a, b) => b[1] - a[1])[0] ?? [null, 0];
  }

  private open(option: number, now: number): void {
    const word = this.words[option];
    if (!word) return this.pass(now);
    word.opened = true;
    const isRight = word.owner === this.turn;
    for (const [id, vote] of this.votes)
      if (vote === option) this.tally.add(id, 'right', isRight ? 1 : 0, 1);
    if (isRight) for (const id of this.sides[this.turn]) this.award(id, PER_WORD, 'right');
    const rival: Team = this.turn ? 0 : 1;
    if (word.owner === 'bomb') return this.close(rival, now);
    for (const team of [0, 1] as const) if (!this.left(team)) return this.close(team, now);
    this.tries--;
    if (isRight && this.tries) this.openVotes(now);
    else this.pass(now);
  }

  private openVotes(now: number): void {
    this.votes.clear();
    this.step++;
    this.deadline = now + this.answerMs;
  }

  private pass(now: number): void {
    this.votes.clear();
    this.turn = this.turn ? 0 : 1;
    this.clue = null;
    this.tries = 0;
    this.phase = 'clue';
    this.deadline = now + this.answerMs;
    this.replaceCaptain(this.turn);
  }

  /** Um capitão que caiu passa o posto adiante. */
  private replaceCaptain(team: Team): void {
    if (this.context.isActive(this.captains[team])) return;
    const other = this.sides[team].find((id) => this.context.isActive(id));
    if (other) this.captains[team] = other;
  }

  private close(winner: Team | null, now: number): void {
    this.winner = winner;
    if (winner !== null) for (const id of this.sides[winner]) this.award(id, PER_ROUND, 'win');
    this.endRound();
    this.votes.clear();
    this.phase = 'reveal';
    this.deadline = now + REVEAL_MS;
  }

  private start(now: number): void {
    this.turn = this.round % 2 ? 1 : 0;
    const texts = this.shuffle([
      ...new Set(WORD_SETS[this.context.language].flatMap((set) => set.words)),
    ]).slice(0, SPIES.words);
    const owners = this.shuffle([...OWNERS, this.turn]);
    this.words = texts.map((text, index) => ({ text, owner: owners[index]!, opened: false }));
    this.captains = [0, 1].map((team) => {
      const side = this.sides[team as Team];
      return side[this.round % side.length]!;
    }) as [string, string];
    this.replaceCaptain(0);
    this.replaceCaptain(1);
    this.clue = null;
    this.tries = 0;
    this.idle = 0;
    this.votes.clear();
    this.winner = null;
    this.phase = 'clue';
    this.deadline = now + this.answerMs;
  }
}
