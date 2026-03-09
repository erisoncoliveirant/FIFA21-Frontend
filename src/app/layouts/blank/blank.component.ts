import { Component, inject } from '@angular/core';
import { CoreService } from 'src/app/services/core.service';

import { RouterOutlet } from '@angular/router';
import { MaterialModule } from 'src/app/material.module';

@Component({
  selector: 'app-blank',
  templateUrl: './blank.component.html',
  styleUrls: [],
  imports: [RouterOutlet, MaterialModule],
})
export class BlankComponent {
  private readonly settings = inject(CoreService);

  options = this.settings.getOptions();

}
