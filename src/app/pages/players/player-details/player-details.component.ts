import { Component, OnInit, inject } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { ActivatedRoute, Router } from '@angular/router';
import {
  ApexAxisChartSeries,
  ApexChart,
  ApexDataLabels,
  ApexFill,
  ApexGrid,
  ApexMarkers,
  ApexPlotOptions,
  ApexStroke,
  ApexTooltip,
  ApexXAxis,
  ApexYAxis,
  NgApexchartsModule,
} from 'ng-apexcharts';
import { MaterialModule } from 'src/app/material.module';
import {
  Fifa21PlayerService,
  PlayerDetailStat,
  PlayerDetails,
  PlayerPositionRating,
} from 'src/app/services/fifa21-player.service';
import { Fifa21AuthService } from 'src/app/services/fifa21-auth.service';

interface PlayerRadarChart {
  series: ApexAxisChartSeries;
  chart: ApexChart;
  xaxis: ApexXAxis;
  yaxis: ApexYAxis;
  dataLabels: ApexDataLabels;
  stroke: ApexStroke;
  fill: ApexFill;
  markers: ApexMarkers;
  tooltip: ApexTooltip;
  grid: ApexGrid;
  plotOptions: ApexPlotOptions;
  colors: string[];
}

interface PitchPositionView {
  code: string;
  rating: string;
  numericRating: number;
  toneClass: string;
}

@Component({
  selector: 'app-player-details',
  imports: [MaterialModule, NgApexchartsModule],
  templateUrl: './player-details.component.html',
  styleUrls: ['./player-details.component.scss'],
})
export class PlayerDetailsComponent implements OnInit {
  playerId = 0;

  isLoading = false;
  errorMessage = '';

  playerDetails: PlayerDetails | null = null;
  topStats: { label: string; value: number }[] = [];
  statGroups: { label: string; stats: PlayerDetailStat[] }[] = [];
  physicalStats: PlayerDetailStat[] = [];
  mentalStats: PlayerDetailStat[] = [];
  technicalStats: PlayerDetailStat[] = [];
  goalkeepingStats: PlayerDetailStat[] = [];
  highlightStats: PlayerDetailStat[] = [];
  positionRatings: PlayerPositionRating[] = [];
  pitchPositionRows: PitchPositionView[][] = [];
  bestPositionLabel = '';
  bestOverallValue: number | null = null;
  playerRadarChart: PlayerRadarChart | null = null;

  readonly pitchLayout: string[][] = [
    ['LS', 'ST', 'RS'],
    ['LW', 'LF', 'CF', 'RF', 'RW'],
    ['LAM', 'CAM', 'RAM'],
    ['LM', 'LCM', 'CM', 'RCM', 'RM'],
    ['LWB', 'LDM', 'CDM', 'RDM', 'RWB'],
    ['LB', 'LCB', 'CB', 'RCB', 'RB'],
    ['GK'],
  ];

  private readonly fifa21PlayerService = inject(Fifa21PlayerService);
  private readonly fifa21AuthService = inject(Fifa21AuthService);
  private readonly activatedRoute = inject(ActivatedRoute);
  private readonly router = inject(Router);

  ngOnInit(): void {
    const routeId = this.activatedRoute.snapshot.paramMap.get('id') ?? '';
    const parsedId = Number.parseInt(routeId, 10);

    if (!Number.isFinite(parsedId) || parsedId <= 0) {
      this.errorMessage = 'Jogador inválido.';
      return;
    }

    this.playerId = parsedId;
    this.loadDetails();
  }

