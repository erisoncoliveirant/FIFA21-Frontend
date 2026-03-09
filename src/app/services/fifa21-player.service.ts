import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { FIFA21_API_URL } from '../config';
import { Fifa21AuthService } from './fifa21-auth.service';

export interface Player {
  id: number;
  name: string;
  age: number;
  ova: number;
  nationality: string;
  club: string;
  bestPosition: string;
  position: string;
  pot?: number;
  teamContract?: string;
  contract?: string;
  value?: string;
  wage?: string;
  valueEur?: number;
  wageEur?: number;
  totalStats?: number;
  playerPhoto: string;
  player_photo?: string;
  clubId?: number;
  club_id?: number;
  teamId?: number;
  team_id?: number;
  clubLogo?: string;
  club_logo?: string;
  clubFlag?: string;
  club_flag?: string;
  clubFlagPhoto?: string;
  club_flag_photo?: string;
  teamFlag?: string;
  team_flag?: string;
  teamFlagPhoto?: string;
  team_flag_photo?: string;
  flagPhoto?: string;
  flag_photo?: string;
  league?: string;
}

export interface PaginatedPlayersResponse {
  players: Player[];
  total: number;
  page: number;
  limit: number;
}

export interface GetPlayersFilters {
  search?: string;
  position?: string;
  positions?: string[];
  sortBy?: string;
  sortDirection?: 'asc' | 'desc';
}

export interface TeamSummary {
  name: string;
  teamLogo: string;
  teamFlag: string;
  country: string;
  league: string;
  overall: number;
  attack: number;
  midfield: number;
  defence: number;
  transferBudget: number;
  clubWorth: number;
  players: number;
  startingXi: number;
  averageAge: number;
}

export interface PaginatedTeamsResponse {
  teams: TeamSummary[];
  total: number;
  page: number;
  limit: number;
}

export interface GetTeamsFilters {
  search?: string;
  sortBy?: string;
  sortDirection?: 'asc' | 'desc';
}

export interface PlayerDetailStat {
  label: string;
  value: number;
}

export interface PlayerPositionRating {
  position: string;
  rating: string;
}

export interface PlayerDetails {
  id: number;
  name: string;
  age: number;
  birthDate?: string;
  dateOfBirth?: string;
  dob?: string;
  born?: string;
  overall: number;
  potential: number;
  nationality: string;
  club: string;
  bestPosition: string;
  position: string;
  teamAndContract: string;
  team: string;
  contractPeriod: string;
  height: string;
  weight: string;
  foot: string;
  joined: string;
  contract: string;
  value: string;
  wage: string;
  valueEur: number;
  wageEur: number;
  releaseClause: string;
  weakFoot: string;
  skillMoves: string;
  attackingWorkRate: string;
  defensiveWorkRate: string;
  internationalReputation: string;
  totalStats: number;
  baseStats: number;
  hits: string;
  photos: {
    playerPhoto: string;
    clubLogo: string;
    flagPhoto: string;
  };
  topStats: {
    pac: number;
    sho: number;
    pas: number;
    dri: number;
    def: number;
    phy: number;
  };
  stats: {
    attacking: PlayerDetailStat[];
    skill: PlayerDetailStat[];
    movement: PlayerDetailStat[];
    power: PlayerDetailStat[];
    mentality: PlayerDetailStat[];
    defending: PlayerDetailStat[];
    goalkeeping: PlayerDetailStat[];
  };
  positionRatings: PlayerPositionRating[];
}

@Injectable({
  providedIn: 'root',
})
export class Fifa21PlayerService {
  private readonly apiUrl = FIFA21_API_URL;

  constructor(
    private readonly http: HttpClient,
    private readonly fifa21AuthService: Fifa21AuthService,
  ) {}

  getPlayers(
    page = 1,
    limit = 200,
    filters: GetPlayersFilters = {},
  ): Observable<PaginatedPlayersResponse> {
    let params = new HttpParams()
      .set('page', page.toString())
      .set('limit', limit.toString());

    const normalizedSearch = (filters.search ?? '').trim();
    if (normalizedSearch) {
      params = params.set('search', normalizedSearch);
    }

    const normalizedPositions = Array.from(
      new Set(
        [
          ...(filters.positions ?? []),
          filters.position ?? '',
        ]
          .map((position) => (position ?? '').trim().toUpperCase())
          .filter((position) => !!position && position !== 'ALL'),
      ),
    );

    if (normalizedPositions.length > 0) {
      params = params.set('positions', normalizedPositions.join(','));
    }

    const normalizedSortBy = (filters.sortBy ?? '').trim();
    if (normalizedSortBy) {
      params = params.set('sortBy', normalizedSortBy);
    }

    if (filters.sortDirection === 'asc' || filters.sortDirection === 'desc') {
      params = params.set('sortDirection', filters.sortDirection);
    }

    return this.http.get<PaginatedPlayersResponse>(`${this.apiUrl}/players`, {
      params,
      headers: this.buildAuthHeaders(),
    });
  }

