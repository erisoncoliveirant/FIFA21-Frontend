import { Component, OnInit, inject } from '@angular/core';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { MaterialModule } from 'src/app/material.module';
import { Fifa21AuthService } from 'src/app/services/fifa21-auth.service';
import { HttpErrorResponse } from '@angular/common/http';

@Component({
  selector: 'app-side-confirm',
  imports: [RouterModule, MaterialModule],
  templateUrl: './side-confirm.component.html',
})
export class AppSideConfirmComponent implements OnInit {
  isLoading = true;
  confirmError = '';
  confirmSuccess = '';
  private readonly route = inject(ActivatedRoute);
  private readonly fifa21AuthService = inject(Fifa21AuthService);

  ngOnInit(): void {
    const token = this.route.snapshot.queryParamMap.get('token') ?? '';

    if (!token) {
      this.isLoading = false;
      this.confirmError = 'Token de confirmação não encontrado na URL.';
      return;
    }

    this.fifa21AuthService.confirmEmail(token).subscribe({
      next: (response) => {
        this.confirmSuccess = response.message || 'Conta confirmada com sucesso.';
        this.isLoading = false;
      },
      error: (error: unknown) => {
        this.confirmError = this.getErrorMessage(error);
        this.isLoading = false;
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

    return 'Falha ao confirmar o e-mail.';
  }
}
