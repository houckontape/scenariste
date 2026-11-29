import { Component, inject, OnInit, signal, ChangeDetectionStrategy } from '@angular/core';

import { ActivatedRoute } from '@angular/router';
import { ProjectFeatureService } from '../../services/project-feature.service';
import { CharacterBible } from '../../models/project-features.model';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-project-characters',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './project-characters.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './project-characters.component.scss'
})
export class ProjectCharactersComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly projectFeatureService = inject(ProjectFeatureService);

  projectId: string = '';
  characters = signal<CharacterBible[]>([]);
  showCreateForm = false;
  
  newCharacter = {
    full_name: '',
    character_role: 'protagonist',
    avatar_url: '',
    description: ''
  };

  ngOnInit(): void {
    this.projectId = this.route.snapshot.paramMap.get('id') || '';
    if (this.projectId) {
      this.loadCharacters();
    }
  }

  loadCharacters(): void {
    this.projectFeatureService.getCharacters(this.projectId).subscribe(chars => {
      this.characters.set(chars);
    });
  }

  createCharacter(): void {
    this.projectFeatureService.createCharacter({
      project_id: this.projectId,
      full_name: this.newCharacter.full_name,
      character_role: this.newCharacter.character_role,
      avatar_url: this.newCharacter.avatar_url || undefined,
      description: this.newCharacter.description || undefined
    }).subscribe(char => {
      this.characters.update(current => [...current, char]);
      this.resetForm();
    });
  }

  deleteCharacter(id: string): void {
    if (confirm('Voulez-vous vraiment supprimer ce personnage ?')) {
      this.projectFeatureService.deleteCharacter(id).subscribe(() => {
        this.characters.update(current => current.filter(c => c.id !== id));
      });
    }
  }

  private resetForm(): void {
    this.newCharacter = { 
      full_name: '', 
      character_role: 'protagonist', 
      avatar_url: '', 
      description: '' 
    };
    this.showCreateForm = false;
  }
}
