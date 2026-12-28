import type {
  BlackjackHand,
  DuelBoardView,
  FleetView,
  GameView,
  GolfView,
  RoomView,
  SevenHalfHand,
} from '@muvuki/shared';
import type { Scene } from './tunes';

const DUEL_BOARDS: readonly string[] = [
  'four',
  'ultimate',
  'chess',
  'checkers',
  'reversi',
  'mancala',
  'mill',
  'briscola',
  'escopa',
];
const isPairs = (game: GameView): game is DuelBoardView => DUEL_BOARDS.includes(game.id);

export type Cue =
  | 'join'
  | 'leave'
  | 'vote'
  | 'ready'
  | 'hurry'
  | 'guide'
  | 'start'
  | 'round'
  | 'go'
  | 'turn'
  | 'answer'
  | 'flip'
  | 'right'
  | 'wrong'
  | 'foul'
  | 'tick'
  | 'timeUp'
  | 'boom'
  | 'close'
  | 'hint'
  | 'skip'
  | 'streak'
  | 'react'
  | 'chat'
  | 'fanfare'
  | 'champion';

const isLastGame = ({ tournament }: RoomView) =>
  tournament !== null && tournament.index + 1 === tournament.games.length;

/** A música do momento. Nula: silêncio. */
export function sceneOf(room: RoomView): Scene | null {
  // Na Dança das Cadeiras, a música para de verdade.
  if (room.game?.id === 'chairs' && room.game.phase !== 'dancing') return null;
  if (room.phase === 'playing') return 'game';
  if (room.phase === 'guide') return 'guide';
  if (room.phase === 'awards') return 'party';
  return room.phase === 'results' && isLastGame(room) ? 'party' : 'lobby';
}

const TIMED = new Set([
  'answering',
  'drawing',
  'playing',
  'input',
  'writing',
  'clues',
  'discussion',
  'voting',
  'lastChance',
  'fighting',
  'pulling',
  'searching',
  'clue',
  'guessing',
  'defending',
  'betting',
  'choosing',
  'planning',
  'aiming',
  'hiding',
  'throwing',
  'buying',
  'picking',
  'pairing',
  'duel',
  'bidding',
  'go',
]);

/** Tempo que os jogadores têm para agir. Nulo quando não há pressa ou quando mostrá-la entregaria algo. */
export function hurryMs({ game }: RoomView): number | null {
  if (!game || !TIMED.has(game.phase) || game.id === 'reflex' || game.id === 'bingo') return null;
  if (game.id === 'lastcard' && game.turn?.startsWith('bot')) return null;
  return game.remainingMs;
}

/**
 * Sons do que mudou entre dois estados. O painel só recebe o que é público, então nenhum som entrega segredo.
 * `expired`: o tempo dos jogadores acabou nesta mudança.
 */
export function cuesBetween(before: RoomView, after: RoomView, expired: boolean): Cue[] {
  if (before.phase !== after.phase) return phaseCues(after);
  const cues: Cue[] = [];
  const online = (room: RoomView) => room.players.filter((player) => player.connected).length;
  if (online(after) > online(before)) cues.push('join');
  if (online(after) < online(before)) cues.push('leave');
  const ready = (room: RoomView) => room.players.filter((player) => player.ready).length;
  if (before.game && after.game) {
    if (ready(after) > ready(before)) cues.push('ready');
    return [...cues, ...gameCues(before.game, after.game, expired)];
  }
  if (after.startsInMs !== null && before.startsInMs === null) cues.push('hurry');
  else if (ready(after) > ready(before)) cues.push('ready');
  const isNewVote = after.players.some(
    ({ id, vote }) => vote && vote !== before.players.find((player) => player.id === id)?.vote,
  );
  if (isNewVote) cues.push('vote');
  return cues;
}