  loadDetails(): void {
    this.isLoading = true;
    this.errorMessage = '';
    this.playerDetails = null;
    this.topStats = [];
    this.statGroups = [];
    this.physicalStats = [];
    this.mentalStats = [];
    this.technicalStats = [];
    this.goalkeepingStats = [];
    this.highlightStats = [];
    this.positionRatings = [];
    this.pitchPositionRows = [];
    this.bestPositionLabel = '';
    this.bestOverallValue = null;
    this.clearRadarChart();

    this.fifa21PlayerService.getPlayerDetails(this.playerId).subscribe({
      next: (details: PlayerDetails | null) => {
        this.isLoading = false;

        if (!details) {
          this.errorMessage = 'Não foi possível carregar os detalhes desse jogador.';
          return;
        }

        this.playerDetails = details;
        this.topStats = this.buildTopStats(details);
        this.statGroups = this.buildStatGroups(details);
        this.buildStatsDisplayColumns();
        this.highlightStats = this.buildHighlightStats();
        this.positionRatings = [...(details.positionRatings ?? [])];
        this.buildPitchVisualization(details);
        this.buildRadarChart();
      },
      error: (error: unknown) => {
        this.errorMessage = this.mapError(error);
        this.isLoading = false;
      },
    });
  }

  backToPlayers(): void {
    void this.router.navigate(['/players']);
  }

  resolvePlayerPhotoUrl(): string {
    const detailsPhotoUrl = this.playerDetails?.photos?.playerPhoto;
    if (detailsPhotoUrl) {
      return this.fifa21PlayerService.getSofifaMediaUrl(detailsPhotoUrl);
    }

    return this.fifa21PlayerService.getPlayerPhotoUrl(this.playerId);
  }

  resolveClubLogoUrl(): string {
    const detailsClubLogoUrl = this.playerDetails?.photos?.clubLogo;
    if (detailsClubLogoUrl) {
      return this.fifa21PlayerService.getSofifaMediaUrl(detailsClubLogoUrl);
    }

    return '';
  }

  resolveFlagUrl(): string {
    const detailsFlagUrl = this.playerDetails?.photos?.flagPhoto;
    if (detailsFlagUrl) {
      return this.fifa21PlayerService.getFlagUrl(detailsFlagUrl);
    }

    return '';
  }

