import { BreakpointObserver } from '@angular/cdk/layout';
import { Component, OnDestroy, ViewEncapsulation, inject } from '@angular/core';
import { Subscription } from 'rxjs';

import { filter } from 'rxjs/operators';
import { NavigationEnd, Router } from '@angular/router';
import { RouterModule } from '@angular/router';
import { MaterialModule } from 'src/app/material.module';

import { HeaderComponent } from './header/header.component';
import { NavItem } from './sidebar/nav-item/nav-item';


const MOBILE_VIEW = 'screen and (max-width: 991px)';


@Component({
  selector: 'app-full',
  imports: [
    RouterModule,
    MaterialModule,
    HeaderComponent
],
  templateUrl: './full.component.html',
  styleUrls: ['./full.component.scss'],
  encapsulation: ViewEncapsulation.None
})
export class FullComponent implements OnDestroy {
  horizontalNavItems: NavItem[] = [
    {
      displayName: 'Players',
      route: '/players',
    },
    {
      displayName: 'Teams',
      route: '/teams',
    },
    {
      displayName: 'Squads',
      route: '/squads',
    },
  ];

  private layoutChangesSubscription = Subscription.EMPTY;
  private routerEventsSubscription = Subscription.EMPTY;
  private isMobileScreen = false;
  mobileNavOpen = false;
  private readonly router = inject(Router);
  private readonly breakpointObserver = inject(BreakpointObserver);

  get isMobile(): boolean {
    return this.isMobileScreen;
  }
  constructor() {
    this.layoutChangesSubscription = this.breakpointObserver.observe([MOBILE_VIEW]).subscribe((state) => {
      this.isMobileScreen = state.breakpoints[MOBILE_VIEW];
      if (!this.isMobileScreen) {
        this.mobileNavOpen = false;
      }
    });

    this.routerEventsSubscription = this.router.events
      .pipe(filter((event) => event instanceof NavigationEnd))
      .subscribe(() => {
        window.scrollTo({ top: 0, left: 0, behavior: 'smooth' });
        this.mobileNavOpen = false;
      });
  }

  ngOnDestroy(): void {
    this.layoutChangesSubscription.unsubscribe();
    this.routerEventsSubscription.unsubscribe();
  }

  toggleMobileNav(): void {
    this.mobileNavOpen = !this.mobileNavOpen;
  }

  navigate(route?: string): void {
    if (!route) {
      return;
    }

    this.router.navigate([route]);
  }

  isRouteActive(route?: string): boolean {
    if (!route) {
      return false;
    }

    const targetSection = route.replace(/^\//, '').split('/')[0];
    const currentPrimaryOutlet = this.router.parseUrl(this.router.url).root.children['primary'];
    const currentSection = currentPrimaryOutlet?.segments[0]?.path;

    return currentSection === targetSection;
  }

}
