import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', loadComponent: () => import('./compat/compat').then((m) => m.CompatPage) },
];
