import { Routes } from '@angular/router';
import { RoomPage } from './room/room';

export const routes: Routes = [
  { path: '', component: RoomPage },
  { path: ':code', component: RoomPage },
  { path: '**', redirectTo: '' },
];
