import {
  ApplicationConfig,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { CLIENT_ROLE, restoreKey } from '@muvuki/client';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    // Não espera a resposta: a tela abre na hora.
    provideAppInitializer(() => void restoreKey()),
    provideRouter(routes, withComponentInputBinding()),
    { provide: CLIENT_ROLE, useValue: 'player' },
  ],
};
