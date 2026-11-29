import { Component, ChangeDetectionStrategy } from '@angular/core';

import { SidebarComponent } from '../../components/sidebar/sidebar.component';
import { RouterModule } from '@angular/router';

@Component({
  selector: 'app-dashboard-layout',
  standalone: true,
  imports: [SidebarComponent, RouterModule],
  templateUrl: './dashboard-layout.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './dashboard-layout.component.scss'
})
export class DashboardLayoutComponent {}