  onPlayerPhotoError(event: Event): void {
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

  onClubLogoError(event: Event): void {
    const imageElement = event.target as HTMLImageElement;

    const fallbackUrl = this.fifa21PlayerService.getTeamLogoFallbackUrl(imageElement.src);

    if (fallbackUrl && imageElement.dataset['fallbackApplied'] !== 'true') {
      imageElement.dataset['fallbackApplied'] = 'true';
      imageElement.src = fallbackUrl;
      return;
    }

    imageElement.style.removeProperty('display');
  }

  onFlagError(event: Event): void {
    const imageElement = event.target as HTMLImageElement;

    const fallbackUrl = this.fifa21PlayerService.getFlagFallbackUrl(imageElement.src);

    if (fallbackUrl && imageElement.dataset['fallbackApplied'] !== 'true') {
      imageElement.dataset['fallbackApplied'] = 'true';
      imageElement.src = fallbackUrl;
      return;
    }

    imageElement.style.removeProperty('display');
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

  resolveIdentityMeta(): string {
    if (!this.playerDetails) {
      return '-';
    }

    const ageLabel =
      Number.isFinite(this.playerDetails.age) && this.playerDetails.age > 0
        ? `${Math.round(this.playerDetails.age)}y.o.`
        : '';

    const birthDateLabel = this.resolveBirthDateLabel(this.playerDetails);
    const ageAndBirthLabel = birthDateLabel
      ? [ageLabel, `(${birthDateLabel})`].filter(Boolean).join(' ')
      : ageLabel;

    const heightLabel = this.resolveHeightMeta(this.playerDetails.height);
    const weightLabel = this.resolveWeightMeta(this.playerDetails.weight);

    const parts = [ageAndBirthLabel, heightLabel, weightLabel].filter(Boolean);
    return parts.length ? parts.join(' ') : '-';
  }

  resolveStatToneClass(value: number): string {
    return this.resolvePitchToneClass(value);
  }

  private resolveBirthDateLabel(details: PlayerDetails): string {
    const directCandidates = [details.birthDate, details.dateOfBirth, details.dob, details.born];
    const detailsRecord = details as unknown as Record<string, unknown>;
    const legacyCandidates = ['birth_date', 'date_of_birth', 'birthday']
      .map((key) => detailsRecord[key])
      .filter((value): value is string => typeof value === 'string');

    const rawBirthDate = [...directCandidates, ...legacyCandidates].find(
      (value): value is string => typeof value === 'string' && value.trim().length > 0,
    );

    if (!rawBirthDate) {
      return '';
    }

    const trimmedBirthDate = rawBirthDate.trim();
    const parsedBirthDate = new Date(trimmedBirthDate);

    if (!Number.isNaN(parsedBirthDate.getTime())) {
      return new Intl.DateTimeFormat('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }).format(parsedBirthDate);
    }

    return trimmedBirthDate;
  }

  private resolveHeightMeta(heightValue: string | null | undefined): string {
    const normalizedHeight = (heightValue ?? '').trim();
    if (!normalizedHeight) {
      return '';
    }

    const centimeters = this.parseHeightToCentimeters(normalizedHeight);
    if (centimeters === null) {
      return normalizedHeight;
    }

    const roundedCentimeters = Math.round(centimeters);
    const totalInches = Math.round(centimeters / 2.54);
    const feet = Math.floor(totalInches / 12);
    const inches = totalInches % 12;

    return `${roundedCentimeters}cm ${feet}'${inches}"`;
  }

  private parseHeightToCentimeters(heightValue: string): number | null {
    const centimetersMatch = heightValue.match(/(\d+(?:[.,]\d+)?)\s*cm/i);
    if (centimetersMatch) {
      const parsedCentimeters = Number.parseFloat(centimetersMatch[1].replace(',', '.'));
      return Number.isFinite(parsedCentimeters) ? parsedCentimeters : null;
    }

    const feetInchesMatch = heightValue.match(/(\d+)\s*'\s*(\d{1,2})/);
    if (feetInchesMatch) {
      const feet = Number.parseInt(feetInchesMatch[1], 10);
      const inches = Number.parseInt(feetInchesMatch[2], 10);

      if (Number.isFinite(feet) && Number.isFinite(inches)) {
        return feet * 30.48 + inches * 2.54;
      }
    }

    const rawNumericHeight = this.parseNumericFragment(heightValue);
    if (rawNumericHeight !== null && rawNumericHeight >= 120 && rawNumericHeight <= 230) {
      return rawNumericHeight;
    }

    return null;
  }

  private resolveWeightMeta(weightValue: string | null | undefined): string {
    const normalizedWeight = (weightValue ?? '').trim();
    if (!normalizedWeight) {
      return '';
    }

    const kilograms = this.parseWeightToKilograms(normalizedWeight);
    if (kilograms === null) {
      return normalizedWeight;
    }

    const roundedKilograms = Math.round(kilograms);
    const roundedLbs = Math.round(kilograms * 2.20462);

    return `${roundedKilograms}kg ${roundedLbs}lbs`;
  }

  private parseWeightToKilograms(weightValue: string): number | null {
    const kilogramsMatch = weightValue.match(/(\d+(?:[.,]\d+)?)\s*kg/i);
    if (kilogramsMatch) {
      const parsedKilograms = Number.parseFloat(kilogramsMatch[1].replace(',', '.'));
      return Number.isFinite(parsedKilograms) ? parsedKilograms : null;
    }

    const poundsMatch = weightValue.match(/(\d+(?:[.,]\d+)?)\s*(?:lb|lbs)/i);
    if (poundsMatch) {
      const parsedPounds = Number.parseFloat(poundsMatch[1].replace(',', '.'));
      if (Number.isFinite(parsedPounds)) {
        return parsedPounds / 2.20462;
      }
    }

    const rawNumericWeight = this.parseNumericFragment(weightValue);
    if (rawNumericWeight !== null && rawNumericWeight > 30 && rawNumericWeight < 180) {
      return rawNumericWeight;
    }

    return null;
  }

  private parseNumericFragment(value: string): number | null {
    const numericMatch = value.match(/-?\d+(?:[.,]\d+)?/);
    if (!numericMatch) {
      return null;
    }

    const parsedValue = Number.parseFloat(numericMatch[0].replace(',', '.'));
    return Number.isFinite(parsedValue) ? parsedValue : null;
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

  private buildStatsDisplayColumns(): void {
    const attacking = this.getStatsByGroupLabel('Attacking');
    const skill = this.getStatsByGroupLabel('Skill');
    const movement = this.getStatsByGroupLabel('Movement');
    const power = this.getStatsByGroupLabel('Power');
    const mentality = this.getStatsByGroupLabel('Mentality');
    const defending = this.getStatsByGroupLabel('Defending');
    const goalkeeping = this.getStatsByGroupLabel('Goalkeeping');

    this.physicalStats = [...movement, ...power];
    this.mentalStats = [...mentality];
    this.technicalStats = [...skill, ...attacking, ...defending];
    this.goalkeepingStats = [...goalkeeping];
  }

  private getStatsByGroupLabel(groupLabel: string): PlayerDetailStat[] {
    return (
      this.statGroups.find((group) => group.label === groupLabel)?.stats ?? []
    ).filter((stat) => Number.isFinite(stat.value) && stat.value > 0);
  }

  private buildHighlightStats(): PlayerDetailStat[] {
    const allStats = [
      ...this.physicalStats,
      ...this.mentalStats,
      ...this.technicalStats,
      ...this.goalkeepingStats,
    ];

    const uniqueByLabel = new Map<string, PlayerDetailStat>();

    for (const stat of allStats) {
      if (!uniqueByLabel.has(stat.label)) {
        uniqueByLabel.set(stat.label, stat);
      }
    }

    return [...uniqueByLabel.values()]
      .sort((first, second) => second.value - first.value)
      .slice(0, 8);
  }

  private buildRadarChart(): void {
    const radarCategories = ['PAC', 'SHO', 'PAS', 'DRI', 'DEF', 'PHY'];
    const valueByLabel = new Map(this.topStats.map((stat) => [stat.label, stat.value]));

    const radarValues = radarCategories.map((category) =>
      this.normalizeStatValue(valueByLabel.get(category) ?? 0),
    );

    const axisColors = radarValues.map((value) => this.resolveRadarAxisColor(value));

    this.playerRadarChart = {
      series: [
        {
          name: 'Top stats',
          data: radarValues,
        },
      ],
      chart: {
        type: 'radar',
        fontFamily: 'inherit',
        height: 290,
        toolbar: {
          show: false,
        },
      },
      colors: ['var(--mat-sys-primary)'],
      dataLabels: {
        enabled: false,
      },
      stroke: {
        width: 2,
      },
      fill: {
        opacity: 0.24,
        colors: ['var(--mat-sys-primary)'],
      },
      markers: {
        size: 4,
        colors: ['var(--mat-sys-surface)'],
        strokeColors: 'var(--mat-sys-primary)',
        strokeWidth: 2,
        hover: {
          size: 5,
        },
      },
      xaxis: {
        categories: radarCategories,
        labels: {
          style: {
            colors: axisColors,
            fontSize: '12px',
            fontWeight: 700,
          },
        },
      },
      yaxis: {
        show: false,
        min: 0,
        max: 99,
        tickAmount: 5,
      },
      plotOptions: {
        radar: {
          size: 102,
          polygons: {
            strokeColors: 'color-mix(in srgb, var(--mat-sys-on-surface) 16%, transparent)',
            connectorColors: 'color-mix(in srgb, var(--mat-sys-on-surface) 14%, transparent)',
            fill: {
              colors: [
                'color-mix(in srgb, var(--mat-sys-primary) 18%, transparent)',
                'color-mix(in srgb, var(--mat-sys-primary) 12%, transparent)',
              ],
            },
          },
        },
      },
      grid: {
        show: false,
        padding: {
          top: -12,
          right: -4,
          bottom: -12,
          left: -4,
        },
      },
      tooltip: {
        theme: 'dark',
        y: {
          formatter: (value: number) => Math.round(value).toString(),
        },
      },
    };
  }

  private buildPitchVisualization(details: PlayerDetails): void {
    const ratingMap = new Map<string, string>();

    for (const rating of this.positionRatings) {
      const positionCode = (rating.position ?? '').trim().toUpperCase();
      if (!positionCode) {
        continue;
      }

      ratingMap.set(positionCode, (rating.rating ?? '').trim());
    }

    this.pitchPositionRows = this.pitchLayout.map((row) =>
      row.map((positionCode) => {
        const rawRating = ratingMap.get(positionCode) ?? '';
        const numericRating = this.parsePositionOverall(rawRating) ?? 0;

        return {
          code: positionCode,
          rating: rawRating || '--',
          numericRating,
          toneClass: this.resolvePitchToneClass(numericRating),
        };
      }),
    );

    const flattenedPositions = this.pitchPositionRows.flat();
    const preferredPosition = (details.bestPosition ?? '').trim().toUpperCase();

    const preferredPositionView = flattenedPositions.find(
      (positionView) =>
        positionView.code === preferredPosition && positionView.numericRating > 0,
    );

    if (preferredPositionView) {
      this.bestPositionLabel = preferredPositionView.code;
      this.bestOverallValue = preferredPositionView.numericRating;
      return;
    }

    const highestRatingPosition = flattenedPositions.reduce<PitchPositionView | null>(
      (best, current) => {
        if (!best || current.numericRating > best.numericRating) {
          return current;
        }

        return best;
      },
      null,
    );

    if (!highestRatingPosition || highestRatingPosition.numericRating <= 0) {
      this.bestPositionLabel = '-';
      this.bestOverallValue = null;
      return;
    }

    this.bestPositionLabel = highestRatingPosition.code;
    this.bestOverallValue = highestRatingPosition.numericRating;
  }

  private normalizeStatValue(value: number): number {
    if (!Number.isFinite(value)) {
      return 0;
    }

    return Math.max(0, Math.min(99, Math.round(value)));
  }

  private resolveRadarAxisColor(value: number): string {
    if (value >= 90) {
      return 'var(--mat-sys-primary)';
    }

    if (value >= 80) {
      return 'var(--mat-sys-secondary)';
    }

    if (value >= 70) {
      return 'var(--mat-sys-tertiary)';
    }

    if (value >= 60) {
      return 'color-mix(in srgb, var(--mat-sys-error) 75%, var(--mat-sys-on-surface) 25%)';
    }

    return 'var(--mat-sys-error)';
  }

  private clearRadarChart(): void {
    this.playerRadarChart = null;
  }

  private parsePositionOverall(value: string): number | null {
    const ratingMatch = (value ?? '').match(/\d+/);
    if (!ratingMatch) {
      return null;
    }

    const parsedRating = Number.parseInt(ratingMatch[0], 10);
    if (!Number.isFinite(parsedRating)) {
      return null;
    }

    return parsedRating;
  }

  private resolvePitchToneClass(value: number): string {
    if (value >= 90) {
      return 'pitch-rating-elite';
    }

    if (value >= 80) {
      return 'pitch-rating-high';
    }

    if (value >= 70) {
      return 'pitch-rating-medium';
    }

    if (value >= 60) {
      return 'pitch-rating-low';
    }

    return 'pitch-rating-very-low';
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

    return 'Falha ao carregar detalhes do jogador.';
  }
}
