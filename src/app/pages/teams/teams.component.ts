import { Component, OnInit, inject } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { MaterialModule } from 'src/app/material.module';
import {
  Fifa21PlayerService,
  PaginatedTeamsResponse,
  TeamSummary,
} from 'src/app/services/fifa21-player.service';
import { Fifa21AuthService } from 'src/app/services/fifa21-auth.service';
import { HttpErrorResponse } from '@angular/common/http';
import { PageEvent } from '@angular/material/paginator';
import { Sort, SortDirection } from '@angular/material/sort';
import { debounceTime, distinctUntilChanged } from 'rxjs';

@Component({
  selector: 'app-teams',
  imports: [MaterialModule, ReactiveFormsModule],
  templateUrl: './teams.component.html',
  styleUrls: ['./teams.component.scss'],
})
export class TeamsComponent implements OnInit {
  displayedColumns: string[] = [
    'name',
    'overall',
    'attack',
    'midfield',
    'defence',
    'transferBudget',
    'clubWorth',
    'players',
    'startingXiAverageAge',
  ];

  teams: TeamSummary[] = [];

  isLoading = false;
  isSearching = false;
  errorMessage = '';

  totalTeams = 0;
  pageIndex = 0;
  pageSize = 20;
  readonly pageSizeOptions = [10, 20, 50, 100];
  private readonly tableStateStorageKey = 'teams-table-state';

  sortActive = 'overall';
  sortDirection: SortDirection = 'desc';

  readonly searchControl = new FormControl('', { nonNullable: true });

  private readonly fifa21PlayerService = inject(Fifa21PlayerService);
  private readonly fifa21AuthService = inject(Fifa21AuthService);
  private readonly router = inject(Router);

  ngOnInit(): void {
    this.restoreTableStateFromStorage();
    this.loadTeams(this.pageIndex, this.pageSize);

    this.searchControl.valueChanges
      .pipe(debounceTime(250), distinctUntilChanged())
      .subscribe(() => this.applyFilters());
  }

  loadTeams(
    pageIndex = this.pageIndex,
    pageSize = this.pageSize,
    searchRequest = false,
  ): void {
    this.isLoading = true;
    this.isSearching = searchRequest;
    this.errorMessage = '';

    const search = this.searchControl.value.trim();
    const sortBy = this.sortActive;
    const sortDirection = this.sortDirection === 'asc' ? 'asc' : 'desc';

    this.fifa21PlayerService
      .getTeams(pageIndex + 1, pageSize, {
        search,
        sortBy,
        sortDirection,
      })
      .subscribe({
      next: (response: PaginatedTeamsResponse) => {
        this.pageIndex = pageIndex;
        this.pageSize = pageSize;
        this.totalTeams = response.total;
        this.teams = response.teams;
        this.persistTableState(this.pageIndex, this.pageSize);

        this.isLoading = false;
        this.isSearching = false;
      },
      error: (error: unknown) => {
        this.errorMessage = this.mapError(error);
        this.isLoading = false;
        this.isSearching = false;
      },
    });
  }

  applyFilters(): void {
    this.pageIndex = 0;
    this.persistTableState(this.pageIndex, this.pageSize);
    this.loadTeams(this.pageIndex, this.pageSize, true);
  }

  onPageChange(event: PageEvent): void {
    this.persistTableState(event.pageIndex, event.pageSize);
    this.loadTeams(event.pageIndex, event.pageSize);
  }

  onSortChange(sort: Sort): void {
    this.sortActive = sort.active;
    this.sortDirection = sort.direction || 'desc';
    this.persistTableState(this.pageIndex, this.pageSize);
    this.loadTeams(this.pageIndex, this.pageSize);
  }

  clearSearch(): void {
    if (!this.searchControl.value.trim()) {
      return;
    }

    this.searchControl.setValue('');
  }

  onTeamSelect(team: TeamSummary): void {
    this.persistTableState(this.pageIndex, this.pageSize);
    void this.router.navigate(['/teams', team.name], {
      state: { selectedTeam: team },
    });
  }

  trackByTeamName(_: number, team: TeamSummary): string {
    return team.name;
  }

  onTeamLogoError(event: Event, teamLogo?: string): void {
    const imageElement = event.target as HTMLImageElement;

    const fallbackUrl = this.fifa21PlayerService.getTeamLogoFallbackUrl(teamLogo);

    if (fallbackUrl && imageElement.dataset['fallbackApplied'] !== 'true') {
      imageElement.dataset['fallbackApplied'] = 'true';
      imageElement.src = fallbackUrl;
      return;
    }

    imageElement.style.display = 'none';
  }

