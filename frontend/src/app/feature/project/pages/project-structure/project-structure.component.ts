import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { ProjectFeatureService } from '../../services/project-feature.service';
import { ProjectAct, Scene, CharacterBible, SceneSetting, SceneTimeOfDay, CreateSceneInput } from '../../models/project-features.model';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-project-structure',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './project-structure.component.html',
  styleUrl: './project-structure.component.scss'
})
export class ProjectStructureComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly projectFeatureService = inject(ProjectFeatureService);

  projectId: string = '';
  acts = signal<ProjectAct[]>([]);
  scenes = signal<Scene[]>([]);
  characters = signal<CharacterBible[]>([]);
  
  showSceneModal = signal(false);
  currentActForScene: ProjectAct | null = null;
  
  sceneForm = {
    setting: 'INT' as SceneSetting,
    location: '',
    time_of_day: 'DAY' as SceneTimeOfDay,
    action: '',
    character: '',
    dialogue: ''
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
    this.currentActForScene = act;
    this.sceneForm = {
      setting: 'INT',
      location: '',
      time_of_day: 'DAY',
      action: '',
      character: '',
      dialogue: ''
    };
    this.showSceneModal.set(true);
  }

  submitScene(): void {
    if (!this.currentActForScene || !this.sceneForm.location) return;

    const actScenes = this.getScenesForAct(this.currentActForScene.id);
    const nextPosition = actScenes.length + 1;

    // Construction du contenu au format Fountain-ish
    let content = '';
    if (this.sceneForm.action) {
      content += this.sceneForm.action + '\n\n';
    }
    if (this.sceneForm.character && this.sceneForm.dialogue) {
      content += this.sceneForm.character.toUpperCase() + '\n';
      content += this.sceneForm.dialogue;
    }

    this.projectFeatureService.createScene({
      act_id: this.currentActForScene.id,
      project_id: this.projectId,
      position: nextPosition,
      setting: this.sceneForm.setting,
      location: this.sceneForm.location.toUpperCase(),
      time_of_day: this.sceneForm.time_of_day,
      content: content.trim()
    }).subscribe(scene => {
      this.scenes.update(current => [...current, scene].sort((a, b) => a.position - b.position));
      this.showSceneModal.set(false);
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
