import { Component, inject, ChangeDetectionStrategy } from '@angular/core';

import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ProjectStore } from '../../store/project.store';
import { ProjectType } from '../../models/project.model';

@Component({
  selector: 'app-project-create',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './project-create.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './project-create.component.scss'
})
export class ProjectCreateComponent {
  private readonly fb = inject(FormBuilder);
  private readonly projectStore = inject(ProjectStore);
  
  readonly isLoading = this.projectStore.isLoading;
  readonly shootingTechniques = this.projectStore.shootingTechniques;

  projectForm = this.fb.group({
    title: ['', [Validators.required, Validators.minLength(3)]],
    description: [''],
    p_type: ['movie' as ProjectType, [Validators.required]],
    shooting_technique_id: ['', [Validators.required]],
    is_private: [true]
  });

  constructor() {
    this.projectStore.loadShootingTechniques();
  }

  onSubmit(): void {
    if (this.projectForm.valid) {
      this.projectStore.createProject(this.projectForm.value as any);
    }
  }
}