  getAvailablePositions(): Observable<string[]> {
    return this.http.get<string[]>(`${this.apiUrl}/players/positions`, {
      headers: this.buildAuthHeaders(),
    });
  }

  getTeams(
    page = 1,
    limit = 20,
    filters: GetTeamsFilters = {},
  ): Observable<PaginatedTeamsResponse> {
    let params = new HttpParams()
      .set('page', page.toString())
      .set('limit', limit.toString());

    const normalizedSearch = (filters.search ?? '').trim();
    if (normalizedSearch) {
      params = params.set('search', normalizedSearch);
    }

    const normalizedSortBy = (filters.sortBy ?? '').trim();
    if (normalizedSortBy) {
      params = params.set('sortBy', normalizedSortBy);
    }

    if (filters.sortDirection === 'asc' || filters.sortDirection === 'desc') {
      params = params.set('sortDirection', filters.sortDirection);
    }

    return this.http.get<PaginatedTeamsResponse>(`${this.apiUrl}/players/teams`, {
      params,
      headers: this.buildAuthHeaders(),
    });
  }

  getPlayersByTeam(team: string): Observable<Player[]> {
    const params = new HttpParams().set('team', team);

    return this.http.get<Player[]>(`${this.apiUrl}/players/team`, {
      params,
      headers: this.buildAuthHeaders(),
    });
  }

  getBestSquad(): Observable<Player[]> {
    return this.http.get<Player[]>(`${this.apiUrl}/players/best-team`, {
      headers: this.buildAuthHeaders(),
    });
  }

  getPlayerDetails(playerId: number): Observable<PlayerDetails | null> {
    return this.http.get<PlayerDetails | null>(`${this.apiUrl}/players/details/${playerId}`, {
      headers: this.buildAuthHeaders(),
    });
  }

  getPlayerPhotoUrl(playerId: number): string {
    const normalizedId = String(playerId).padStart(6, '0');
    const folder = normalizedId.slice(0, 3);
    return `https://cdn.sofifa.net/players/${folder}/${normalizedId}/21_60.png`;
  }

  getPlayerPhotoFallbackUrl(url?: string): string {
    return this.getSofifaProxyUrl(url);
  }

  getTeamLogoUrl(url?: string): string {
    if (!url) {
      return '';
    }

    const teamId = this.extractTeamId(url);
    if (!teamId) {
      return this.getSofifaMediaUrl(url);
    }

    return `https://cdn.sofifa.net/meta/team/${teamId}/30.png`;
  }

  getTeamLogoFallbackUrl(url?: string): string {
    const teamId = this.extractTeamId(url);
    if (!teamId) {
      return this.getSofifaMediaUrl(url);
    }

    return `https://cdn.sofifa.net/meta/team/${teamId}/30.png`;
  }

  getFlagUrl(url?: string): string {
    return this.getSofifaMediaUrl(url);
  }

  getFlagFallbackUrl(url?: string): string {
    return this.getSofifaProxyUrl(url);
  }

  getSofifaMediaUrl(url?: string): string {
    if (!url) {
      return '';
    }

    return url.replace('cdn.sofifa.com', 'cdn.sofifa.net');
  }

  getSofifaProxyUrl(url?: string): string {
    if (!url) {
      return '';
    }

    const proxyCompatibleUrl = url.replace('cdn.sofifa.net', 'cdn.sofifa.com');

    return `${this.apiUrl}/media/sofifa?url=${encodeURIComponent(proxyCompatibleUrl)}`;
  }

  private extractTeamId(url?: string): string | null {
    if (!url) {
      return null;
    }

    const fromMeta = url.match(/\/meta\/team\/(\d+)\//)?.[1];
    if (fromMeta) {
      return fromMeta;
    }

    const fromTeams = url.match(/\/teams\/(\d+)\//)?.[1];
    return fromTeams ?? null;
  }

  private buildAuthHeaders(): HttpHeaders {
    const token = this.fifa21AuthService.getToken();

    return new HttpHeaders({
      Authorization: `Bearer ${token}`,
    });
  }
}
