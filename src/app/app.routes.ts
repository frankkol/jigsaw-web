import { Routes } from '@angular/router';

import { HomeComponent } from './features/home/home.component';
import { ProgressComponent } from './features/progress/progress.component';
import { GameComponent } from './features/game/game.component';
import { SettingsComponent } from './features/settings/settings.component';

export const routes: Routes = [
  { path: '', component: HomeComponent },
  { path: 'progress', component: ProgressComponent },
  { path: 'game', component: GameComponent },
  { path: 'settings', component: SettingsComponent },
  { path: '**', redirectTo: '' }
];