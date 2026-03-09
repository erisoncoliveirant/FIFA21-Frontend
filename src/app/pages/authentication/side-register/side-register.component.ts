import { Component, inject } from '@angular/core';
import { FormGroup, FormControl, Validators } from '@angular/forms';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { MaterialModule } from 'src/app/material.module';
import { HttpErrorResponse } from '@angular/common/http';
import { finalize } from 'rxjs';
import { Fifa21AuthService } from 'src/app/services/fifa21-auth.service';

@Component({
  selector: 'app-side-register',
  imports: [RouterModule, MaterialModule, FormsModule, ReactiveFormsModule],
  templateUrl: './side-register.component.html',
})
export class AppSideRegisterComponent {
  isSubmitting = false;
  signupError = '';
  signupSuccess = '';
  private readonly fifa21AuthService = inject(Fifa21AuthService);

  form = new FormGroup({
    uname: new FormControl('', [Validators.required, Validators.minLength(3)]),
    email: new FormControl('', [Validators.required, Validators.email]),
    password: new FormControl('', [Validators.required, Validators.minLength(6)]),
  });

  get f() {
    return this.form.controls;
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

    this.signupError = '';
    this.signupSuccess = '';
    this.isSubmitting = true;

    this.fifa21AuthService
      .signUp(email, password)
      .pipe(finalize(() => (this.isSubmitting = false)))
      .subscribe({
        next: (response) => {
          this.signupSuccess =
            response.message || 'Conta criada! Confirme seu e-mail para poder entrar.';
          this.form.reset();
        },
        error: (error: unknown) => {
          this.signupError = this.getErrorMessage(error);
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

    return 'Falha ao criar conta no FIFA21. Tente novamente.';
  }
}
