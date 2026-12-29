// Jogadores simulados das checagens: respondem sozinhos a cada etapa de cada jogo.
import { AVATARS } from '@muvuki/shared';
import { WebSocket } from 'ws';
import { solvePath } from './solve-path.mjs';
import { solveQueens } from '../../backend/src/games/queens.ts';
import { openCells } from '../../shared/src/protocol.ts';
import { solveSudoku } from '../../backend/src/games/sudoku.ts';
import { solveFlasks } from '../../backend/src/games/flasks.ts';
import { solvePipes } from '../../backend/src/games/pipes.ts';
import { codesLeft } from '../../backend/src/games/code.ts';
import { solveSuns } from '../../backend/src/games/suns.ts';

/** A resposta de um quebra-cabeça, no formato de `cells`. */
export function solutionOf(game) {
  if (game.id === 'suns') return solveSuns(game.given, game.signs)[0];
  if (game.id === 'path') return solvePath(game);
  if (game.id === 'sudoku') return solveSudoku(game.given, 1)[0];
  if (game.id === 'slide') return game.given.map((_, cell) => (cell + 1) % game.given.length);
  if (game.id === 'pipes') return solvePipes(game.size, game.pipes);
  if (game.id === 'flasks') return solveFlasks(game.given);
  if (game.id === 'code') return codesLeft(game.yourTries)[0];
  return solveQueens(game.size, game.regions)[0].map((column, row) => row * game.size + column);
}

/** Chega com a sala cheia. */
export const GUEST = 'Helena';
export const BOT_NAMES = [
  'Bia',
  'Caio',
  'Duda',
  'Enzo',
  'Fernandinha',
  'Gui',
  'Maria Eduarda',
  'Isa',
  'João Pedro',
  'Karol',
  'Leo',
];

/** Palavras que existem no idioma da partida. */
const ALL_WORDS = {
  pt: ['CARTA', 'LIVRO', 'PEDRA', 'NOITE'],
  en: ['HOUSE', 'RIVER', 'BREAD', 'NIGHT'],
  es: ['CARTA', 'LIBRO', 'PERRO', 'NOCHE'],
};