  onTeamFlagError(event: Event, flagUrl?: string): void {
    const imageElement = event.target as HTMLImageElement;
    const fallbackUrl = this.fifa21PlayerService.getFlagFallbackUrl(flagUrl);

    if (fallbackUrl && imageElement.dataset['fallbackApplied'] !== 'true') {
      imageElement.dataset['fallbackApplied'] = 'true';
      imageElement.src = fallbackUrl;
      return;
    }

    imageElement.style.display = 'none';
  }

  resolveTeamLogoUrl(teamLogo?: string): string {
    return this.fifa21PlayerService.getTeamLogoUrl(teamLogo);
  }

  resolveTeamFlagUrl(teamFlag?: string): string {
    return this.fifa21PlayerService.getFlagUrl(teamFlag);
  }

  formatRating(value: number): string {
    if (!Number.isFinite(value) || value <= 0) {
      return '-';
    }

    return String(Math.round(value));
  }

  formatMoney(value: number): string {
    if (!Number.isFinite(value) || value <= 0) {
      return '-';
    }

    if (value >= 1_000_000_000) {
      return this.formatCompactEuro(value, 1_000_000_000, 'B');
    }

    if (value >= 1_000_000) {
      return this.formatCompactEuro(value, 1_000_000, 'M');
    }

    if (value >= 1_000) {
      return this.formatCompactEuro(value, 1_000, 'K');
    }

    return `€${Math.round(value)}`;
  }

  formatAverageAge(value: number): string {
    if (!Number.isFinite(value) || value <= 0) {
      return '-';
    }

    return value.toFixed(2);
  }

  formatStartingXiAverageAge(team: TeamSummary): string {
    const startingXiLabel = Number.isFinite(team.startingXi) && team.startingXi > 0
      ? String(Math.round(team.startingXi))
      : '-';

    return `${startingXiLabel} / ${this.formatAverageAge(team.averageAge)}`;
  }

  resolveLeagueLabel(team: TeamSummary): string {
    const leagueName = (team.league ?? '').trim();
    return leagueName || '-';
  }

  private formatCompactEuro(value: number, divider: number, suffix: string): string {
    const compactValue = (value / divider).toFixed(1).replace(/\.0$/, '');
    return `€${compactValue}${suffix}`;
  }

  private restoreTableStateFromStorage(): void {
    const rawState = sessionStorage.getItem(this.tableStateStorageKey);
    if (!rawState) {
      return;
    }

    let parsedState: {
      pageIndex?: unknown;
      pageSize?: unknown;
      search?: unknown;
      sortActive?: unknown;
      sortDirection?: unknown;
    };

    try {
      parsedState = JSON.parse(rawState) as {
        pageIndex?: unknown;
        pageSize?: unknown;
        search?: unknown;
        sortActive?: unknown;
        sortDirection?: unknown;
      };
    } catch {
      return;
    }

    const parsedPage = Number(parsedState.pageIndex);
    if (Number.isFinite(parsedPage) && parsedPage >= 0) {
      this.pageIndex = parsedPage;
    }

    const parsedPageSize = Number(parsedState.pageSize);
    if (
      Number.isFinite(parsedPageSize) &&
      parsedPageSize > 0 &&
      this.pageSizeOptions.includes(parsedPageSize)
    ) {
      this.pageSize = parsedPageSize;
    }

    const parsedSearch =
      typeof parsedState.search === 'string' ? parsedState.search : '';
    this.searchControl.setValue(parsedSearch, { emitEvent: false });

    const parsedSortActive =
      typeof parsedState.sortActive === 'string' && parsedState.sortActive.trim()
        ? parsedState.sortActive
        : this.sortActive;

    const parsedSortDirection =
      parsedState.sortDirection === 'asc' || parsedState.sortDirection === 'desc'
        ? parsedState.sortDirection
        : this.sortDirection;

    this.sortActive = parsedSortActive;
    this.sortDirection = parsedSortDirection;
  }

  private persistTableState(pageIndex: number, pageSize: number): void {
    sessionStorage.setItem(
      this.tableStateStorageKey,
      JSON.stringify({
        pageIndex,
        pageSize,
        search: this.searchControl.value.trim(),
        sortActive: this.sortActive,
        sortDirection: this.sortDirection,
      }),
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

    return 'Falha ao carregar teams.';
  }
}
