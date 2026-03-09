import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { forkJoin } from 'rxjs';
import { MaterialModule } from 'src/app/material.module';
import { Fifa21AuthService } from 'src/app/services/fifa21-auth.service';
import {
  Fifa21PlayerService,
  PaginatedTeamsResponse,
  Player,
  TeamSummary,
} from 'src/app/services/fifa21-player.service';

@Component({
  selector: 'app-team-details',
  imports: [MaterialModule],
  templateUrl: './team-details.component.html',
  styleUrls: ['./team-details.component.scss'],
})
export class TeamDetailsComponent implements OnInit {
  teamName = '';
  team: TeamSummary | null = null;

  teamPlayers: Player[] = [];
  startingLineup: Player[] = [];
  lineupRows: Player[][] = [];
  topPlayers: Player[] = [];

  isLoading = false;
  errorMessage = '';

  private readonly fifa21PlayerService = inject(Fifa21PlayerService);
  private readonly fifa21AuthService = inject(Fifa21AuthService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  ngOnInit(): void {
    const routeTeamName = this.route.snapshot.paramMap.get('teamName') ?? '';
    this.teamName = decodeURIComponent(routeTeamName).trim();

    if (!this.teamName) {
      this.errorMessage = 'Time não informado.';
      return;
    }

    const selectedTeamFromState = this.router.getCurrentNavigation()?.extras.state?.[
      'selectedTeam'
    ] as TeamSummary | undefined;

    if (
      selectedTeamFromState &&
      this.normalizeTeamName(selectedTeamFromState.name) ===
        this.normalizeTeamName(this.teamName)
    ) {
      this.team = selectedTeamFromState;
    }

    this.loadTeamDetails(this.teamName);
  }

  goBackToTeams(): void {
    void this.router.navigate(['/teams']);
  }

  trackByPlayerId(_: number, player: Player): number {
    return player.id;
  }

  resolveTeamLogoUrl(teamLogo?: string): string {
    return this.fifa21PlayerService.getTeamLogoUrl(teamLogo);
  }

  resolveTeamFlagUrl(teamFlag?: string): string {
    return this.fifa21PlayerService.getFlagUrl(teamFlag);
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

  resolvePlayerPhotoUrl(player: Player): string {
    const mediaUrl = this.fifa21PlayerService.getSofifaMediaUrl(player.playerPhoto);
    if (mediaUrl) {
      return mediaUrl;
    }

    return this.fifa21PlayerService.getPlayerPhotoUrl(player.id);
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

  resolvePlayerPositionLabel(player: Player): string {
    const bestPosition = (player.bestPosition ?? '').trim().toUpperCase();
    if (bestPosition) {
      return bestPosition;
    }

    const position = (player.position ?? '').trim().toUpperCase();
    return position || '-';
  }

  resolvePlayerNameCompact(player: Player): string {
    const fullName = (player.name ?? '').trim();
    if (!fullName) {
      return '-';
    }

    const nameParts = fullName.split(/\s+/).filter((part) => !!part);
    if (nameParts.length <= 1) {
      return fullName;
    }

    const firstName = nameParts[0];
    const lastName = nameParts[nameParts.length - 1];
    return `${firstName[0]}. ${lastName}`;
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
    const startingXiLabel =
      Number.isFinite(team.startingXi) && team.startingXi > 0
        ? String(Math.round(team.startingXi))
        : '-';

    return `${startingXiLabel} / ${this.formatAverageAge(team.averageAge)}`;
  }

  resolveDomesticPrestige(team: TeamSummary): string {
    return String(this.scaleRatingToTen(team.overall));
  }

  resolveInternationalPrestige(team: TeamSummary): string {
    return String(this.scaleRatingToTen((team.overall + team.attack) / 2));
  }

  resolveTacticDepth(team: TeamSummary): string {
    return String(this.scaleRatingToTen(team.defence));
  }

  resolveTacticWidth(team: TeamSummary): string {
    return String(this.scaleRatingToTen(team.midfield));
  }

  resolvePlayersInBox(team: TeamSummary): string {
    return String(this.scaleRatingToTen(team.attack));
  }

  resolveCaptainName(): string {
    return this.topPlayers[0]?.name ?? '-';
  }

  resolveSetPiecePlayer(priorityIndex: number): string {
    return this.topPlayers[priorityIndex]?.name ?? this.resolveCaptainName();
  }

  isCaptain(player: Player): boolean {
    return this.topPlayers[0]?.id === player.id;
  }

  resolveLeagueLabel(team: TeamSummary): string {
    const leagueName = (team.league ?? '').trim();
    return leagueName || '-';
  }

  private loadTeamDetails(teamName: string): void {
    this.isLoading = true;
    this.errorMessage = '';

    forkJoin({
      players: this.fifa21PlayerService.getPlayersByTeam(teamName),
      teamsResponse: this.fifa21PlayerService.getTeams(1, 100, {
        search: teamName,
        sortBy: 'name',
        sortDirection: 'asc',
      }),
    }).subscribe({
      next: ({ players, teamsResponse }: { players: Player[]; teamsResponse: PaginatedTeamsResponse }) => {
        this.teamPlayers = players;

        const playersSortedByOverall = [...players].sort(
          (firstPlayer, secondPlayer) => secondPlayer.ova - firstPlayer.ova,
        );

        this.startingLineup = playersSortedByOverall.slice(0, 11);
        this.lineupRows = this.buildLineupRows(this.startingLineup);
        this.topPlayers = playersSortedByOverall.slice(0, 8);

        const matchedTeam = teamsResponse.teams.find(
          (team) => this.normalizeTeamName(team.name) === this.normalizeTeamName(teamName),
        );

        this.team =
          matchedTeam ?? this.team ?? this.buildFallbackTeamSummary(teamName, playersSortedByOverall);

        this.isLoading = false;
      },
      error: (error: unknown) => {
        this.errorMessage = this.mapError(error);
        this.lineupRows = [];
        this.isLoading = false;
      },
    });
  }

  private buildLineupRows(players: Player[]): Player[][] {
    if (!players.length) {
      return [];
    }

    const playersByOverall = [...players].sort(
      (firstPlayer, secondPlayer) => secondPlayer.ova - firstPlayer.ova,
    );

    const groupedPlayers = {
      attack: playersByOverall.filter(
        (player) => this.resolveLineupGroup(player) === 'attack',
      ),
      midfield: playersByOverall.filter(
        (player) => this.resolveLineupGroup(player) === 'midfield',
      ),
      defence: playersByOverall.filter(
        (player) => this.resolveLineupGroup(player) === 'defence',
      ),
      gk: playersByOverall.filter(
        (player) => this.resolveLineupGroup(player) === 'gk',
      ),
    };

    const usedPlayers = new Set<number>();

    const attackRow = this.takePlayersForRow(
      groupedPlayers.attack,
      playersByOverall,
      usedPlayers,
      2,
    );
    const midfieldRow = this.takePlayersForRow(
      groupedPlayers.midfield,
      playersByOverall,
      usedPlayers,
      4,
    );
    const defenceRow = this.takePlayersForRow(
      groupedPlayers.defence,
      playersByOverall,
      usedPlayers,
      4,
    );
    const gkRow = this.takePlayersForRow(
      groupedPlayers.gk,
      playersByOverall,
      usedPlayers,
      1,
    );

    return [attackRow, midfieldRow, defenceRow, gkRow].filter(
      (row) => row.length > 0,
    );
  }

  private takePlayersForRow(
    preferredPlayers: Player[],
    fallbackPlayers: Player[],
    usedPlayers: Set<number>,
    expectedPlayers: number,
  ): Player[] {
    const row: Player[] = [];

    for (const player of preferredPlayers) {
      if (row.length >= expectedPlayers) {
        break;
      }

      if (usedPlayers.has(player.id)) {
        continue;
      }

      usedPlayers.add(player.id);
      row.push(player);
    }

    if (row.length < expectedPlayers) {
      for (const player of fallbackPlayers) {
        if (row.length >= expectedPlayers) {
          break;
        }

        if (usedPlayers.has(player.id)) {
          continue;
        }

        usedPlayers.add(player.id);
        row.push(player);
      }
    }

    return row;
  }

  private resolveLineupGroup(
    player: Player,
  ): 'attack' | 'midfield' | 'defence' | 'gk' {
    const normalizedPosition = this.resolvePlayerPositionLabel(player);

    if (normalizedPosition === 'GK') {
      return 'gk';
    }

    const attackPositions = new Set([
      'ST',
      'CF',
      'LF',
      'RF',
      'LS',
      'RS',
      'LW',
      'RW',
    ]);

    if (attackPositions.has(normalizedPosition)) {
      return 'attack';
    }

    const defencePositions = new Set([
      'LB',
      'RB',
      'CB',
      'LCB',
      'RCB',
      'LWB',
      'RWB',
      'SW',
    ]);

    if (defencePositions.has(normalizedPosition)) {
      return 'defence';
    }

    return 'midfield';
  }

  private buildFallbackTeamSummary(teamName: string, players: Player[]): TeamSummary {
    const playersCount = players.length;
    const startingXiCount = Math.min(11, playersCount);
    const startingXi = players.slice(0, startingXiCount);
    const defaultRating = this.averageRounded(startingXi.map((player) => player.ova));

    return {
      name: teamName,
      teamLogo: players.find((player) => !!player.clubLogo)?.clubLogo ?? '',
      teamFlag: this.readTeamFlagUrl(players[0]),
      country: (players[0]?.nationality ?? '').trim() || '-',
      league: (players[0]?.league ?? '').trim() || '-',
      overall: defaultRating,
      attack: defaultRating,
      midfield: defaultRating,
      defence: defaultRating,
      transferBudget: 0,
      clubWorth: 0,
      players: playersCount,
      startingXi: startingXiCount,
      averageAge: this.averageWithPrecision(players.map((player) => player.age), 2),
    };
  }

  private readTeamFlagUrl(player?: Player): string {
    if (!player) {
      return '';
    }

    return (
      player.clubFlagPhoto ??
      player.clubFlag ??
      player.teamFlagPhoto ??
      player.teamFlag ??
      player.flagPhoto ??
      ''
    );
  }

  private averageRounded(values: number[]): number {
    const validValues = values.filter(
      (value) => Number.isFinite(value) && value > 0,
    );

    if (!validValues.length) {
      return 0;
    }

    const sum = validValues.reduce(
      (total, currentValue) => total + currentValue,
      0,
    );
    return Math.round(sum / validValues.length);
  }

  private averageWithPrecision(values: number[], precision: number): number {
    const validValues = values.filter(
      (value) => Number.isFinite(value) && value > 0,
    );

    if (!validValues.length) {
      return 0;
    }

    const sum = validValues.reduce(
      (total, currentValue) => total + currentValue,
      0,
    );

    return Number((sum / validValues.length).toFixed(precision));
  }

  private scaleRatingToTen(value: number): number {
    const normalizedValue = Number.isFinite(value) ? value : 0;
    return Math.max(1, Math.min(10, Math.round(normalizedValue / 10)));
  }

  private normalizeTeamName(teamName: string): string {
    return teamName.trim().toLowerCase();
  }

  private formatCompactEuro(value: number, divider: number, suffix: string): string {
    const compactValue = (value / divider).toFixed(1).replace(/\.0$/, '');
    return `€${compactValue}${suffix}`;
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

    return 'Falha ao carregar detalhes do time.';
  }
}