function phaseCues(room: RoomView): Cue[] {
  if (room.phase === 'playing') return ['start'];
  if (room.phase === 'guide' || room.phase === 'lineup') return ['guide'];
  if (room.phase === 'awards') return ['champion'];
  if (room.phase !== 'results') return [];
  if (isLastGame(room)) return ['champion'];
  return [room.results?.scores.some((entry) => entry.points > 0) ? 'fanfare' : 'wrong'];
}

function gameCues(before: GameView, after: GameView, expired: boolean): Cue[] {
  if (after.phase === 'reveal' && before.phase !== 'reveal')
    return [
      ...(expired ? (['timeUp'] as const) : []),
      after.id === 'bomb' ? 'boom' : outcome(after),
      ...(hasStreak(after) ? (['streak'] as const) : []),
    ];
  // As perguntas da turma ficaram prontas.
  if (before.id !== after.id) return ['round'];
  if ('round' in before && 'round' in after && after.round !== before.round) return ['round'];
  const grew = (list: (game: GameView) => number) => list(after) > list(before);
  switch (after.id) {
    case 'guess':
    case 'choice':
      return grew((game) => ('answered' in game ? game.answered.length : 0)) ? ['answer'] : [];
    case 'reflex':
      if (!grew((game) => (game.id === 'reflex' ? game.tapped.length : 0))) return [];
      return [after.phase === 'waiting' ? 'foul' : 'answer'];
    case 'taps':
      return after.phase === 'go' && before.phase !== 'go' ? ['go'] : [];
    case 'sequence':
      if (after.phase !== before.phase) return after.phase === 'input' ? ['go'] : [];
      return grew((game) => ('done' in game ? game.done.length : 0)) ? ['answer'] : [];
    case 'draw':
      if (before.id !== 'draw') return [];
      if (after.phase !== before.phase) return ['go'];
      if (after.skips < before.skips) return ['skip'];
      if (after.solved.length > before.solved.length) return ['right'];
      if (JSON.stringify(after.misses) !== JSON.stringify(before.misses))
        return [after.misses[0]!.isClose ? 'close' : 'answer'];
      return after.blanks !== before.blanks ? ['hint'] : [];
    case 'friends':
      return grew((game) => ('done' in game ? game.done.length : 0)) ? ['answer'] : [];
    case 'bluff':
    case 'quips':
    case 'tales':
    case 'shirts':
      if ('step' in before && 'step' in after && before.step !== after.step) return ['turn'];
      if (after.phase === 'verdict' && before.phase !== 'verdict') return ['right'];
      if (after.phase !== before.phase) return [expired ? 'timeUp' : 'turn'];
      return grew((game) => ('done' in game ? game.done.length : 0)) ? ['answer'] : [];
    case 'stop':
      if (before.id !== 'stop') return [];
      if (after.phase !== before.phase) return [expired ? 'timeUp' : 'turn'];
      if (after.stopperId && !before.stopperId) return ['hurry'];
      if (after.done.length > before.done.length) return ['answer'];
      return JSON.stringify(after.entries) !== JSON.stringify(before.entries) ? ['vote'] : [];
    case 'groups': {
      const sum = (game: GameView, key: 'found' | 'lives') =>
        game.id === 'groups' ? game.boards.reduce((total, board) => total + board[key], 0) : 0;
      if (grew((game) => sum(game, 'found'))) return ['right'];
      return sum(after, 'lives') < sum(before, 'lives') ? ['wrong'] : [];
    }
    case 'queens':
    case 'suns':
    case 'sudoku':
    case 'slide':
    case 'pipes':
    case 'flasks':
    case 'code':
    case 'path': {
      const solved = (game: GameView) =>
        'yourCells' in game ? game.boards.filter(({ timeMs }) => timeMs !== null).length : 0;
      const placed = (game: GameView) =>
        'yourCells' in game ? game.boards.reduce((total, { count }) => total + count, 0) : 0;
      return grew(solved) ? ['right'] : grew(placed) ? ['flip'] : [];
    }
    case 'telephone':
      if (after.phase !== before.phase) return [expired ? 'timeUp' : 'turn'];
      if (grew((game) => (game.id === 'telephone' ? (game.album?.pages.length ?? 0) : 0)))
        return ['flip'];
      return grew((game) => ('done' in game ? game.done.length : 0)) ? ['answer'] : [];
    case 'taboo':
    case 'mimic':
    case 'whoami': {
      if (!('log' in before)) return [];
      if (after.phase !== before.phase) return [after.phase === 'playing' ? 'go' : 'turn'];
      if (after.log.length <= before.log.length) return [];
      const { result } = after.log[after.log.length - 1]!;
      return [result === 'right' ? 'right' : result === 'broken' ? 'wrong' : 'flip'];
    }
    case 'impostor':
      if (after.phase !== before.phase) return [expired ? 'timeUp' : 'turn'];
      if (before.id === 'impostor' && after.clues.length !== before.clues.length)
        return [expired ? 'foul' : 'turn'];
      return grew((game) => ('done' in game ? game.done.length : 0)) ? ['answer'] : [];
    case 'word':
      if (
        grew((game) =>
          game.id === 'word' ? game.boards.filter((board) => board.solved).length : 0,
        )
      )
        return ['right'];
      return grew((game) =>
        game.id === 'word' ? game.boards.flatMap((board) => board.marks).length : 0,
      )
        ? ['answer']
        : [];
    case 'bomb':
      if (before.id !== 'bomb' || after.step === before.step) return [];
      // Sem resposta nova, a bomba só mudou de mão porque alguém caiu.
      if (!after.last || JSON.stringify(after.last) === JSON.stringify(before.last))
        return ['turn'];
      return [after.last.right ? 'right' : 'wrong'];
    case 'defuse':
      if (before.id !== 'defuse') return [];
      if (after.solved > before.solved) return ['right'];
      if (after.mistakes > before.mistakes) return ['wrong'];
      return after.step > before.step ? ['turn'] : [];
    case 'tune':
      if (after.phase !== before.phase) return ['turn'];
      if (grew((game) => ('done' in game ? game.done.length : 0))) return ['answer'];
      return before.id === 'tune' &&
        JSON.stringify(after.markers) !== JSON.stringify(before.markers)
        ? ['flip']
        : [];
    case 'escape':
      if (before.id !== 'escape') return [];
      if (after.opened > before.opened) return ['right'];
      return after.lastTry && JSON.stringify(after.lastTry) !== JSON.stringify(before.lastTry)
        ? ['wrong']
        : [];
    case 'duel':
      if (before.id !== 'duel') return [];
      if (after.bets.length > before.bets.length) return ['vote'];
      return after.phase === 'playing' &&
        after.hits[0] + after.hits[1] > before.hits[0] + before.hits[1]
        ? ['right']
        : [];
    case 'cave':
      if (before.id !== 'cave') return [];
      if (after.path.length > before.path.length) return [after.cursed ? 'boom' : 'flip'];
      return after.decided.length > before.decided.length ? ['answer'] : [];
    case 'bridge':
      if (before.id !== 'bridge') return [];
      if (after.phase === 'showing' && before.phase === 'choosing')
        return [after.walkers.some(({ fell }) => fell) ? 'wrong' : 'flip'];
      return after.decided.length > before.decided.length ? ['answer'] : [];
    case 'chairs':
      if (before.id !== 'chairs') return [];
      if (after.phase !== before.phase)
        return after.phase === 'sitting' ? ['hurry'] : after.phase === 'showing' ? ['foul'] : [];
      return grew((game) => ('chairs' in game ? game.chairs.filter((it) => it.playerId).length : 0))
        ? ['answer']
        : [];
    case 'statue':
      if (before.id !== 'statue') return [];
      if (grew((game) => ('runners' in game ? game.runners.filter((it) => it.place).length : 0)))
        return ['right'];
      if (after.phase === before.phase)
        return grew((game) =>
          'runners' in game ? game.runners.filter((it) => it.caught).length : 0,
        )
          ? ['foul']
          : [];
      if (after.phase === 'red') return [after.runners.some((it) => it.caught) ? 'foul' : 'flip'];
      return [after.phase === 'green' ? 'go' : 'hurry'];
    case 'cups':
      if (before.id !== 'cups') return [];
      if (after.phase !== before.phase) return [after.phase === 'choosing' ? 'go' : 'turn'];
      return after.answered.length > before.answered.length ? ['answer'] : [];
    case 'slap':
      if (before.id !== 'slap') return [];
      if (after.phase !== before.phase)
        return [after.phase === 'showing' && !after.result?.length ? 'wrong' : 'right'];
      if (after.step !== before.step) return ['flip'];
      if (after.slapped.length === before.slapped.length) return [];
      return [after.card.rank === after.count ? 'answer' : 'foul'];
    case 'mines':
      if (before.id !== 'mines') return [];
      if (after.left < before.left) return ['right'];
      return after.step === before.step ? [] : [expired ? 'foul' : 'flip'];
    case 'dots':
      if (before.id !== 'dots' || after.step === before.step) return [];
      if (grew((game) => ('boxes' in game ? game.boxes.filter((it) => it !== null).length : 0)))
        return ['right'];
      return [expired ? 'foul' : 'flip'];
    case 'snakes':
      if (before.id !== 'snakes') return [];
      if (after.phase !== before.phase) return ['go'];
      return grew((game) => ('snakes' in game ? game.snakes.filter((it) => it.place).length : 0))
        ? ['foul']
        : [];
    case 'greed': {
      if (before.id !== 'greed') return [];
      const busts = (game: typeof after) => game.seats.filter((it) => it.state === 'bust').length;
      if (busts(after) > busts(before)) return ['wrong'];
      return after.seats.some((seat, index) => seat.step !== before.seats[index]!.step)
        ? ['flip']
        : [];
    }
    case 'letters':
      if (before.id !== 'letters') return [];
      if (after.alive.length < before.alive.length) return ['foul'];
      if (after.vetoes.length > before.vetoes.length) return ['vote'];
      return after.step === before.step ? [] : [after.last ? 'answer' : 'wrong'];
    case 'unique':
      return grew((game) => (game.id === 'unique' ? game.answered.length : 0)) ? ['answer'] : [];
    case 'rps':
      return before.id === 'rps' && after.phase === 'showing' && before.phase === 'choosing'
        ? ['flip']
        : [];
    case 'spies': {
      if (before.id !== 'spies' || after.round !== before.round) return [];
      const opened = after.words.find((word, i) => word.opened && !before.words[i]!.opened);
      if (opened) return [opened.owner === before.turn ? 'right' : 'wrong'];
      return after.votes.length > before.votes.length ? ['vote'] : [];
    }
    case 'ship':
      if (before.id !== 'ship' || after.round !== before.round) return [];
      if (after.hull < before.hull) return ['wrong'];
      return after.completed > before.completed ? ['right'] : [];
    case 'tycoon':
      if (after.phase !== before.phase) return [after.phase === 'moving' ? 'go' : 'turn'];
      return grew((game) => (game.id === 'tycoon' ? game.ready.length : 0)) ? ['answer'] : [];
    case 'auction':
      return grew((game) => (game.id === 'auction' ? game.ready.length : 0)) ? ['answer'] : [];
    case 'detective':
      if (grew((game) => (game.id === 'detective' ? game.wrong.length : 0))) return ['wrong'];
      if (after.phase !== before.phase) return [after.phase === 'moving' ? 'go' : 'turn'];
      return grew((game) => (game.id === 'detective' ? game.chosen.length : 0)) ? ['answer'] : [];
    case 'treasure':
      if (grew((game) => (game.id === 'treasure' ? game.dug.length : 0))) return ['wrong'];
      return grew((game) => (game.id === 'treasure' ? game.votes.length : 0)) ? ['vote'] : [];
    case 'golf': {
      if (before.id !== 'golf') return [];
      if (after.phase === 'rolling' && before.phase === 'aiming') {
        const holed = (game: GolfView) => game.balls.filter(({ isIn }) => isIn).length;
        return [holed(after) > holed(before) ? 'right' : 'go'];
      }
      return after.ready.length > before.ready.length ? ['answer'] : [];
    }
    case 'truco': {
      if (before.id !== 'truco') return [];
      const moved = after.tables.filter((table, i) => table.step !== before.tables[i]?.step);
      if (moved.some(({ phase }) => phase === 'raised')) return ['boom'];
      if (moved.some(({ phase }) => phase === 'hand')) return ['right'];
      return moved.length ? ['flip'] : [];
    }
    case 'poker':
      if (before.id !== 'poker' || after.step === before.step) return [];
      if (after.community.length > before.community.length) return ['flip'];
      return [after.seats.some(({ move }) => move === 'allin') ? 'boom' : 'answer'];
    case 'president':
      if (before.id !== 'president' || after.step === before.step) return [];
      return [after.top && after.top.playerId === before.turn ? 'flip' : 'answer'];
    case 'trumps': {
      if (before.id !== 'trumps') return [];
      if (after.phase !== before.phase && after.phase === 'showing') return ['right'];
      if (after.step !== before.step) return ['flip'];
      return grew((game) =>
        game.id === 'trumps' ? game.seats.filter(({ isReady }) => isReady).length : 0,
      )
        ? ['answer']
        : [];
    }
    case 'bids':
      if (before.id === 'bids' && after.bids.length > before.bids.length) return ['answer'];
      if (before.id !== 'bids' || after.step === before.step) return [];
      return [after.phase === 'reveal' ? 'right' : 'flip'];
    case 'hearts':
    case 'cheat':
    case 'oldmaid':
    case 'rummy': {
      if (before.id !== after.id || after.step === before.step) return [];
      if (after.phase === 'reveal') return ['right'];
      if (after.phase === 'opened') return ['boom'];
      return after.id === 'oldmaid' && after.drawn?.isPair ? ['answer'] : ['flip'];
    }
    case 'ludo': {
      if (before.id !== 'ludo') return [];
      const moved = after.tables.filter((table, i) => table.step !== before.tables[i]?.step);
      if (moved.some(({ move }) => move?.hits.length)) return ['boom'];
      if (moved.some(({ phase }) => phase === 'over')) return ['right'];
      return moved.some(({ die }) => die) ? ['flip'] : [];
    }
    case 'donkey': {
      const slams = grew((game) => (game.id === 'donkey' ? game.slams.length : 0));
      if (slams) return after.slams.length === 1 ? ['boom'] : ['answer'];
      if (after.phase === 'reveal' && before.phase !== 'reveal') return ['wrong'];
      return before.id === 'donkey' && after.phase === 'passing' && after.step !== before.step
        ? ['flip']
        : [];
    }
    case 'bingo':
      if (grew((game) => (game.id === 'bingo' ? game.winners.length : 0))) return ['right'];
      return grew((game) => (game.id === 'bingo' ? game.balls.length : 0)) ? ['flip'] : [];
    case 'hangman':
      return grew((game) =>
        game.id === 'hangman' ? game.boards.filter(({ found }) => found === game.length).length : 0,
      )
        ? ['answer']
        : [];
    case 'darts':
      return grew((game) =>
        game.id === 'darts' ? game.seats.reduce((sum, { darts }) => sum + darts.length, 0) : 0,
      )
        ? ['flip']
        : [];
    case 'bowling':
      return grew((game) =>
        game.id === 'bowling' ? game.seats.reduce((sum, { balls }) => sum + balls.length, 0) : 0,
      )
        ? ['flip']
        : [];
    case 'pegs':
      return grew((game) =>
        game.id === 'pegs' ? game.seats.filter(({ isDone }) => isDone).length : 0,
      )
        ? ['answer']
        : [];
    case 'penalty':
      return grew((game) => (game.id === 'penalty' ? game.ready.length : 0)) ? ['answer'] : [];
    case 'yacht': {
      const marked = (game: GameView) =>
        game.id === 'yacht' ? game.seats.filter(({ line }) => line !== null).length : 0;
      if (marked(after) > marked(before)) return ['answer'];
      const rolls = (game: GameView) =>
        game.id === 'yacht' ? game.seats.reduce((sum, seat) => sum + seat.rolls, 0) : 0;
      return rolls(after) > rolls(before) ? ['flip'] : [];
    }
    case 'liar':
      return before.id === 'liar' && after.step !== before.step ? ['answer'] : [];
    case 'sticks': {
      if (before.id !== 'sticks') return [];
      const ready = (game: typeof after) => game.seats.filter((seat) => seat.ready).length;
      return after.step !== before.step || ready(after) > ready(before) ? ['answer'] : [];
    }
    case 'domino':
      if (before.id !== 'domino' || after.step === before.step) return [];
      return [after.events.some(({ passed }) => passed) ? 'foul' : 'flip'];
    case 'race':
      if (after.phase !== before.phase) return [after.phase === 'moving' ? 'go' : 'turn'];
      return grew((game) => (game.id === 'race' ? game.chosen.length : 0)) ? ['answer'] : [];
    case 'sumo':
      if (after.phase !== before.phase) return [after.phase === 'running' ? 'go' : 'turn'];
      return grew((game) => (game.id === 'sumo' ? game.planned.length : 0)) ? ['answer'] : [];
    case 'fleet': {
      if (before.id !== 'fleet') return [];
      if (after.phase === 'showing' && before.phase === 'aiming') {
        const hits = (game: FleetView) =>
          game.seas.flatMap((sea) => sea.shots.filter(({ hit }) => hit)).length;
        return [hits(after) > hits(before) ? 'boom' : 'wrong'];
      }
      return after.ready.length > before.ready.length ? ['answer'] : [];
    }
    case 'maze':
      if (before.id !== 'maze') return [];
      if (after.collected > before.collected) return ['right'];
      return after.position !== before.position ? ['flip'] : [];
    case 'silent':
      if (before.id !== 'silent') return [];
      if (after.lives < before.lives) return ['wrong'];
      return after.pile.length && after.pile[0]!.value !== before.pile[0]?.value ? ['flip'] : [];
    case 'four':
    case 'ultimate':
    case 'chess':
    case 'checkers':
    case 'reversi':
    case 'mancala':
    case 'mill':
    case 'briscola':
    case 'escopa':
      if (grew((game) => (isPairs(game) ? game.boards.filter((b) => b.result !== null).length : 0)))
        return ['right'];
      return grew((game) =>
        isPairs(game) ? game.boards.reduce((total, { moves }) => total + moves, 0) : 0,
      )
        ? ['flip']
        : [];
    case 'conquest':
      return before.id === 'conquest' && after.cells.some((owner, i) => owner !== before.cells[i])
        ? ['flip']
        : [];
    case 'tug':
      return before.id === 'tug' && after.rope !== before.rope ? ['flip'] : [];
    case 'boss':
      if (before.id !== 'boss') return [];
      if (after.phase === 'defending' && before.phase !== 'defending') return ['hurry'];
      // Bom só quando todos se defenderam.
      if (before.phase === 'defending' && after.phase !== 'defending')
        return [
          after.fighters.every(
            ({ blocks }, index) => blocks > (before.fighters[index]?.blocks ?? 0),
          )
            ? 'right'
            : 'foul',
        ];
      if (after.life < before.life) return ['flip'];
      if (after.defended.length > before.defended.length) return ['answer'];
      return after.energy < before.energy ? ['wrong'] : [];
    case 'memory': {
      if (after.phase === 'showing' && before.phase !== 'showing') return ['wrong'];
      const owned = (game: GameView) =>
        game.id === 'memory' ? game.cards.filter((card) => card.ownerId).length : 0;
      const open = (game: GameView) =>
        game.id === 'memory' ? game.cards.filter((card) => card.face).length : 0;
      if (grew(owned)) return ['right'];
      if (grew(open)) return ['flip'];
      return expired && before.id === 'memory' && after.turn !== before.turn ? ['foul'] : [];
    }
    case 'sevenhalf':
    case 'blackjack': {
      const hands = (game: GameView): readonly (BlackjackHand | SevenHalfHand)[] =>
        game.id === 'blackjack' || game.id === 'sevenhalf' ? game.hands : [];
      const count = (test: (status: string) => boolean) => (game: GameView) =>
        hands(game).filter((hand) => test(hand.status)).length;
      if (grew(count((status) => status === 'bust'))) return ['wrong'];
      if (grew((game) => hands(game).reduce((total, { cards }) => total + cards.length, 0)))
        return ['flip'];
      return grew(count((status) => status !== 'playing')) ? ['answer'] : [];
    }
    case 'lastcard': {
      if (before.id !== 'lastcard') return [];
      if (JSON.stringify(after.moves) === JSON.stringify(before.moves)) return [];
      const isLast = after.seats.some(
        ({ playerId, cards }) =>
          cards === 1 && before.seats.find((seat) => seat.playerId === playerId)!.cards > 1,
      );
      if (isLast) return ['hurry'];
      return [expired || after.moves[0]?.victimId ? 'foul' : 'flip'];
    }
  }
}

