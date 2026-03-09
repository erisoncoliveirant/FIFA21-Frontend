import { Component, inject } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { MaterialModule } from 'src/app/material.module';
import { Fifa21AuthService } from 'src/app/services/fifa21-auth.service';
import { HttpErrorResponse } from '@angular/common/http';
import { finalize } from 'rxjs';

@Component({
  selector: 'app-side-forgot-pwd',
  imports: [RouterModule, MaterialModule, ReactiveFormsModule],
  templateUrl: './side-forgot-pwd.component.html',
})
export class AppSideForgotPwdComponent {
  isSubmitting = false;
  requestError = '';
  requestSuccess = '';
  private readonly fifa21AuthService = inject(Fifa21AuthService);

  form = new FormGroup({
    email: new FormControl('', [Validators.required, Validators.email]),
  });

  get f() {
    return this.form.controls;
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const email = this.f.email.value?.trim() ?? '';
    if (!email) {
      return;
    }

    this.requestError = '';
    this.requestSuccess = '';
    this.isSubmitting = true;

    this.fifa21AuthService
      .recoverPassword(email)
      .pipe(finalize(() => (this.isSubmitting = false)))
      .subscribe({
        next: (response) => {
          this.requestSuccess =
            response.message || 'Enviamos as instruções de recuperação para o seu e-mail.';
        },
        error: (error: unknown) => {
          this.requestError = this.getErrorMessage(error);
        },
      });
  }

  private getErrorMessage(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      if (error.status === 0) {
        return 'Não foi possível conectar ao FIFA21 API em http://localhost:3000.';
      }

      const responseMessage = error.error?.message;
      if (Array.isArray(responseMessage) && responseMessage.length) {
        return responseMessage.join(', ');
      }

      if (typeof responseMessage === 'string' && responseMessage.trim()) {
        return responseMessage;
      }

      if (typeof error.error === 'string' && error.error.trim()) {
        return error.error;
      }
    }

    return 'Falha ao solicitar recuperação de senha.';
  }
}
