import { Routes } from '@angular/router';

import { AppSideLoginComponent } from './side-login/side-login.component';
import { AppSideRegisterComponent } from './side-register/side-register.component';
import { AppSideForgotPwdComponent } from './side-forgot-pwd/side-forgot-pwd.component';
import { AppSideResetPwdComponent } from './side-reset-pwd/side-reset-pwd.component';
import { AppSideConfirmComponent } from './side-confirm/side-confirm.component';
import { guestGuard } from 'src/app/guards/auth.guard';

export const AuthenticationRoutes: Routes = [
  {
    path: '',
    canActivateChild: [guestGuard],
    children: [
      {
        path: 'login',
        component: AppSideLoginComponent,
      },
      {
        path: 'register',
        component: AppSideRegisterComponent,
      },
      {
        path: 'side-forgot-pwd',
        component: AppSideForgotPwdComponent,
      },
      {
        path: 'reset-password',
        component: AppSideResetPwdComponent,
      },
      {
        path: 'confirm',
        component: AppSideConfirmComponent,
      },
    ],
  },
];
