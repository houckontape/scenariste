import { Component, inject, OnInit, signal, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { ProjectFeatureService } from '../../services/project-feature.service';
import { BrainstormingNote } from '../../models/project-features.model';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-project-notes',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './project-notes.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './project-notes.component.scss'
})
export class ProjectNotesComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly projectFeatureService = inject(ProjectFeatureService);

  projectId: string = '';
  notes = signal<BrainstormingNote[]>([]);
  showCreateForm = false;
  
  newNote = {
    title: '',
    content: ''
  };
  tagsInput = '';

  ngOnInit(): void {
    this.projectId = this.route.snapshot.paramMap.get('id') || '';
    if (this.projectId) {
      this.loadNotes();
    }
  }

  loadNotes(): void {
    this.projectFeatureService.getNotes(this.projectId).subscribe(notes => {
      this.notes.set(notes);
    });
  }

  createNote(): void {
    const tags = this.tagsInput.split(',').map(t => t.trim()).filter(t => t.length > 0);
    this.projectFeatureService.createNote({
      project_id: this.projectId,
      title: this.newNote.title,
      content: this.newNote.content,
      tags: tags.length > 0 ? tags : undefined
    }).subscribe(note => {
      this.notes.update(current => [note, ...current]);
      this.resetForm();
    });
  }

  deleteNote(id: string): void {
    if (confirm('Voulez-vous vraiment supprimer cette note ?')) {
      this.projectFeatureService.deleteNote(id).subscribe(() => {
        this.notes.update(current => current.filter(n => n.id !== id));
      });
    }
  }

  private resetForm(): void {
    this.newNote = { title: '', content: '' };
    this.tagsInput = '';
    this.showCreateForm = false;
  }
}
