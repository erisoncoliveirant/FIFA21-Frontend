export interface AppSettings {

  sidenavOpened: boolean;
  sidenavCollapsed: boolean;

}

export const FIFA21_API_URL = 'http://localhost:3000';
export const FIFA21_TOKEN_KEY = 'fifa21_access_token';

export const defaults: AppSettings = {
  sidenavOpened: false,
  sidenavCollapsed: false,
};
