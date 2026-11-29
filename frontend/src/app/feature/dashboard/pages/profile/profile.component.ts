import { Component, inject, ChangeDetectionStrategy } from '@angular/core';

import { AuthStore } from '../../../auth/store/auth.store';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './profile.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './profile.component.scss'
})
export class ProfileComponent {
  private readonly authStore = inject(AuthStore);
  readonly user = this.authStore.currentUser;

  profileData = {
    first_name: this.user()?.first_name ?? '',
    last_name: this.user()?.last_name ?? '',
    bio: '', // Ajouté pour le test, pas encore dans le modèle User
    avatar_url: this.user()?.avatar_url ?? ''
  };
}
