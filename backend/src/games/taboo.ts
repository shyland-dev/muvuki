import type { GameAction, TabooView, Team } from '@muvuki/shared';
import { Game, splitTeams, type GameContext, type Sides } from './game.ts';
import { MIMIC_CARDS, WHO_CARDS } from './act-cards.ts';
import { TABOO_CARDS, type TabooCard } from './taboo-cards.ts';

/** Tempo para quem vai explicar ler as regras e tocar em começar. */
const READY_MS = 20_000;
const REVEAL_MS = 9_000;
const PER_WORD = 30;
/** O que cada botão manda em `choose`. */
const RESULTS = ['right', 'skipped', 'broken'] as const;

/**
 * Dois times, uma pessoa em destaque por vez.
 * `taboo`: ela explica a palavra sem dizer as proibidas, e o time rival fica de ouvido.
 * `mimic`: ela faz a mímica, e o time rival confere se não falou.
 * `whoami`: ao contrário, todos veem a carta menos ela, que adivinha pelas dicas do time.
 */
export class TabooGame extends Game {
  private readonly id: TabooView['id'];
  private readonly sides: Sides;
  private round = 0;
  private step = 0;
  private phase: TabooView['phase'] = 'ready';
  private speakerId = '';
  private card: TabooCard[TabooView['language']] = { word: '', forbidden: [] };
  private log: { word: string; result: (typeof RESULTS)[number] }[] = [];
  private readonly hits: [number, number] = [0, 0];

  constructor(context: GameContext, now: number, id: TabooView['id']) {
    super(context);
    this.id = id;
    // Cada time precisa de alguém para explicar e de alguém para adivinhar.
    const chosen = splitTeams(context);
    this.sides = chosen.every((side) => side.length > 1)
      ? chosen
      : splitTeams({ ...context, teamOf: () => null });
    this.start(now);
  }

  override act(playerId: string, action: GameAction, now: number): void {
    const isSpeaker = playerId === this.speakerId;
    if (action.type === 'seen' && this.phase === 'ready' && isSpeaker) this.advance(now);
    if (action.type !== 'choose' || this.phase !== 'playing' || action.round !== this.step) return;
    const result = RESULTS[action.option];
    if (!result || (result === 'broken' ? !this.isReferee(playerId) : !this.isJudge(playerId)))
      return;
    this.log.push({ word: this.card.word, result });
    this.tally.add(this.speakerId, 'right', result === 'right' ? 1 : 0, 1);
    if (result === 'right') {
      this.hits[this.turn]++;
      for (const id of this.sides[this.turn]) this.award(id, PER_WORD, 'right');
    }
    this.nextCard();
  }

  /** Quem explica caiu: outra pessoa do time assume. */
  override settle(now: number): void {
    if (this.phase === 'reveal' || this.context.isActive(this.speakerId)) return;
    const mates = this.sides[this.turn].filter((id) => this.context.isActive(id));
    if (mates.length < 2) return;
    this.speakerId = mates[0]!;
    this.phase = 'ready';
    this.nextCard();
    this.deadline = now + READY_MS;
  }

  override advance(now: number): void {
    if (this.phase === 'ready') {
      this.phase = 'playing';
      this.deadline = now + this.answerMs;
    } else if (this.phase === 'playing') {
      this.endRound();
      this.phase = 'reveal';
      this.deadline = now + REVEAL_MS;
    } else if (this.round + 1 === this.rounds) this.finished = true;
    else {
      this.round++;
      this.start(now);
    }
  }

  override view(viewer: string | null, now: number): TabooView {
    const isSpeaker = viewer === this.speakerId;
    const sees =
      this.isPlaying(viewer) &&
      (this.id === 'whoami' ? !isSpeaker : isSpeaker || this.isRival(viewer));
    return {
      id: this.id,
      phase: this.phase,
      participating: this.isPlaying(viewer),
      players: this.context.players,
      remainingMs: this.remaining(now),
      round: this.round + 1,
      rounds: this.rounds,
      step: this.step,
      language: this.context.language,
      sides: this.sides,
      turn: this.turn,
      speakerId: this.speakerId,
      hits: this.hits,
      log: this.log,
      // Antes de começar, nem quem explica vê: o tempo ainda não corre.
      card: this.phase === 'playing' && sees ? this.card : null,
    };
  }

  private get turn(): Team {
    return this.round % 2 ? 1 : 0;
  }

  private isRival(playerId: string): boolean {
    return this.sides[this.turn ? 0 : 1].includes(playerId);
  }

  /** Quem diz se o time acertou: quem está em destaque ou, se é ela que adivinha, os colegas. */
  private isJudge(playerId: string): boolean {
    if (this.id !== 'whoami') return playerId === this.speakerId;
    return playerId !== this.speakerId && this.sides[this.turn].includes(playerId);
  }

  /** Quem pode derrubar a carta. */
  private isReferee(playerId: string): boolean {
    return this.id !== 'whoami' && this.isRival(playerId);
  }

  private nextCard(): void {
    const { language, draw } = this.context;
    this.step++;
    if (this.id === 'taboo') this.card = draw(TABOO_CARDS, 1)[0]![language];
    else {
      const bank = this.id === 'mimic' ? MIMIC_CARDS : WHO_CARDS;
      this.card = { word: draw(bank, 1)[0]![language], forbidden: [] };
    }
  }

  private start(now: number): void {
    const side = this.sides[this.turn];
    this.speakerId = side[Math.floor(this.round / 2) % side.length]!;
    this.log = [];
    this.nextCard();
    this.phase = 'ready';
    this.deadline = now + READY_MS;
  }
}
