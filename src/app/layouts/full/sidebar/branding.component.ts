import { Component, inject } from '@angular/core';
import { CoreService } from 'src/app/services/core.service';

@Component({
  selector: 'app-branding',
  imports: [],
  template: `
    <div class="branding d-none d-lg-flex align-items-center">
      <a href="/" class="d-flex">
        <img
          src="./assets/images/logos/light-logo.svg"
          class="align-middle m-2"
          alt="logo"
        />
      </a>
    </div>
  `,
})
export class BrandingComponent {
  private readonly settings = inject(CoreService);
  options = this.settings.getOptions();
}
