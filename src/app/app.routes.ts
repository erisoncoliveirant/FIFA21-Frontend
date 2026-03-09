import { Routes } from '@angular/router';
import { BlankComponent } from './layouts/blank/blank.component';
import { FullComponent } from './layouts/full/full.component';
import { authChildGuard, authGuard } from './guards/auth.guard';

export const routes: Routes = [
  {
    path: '',
    component: FullComponent,
    canActivate: [authGuard],
    canActivateChild: [authChildGuard],
    children: [
      {
        path: '',
        redirectTo: '/players',
        pathMatch: 'full',
      },
      {
        path: 'dashboard',
        redirectTo: '/players',
        pathMatch: 'full',
      },
      {
        path: 'players/:id',
        loadComponent: () =>
          import('./pages/players/player-details/player-details.component').then(
            (m) => m.PlayerDetailsComponent
          ),
      },
      {
        path: 'players',
        loadComponent: () =>
          import('./pages/players/players.component').then(
            (m) => m.PlayersComponent
          ),
      },
      {
        path: 'teams/:teamName',
        loadComponent: () =>
          import('./pages/teams/team-details/team-details.component').then(
            (m) => m.TeamDetailsComponent
          ),
      },
      {
        path: 'teams',
        loadComponent: () =>
          import('./pages/teams/teams.component').then((m) => m.TeamsComponent),
      },
      {
        path: 'squads',
        loadComponent: () =>
          import('./pages/squads/squads.component').then(
            (m) => m.SquadsComponent
          ),
      },
    ],
  },
  {
    path: '',
    component: BlankComponent,
    children: [
      {
        path: 'authentication',
        loadChildren: () =>
          import('./pages/authentication/authentication.routes').then(
            (m) => m.AuthenticationRoutes
          ),
      },
    ],
  },
  {
    path: '**',
    redirectTo: 'authentication/login',
  },
];