/** Alguém chegou a três respostas certas seguidas, ou a mais um múltiplo de três. */
const hasStreak = (game: GameView) =>
  game.id === 'choice' &&
  !!game.result?.entries.some(({ streak }) => streak > 0 && streak % 3 === 0);

/** Se alguém pontuou na rodada que acabou. */
function outcome(game: GameView): Cue {
  switch (game.id) {
    case 'reflex':
      return game.result?.some((entry) => entry.points > 0) ? 'right' : 'wrong';
    case 'guess':
    case 'choice':
    case 'bluff':
    case 'quips':
    case 'tales':
      return game.result?.entries.some((entry) => entry.points > 0) ? 'right' : 'wrong';
    case 'impostor':
      return game.result?.caught && !game.result.guessedWord ? 'right' : 'wrong';
    case 'defuse':
      return game.won ? 'right' : 'boom';
    case 'tune':
      return game.result?.entries.some((entry) => entry.points > 0) ? 'right' : 'wrong';
    case 'escape':
      return game.won ? 'right' : 'boom';
    case 'maze':
    case 'silent':
    case 'treasure':
    case 'ship':
      return game.won ? 'right' : 'boom';
    case 'conquest':
    case 'duel':
    case 'fleet':
    case 'spies':
    case 'tug':
      return game.winner === null ? 'wrong' : 'right';
    case 'boss':
      return game.won ? 'right' : 'boom';
    case 'cave':
      return game.cursed ? 'wrong' : 'right';
    case 'cups':
    case 'unique':
      return game.picks?.some(({ points }) => points) ? 'right' : 'wrong';
    case 'auction':
      return game.result?.winner ? 'right' : 'wrong';
    case 'detective':
      return game.winners.length ? 'right' : 'wrong';
    case 'sequence':
      return game.alive.length ? 'right' : 'wrong';
    case 'stop':
      return game.scores?.some((entry) => entry.points > 0) ? 'right' : 'wrong';
    case 'groups':
    case 'queens':
    case 'suns':
    case 'sudoku':
    case 'slide':
    case 'pipes':
    case 'flasks':
    case 'code':
    case 'path':
      return game.boards.some((board) => board.points) ? 'right' : 'wrong';
    case 'taboo':
    case 'mimic':
    case 'whoami':
      return game.log.some(({ result }) => result === 'right') ? 'right' : 'wrong';
    case 'draw':
      return game.solved.length ? 'right' : 'wrong';
    case 'word':
      return game.boards.some((board) => board.solved) ? 'right' : 'wrong';
    case 'sevenhalf':
    case 'blackjack':
      return game.hands.some((hand) => hand.points) ? 'right' : 'wrong';
    default:
      return 'right';
  }
}
