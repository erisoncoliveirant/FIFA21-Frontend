import { Component, OnInit, inject } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { MaterialModule } from 'src/app/material.module';
import {
  Fifa21PlayerService,
  Player,
  PlayerDetails,
  PlayerDetailStat,
  PlayerPositionRating,
  PaginatedPlayersResponse,
} from 'src/app/services/fifa21-player.service';
import { Fifa21AuthService } from 'src/app/services/fifa21-auth.service';
import { HttpErrorResponse } from '@angular/common/http';
import { PageEvent } from '@angular/material/paginator';
import { Sort, SortDirection } from '@angular/material/sort';
import { debounceTime, distinctUntilChanged } from 'rxjs';

@Component({
  selector: 'app-players',
  imports: [MaterialModule, ReactiveFormsModule],
  templateUrl: './players.component.html',
  styleUrls: ['./players.component.scss'],
})
export class PlayersComponent implements OnInit {
  displayedColumns: string[] = [
    'name',
    'age',
    'overallRating',
    'potential',
    'teamContract',
    'value',
    'wage',
    'total',
  ];

  players: Player[] = [];
  filteredPlayers: Player[] = [];

  isLoading = false;
  isSearching = false;
  errorMessage = '';

  selectedPlayer: Player | null = null;
  selectedPlayerDetails: PlayerDetails | null = null;
  detailsLoading = false;
  detailsErrorMessage = '';

  selectedTopStats: { label: string; value: number }[] = [];
  selectedStatGroups: { label: string; stats: PlayerDetailStat[] }[] = [];
  selectedPositionRatings: PlayerPositionRating[] = [];

  totalPlayers = 0;
  pageIndex = 0;
  pageSize = 20;
  readonly pageSizeOptions = [10, 20, 50, 100];
  private readonly tableStateStorageKey = 'players-table-state';

  sortActive = 'overallRating';
  sortDirection: SortDirection = 'desc';

  readonly searchControl = new FormControl('', { nonNullable: true });
  readonly positionControl = new FormControl<string[]>([], { nonNullable: true });

  positionOptions: string[] = [];
  private serverPositions: string[] = [];

  private readonly fifa21PlayerService = inject(Fifa21PlayerService);
  private readonly fifa21AuthService = inject(Fifa21AuthService);
  private readonly router = inject(Router);

  ngOnInit(): void {
    this.restorePaginationFromStorage();
    this.loadPositionOptions();
    this.loadPlayers(this.pageIndex, this.pageSize);

    this.searchControl.valueChanges
      .pipe(debounceTime(300), distinctUntilChanged())
      .subscribe(() => this.applyFilters());
    this.positionControl.valueChanges
      .pipe(distinctUntilChanged())
      .subscribe(() => this.applyFilters());
  }

