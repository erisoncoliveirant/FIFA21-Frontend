import { Component, OnInit, inject } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { MaterialModule } from 'src/app/material.module';
import { Fifa21AuthService } from 'src/app/services/fifa21-auth.service';
import { HttpErrorResponse } from '@angular/common/http';
import { finalize } from 'rxjs';

@Component({
  selector: 'app-side-reset-pwd',
  imports: [RouterModule, MaterialModule, ReactiveFormsModule],
  templateUrl: './side-reset-pwd.component.html',
})
export class AppSideResetPwdComponent implements OnInit {
  token = '';
  isSubmitting = false;
  resetError = '';
  resetSuccess = '';
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly fifa21AuthService = inject(Fifa21AuthService);

  form = new FormGroup({
    password: new FormControl('', [Validators.required, Validators.minLength(6)]),
    confirmPassword: new FormControl('', [Validators.required, Validators.minLength(6)]),
  });

  get f() {
    return this.form.controls;
  }

  ngOnInit(): void {
    this.token = this.route.snapshot.queryParamMap.get('token') ?? '';

    if (!this.token) {
      this.resetError = 'Token de recuperação não encontrado na URL.';
    }
  }

  submit(): void {
    if (!this.token) {
      this.resetError = 'Token de recuperação inválido.';
      return;
    }

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const password = this.f.password.value ?? '';
    const confirmPassword = this.f.confirmPassword.value ?? '';

    if (password !== confirmPassword) {
      this.resetError = 'As senhas não conferem.';
      return;
    }

    this.resetError = '';
    this.resetSuccess = '';
    this.isSubmitting = true;

    this.fifa21AuthService
      .resetPassword(this.token, password)
      .pipe(finalize(() => (this.isSubmitting = false)))
      .subscribe({
        next: (response) => {
          this.resetSuccess = response.message || 'Senha redefinida com sucesso.';
          this.form.reset();
        },
        error: (error: unknown) => {
          this.resetError = this.getErrorMessage(error);
        },
      });
  }

  goToLogin(): void {
    this.router.navigate(['/authentication/login']);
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

    return 'Falha ao redefinir a senha.';
  }
}
