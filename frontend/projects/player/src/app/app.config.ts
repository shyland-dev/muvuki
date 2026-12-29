import {
  ApplicationConfig,
  inject,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { CLIENT_ROLE, restoreKey } from '@muvuki/client';
import { ThemeService } from '@shyland-dev/ui';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    // Aplica o tema guardado neste aparelho.
    provideAppInitializer(() => void inject(ThemeService)),
    // Não espera a resposta: a tela abre na hora.
    provideAppInitializer(() => void restoreKey()),
    provideRouter(routes, withComponentInputBinding()),
    { provide: CLIENT_ROLE, useValue: 'player' },
  ],
};
