import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Backdrop } from './backdrop';
import { FitScreen } from './fit-screen';

@Component({
  selector: 'app-root',
  imports: [Backdrop, RouterOutlet],
  templateUrl: './app.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {
  constructor() {
    inject(FitScreen);
  }
}
