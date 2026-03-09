import {
  Component,
  Output,
  EventEmitter,
  Input,
  ViewEncapsulation,
  inject,
} from '@angular/core';
import { TablerIconsModule } from 'angular-tabler-icons';
import { MaterialModule } from 'src/app/material.module';
import { Router, RouterModule } from '@angular/router';
import { Fifa21AuthService } from 'src/app/services/fifa21-auth.service';

@Component({
  selector: 'app-header',
  imports: [
    RouterModule,
    TablerIconsModule,
    MaterialModule
],
  templateUrl: './header.component.html',
  encapsulation: ViewEncapsulation.None,
})
export class HeaderComponent {
  @Input() showToggle = true;
  @Input() toggleChecked = false;
  @Output() toggleMobileNav = new EventEmitter<void>();
  private readonly router = inject(Router);
  private readonly fifa21AuthService = inject(Fifa21AuthService);

  onLogout(): void {
    this.fifa21AuthService.logout();
    this.router.navigate(['/authentication/login']);
  }
}
