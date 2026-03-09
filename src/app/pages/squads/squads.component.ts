import { Component, OnInit, inject } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { MaterialModule } from 'src/app/material.module';
import { Fifa21PlayerService, Player } from 'src/app/services/fifa21-player.service';
import { Fifa21AuthService } from 'src/app/services/fifa21-auth.service';
import { HttpErrorResponse } from '@angular/common/http';

@Component({
  selector: 'app-squads',
  imports: [MaterialModule, ReactiveFormsModule],
  templateUrl: './squads.component.html',
  styleUrls: ['./squads.component.scss'],
})
export class SquadsComponent implements OnInit {
  displayedColumns: string[] = ['photo', 'name', 'club', 'bestPosition', 'ova', 'nationality'];

  squad: Player[] = [];
  filteredSquad: Player[] = [];

  isLoading = false;
  errorMessage = '';

  readonly searchControl = new FormControl('', { nonNullable: true });
  readonly positionControl = new FormControl('all', { nonNullable: true });

  positionOptions: string[] = ['all'];

  private readonly fifa21PlayerService = inject(Fifa21PlayerService);
  private readonly fifa21AuthService = inject(Fifa21AuthService);
  private readonly router = inject(Router);

  ngOnInit(): void {
    this.loadSquad();

    this.searchControl.valueChanges.subscribe(() => this.applyFilters());
    this.positionControl.valueChanges.subscribe(() => this.applyFilters());
  }

  loadSquad(): void {
    this.isLoading = true;
    this.errorMessage = '';

    this.fifa21PlayerService.getBestSquad().subscribe({
      next: (players: Player[]) => {
        this.squad = players;
        this.positionOptions = [
          'all',
          ...Array.from(new Set(this.squad.map((player) => player.bestPosition))).sort(),
        ];
        this.applyFilters();
        this.isLoading = false;
      },
      error: (error: unknown) => {
        this.errorMessage = this.mapError(error);
        this.isLoading = false;
      },
    });
  }

  applyFilters(): void {
    const searchValue = this.searchControl.value.trim().toLowerCase();
    const selectedPosition = this.positionControl.value;

    this.filteredSquad = this.squad.filter((player) => {
      const matchesSearch =
        !searchValue ||
        player.name.toLowerCase().includes(searchValue) ||
        player.club.toLowerCase().includes(searchValue);

      const matchesPosition =
        selectedPosition === 'all' || player.bestPosition === selectedPosition;

      return matchesSearch && matchesPosition;
    });
  }

  trackById(_: number, player: Player): number {
    return player.id;
  }

  onPlayerImageError(event: Event, player: Player): void {
    const imageElement = event.target as HTMLImageElement;

    const fallbackUrl = this.fifa21PlayerService.getPlayerPhotoFallbackUrl(
      player.playerPhoto,
    );

    if (fallbackUrl && imageElement.dataset['fallbackApplied'] !== 'true') {
      imageElement.dataset['fallbackApplied'] = 'true';
      imageElement.src = fallbackUrl;
      return;
    }

    imageElement.src = '/assets/images/profile/user-1.jpg';
  }

  onClubLogoError(event: Event, clubLogo?: string): void {
    const imageElement = event.target as HTMLImageElement;

    const fallbackUrl = this.fifa21PlayerService.getTeamLogoFallbackUrl(clubLogo);

    if (fallbackUrl && imageElement.dataset['fallbackApplied'] !== 'true') {
      imageElement.dataset['fallbackApplied'] = 'true';
      imageElement.src = fallbackUrl;
      return;
    }

    imageElement.style.display = 'none';
  }

  onTeamFlagError(event: Event, player: Player): void {
    const imageElement = event.target as HTMLImageElement;
    const teamFlagUrl = this.readTeamFlagUrl(player);
    const fallbackUrl = this.fifa21PlayerService.getFlagFallbackUrl(teamFlagUrl);

    if (fallbackUrl && imageElement.dataset['fallbackApplied'] !== 'true') {
      imageElement.dataset['fallbackApplied'] = 'true';
      imageElement.src = fallbackUrl;
      return;
    }

    imageElement.style.display = 'none';
  }

  onFlagError(event: Event, flagUrl?: string): void {
    const imageElement = event.target as HTMLImageElement;

    const fallbackUrl = this.fifa21PlayerService.getFlagFallbackUrl(flagUrl);

    if (fallbackUrl && imageElement.dataset['fallbackApplied'] !== 'true') {
      imageElement.dataset['fallbackApplied'] = 'true';
      imageElement.src = fallbackUrl;
      return;
    }

    imageElement.style.display = 'none';
  }

  resolvePlayerPhotoUrl(player: Player): string {
    const primaryUrl = this.fifa21PlayerService.getSofifaMediaUrl(player.playerPhoto);
    if (primaryUrl) {
      return primaryUrl;
    }

    if (!player?.id) {
      return '/assets/images/profile/user-1.jpg';
    }

    return this.fifa21PlayerService.getPlayerPhotoUrl(player.id);
  }

  resolveTeamLogoUrl(player: Player): string {
    return this.fifa21PlayerService.getTeamLogoUrl(player.clubLogo);
  }

  resolveTeamFlagUrl(player: Player): string {
    return this.fifa21PlayerService.getFlagUrl(this.readTeamFlagUrl(player));
  }

  resolveFlagUrl(player: Player): string {
    return this.fifa21PlayerService.getFlagUrl(player.flagPhoto);
  }

  private readTeamFlagUrl(player: Player): string {
    return (
      player.clubFlagPhoto ??
      player.clubFlag ??
      player.teamFlagPhoto ??
      player.teamFlag ??
      ''
    );
  }

  private mapError(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      if (error.status === 401) {
        this.fifa21AuthService.logout();
        void this.router.navigate(['/authentication/login']);
        return 'Sessão inválida. Faça login novamente.';
      }

      if (error.status === 0) {
        return 'Não foi possível conectar ao FIFA21 API em http://localhost:3000.';
      }
    }

    return 'Falha ao carregar squad.';
  }
}
