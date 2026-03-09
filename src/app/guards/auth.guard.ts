import { inject } from '@angular/core';
import {
  CanActivateChildFn,
  CanActivateFn,
  Router,
  UrlTree,
} from '@angular/router';
import { Fifa21AuthService } from '../services/fifa21-auth.service';

function redirectToLogin(router: Router): UrlTree {
  return router.createUrlTree(['/authentication/login']);
}

export const authGuard: CanActivateFn = () => {
  const authService = inject(Fifa21AuthService);
  const router = inject(Router);

  if (authService.isAuthenticated()) {
    return true;
  }

  return redirectToLogin(router);
};

export const authChildGuard: CanActivateChildFn = (childRoute, state) =>
  authGuard(childRoute, state);

export const guestGuard: CanActivateFn = () => {
  const authService = inject(Fifa21AuthService);
  const router = inject(Router);

  if (authService.isAuthenticated()) {
    return router.createUrlTree(['/dashboard']);
  }

  return true;
};
