import { Component, inject, signal, ChangeDetectionStrategy } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthStore } from '../../../feature/auth/store/auth.store';

@Component({
  selector: 'app-top-bar',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './top-bar.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './top-bar.component.scss'
})
export class TopBarComponent {
  protected readonly authStore = inject(AuthStore);
  isMenuOpen = signal(false);

  toggleMenu() {
    this.isMenuOpen.update(v => !v);
  }

  logout() {
      this.authStore.logout();
  }
}