/** `bots`: os simulados da sala, para saber quem é o impostor. */
export function createBots({ port, language, problems, bots }) {
  const WORDS = ALL_WORDS[language];
  const PORT = port;
  const ORIGIN = `http://localhost:${port}`;
  const BOTS = BOT_NAMES;

  /** Jogador simulado: responde sozinho a cada etapa do jogo. */
  class Bot {
    room = null;
    answered = '';
    /** Segura a resposta, para a tela não passar antes da captura. */
    waits = false;
    sequence = [];

    constructor(code, index) {
      this.code = code;
      this.index = index;
      this.connect({
        type: 'player.join',
        code,
        name: BOTS[index] ?? GUEST,
        avatar: AVATARS[(index * 2 + 1) % AVATARS.length],
      });
    }

    connect(opening) {
      this.socket = new WebSocket(`ws://localhost:${PORT}/ws`, { origin: ORIGIN });
      this.socket.on('open', () => this.send(opening));
      this.socket.on('error', (error) => problems.push(`${BOTS[this.index]}: ${error.message}`));
      // Sem isto, o simulado some da partida e o problema só aparece etapas depois.
      this.socket.on('close', (code) => {
        if (code === 1008) problems.push(`${BOTS[this.index]}: dropped for sending too much`);
      });
      this.socket.on('message', (data) => {
        const message = JSON.parse(data);
        if (message.type === 'error') throw new Error(`${BOTS[this.index]}: ${message.code}`);
        if (message.type === 'welcome') this.token = message.token;
        if (message.type === 'state') {
          this.room = message.room;
          this.play(message.room.game);
        }
      });
    }

    resume() {
      this.connect({ type: 'player.resume', code: this.code, token: this.token });
    }

    send(message) {
      this.socket.send(JSON.stringify(message));
    }

    play(game) {
      if (!game) return;
      if (game.sequence) this.sequence = game.sequence;
      // Nos jogos com várias jogadas por etapa, cada jogada muda a mão ou as tentativas.
      const moves = [
        game.hand?.length,
        game.canPass,
        game.yourTries?.length,
        game.step,
        game.yours?.step,
        game.yours?.kick,
        game.yourPick,
        game.yourStep,
        game.seats?.find((seat) => seat.playerId === this.room.you)?.balls?.length,
        game.yourMarks?.length,
        game.balls?.length,
        game.yourLetters?.length,
        game.slams?.length,
        game.seats?.find((seat) => seat.playerId === this.room.you)?.darts?.length,
        game.tables?.find((table) =>
          table.seats.some((seat) => (seat.playerId ?? seat) === this.room.you),
        )?.step,
        game.cards?.map((card) => card.face),
        game.boards?.find((board) => board.players?.includes(this.room.you))?.moves,
        game.boards?.find((board) => board.playerId === this.room.you)?.lives,
        game.yourFound?.length,
        game.task?.strokes.length,
        game.album?.isComplete,
        game.duel?.index,
        game.phrases?.length,
        game.id === 'shirts' && game.strokes.length,
        this.hand(game)?.cards?.length,
      ];
      const step = [this.room.selectedGame, game.phase, game.round, game.turn, ...moves].join('-');
      if (this.answered === step) return;
      const action = this.actionFor(game);
      if (!action) return;
      this.answered = step;
      // Nestes, responde no ritmo de uma pessoa: o servidor derruba quem manda mensagens demais.
      const delay = ['bomb', 'boss', 'conquest', 'duel', 'tug'].includes(game.id)
        ? game.lockedMs + 300
        : ['taboo', 'mimic', 'whoami'].includes(game.id)
          ? 1_500
          : [
                'ultimate',
                'chess',
                'checkers',
                'reversi',
                'truco',
                'poker',
                'president',
                'ludo',
                'mancala',
                'donkey',
                'bingo',
                'hangman',
                'mill',
                'darts',
                'bowling',
                'pegs',
                'briscola',
                'hearts',
                'bids',
                'escopa',
                'cheat',
                'oldmaid',
                'rummy',
                'penalty',
                'yacht',
                'liar',
                'sticks',
              ].includes(game.id)
            ? 150
            : 0;
      setTimeout(() => this.send({ type: 'game.action', action }), delay);
    }

    hand(game) {
      return game.hands?.find((hand) => hand.playerId === this.room.you);
    }

    actionFor(game) {
      const { you } = this.room;
      switch (`${game.id}-${game.phase}`) {
        case 'guess-answering':
          return { type: 'guess', value: 100 * (this.index + 1) };
        case 'tune-clue':
          return game.guideId === you ? { type: 'clue', text: 'dica bem comprida mesmo' } : null;
        case 'tune-guessing':
          if (game.guideId === you) return null;
          this.send({ type: 'game.action', action: { type: 'guess', value: 14 * this.index } });
          return { type: 'seen' };
        case 'boss-fighting':
          // Espera o primeiro ataque. Depois erra de propósito, para a luta acabar logo.
          if (game.round === 1 && game.step > 1 && !this.hasDefended) return null;
          return { type: 'choose', round: game.step, option: 0 };
        case 'boss-defending':
          this.hasDefended = true;
          return { type: 'choose', round: game.step, option: 0 };
        case 'tug-pulling':
          return { type: 'choose', round: game.step, option: this.index % 4 };
        case 'duel-betting':
          if (this.waits || game.duelists.includes(you)) return null;
          return { type: 'choose', round: game.round, option: this.index % 2 };
        case 'duel-playing':
          return game.challenge && { type: 'choose', round: game.step, option: this.index % 4 };
        case 'cave-choosing':
          if (this.waits || !game.inside.includes(you)) return null;
          return {
            type: 'choose',
            round: game.step,
            option: game.path.length > 3 && this.index % 2 ? 1 : 0,
          };
        case 'bridge-choosing':
          if (this.waits || game.walkers.find((item) => item.playerId === you)?.place) return null;
          return { type: 'choose', round: game.step, option: (this.index + game.step) % 2 };
        case 'mines-playing': {
          const cell = game.cells.findIndex((value, at) => value < 0 && at % 3 === game.step % 3);
          if (this.waits || game.turn !== you) return null;
          const option = cell < 0 ? game.cells.indexOf(-1) : cell;
          return { type: 'choose', round: game.step, option };
        }
        case 'dots-playing':
          if (this.waits || game.turn !== you) return null;
          return { type: 'choose', round: game.step, option: game.lines.indexOf(null) };
        case 'greed-playing': {
          const seat = game.seats.find((item) => item.playerId === you);
          if (this.waits || seat.state !== 'rolling') return null;
          return { type: 'choose', round: seat.step, option: seat.pot < 400 ? 1 : 0 };
        }
        case 'letters-playing': {
          const free = game.letters.find((item) => !item.used);
          if (this.waits || game.turn !== you) return null;
          return { type: 'word', word: `${free.letter}alavra` };
        }
        case 'chairs-sitting': {
          const free = game.chairs.filter((chair) => !chair.playerId);
          if (this.waits || !game.alive.includes(you) || !free.length) return null;
          return { type: 'choose', round: game.step, option: free[this.index % free.length].spot };
        }
        case 'statue-green':
          if (this.waits || game.runners.find((item) => item.playerId === you)?.running)
            return null;
          return { type: 'choose', round: game.round, option: 1 };
        case 'statue-turning':
          if (this.waits || this.index % 4 === 3) return null;
          return { type: 'choose', round: game.round, option: 0 };
        case 'cups-choosing':
          if (this.waits) return null;
          return { type: 'choose', round: game.round, option: this.index % game.cups };
        case 'slap-playing':
          if (this.waits || game.card.rank !== game.count) return null;
          return { type: 'tap', round: game.step, reactionMs: 250 + this.index * 40 };
        case 'unique-choosing':
          if (this.waits) return null;
          return { type: 'choose', round: game.round, option: 1 + (this.index % game.max) };
        case 'rps-choosing':
          if (this.waits || !game.pairs.some((pair) => pair.players.includes(you))) return null;
          return { type: 'choose', round: game.step, option: this.index % 3 };
        case 'tycoon-choosing':
          return this.waits ? null : { type: 'choose', round: game.step, option: this.index % 2 };
        case 'tycoon-buying':
          if (this.waits || !game.yourOffer) return null;
          return { type: 'choose', round: game.step, option: 1 };
        case 'auction-bidding':
          if (this.waits) return null;
          return {
            type: 'choose',
            round: game.round,
            option: 10 * (1 + Math.floor(this.index / 2)),
          };
        case 'detective-choosing':
          if (this.waits || game.yourChoice !== null) return null;
          return { type: 'choose', round: game.step, option: this.index % 3 };
        case 'treasure-searching': {
          if (this.waits) return null;
          const option = game.terrain.findIndex(
            (kind, cell) => kind !== 3 && !game.dug.includes(cell),
          );
          return { type: 'choose', round: game.step, option };
        }
        case 'domino-playing': {
          const index = game.yourHand.findIndex((tile) => tile.left || tile.right);
          if (this.waits || game.turn !== you || index < 0) return null;
          const side = game.yourHand[index].left ? 0 : 1;
          return { type: 'choose', round: game.step, option: index * 2 + side };
        }
        case 'race-choosing':
          return this.waits
            ? null
            : { type: 'choose', round: game.step, option: 1 + (this.index % 6) };
        case 'sumo-planning':
          if (this.waits || !game.alive.includes(you)) return null;
          return {
            type: 'combo',
            round: game.step,
            values: [this.index % 4, (this.index + 1) % 4, this.index % 5],
          };
        case 'fleet-aiming': {
          if (this.waits) return null;
          const team = game.sides[1].includes(you) ? 1 : 0;
          const shot = game.seas[1 - team].shots.map((item) => item.cell);
          const free = Array.from({ length: 48 }, (_, cell) => cell).filter(
            (cell) => !shot.includes(cell),
          );
          // Cada um do time mira em casas diferentes.
          const seat = game.sides[team].indexOf(you);
          const aims = Array.from({ length: game.yourShots }, (_, shotIndex) => ({
            type: 'choose',
            round: game.step,
            option: free[seat + shotIndex * game.sides[team].length],
          }));
          for (const aim of aims.slice(1)) this.send({ type: 'game.action', action: aim });
          return aims[0];
        }
        case 'conquest-playing':
          if (this.waits) return null;
          return { type: 'choose', round: game.step, option: game.targets[0] ?? this.index % 4 };
        case 'four-playing': {
          const board = game.boards.find((item) => item.players.includes(you));
          if (this.waits || !board || board.result !== null) return null;
          if (board.players[board.turn] !== you) return null;
          const open = [0, 1, 2, 3, 4, 5, 6].filter((column) => !board.cells[column]);
          return {
            type: 'choose',
            round: board.moves,
            option: open.includes(this.index % 7) ? this.index % 7 : open[0],
          };
        }
        case 'ultimate-playing': {
          const board = game.boards.find((item) => item.players.includes(you));
          if (this.waits || !board || board.result !== null) return null;
          if (board.players[board.turn] !== you) return null;
          const open = openCells(board);
          return { type: 'choose', round: board.moves, option: open[this.index % open.length] };
        }
        case 'chess-playing':
        case 'checkers-playing':
        case 'reversi-playing': {
          const board = game.boards.find((item) => item.players.includes(you));
          if (this.waits || !board || board.result !== null) return null;
          if (board.players[board.turn] !== you) return null;
          const option = (this.index * 7 + board.moves) % board.legal.length;
          return { type: 'choose', round: board.moves, option };
        }
        case 'reflex-go':
          return { type: 'tap', round: game.round, reactionMs: 200 + this.index * 40 };
        case 'impostor-secret':
        case 'impostor-discussion':
          return { type: 'seen' };
        case 'impostor-clues':
          return game.turn === you
            ? { type: 'clue', text: `dica bem comprida ${this.index}` }
            : null;
        case 'impostor-voting':
          return {
            type: 'accuse',
            playerId: impostorId() === you ? game.players[0] : impostorId(),
          };
        case 'impostor-lastChance':
          return game.options && { type: 'word', word: game.options[0] };
        case 'choice-answering':
          if (game.authorId === you || this.waits) return null;
          return {
            type: 'choose',
            round: game.round,
            option: this.index % game.options.length,
            bet: game.gameId === 'truth' ? this.index % 3 : undefined,
          };
        case 'lastcard-playing': {
          if (game.turn !== you) return null;
          const card = game.hand.find((item) => item.playable);
          if (card) return { type: 'card.play', cardId: card.id, color: this.index % 4 };
          return { type: game.canDraw ? 'card.draw' : 'card.pass' };
        }
        case 'golf-aiming': {
          const ball = game.balls.find(({ playerId }) => playerId === you);
          if (this.waits || ball.isIn || ball.strokes === 6 || game.ready.includes(you))
            return null;
          const angle = (this.index * 31 + game.step * 17) % 360;
          return { type: 'putt', round: game.step, angle, power: 0.6 };
        }
        case 'truco-playing': {
          const table = game.tables.find(({ seats }) => seats.includes(you));
          if (this.waits || !table) return null;
          const team = table.seats.indexOf(you) % 2;
          const choose = (option) => ({ type: 'choose', round: table.step, option });
          if (table.waiting === team) return choose(this.index % 3 ? 4 : 5);
          if (table.turn !== you) return null;
          return choose(game.canRaise && table.step % 7 === 0 ? 3 : 0);
        }
        case 'donkey-passing':
        case 'donkey-slamming': {
          const isFull = game.yourHand.every(({ rank }) => rank === game.yourHand[0].rank);
          if (this.waits || game.slams.includes(you)) return null;
          if (game.phase === 'slamming' || isFull)
            return { type: 'choose', round: game.step, option: 4 };
          if (game.yourPick !== null) return null;
          const count = (card) => game.yourHand.filter(({ rank }) => rank === card.rank).length;
          const rare = game.yourHand.map(count);
          return { type: 'choose', round: game.step, option: rare.indexOf(Math.min(...rare)) };
        }
        case 'bingo-playing': {
          const cell = game.yourCard.findIndex(
            (number, index) => game.balls.includes(number) && !game.yourMarks.includes(index),
          );
          if (this.waits) return null;
          if (cell >= 0) return { type: 'choose', round: game.round, option: cell };
          const own = game.seats.find((seat) => seat.playerId === you);
          if (own.missing || own.place !== null) return null;
          return { type: 'choose', round: game.round, option: 25 };
        }
        case 'hangman-answering': {
          const own = game.boards.find((board) => board.playerId === you);
          if (this.waits || own.misses === 6 || own.found === game.length) return null;
          const letter = [...'AEOSRINLTDCUMPBGVHFQZXJKYW']
            .map((item) => item.charCodeAt(0) - 65)
            .find((item) => !game.yourLetters.includes(item));
          return { type: 'choose', round: game.round, option: letter };
        }
        case 'mill-playing': {
          const board = game.boards.find((item) => item.players.includes(you));
          if (this.waits || !board || board.result !== null) return null;
          if (board.players[board.turn] !== you) return null;
          return { type: 'choose', round: board.moves, option: board.moves % board.steps.length };
        }
        case 'briscola-playing': {
          const board = game.boards.find((item) => item.players.includes(you));
          if (this.waits || !board || board.result !== null) return null;
          if (board.players[board.turn] !== you) return null;
          return { type: 'choose', round: board.moves, option: 0 };
        }
        case 'pegs-playing': {
          if (this.waits || game.seats.find((seat) => seat.playerId === you).isDone) return null;
          return { type: 'choose', round: game.yourStep, option: game.yourSteps.length ? 0 : 101 };
        }
        case 'bowling-throwing': {
          const own = game.seats.find((seat) => seat.playerId === you);
          const pins = own.balls.reduce((sum, { fallen }) => sum + fallen.length, 0);
          if (this.waits || own.balls.length === 2 || pins === 10) return null;
          return { type: 'dart', round: game.round, x: 0, y: this.index * 9 - 40 };
        }
        case 'darts-throwing': {
          const own = game.seats.find((seat) => seat.playerId === you);
          if (this.waits || own.darts.length === 3) return null;
          const at = this.index * 2 + own.darts.length * 5;
          return {
            type: 'dart',
            round: game.round,
            x: Math.sin(at) * 90,
            y: Math.cos(at * 1.7) * 90,
          };
        }
        case 'mancala-playing': {
          const board = game.boards.find((item) => item.players.includes(you));
          if (this.waits || !board || board.result !== null) return null;
          if (board.players[board.turn] !== you) return null;
          const open = [0, 1, 2, 3, 4, 5].filter((pit) => board.cells[board.turn * 7 + pit]);
          return { type: 'choose', round: board.moves, option: open.at(-1) };
        }
        case 'ludo-playing': {
          const table = game.tables.find(({ seats }) =>
            seats.some((seat) => seat.playerId === you),
          );
          if (this.waits || !table || table.seats[table.turn].playerId !== you) return null;
          if (table.phase === 'rolling') return { type: 'choose', round: table.step, option: 2 };
          if (table.phase !== 'moving') return null;
          return { type: 'choose', round: table.step, option: table.options[0] };
        }
        case 'penalty-choosing':
          if (game.yours.kick === null)
            return { type: 'choose', round: game.round, option: this.index % 6 };
          return { type: 'choose', round: game.round, option: 6 + (this.index % 3) };
        case 'bids-bidding':
          if (this.waits || game.bids.some((item) => item.playerId === you)) return null;
          return { type: 'choose', round: game.step, option: this.index % 3 };
        case 'escopa-playing': {
          const board = game.boards.find((item) => item.players.includes(you));
          if (this.waits || !board || board.result !== null) return null;
          if (board.players[board.turn] !== you) return null;
          return { type: 'choose', round: board.moves, option: 0 };
        }
        case 'trumps-calling':
          if (this.waits || game.callerId !== you) return null;
          return { type: 'choose', round: game.step, option: this.index % 4 };
        case 'trumps-choosing':
          if (this.waits || game.yourPick !== null) return null;
          return { type: 'choose', round: game.step, option: 0 };
        case 'sevenhalf-playing':
          return { type: this.hand(game).total < 5 ? 'hit' : 'stand' };
        case 'bids-playing':
        case 'hearts-playing':
          if (this.waits || !game.options.length) return null;
          return { type: 'choose', round: game.step, option: game.options[0] };
        case 'cheat-playing':
          if (this.waits || game.turn !== you) return null;
          return { type: 'cells', round: game.step, values: [0] };
        case 'cheat-doubting':
          if (this.waits || game.claim.playerId === you) return null;
          return { type: 'choose', round: game.step, option: game.pile % 7 === 6 ? 1 : 0 };
        case 'oldmaid-playing':
          if (this.waits || game.turn !== you) return null;
          return { type: 'choose', round: game.step, option: 0 };
        case 'rummy-playing':
          if (this.waits || game.turn !== you) return null;
          return {
            type: 'choose',
            round: game.step,
            option: game.pick === 'draw' ? 0 : game.yourHand.length - 1,
          };
        case 'president-playing':
          if (this.waits || !game.options.length) return null;
          return { type: 'choose', round: game.step, option: game.options[0] };
        case 'yacht-playing': {
          const seat = game.seats.find(({ playerId }) => playerId === you);
          if (!seat || seat.line !== null) return null;
          const { step, lines } = game.yours;
          const option = seat.rolls < 2 ? 1 + (this.index % 7) : 32 + lines.indexOf(null);
          return { type: 'choose', round: step, option };
        }
        case 'liar-playing': {
          if (this.waits || game.turn !== you) return null;
          const { bid, total, step } = game;
          if (bid && bid.count > total / 3) return { type: 'choose', round: step, option: 120 };
          return { type: 'choose', round: step, option: bid ? bid.count * 5 : 0 };
        }
        case 'sticks-hiding':
          return { type: 'choose', round: game.step, option: this.index % 4 };
        case 'sticks-guessing': {
          if (this.waits || game.turn !== you) return null;
          const taken = game.seats.map(({ guess }) => guess);
          let option = 3;
          while (taken.includes(option)) option++;
          return { type: 'choose', round: game.step, option };
        }
        case 'poker-playing':
          if (this.waits || !game.options) return null;
          return { type: 'choose', round: game.step, option: game.step % 5 ? 1 : 2 };
        case 'blackjack-playing':
          return { type: this.hand(game).total < 17 ? 'hit' : 'stand' };
        case 'sequence-input':
          return { type: 'sequence', values: this.index % 2 ? this.sequence : [] };
        case 'draw-choosing':
          return game.choices.length && !this.waits
            ? { type: 'choose', round: game.round, option: 0 }
            : null;
        case 'draw-drawing':
          if (game.artistId !== you)
            return { type: 'word', word: `palpite comprido ${this.index}` };
          return {
            type: 'stroke',
            round: game.round,
            isNew: true,
            stroke: { color: 1, wide: true, points: [200, 200, 800, 500, 200, 500] },
          };
        case 'friends-writing':
          return {
            type: 'about',
            question: `Qual destas coisas ${BOTS[this.index]} levaria para uma ilha bem deserta?`,
            right: 'Um violão velho e cordas',
            wrong: ['Uma caixa de chocolates', 'Um livro de mil páginas'],
          };
        case 'shirts-drawing':
          if (game.strokes.length) return { type: 'seen' };
          return {
            type: 'stroke',
            round: game.step,
            isNew: true,
            stroke: {
              color: this.index % 6,
              wide: true,
              points: [100, 100, 500, 600, 900, 100 + this.index * 40, 300, 400],
            },
          };
        case 'shirts-writing':
          return { type: 'lie', text: `uma frase bem comprida para estampar mesmo ${this.index}` };
        case 'shirts-pairing':
          return this.waits
            ? null
            : { type: 'shirt', drawing: this.index % 3, phrase: this.index % 3 };
        case 'shirts-duel':
          if (this.waits || game.yourOption !== null) return null;
          return { type: 'choose', round: game.duel.index, option: this.index % 2 };
        case 'tales-clue':
          if (game.tellerId !== you || this.waits) return null;
          return {
            type: 'tale',
            round: game.round,
            card: game.hand[0],
            clue: 'uma pista bem comprida para uma carta estranha',
          };
        case 'tales-picking':
          if (game.tellerId === you || this.waits) return null;
          return { type: 'tale', round: game.round, card: game.hand[0] };
        case 'tales-voting':
          if (game.tellerId === you || this.waits) return null;
          return {
            type: 'choose',
            round: game.round,
            option: (game.yourOption + 1 + (this.index % 3)) % game.table.length,
          };
        case 'quips-writing':
          return { type: 'lie', text: `uma resposta engraçada e bem comprida mesmo ${this.index}` };
        case 'bluff-writing':
          return { type: 'lie', text: `mentira bem comprida demais ${this.index}` };
        case 'bluff-voting':
        case 'quips-voting':
          return {
            type: 'choose',
            round: game.round,
            option: (game.yourOption + 1) % game.options.length,
          };
        case 'stop-writing':
          return {
            type: 'answers',
            round: game.round,
            // Metade repete as respostas, e só o primeiro grita.
            values: game.topics.map(
              (_, topic) => `${game.letter}resposta ${topic} ${this.index % 2 ? '' : this.index}`,
            ),
            stop: this.index === 0 && !this.waits,
          };
        case 'stop-reviewing':
          return this.waits ? null : { type: 'seen' };
        case 'groups-playing': {
          // Gasta as chances com quatro palavras quaisquer. Se um grupo sair por sorte, segue com as que sobraram.
          const { lives } = game.boards.find((board) => board.playerId === you);
          if (this.waits || !lives) return null;
          const found = game.yourFound.flatMap(({ cells }) => cells);
          const left = [...game.words.keys()].filter((index) => !found.includes(index));
          const values = [0, 1, 2, 2 + lives].map((n) => left[(this.index + n) % left.length]);
          return { type: 'cells', round: game.round, values };
        }
        case 'queens-playing':
        case 'suns-playing':
        case 'path-playing':
        case 'sudoku-playing':
        case 'slide-playing':
        case 'pipes-playing':
        case 'flasks-playing':
        case 'code-playing':
          return this.waits ? null : { type: 'cells', round: game.round, values: solutionOf(game) };
        case 'telephone-working': {
          const { kind, strokes } = game.task;
          if (kind !== 'draw')
            return {
              type: 'lie',
              text: `uma frase bem comprida para desenhar mesmo ${this.index}`,
            };
          if (strokes.length) return { type: 'seen' };
          return {
            type: 'stroke',
            round: game.step,
            isNew: true,
            stroke: {
              color: this.index % 6,
              wide: true,
              points: [100, 100, 500, 600, 900, 100 + this.index * 40, 300, 400],
            },
          };
        }
        case 'telephone-album': {
          const { pages, index, isComplete } = game.album;
          if (!isComplete || this.waits) return null;
          const option = pages.findIndex(({ playerId }) => playerId !== you);
          return { type: 'choose', round: index, option };
        }
        case 'taboo-ready':
        case 'mimic-ready':
        case 'whoami-ready':
          return game.speakerId === you ? { type: 'seen' } : null;
        case 'taboo-playing':
        case 'mimic-playing':
        case 'whoami-playing': {
          // No Quem Sou Eu?, quem confirma é o time.
          const judge =
            game.id === 'whoami'
              ? game.sides[game.turn].find((id) => id !== game.speakerId)
              : game.speakerId;
          if (judge !== you) return null;
          return { type: 'choose', round: game.step, option: game.step % 3 ? 0 : 1 };
        }
        case 'memory-playing': {
          if (game.turn !== you) return null;
          const hidden = game.cards.flatMap((card, index) => (card.face ? [] : [index]));
          return { type: 'flip', card: hidden[Math.floor(Math.random() * hidden.length)] };
        }
        case 'taps-go':
          return { type: 'taps', round: game.round, count: 10 + this.index };
        case 'bomb-playing':
          if (game.holder !== you) return null;
          return { type: 'choose', round: game.step, option: 0 };
        case 'word-answering':
          if (this.waits) return null;
          return { type: 'word', word: WORDS[(this.index + game.yourTries.length) % WORDS.length] };
      }
      return null;
    }
  }

  /** Alguém da plateia: não joga. */
  class Guest extends Bot {
    play() {}
  }

  const secrets = () => bots().map((bot) => ({ id: bot.room.you, ...bot.room.game?.secret }));
  const secretWord = () => secrets().find((secret) => secret.word)?.word;
  /** Se nenhum simulado é o impostor, é o aparelho, que entrou primeiro. */
  const impostorId = () => secrets().find((secret) => secret.impostor)?.id ?? 'p1';

  return { Bot, Guest, secrets, secretWord, impostorId, words: WORDS };
}
