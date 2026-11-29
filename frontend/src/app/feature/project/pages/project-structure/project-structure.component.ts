import { Component, inject, OnInit, signal, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { ProjectFeatureService } from '../../services/project-feature.service';
import { ProjectAct, Scene, CharacterBible, ProjectLocation, SceneSetting, SceneTimeOfDay } from '../../models/project-features.model';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-project-structure',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './project-structure.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './project-structure.component.scss'
})
export class ProjectStructureComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly projectFeatureService = inject(ProjectFeatureService);

  projectId: string = '';
  acts = signal<ProjectAct[]>([]);
  scenes = signal<Scene[]>([]);
  characters = signal<CharacterBible[]>([]);
  locations = signal<ProjectLocation[]>([]);
  isCreatingLocation = signal(false);
  locationError = signal<string | null>(null);
  isSavingScene = signal(false);
  sceneError = signal<string | null>(null);
  
  showSceneModal = signal(false);
  editingScene = signal<Scene | null>(null);
  currentActForScene: ProjectAct | null = null;
  newLocationName = '';
  
  sceneForm = {
    setting: 'INT' as SceneSetting,
    location_id: '',
    time_of_day: 'DAY' as SceneTimeOfDay,
    action: '',
    character: '',
    dialogue: '',
    content: '',
    note: ''
  };

  ngOnInit(): void {
    this.projectId = this.route.snapshot.paramMap.get('id') || '';
    if (this.projectId) {
      this.loadData();
    }
  }

  loadData(): void {
    this.projectFeatureService.getActs(this.projectId).subscribe(acts => {
      this.acts.set(acts.sort((a, b) => a.position - b.position));
    });
    this.projectFeatureService.getScenes(this.projectId).subscribe(scenes => {
      this.scenes.set(scenes.sort((a, b) => a.position - b.position));
    });
    this.projectFeatureService.getCharacters(this.projectId).subscribe(chars => {
      this.characters.set(chars);
    });
    this.projectFeatureService.getLocations(this.projectId).subscribe(locations => {
      this.locations.set(locations.sort((a, b) => a.name.localeCompare(b.name)));
    });
  }

  getScenesForAct(actId: string): Scene[] {
    return this.scenes().filter(s => s.act_id === actId);
  }

  createAct(): void {
    const nextPosition = this.acts().length + 1;
    const title = nextPosition === 1 ? 'Acte I' : nextPosition === 2 ? 'Acte II' : nextPosition === 3 ? 'Acte III' : `Acte ${nextPosition}`;
    
    this.projectFeatureService.createAct({
      project_id: this.projectId,
      title: title,
      position: nextPosition
    }).subscribe(act => {
      this.acts.update(current => [...current, act].sort((a, b) => a.position - b.position));
    });
  }

  openAddSceneModal(act: ProjectAct): void {
    this.editingScene.set(null);
    this.currentActForScene = act;
    this.sceneForm = {
      setting: 'INT',
      location_id: '',
      time_of_day: 'DAY',
      action: '',
      character: '',
      dialogue: '',
      content: '',
      note: ''
    };
    this.newLocationName = '';
    this.locationError.set(null);
    this.sceneError.set(null);
    this.showSceneModal.set(true);
  }

  openEditSceneModal(scene: Scene): void {
    this.editingScene.set(scene);
    this.currentActForScene = this.acts().find(act => act.id === scene.act_id) ?? null;
    const location = this.locations().find(item => item.id === scene.location_id)
      ?? this.locations().find(item => item.name.toLowerCase() === scene.location.toLowerCase());
    this.sceneForm = {
      setting: scene.setting,
      location_id: location?.id ?? '',
      time_of_day: scene.time_of_day,
      action: '',
      character: '',
      dialogue: '',
      content: scene.content,
      note: scene.note ?? ''
    };
    this.newLocationName = '';
    this.locationError.set(null);
    this.sceneError.set(null);
    this.showSceneModal.set(true);
  }

  createLocation(): void {
    const name = this.newLocationName.trim();
    if (!name || this.isCreatingLocation()) return;

    this.isCreatingLocation.set(true);
    this.locationError.set(null);
    this.projectFeatureService.createLocation(this.projectId, { name }).subscribe({
      next: location => {
        this.locations.update(current => [...current, location].sort((a, b) => a.name.localeCompare(b.name)));
        this.sceneForm.location_id = location.id;
        this.newLocationName = '';
        this.isCreatingLocation.set(false);
      },
      error: error => {
        this.locationError.set(error.status === 409
          ? 'Ce lieu existe déjà dans la liste du projet.'
          : 'Impossible d’ajouter ce lieu. Réessayez.');
        this.isCreatingLocation.set(false);
      }
    });
  }

  submitScene(): void {
    const selectedLocation = this.locations().find(location => location.id === this.sceneForm.location_id);
    const editingScene = this.editingScene();

    let content = this.sceneForm.content;
    if (!editingScene) {
      content = '';
      if (this.sceneForm.action) {
        content += this.sceneForm.action + '\n\n';
      }
      if (this.sceneForm.character && this.sceneForm.dialogue) {
        content += this.sceneForm.character.toUpperCase() + '\n';
        content += this.sceneForm.dialogue;
      }
    }

    this.isSavingScene.set(true);
    this.sceneError.set(null);

    if (editingScene) {
      this.projectFeatureService.updateScene(editingScene.id, {
        setting: this.sceneForm.setting,
        location: selectedLocation?.name ?? editingScene.location,
        location_id: selectedLocation?.id ?? null,
        time_of_day: this.sceneForm.time_of_day,
        content: content.trim(),
        note: this.sceneForm.note.trim() || null
      }).subscribe({
        next: updatedScene => {
          this.scenes.update(current => current.map(scene => scene.id === updatedScene.id ? updatedScene : scene));
          this.showSceneModal.set(false);
          this.isSavingScene.set(false);
        },
        error: () => {
          this.sceneError.set('Impossible de modifier la scène. Réessayez.');
          this.isSavingScene.set(false);
        }
      });
      return;
    }

    const currentAct = this.currentActForScene;
    if (!currentAct || !selectedLocation) {
      this.isSavingScene.set(false);
      return;
    }

    const actScenes = this.getScenesForAct(currentAct.id);
    const nextPosition = actScenes.length + 1;

    this.projectFeatureService.createScene({
      act_id: currentAct.id,
      project_id: this.projectId,
      position: nextPosition,
      setting: this.sceneForm.setting,
      location: selectedLocation.name,
      location_id: selectedLocation.id,
      time_of_day: this.sceneForm.time_of_day,
      content: content.trim(),
      note: this.sceneForm.note.trim() || undefined
    }).subscribe({
      next: scene => {
        this.scenes.update(current => [...current, scene].sort((a, b) => a.position - b.position));
        this.showSceneModal.set(false);
        this.isSavingScene.set(false);
      },
      error: () => {
        this.sceneError.set('Impossible de créer la scène. Réessayez.');
        this.isSavingScene.set(false);
      }
    });
  }

  deleteAct(id: string): void {
    if (confirm('Supprimer cet acte supprimera aussi toutes ses scènes. Continuer ?')) {
      this.projectFeatureService.deleteAct(id).subscribe(() => {
        this.acts.update(current => current.filter(a => a.id !== id));
        this.scenes.update(current => current.filter(s => s.act_id !== id));
      });
    }
  }

  deleteScene(id: string): void {
    if (confirm('Supprimer cette scène ?')) {
      this.projectFeatureService.deleteScene(id).subscribe(() => {
        this.scenes.update(current => current.filter(s => s.id !== id));
      });
    }
  }
}
