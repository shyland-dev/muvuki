import { TEAMS, type GameId, type PlayerView, type RoomView, type Team } from '@muvuki/shared';

/** Posição no placar: quem empata divide a mesma. */
export function rank(players: readonly PlayerView[]): (PlayerView & { position: number })[] {
  return [...players]
    .sort((a, b) => b.score - a.score)
    .map((player) => ({
      ...player,
      position: players.filter((other) => other.score > player.score).length + 1,
    }));
}

/** Placar em disputa: o do torneio, durante um, ou o da festa. */
export function standings(room: RoomView | null): (PlayerView & { position: number })[] {
  if (!room) return [];
  const { players, tournament } = room;
  if (!tournament) return rank(players);
  const points = new Map(tournament.scores.map((entry) => [entry.playerId, entry.points]));
  return rank(players.map((player) => ({ ...player, score: points.get(player.id) ?? 0 })));
}

/** Jogo seguinte do torneio. Nulo no último e fora de torneio. */
export function nextTournamentGame({ tournament }: RoomView): GameId | null {
  return tournament?.games[tournament.index + 1] ?? null;
}

/** Média de cada time, para o tamanho não decidir. Vazio sem times ou com um time só. */
export function teamStandings(players: readonly PlayerView[]): { team: Team; score: number }[] {
  const teams = TEAMS.flatMap((team) => {
    const members = players.filter((player) => player.team === team);
    if (!members.length) return [];
    const total = members.reduce((sum, player) => sum + player.score, 0);
    return [{ team, score: Math.round(total / members.length) }];
  });
  return teams.length < 2 ? [] : teams.sort((a, b) => b.score - a.score);
}
