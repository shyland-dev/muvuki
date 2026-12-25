import { Routes } from '@angular/router';
import { RoomPage } from './room/room';

export const routes: Routes = [
  { path: '', component: RoomPage },
  { path: 'compat', loadComponent: () => import('./compat/compat').then((m) => m.CompatPage) },
  { path: '**', redirectTo: '' },
];