  loadPlayers(
    pageIndex = this.pageIndex,
    pageSize = this.pageSize,
    searchRequest = false,
  ): void {
    this.isLoading = true;
    this.isSearching = searchRequest;
    this.errorMessage = '';

    const search = this.searchControl.value.trim();
    const selectedPositions = this.normalizePositionList(this.positionControl.value);
    const sortBy = this.sortActive;
    const sortDirection = this.sortDirection === 'asc' ? 'asc' : 'desc';

    this.fifa21PlayerService
      .getPlayers(pageIndex + 1, pageSize, {
        search,
        positions: selectedPositions,
        sortBy,
        sortDirection,
      })
      .subscribe({
      next: (response: PaginatedPlayersResponse) => {
        this.pageIndex = pageIndex;
        this.pageSize = pageSize;
        this.totalPlayers = response.total;
        this.players = response.players;
        this.filteredPlayers = [...response.players];

        const fallbackPositions = this.normalizePositionList(
          this.players.map((player) => player.bestPosition),
        );
        const basePositions = this.serverPositions.length
          ? this.serverPositions
          : fallbackPositions;

        this.positionOptions = this.withSelectedPositions(basePositions, selectedPositions);
        this.persistPaginationState(this.pageIndex, this.pageSize);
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
    this.persistPaginationState(this.pageIndex, this.pageSize);
    this.loadPlayers(this.pageIndex, this.pageSize, true);
  }

  onPageChange(event: PageEvent): void {
    this.persistPaginationState(event.pageIndex, event.pageSize);
    this.loadPlayers(event.pageIndex, event.pageSize);
  }

  onSortChange(sort: Sort): void {
    this.sortActive = sort.active;
    this.sortDirection = sort.direction || 'desc';
    this.persistPaginationState(this.pageIndex, this.pageSize);
    this.loadPlayers(this.pageIndex, this.pageSize);
  }

  onPlayerSelect(player: Player): void {
    this.persistPaginationState(this.pageIndex, this.pageSize);
    void this.router.navigate(['/players', player.id]);
  }

  clearSearch(): void {
    if (!this.searchControl.value.trim()) {
      return;
    }

    this.searchControl.setValue('');
  }

  private restorePaginationFromStorage(): void {
    const rawState = sessionStorage.getItem(this.tableStateStorageKey);
    if (!rawState) {
      return;
    }

    let parsedState: {
      pageIndex?: unknown;
      pageSize?: unknown;
      search?: unknown;
      position?: unknown;
      positions?: unknown;
      sortActive?: unknown;
      sortDirection?: unknown;
    };

    try {
      parsedState = JSON.parse(rawState) as {
        pageIndex?: unknown;
        pageSize?: unknown;
        search?: unknown;
        position?: unknown;
        positions?: unknown;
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

    const parsedPositionsFromArray = Array.isArray(parsedState.positions)
      ? parsedState.positions.filter((position): position is string => typeof position === 'string')
      : [];

    const parsedLegacyPosition =
      typeof parsedState.position === 'string' &&
      parsedState.position.trim() &&
      parsedState.position.trim().toLowerCase() !== 'all'
        ? [parsedState.position]
        : [];

    const parsedPositions = this.normalizePositionList([
      ...parsedPositionsFromArray,
      ...parsedLegacyPosition,
    ]);

    this.positionControl.setValue(parsedPositions, { emitEvent: false });

    this.positionOptions = this.withSelectedPositions(this.serverPositions, parsedPositions);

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

  private persistPaginationState(pageIndex: number, pageSize: number): void {
    sessionStorage.setItem(
      this.tableStateStorageKey,
      JSON.stringify({
        pageIndex,
        pageSize,
        search: this.searchControl.value.trim(),
        positions: this.normalizePositionList(this.positionControl.value),
        sortActive: this.sortActive,
        sortDirection: this.sortDirection,
      }),
    );
  }

  private loadPositionOptions(): void {
    this.fifa21PlayerService.getAvailablePositions().subscribe({
      next: (positions: string[]) => {
        this.serverPositions = this.normalizePositionList(positions);
        this.positionOptions = this.withSelectedPositions(
          this.serverPositions,
          this.normalizePositionList(this.positionControl.value),
        );
      },
      error: () => {
        this.serverPositions = [];
      },
    });
  }

  private normalizePositionList(positions: string[]): string[] {
    return Array.from(
      new Set(
        positions
          .map((position) => (position ?? '').trim().toUpperCase())
          .filter((position) => !!position),
      ),
    ).sort();
  }

  private withSelectedPositions(basePositions: string[], selectedPositions: string[]): string[] {
    const positions = new Set(basePositions);

    for (const selectedPosition of selectedPositions) {
      positions.add(selectedPosition.toUpperCase());
    }

    return Array.from(positions).sort();
  }

  clearSelectedPlayer(): void {
    this.selectedPlayer = null;
    this.selectedPlayerDetails = null;
    this.detailsLoading = false;
    this.detailsErrorMessage = '';
    this.clearSelectedDetailsCollections();
  }

  isSelectedPlayer(player: Player): boolean {
    return this.selectedPlayer?.id === player.id;
  }

  resolveSelectedPlayerPhotoUrl(): string {
    const detailsPhotoUrl = this.selectedPlayerDetails?.photos?.playerPhoto;
    if (detailsPhotoUrl) {
      return this.fifa21PlayerService.getSofifaMediaUrl(detailsPhotoUrl);
    }

    if (this.selectedPlayer) {
      return this.resolvePlayerPhotoUrl(this.selectedPlayer);
    }

    return '/assets/images/profile/user-1.jpg';
  }

  resolveSelectedClubLogoUrl(): string {
    const detailsClubLogoUrl = this.selectedPlayerDetails?.photos?.clubLogo;
    if (detailsClubLogoUrl) {
      return this.fifa21PlayerService.getSofifaMediaUrl(detailsClubLogoUrl);
    }

    if (this.selectedPlayer) {
      return this.resolveTeamLogoUrl(this.selectedPlayer);
    }

    return '';
  }

  resolveSelectedFlagUrl(): string {
    const detailsFlagUrl = this.selectedPlayerDetails?.photos?.flagPhoto;
    if (detailsFlagUrl) {
      return this.fifa21PlayerService.getFlagUrl(detailsFlagUrl);
    }

    if (this.selectedPlayer) {
      return this.resolveFlagUrl(this.selectedPlayer);
    }

    return '';
  }

  resolveSelectedOverall(): string {
    const overallFromDetails = this.selectedPlayerDetails?.overall ?? 0;
    if (overallFromDetails > 0) {
      return String(overallFromDetails);
    }

    if (this.selectedPlayer) {
      const overallFromList = this.resolveOverallRating(this.selectedPlayer);
      if (overallFromList !== null && overallFromList > 0) {
        return String(overallFromList);
      }
    }

    return '-';
  }

  resolveSelectedPotential(): string {
    const potentialFromDetails = this.selectedPlayerDetails?.potential ?? 0;
    if (potentialFromDetails > 0) {
      return String(potentialFromDetails);
    }

    if (this.selectedPlayer) {
      const potentialFromList = this.resolvePotential(this.selectedPlayer);
      if (potentialFromList !== null && potentialFromList > 0) {
        return String(potentialFromList);
      }
    }

    return '-';
  }

  resolveSelectedTotalStats(): string {
    const totalFromDetails = this.selectedPlayerDetails?.totalStats ?? 0;
    if (totalFromDetails > 0) {
      return String(totalFromDetails);
    }

    if (this.selectedPlayer) {
      return this.resolveTotalLabel(this.selectedPlayer);
    }

    return '-';
  }

  resolveDisplayValue(value: string | number | null | undefined): string {
    if (typeof value === 'number') {
      return Number.isFinite(value) && value > 0 ? String(value) : '-';
    }

    if (typeof value === 'string') {
      const cleanedValue = value.trim();
      return cleanedValue || '-';
    }

    return '-';
  }

  onSelectedPlayerPhotoError(event: Event): void {
    const imageElement = event.target as HTMLImageElement;

    const fallbackUrl = this.fifa21PlayerService.getPlayerPhotoFallbackUrl(
      imageElement.src,
    );

    if (fallbackUrl && imageElement.dataset['fallbackApplied'] !== 'true') {
      imageElement.dataset['fallbackApplied'] = 'true';
      imageElement.src = fallbackUrl;
      return;
    }

    imageElement.src = '/assets/images/profile/user-1.jpg';
  }

  onSelectedClubLogoError(event: Event): void {
    if (!this.selectedPlayer) {
      (event.target as HTMLImageElement).style.removeProperty('display');
      return;
    }

    this.onClubLogoError(event, this.selectedPlayer);
  }

  onSelectedFlagError(event: Event): void {
    if (!this.selectedPlayer) {
      (event.target as HTMLImageElement).style.removeProperty('display');
      return;
    }

    this.onFlagError(event, this.selectedPlayer);
  }

  private applySorting(): void {
    if (!this.sortActive || !this.sortDirection) {
      return;
    }

    const direction = this.sortDirection === 'asc' ? 1 : -1;

    this.filteredPlayers = [...this.filteredPlayers].sort((first, second) => {
      const firstValue = this.readSortableValue(first, this.sortActive);
      const secondValue = this.readSortableValue(second, this.sortActive);

      if (firstValue < secondValue) {
        return -1 * direction;
      }

      if (firstValue > secondValue) {
        return 1 * direction;
      }

      return 0;
    });
  }

  private readSortableValue(player: Player, key: string): string | number {
    const playerRecord = player as unknown as Record<string, unknown>;

    switch (key) {
      case 'name':
        return this.resolveShirtName(player).toLowerCase();
      case 'age':
        return this.readFirstNumber(playerRecord, ['age']) ?? 0;
      case 'overallRating':
        return this.resolveOverallRating(player) ?? 0;
      case 'potential':
        return this.resolvePotential(player) ?? 0;
      case 'teamContract':
        return this.resolveTeamAndContract(player).toLowerCase();
      case 'value':
        return this.resolveValueAmount(player) ?? 0;
      case 'wage':
        return this.resolveWageAmount(player) ?? 0;
      case 'total':
        return this.resolveTotal(player) ?? 0;
      default:
        break;
    }

    const value = (player as unknown as Record<string, unknown>)[key];
    if (typeof value === 'number') {
      return value;
    }

    if (typeof value === 'string') {
      return value.toLowerCase();
    }

    return '';
  }

  trackById(_: number, player: Player): number {
    return player.id;
  }

  onMediaLoad(event: Event): void {
    const imageElement = event.target as HTMLImageElement;
    imageElement.style.removeProperty('display');
  }

  onPlayerImageError(event: Event, player: Player): void {
    const imageElement = event.target as HTMLImageElement;

    const fallbackUrl = this.fifa21PlayerService.getPlayerPhotoFallbackUrl(
      this.readPlayerPhotoUrl(player),
    );

    if (fallbackUrl && imageElement.dataset['fallbackApplied'] !== 'true') {
      imageElement.dataset['fallbackApplied'] = 'true';
      imageElement.src = fallbackUrl;
      return;
    }

    imageElement.src = '/assets/images/profile/user-1.jpg';
  }

  onClubLogoError(event: Event, player: Player): void {
    const imageElement = event.target as HTMLImageElement;

    const fallbackUrl = this.fifa21PlayerService.getTeamLogoFallbackUrl(
      this.resolveTeamLogoUrl(player),
    );

    if (fallbackUrl && imageElement.dataset['fallbackApplied'] !== 'true') {
      imageElement.dataset['fallbackApplied'] = 'true';
      imageElement.src = fallbackUrl;
      imageElement.style.removeProperty('display');
      return;
    }

    imageElement.style.removeProperty('display');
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

    imageElement.style.removeProperty('display');
  }

  onFlagError(event: Event, player: Player): void {
    const imageElement = event.target as HTMLImageElement;

    const fallbackUrl = this.fifa21PlayerService.getFlagFallbackUrl(
      this.readNationalityFlagUrl(player),
    );

    if (fallbackUrl && imageElement.dataset['fallbackApplied'] !== 'true') {
      imageElement.dataset['fallbackApplied'] = 'true';
      imageElement.src = fallbackUrl;
      return;
    }

    imageElement.style.removeProperty('display');
  }

  resolvePlayerPhotoUrl(player: Player): string {
    const primaryUrl = this.fifa21PlayerService.getSofifaMediaUrl(
      this.readPlayerPhotoUrl(player),
    );
    if (primaryUrl) {
      return primaryUrl;
    }

    if (!player?.id) {
      return '/assets/images/profile/user-1.jpg';
    }

    return this.fifa21PlayerService.getPlayerPhotoUrl(player.id);
  }

  resolveTeamLogoUrl(player: Player): string {
    const teamIdFromPlayerPhoto = this.extractTeamIdFromPlayerPhotoUrl(
      this.readPlayerPhotoUrl(player),
    );

    if (teamIdFromPlayerPhoto) {
      return this.buildTeamMetaUrl(teamIdFromPlayerPhoto);
    }

    const teamId = this.readTeamId(player);
    if (teamId) {
      return this.buildTeamMetaUrl(teamId);
    }

    const directLogoUrl = this.readTeamLogoUrl(player);
    if (directLogoUrl) {
      return this.fifa21PlayerService.getSofifaMediaUrl(directLogoUrl);
    }

    const directFlagUrl = this.readTeamFlagUrl(player);
    if (directFlagUrl) {
      return this.fifa21PlayerService.getSofifaMediaUrl(directFlagUrl);
    }

    return '';
  }

  resolveTeamFlagUrl(player: Player): string {
    const teamFlagSourceUrl = this.readTeamFlagUrl(player);
    if (teamFlagSourceUrl) {
      return this.fifa21PlayerService.getFlagUrl(teamFlagSourceUrl);
    }

    const teamId = this.readTeamId(player);
    if (teamId) {
      return this.buildTeamMetaUrl(teamId);
    }

    return '';
  }

  shouldShowTeamFlag(player: Player): boolean {
    const teamFlagUrl = this.resolveTeamFlagUrl(player);
    if (!teamFlagUrl) {
      return false;
    }

    return teamFlagUrl !== this.resolveTeamLogoUrl(player);
  }

  resolveFlagUrl(player: Player): string {
    return this.fifa21PlayerService.getFlagUrl(this.readNationalityFlagUrl(player));
  }

  resolveShirtName(player: Player): string {
    const shirtName = this.readFirstString(
      player as unknown as Record<string, unknown>,
      [
        'shirtName',
        'shirt_name',
        'knownAs',
        'known_as',
        'shortName',
        'short_name',
        'commonName',
        'common_name',
      ],
    );

    return shirtName || player.name;
  }

  resolveShirtNumber(player: Player): string {
    const playerRecord = player as unknown as Record<string, unknown>;

    const shirtNumber = this.readFirstId(playerRecord, [
      'shirtNumber',
      'shirt_number',
      'jerseyNumber',
      'jersey_number',
      'kitNumber',
      'kit_number',
      'squadNumber',
      'squad_number',
      'number',
    ]);

    if (shirtNumber) {
      return shirtNumber;
    }

    const teamContract = playerRecord['teamContract'];
    if (teamContract && typeof teamContract === 'object') {
      return (
        this.readFirstId(teamContract as Record<string, unknown>, [
          'shirtNumber',
          'shirt_number',
          'jerseyNumber',
          'jersey_number',
        ]) || '-'
      );
    }

    return '-';
  }

  resolveNationalityLabel(player: Player): string {
    if (typeof player.nationality === 'string' && player.nationality.trim()) {
      return player.nationality;
    }

    const nationalityValue = (player as unknown as Record<string, unknown>)[
      'nationality'
    ];

    if (nationalityValue && typeof nationalityValue === 'object') {
      return (
        this.readFirstString(nationalityValue as Record<string, unknown>, [
          'name',
          'label',
          'country',
          'countryName',
          'country_name',
        ]) || '-'
      );
    }

    return '-';
  }

  resolvePositionLabel(player: Player): string {
    const playerRecord = player as unknown as Record<string, unknown>;

    const resolvedPosition = this.readFirstString(playerRecord, [
      'position',
      'bestPosition',
      'best_position',
      'preferredPosition',
      'preferred_position',
    ]);

    return resolvedPosition || '-';
  }

  resolveOverallRating(player: Player): number | null {
    const playerRecord = player as unknown as Record<string, unknown>;

    return this.readFirstNumber(playerRecord, [
      'ova',
      'overallRating',
      'overall_rating',
      'overall',
      'OVA',
    ]);
  }

  resolvePotential(player: Player): number | null {
    const playerRecord = player as unknown as Record<string, unknown>;

    return this.readFirstNumber(playerRecord, [
      'pot',
      'potential',
      'potentialRating',
      'potential_rating',
      'POT',
    ]);
  }

  resolveTeamAndContract(player: Player): string {
    const playerRecord = player as unknown as Record<string, unknown>;

    const rawTeamAndContract = this.readFirstString(playerRecord, [
      'teamAndContract',
      'team_and_contract',
      'teamContract',
      'team_contract',
      'Team & Contract',
      'team & contract',
    ]);

    if (rawTeamAndContract) {
      return rawTeamAndContract.replace(/\s+/g, ' ').trim();
    }

    return player.club || '-';
  }

  resolveTeamLabel(player: Player): string {
    const { team } = this.parseTeamAndContract(this.resolveTeamAndContract(player));
    return team || player.club || '-';
  }

  resolveContractLabel(player: Player): string {
    const { contract } = this.parseTeamAndContract(this.resolveTeamAndContract(player));
    return contract;
  }

  resolveValue(player: Player): string {
    const amount = this.resolveValueAmount(player);
    if (amount !== null) {
      return this.formatEuroCompact(amount);
    }

    const playerRecord = player as unknown as Record<string, unknown>;
    const rawValue = this.readFirstString(playerRecord, [
      'value',
      'Value',
      'marketValue',
      'market_value',
      'valueLabel',
      'value_label',
    ]);

    return rawValue || '-';
  }

  resolveWage(player: Player): string {
    const amount = this.resolveWageAmount(player);
    if (amount !== null) {
      return this.formatEuroCompact(amount);
    }

    const playerRecord = player as unknown as Record<string, unknown>;
    const rawWage = this.readFirstString(playerRecord, [
      'wage',
      'Wage',
      'wageLabel',
      'wage_label',
    ]);

    return rawWage || '-';
  }

  resolveTotal(player: Player): number | null {
    const playerRecord = player as unknown as Record<string, unknown>;

    return this.readFirstNumber(playerRecord, [
      'total',
      'totalStats',
      'total_stats',
      'totalStat',
      'total_stat',
      'Total',
      'Total Stats',
    ]);
  }

  resolveTotalLabel(player: Player): string {
    const total = this.resolveTotal(player);
    if (total === null) {
      return '-';
    }

    return String(Math.round(total));
  }

  private readPlayerPhotoUrl(player: Player): string {
    return player.playerPhoto ?? player.player_photo ?? '';
  }

  private readTeamLogoUrl(player: Player): string {
    const directLogoUrl = this.readFirstString(
      player as unknown as Record<string, unknown>,
      [
        'clubLogo',
        'club_logo',
        'teamLogo',
        'team_logo',
        'clubBadge',
        'club_badge',
        'teamBadge',
        'team_badge',
        'crest',
        'crestUrl',
        'crest_url',
        'logo',
        'logoUrl',
        'logo_url',
        'image',
        'imageUrl',
        'image_url',
      ],
    );

    if (directLogoUrl) {
      return directLogoUrl;
    }

    const clubValue = (player as unknown as Record<string, unknown>)['club'];
    if (clubValue && typeof clubValue === 'object') {
      return this.readFirstString(clubValue as Record<string, unknown>, [
        'logo',
        'logoUrl',
        'logo_url',
        'crest',
        'crestUrl',
        'crest_url',
        'badge',
        'badgeUrl',
        'badge_url',
        'clubLogo',
        'club_logo',
      ]);
    }

    return '';
  }

  private readTeamFlagUrl(player: Player): string {
    const directFlagUrl = this.readFirstString(
      player as unknown as Record<string, unknown>,
      [
        'clubFlagPhoto',
        'clubFlag',
        'teamFlagPhoto',
        'teamFlag',
        'club_flag_photo',
        'club_flag',
        'team_flag_photo',
        'team_flag',
        'clubCountryFlag',
        'club_country_flag',
        'clubNationalityFlag',
        'club_nationality_flag',
        'clubNationFlag',
        'club_nation_flag',
      ],
    );

    if (directFlagUrl) {
      return directFlagUrl;
    }

    const clubValue = (player as unknown as Record<string, unknown>)['club'];
    if (!clubValue || typeof clubValue !== 'object') {
      return '';
    }

    const clubRecord = clubValue as Record<string, unknown>;
    const clubFlagUrl = this.readFirstString(clubRecord, [
      'flag',
      'flagPhoto',
      'flag_photo',
      'countryFlag',
      'country_flag',
      'nationFlag',
      'nation_flag',
    ]);

    if (clubFlagUrl) {
      return clubFlagUrl;
    }

    const countryValue = clubRecord['country'];
    if (!countryValue || typeof countryValue !== 'object') {
      return '';
    }

    return this.readFirstString(countryValue as Record<string, unknown>, [
      'flag',
      'flagPhoto',
      'flag_photo',
    ]);
  }

  private readTeamId(player: Player): string {
    const playerRecord = player as unknown as Record<string, unknown>;

    const directId = this.readFirstId(playerRecord, [
      'clubId',
      'club_id',
      'teamId',
      'team_id',
      'clubID',
      'teamID',
      'clubid',
      'teamid',
      'clubFifaId',
      'club_fifa_id',
      'teamFifaId',
      'team_fifa_id',
      'sofifaTeamId',
      'sofifa_team_id',
    ]);

    if (directId) {
      return directId;
    }

    const clubValue = playerRecord['club'];
    if (clubValue && typeof clubValue === 'object') {
      const clubId = this.readFirstId(clubValue as Record<string, unknown>, [
        'id',
        'clubId',
        'club_id',
        'teamId',
        'team_id',
        'clubID',
        'teamID',
        'clubid',
        'teamid',
        'fifaId',
        'fifa_id',
        'sofifaTeamId',
        'sofifa_team_id',
      ]);

      if (clubId) {
        return clubId;
      }
    }

    const idFromLogo = this.extractTeamIdFromUrl(this.readTeamLogoUrl(player));
    if (idFromLogo) {
      return idFromLogo;
    }

    const idFromFlag = this.extractTeamIdFromUrl(this.readTeamFlagUrl(player));
    if (idFromFlag) {
      return idFromFlag;
    }

    const idFromAnyField = this.findTeamIdInUnknownData(playerRecord);
    if (idFromAnyField) {
      return idFromAnyField;
    }

    const idFromPlayerPhotoUrl = this.extractTeamIdFromPlayerPhotoUrl(
      this.readPlayerPhotoUrl(player),
    );
    if (idFromPlayerPhotoUrl) {
      return idFromPlayerPhotoUrl;
    }

    return this.resolveKnownClubId(player);
  }

  private readNationalityFlagUrl(player: Player): string {
    const directFlagUrl = this.readFirstString(
      player as unknown as Record<string, unknown>,
      [
        'flagPhoto',
        'flag_photo',
        'nationalityFlag',
        'nationality_flag',
        'nationFlag',
        'nation_flag',
      ],
    );

    if (directFlagUrl) {
      return directFlagUrl;
    }

    const nationalityValue = (player as unknown as Record<string, unknown>)[
      'nationality'
    ];

    if (!nationalityValue || typeof nationalityValue !== 'object') {
      return '';
    }

    return this.readFirstString(nationalityValue as Record<string, unknown>, [
      'flag',
      'flagPhoto',
      'flag_photo',
    ]);
  }

  private readFirstString(source: Record<string, unknown>, keys: string[]): string {
    for (const key of keys) {
      const value = source[key];
      if (typeof value === 'string' && value.trim()) {
        return value;
      }
    }

    return '';
  }

  private resolveValueAmount(player: Player): number | null {
    const playerRecord = player as unknown as Record<string, unknown>;

    const fromNumericFields = this.readFirstNumber(playerRecord, [
      'valueEur',
      'value_eur',
      'valueEUR',
      'value',
      'Value',
      'marketValue',
      'market_value',
    ]);

    if (fromNumericFields !== null) {
      return fromNumericFields;
    }

    const fromTextFields = this.readFirstString(playerRecord, [
      'value',
      'Value',
      'valueLabel',
      'value_label',
    ]);

    return this.parseCurrencyToNumber(fromTextFields);
  }

  private resolveWageAmount(player: Player): number | null {
    const playerRecord = player as unknown as Record<string, unknown>;

    const fromNumericFields = this.readFirstNumber(playerRecord, [
      'wageEur',
      'wage_eur',
      'wageEUR',
      'wage',
      'Wage',
    ]);

    if (fromNumericFields !== null) {
      return fromNumericFields;
    }

    const fromTextFields = this.readFirstString(playerRecord, [
      'wage',
      'Wage',
      'wageLabel',
      'wage_label',
    ]);

    return this.parseCurrencyToNumber(fromTextFields);
  }

  private parseTeamAndContract(value: string): { team: string; contract: string } {
    const cleanedValue = (value || '').replace(/\r/g, '').trim();
    if (!cleanedValue || cleanedValue === '-') {
      return { team: '', contract: '' };
    }

    const lineParts = cleanedValue
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);

    if (lineParts.length >= 2) {
      return {
        team: lineParts[0],
        contract: lineParts.slice(1).join(' '),
      };
    }

    const firstYearIndex = cleanedValue.search(/(19|20)\d{2}/);
    if (firstYearIndex > 0) {
      return {
        team: cleanedValue
          .slice(0, firstYearIndex)
          .replace(/[-–•|]+$/g, '')
          .trim(),
        contract: cleanedValue.slice(firstYearIndex).trim(),
      };
    }

    return { team: cleanedValue, contract: '' };
  }

  private readFirstNumber(source: Record<string, unknown>, keys: string[]): number | null {
    for (const key of keys) {
      const value = source[key];
      const parsedNumber = this.parseNumberLike(value);
      if (parsedNumber !== null) {
        return parsedNumber;
      }
    }

    return null;
  }

  private parseNumberLike(value: unknown): number | null {
    if (typeof value === 'number' && Number.isFinite(value)) {
      return value;
    }

    if (typeof value !== 'string') {
      return null;
    }

    const trimmedValue = value.trim();
    if (!trimmedValue) {
      return null;
    }

    const currencyValue = this.parseCurrencyToNumber(trimmedValue);
    if (currencyValue !== null) {
      return currencyValue;
    }

    const normalizedValue = trimmedValue.replace(/,/g, '.').replace(/[^0-9.-]/g, '');
    if (!normalizedValue || normalizedValue === '.' || normalizedValue === '-') {
      return null;
    }

    const parsedValue = Number.parseFloat(normalizedValue);
    return Number.isFinite(parsedValue) ? parsedValue : null;
  }

  private parseCurrencyToNumber(value: string): number | null {
    if (!value) {
      return null;
    }

    const cleanedValue = value.replace(/\s+/g, '').toUpperCase();
    const match = cleanedValue.match(/(-?\d+(?:[.,]\d+)?)([KMB])?/);
    if (!match) {
      return null;
    }

    const baseValue = Number.parseFloat(match[1].replace(',', '.'));
    if (!Number.isFinite(baseValue)) {
      return null;
    }

    const multiplierMap: Record<string, number> = {
      K: 1_000,
      M: 1_000_000,
      B: 1_000_000_000,
    };

    const multiplier = match[2] ? multiplierMap[match[2]] ?? 1 : 1;
    return baseValue * multiplier;
  }

  private formatEuroCompact(value: number): string {
    if (!Number.isFinite(value)) {
      return '-';
    }

    const absoluteValue = Math.abs(value);

    if (absoluteValue >= 1_000_000_000) {
      return `€${this.toCompactNumber(value / 1_000_000_000)}B`;
    }

    if (absoluteValue >= 1_000_000) {
      return `€${this.toCompactNumber(value / 1_000_000)}M`;
    }

    if (absoluteValue >= 1_000) {
      return `€${this.toCompactNumber(value / 1_000)}K`;
    }

    return `€${Math.round(value)}`;
  }

  private toCompactNumber(value: number): string {
    const rounded = Number.parseFloat(value.toFixed(1));
    return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
  }

  private readFirstId(source: Record<string, unknown>, keys: string[]): string {
    for (const key of keys) {
      const value = source[key];

      if (typeof value === 'number' && Number.isFinite(value) && value > 0) {
        return this.normalizeNumericId(String(Math.trunc(value)));
      }

      if (typeof value === 'string') {
        const normalizedValue = value.trim();
        if (/^\d+$/.test(normalizedValue)) {
          return this.normalizeNumericId(normalizedValue);
        }
      }
    }

    return '';
  }

  private extractTeamIdFromUrl(url: string): string {
    if (!url) {
      return '';
    }

    const extractedId =
      url.match(/\/meta\/team\/(\d+)\//)?.[1] ??
      url.match(/\/team\/(\d+)(?:\/|$)/)?.[1] ??
      url.match(/\/teams\/(\d+)\//)?.[1] ??
      '';

    return this.normalizeNumericId(extractedId);
  }

  private extractTeamIdFromPlayerPhotoUrl(url: string): string {
    if (!url) {
      return '';
    }

    const normalizedUrl = this.fifa21PlayerService.getSofifaMediaUrl(url);

    const extractedId =
      normalizedUrl.match(/\/players\/\d{3}\/(\d+)\/\d+_\d+\.png/i)?.[1] ??
      normalizedUrl.match(/\/players\/\d{3}\/(\d+)\//i)?.[1] ??
      '';

    return this.normalizeNumericId(extractedId);
  }

  private normalizeNumericId(rawId: string): string {
    if (!rawId) {
      return '';
    }

    const parsedId = Number.parseInt(rawId, 10);
    if (!Number.isFinite(parsedId) || parsedId <= 0) {
      return '';
    }

    return String(parsedId);
  }

  private findTeamIdInUnknownData(
    value: unknown,
    visited = new Set<unknown>(),
  ): string {
    if (!value) {
      return '';
    }

    if (typeof value === 'string') {
      return this.extractTeamIdFromUrl(value);
    }

    if (typeof value !== 'object') {
      return '';
    }

    if (visited.has(value)) {
      return '';
    }

    visited.add(value);

    if (Array.isArray(value)) {
      for (const item of value) {
        const extractedId = this.findTeamIdInUnknownData(item, visited);
        if (extractedId) {
          return extractedId;
        }
      }

      return '';
    }

    for (const nestedValue of Object.values(value as Record<string, unknown>)) {
      const extractedId = this.findTeamIdInUnknownData(nestedValue, visited);
      if (extractedId) {
        return extractedId;
      }
    }

    return '';
  }

  private resolveKnownClubId(player: Player): string {
    const clubName = this.normalizeClubName(player.club ?? '');

    if (!clubName) {
      return '';
    }

    const knownClubIds: Record<string, string> = {
      'hull': '22',
      'hull city': '22',
      'kas eupen': '2412',
      'k as eupen': '2412',
    };

    return knownClubIds[clubName] ?? '';
  }

  private normalizeClubName(name: string): string {
    return name
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, ' ')
      .trim();
  }

  private buildTeamMetaUrl(teamId: string, size = 30): string {
    return `https://cdn.sofifa.net/meta/team/${teamId}/${size}.png`;
  }

  private buildTopStats(details: PlayerDetails): { label: string; value: number }[] {
    const topStats = details.topStats;

    return [
      { label: 'PAC', value: topStats?.pac ?? 0 },
      { label: 'SHO', value: topStats?.sho ?? 0 },
      { label: 'PAS', value: topStats?.pas ?? 0 },
      { label: 'DRI', value: topStats?.dri ?? 0 },
      { label: 'DEF', value: topStats?.def ?? 0 },
      { label: 'PHY', value: topStats?.phy ?? 0 },
    ];
  }

  private buildStatGroups(
    details: PlayerDetails,
  ): { label: string; stats: PlayerDetailStat[] }[] {
    const stats = details.stats;

    return [
      { label: 'Attacking', stats: stats?.attacking ?? [] },
      { label: 'Skill', stats: stats?.skill ?? [] },
      { label: 'Movement', stats: stats?.movement ?? [] },
      { label: 'Power', stats: stats?.power ?? [] },
      { label: 'Mentality', stats: stats?.mentality ?? [] },
      { label: 'Defending', stats: stats?.defending ?? [] },
      { label: 'Goalkeeping', stats: stats?.goalkeeping ?? [] },
    ].map((group) => ({
      label: group.label,
      stats: (group.stats ?? []).filter((stat) => !!stat?.label),
    }));
  }

  private clearSelectedDetailsCollections(): void {
    this.selectedTopStats = [];
    this.selectedStatGroups = [];
    this.selectedPositionRatings = [];
  }

  private mapError(
    error: unknown,
    fallbackMessage = 'Falha ao carregar jogadores.',
  ): string {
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

    return fallbackMessage;
  }
}
