import { Routes } from '@angular/router';
import { RoomPage } from './room/room';

export const routes: Routes = [
  { path: '', component: RoomPage },
  // O que quem está fora da partida vê no próprio aparelho.
  { path: 'watch/:code', component: RoomPage },
  { path: 'compat', loadComponent: () => import('./compat/compat').then((m) => m.CompatPage) },
  { path: '**', redirectTo: '' },
];
