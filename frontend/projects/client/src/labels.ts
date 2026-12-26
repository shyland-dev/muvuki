import { GAMES, type Avatar, type CloseReason, type GameId, type PlayerView } from '@muvuki/shared';
import type { ClientError } from './room-socket';

export const ERROR_LABELS: Record<ClientError, string> = {
  unreachable: 'Não foi possível conectar. Confira a internet e tente de novo.',
  invalid_message: 'Algo deu errado. Tente de novo.',
  room_not_found: 'Sala não encontrada. Confira o código na TV.',
  room_full: 'A sala está cheia.',
  screens_full: 'Esta sala já tem o máximo de telas.',
  name_taken: 'Já tem alguém com esse apelido na sala.',
  server_full: 'O Muvuki está lotado agora. Tente em alguns minutos.',
  too_many_rooms: 'Já existem salas demais abertas nesta rede.',
  session_expired: 'Você ficou muito tempo fora. Entre de novo.',
  clue_reveals_word: 'A dica não pode conter a palavra secreta.',
};

export const CLOSE_LABELS: Record<CloseReason, string> = {
  kicked: 'O dono tirou você da sala.',
  left: 'Você saiu da sala.',
  room_expired: 'A sala fechou por falta de jogadores.',
  replaced: 'A sala foi aberta em outra aba ou aparelho.',
  server_restart: 'O Muvuki foi atualizado. Abra uma sala nova.',
};

export const gameInfo = (id: GameId) => GAMES.find((game) => game.id === id)!;

export const formatNumber = (value: number) => value.toLocaleString('pt-BR');

/** Tempo de resposta. Duas casas, para o desempate por velocidade ficar visível. */
export const formatTime = (ms: number) =>
  `${(ms / 1000).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} s`;

/** Posição no placar: quem empata divide a mesma. */
export function rank(players: readonly PlayerView[]): (PlayerView & { position: number })[] {
  return [...players]
    .sort((a, b) => b.score - a.score)
    .map((player) => ({
      ...player,
      position: players.filter((other) => other.score > player.score).length + 1,
    }));
}

export const AVATAR_LABELS: Record<Avatar, string> = {
  octopus: 'polvo',
  fox: 'raposa',
  frog: 'sapo',
  panda: 'panda',
  lion: 'leão',
  tiger: 'tigre',
  monkey: 'macaco',
  pig: 'porco',
  rabbit: 'coelho',
  bear: 'urso',
  koala: 'coala',
  chicken: 'galinha',
  unicorn: 'unicórnio',
  dragon: 'dragão',
  alien: 'alienígena',
  robot: 'robô',
};
