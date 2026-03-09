import { Component, ViewEncapsulation } from '@angular/core';
import { MaterialModule } from '../../material.module';
import { AppSalesOverviewComponent } from 'src/app/components/sales-overview/sales-overview.component';
import { TablerIconsModule } from 'angular-tabler-icons';
import {
  ApexAxisChartSeries,
  ApexChart,
  ApexDataLabels,
  ApexFill,
  ApexGrid,
  ApexStroke,
  ApexTooltip,
  ApexXAxis,
  ApexYAxis,
  NgApexchartsModule,
} from 'ng-apexcharts';

import { AppActivityTimelineComponent } from 'src/app/components/activity-timeline/activity-timeline.component';
import { AppMyContactsComponent } from 'src/app/components/my-contacts/my-contacts.component';
import { AppSalesOurVisitorsComponent } from 'src/app/components/our-visitors/our-visitors.component';
import { AppProfileCardComponent } from 'src/app/components/profile-card/profile-card.component';

export interface campaignChart {
  series: ApexAxisChartSeries;
  chart: ApexChart;
  dataLabels: ApexDataLabels;
  stroke: ApexStroke;
  fill: ApexFill;
  tooltip: ApexTooltip;
  xaxis: ApexXAxis;
  yaxis: ApexYAxis;
  grid: ApexGrid;
}


@Component({
  selector: 'app-starter',
  imports: [
    MaterialModule,
    TablerIconsModule,
    NgApexchartsModule,
    AppSalesOverviewComponent,
    AppSalesOurVisitorsComponent,
    AppProfileCardComponent,
    AppMyContactsComponent,
    AppActivityTimelineComponent
  ],
  templateUrl: './starter.component.html',
  styleUrls: ['./starter.component.scss'],
  encapsulation: ViewEncapsulation.None,
})
export class StarterComponent {
  public campaignChart!: Partial<campaignChart>;

  constructor() {
    this.campaignChart = {
      series: [
        {
          name: 'Open Rate',
          data: [40, 72, 35, 88, 45, 92, 60],
          color: 'var(--mat-sys-primary)',
        },
      ],
      chart: {
        type: 'area',
        height: 120,
        fontFamily: 'inherit',
        sparkline: {
          enabled: true,
        },
        toolbar: {
          show: false,
        },
      },
      dataLabels: {
        enabled: false,
      },
      stroke: {
        curve: 'smooth',
        width: 2,
      },
      fill: {
        type: 'gradient',
        gradient: {
          shadeIntensity: 0,
          inverseColors: false,
          opacityFrom: 0.35,
          opacityTo: 0,
          stops: [0, 95, 100],
        },
      },
      tooltip: {
        theme: 'dark',
      },
      xaxis: {
        categories: ['9 AM', '12 PM', '15 PM', '18 PM', '19 PM'],
      },
      yaxis: {
        labels: {
          show: false,
        },
      },
      grid: {
        show: false,
      },
    };
  }
}
