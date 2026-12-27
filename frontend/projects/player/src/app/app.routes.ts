import { Routes } from '@angular/router';
import { RoomPage } from './room/room';

export const routes: Routes = [
  { path: '', component: RoomPage },
  // Quem já escolheu jogar sem painel no site: direto para a criação da sala.
  { path: 'new', component: RoomPage, data: { isNew: true } },
  { path: 'rooms', loadComponent: () => import('./rooms/rooms').then((m) => m.RoomsPage) },
  { path: ':code', component: RoomPage },
  { path: '**', redirectTo: '' },
];
