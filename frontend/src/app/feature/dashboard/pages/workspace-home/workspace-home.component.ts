import { Component, inject, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { AuthStore } from '../../../auth/store/auth.store';
import { ProjectStore } from '../../../project/store/project.store';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-workspace-home',
  standalone: true,
  imports: [CommonModule, RouterLink],
  providers: [DatePipe],
  templateUrl: './workspace-home.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './workspace-home.component.scss'
})
export class WorkspaceHomeComponent implements OnInit {
  private readonly authStore = inject(AuthStore);
  private readonly projectStore = inject(ProjectStore);
  
  readonly projects = this.projectStore.projects;
  readonly shootingTechniquesMap = this.projectStore.shootingTechniquesMap;
  readonly projectCount = this.projectStore.projectCount;
  readonly lastModifiedProject = this.projectStore.lastModifiedProject;
  readonly isLoading = this.projectStore.isLoading;

  ngOnInit(): void {
    this.projectStore.loadProjects();
    this.projectStore.loadShootingTechniques();
  }

  getTechniqueName(id?: string): string {
    if (!id) return '';
    return this.shootingTechniquesMap().get(id)?.name || '';
  }

  get userName(): string {
    const user = this.authStore.currentUser();
    return user?.first_name || user?.email?.split('@')[0] || 'Scénariste';
  }
}
