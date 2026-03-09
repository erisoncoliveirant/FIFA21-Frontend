import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { FormGroup, FormControl, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { RouterModule } from '@angular/router';
import { MaterialModule } from 'src/app/material.module';
import { FormsModule } from '@angular/forms';
import { ReactiveFormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { finalize } from 'rxjs';
import { Fifa21AuthService } from 'src/app/services/fifa21-auth.service';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

@Component({
  selector: 'app-side-login',
  imports: [RouterModule, MaterialModule, FormsModule, ReactiveFormsModule],
  templateUrl: './side-login.component.html',
})
export class AppSideLoginComponent implements OnInit {
  isSubmitting = false;
  authError = '';
  private readonly destroyRef = inject(DestroyRef);
  private readonly router = inject(Router);
  private readonly fifa21AuthService = inject(Fifa21AuthService);

  form = new FormGroup({
    email: new FormControl('', [Validators.required, Validators.email]),
    password: new FormControl('', [Validators.required, Validators.minLength(6)]),
  });

  get f() {
    return this.form.controls;
  }

  ngOnInit(): void {
    this.form.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        if (this.authError) {
          this.authError = '';
        }
      });
  }

  submit() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const email = this.f.email.value?.trim() ?? '';
    const password = this.f.password.value ?? '';

    if (!email || !password) {
      return;
    }

    this.authError = '';
    this.isSubmitting = true;

    this.fifa21AuthService
      .login(email, password)
      .pipe(finalize(() => (this.isSubmitting = false)))
      .subscribe({
        next: () => {
          this.router.navigate(['/dashboard']);
        },
        error: (error: unknown) => {
          this.authError = this.getErrorMessage(error);
        },
      });
  }

  private getErrorMessage(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      const responseMessage = this.readBackendMessage(error);

      if (error.status === 0) {
        return 'Não foi possível conectar ao FIFA21 API em http://localhost:3000.';
      }

      if (error.status === 400) {
        return responseMessage || 'Preencha e-mail e senha válidos e tente novamente.';
      }

      if (error.status === 401) {
        if (responseMessage.toLowerCase().includes('not confirmed')) {
          return 'E-mail ainda não confirmado. Use o link de confirmação enviado.';
        }

        return 'Credenciais inválidas ou e-mail ainda não confirmado.';
      }

      if (responseMessage) {
        return responseMessage;
      }
    }

    return 'Falha ao autenticar no FIFA21. Tente novamente.';
  }

  private readBackendMessage(error: HttpErrorResponse): string {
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

    return '';
  }
}
