import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [RouterLink],
  template: `
    <main class="placeholder">
      <a routerLink="/">← Voltar ao início</a>
      <h1>Configurações</h1>
      <p>As preferências do jogo serão implementadas nesta tela.</p>
    </main>
  `,
  styles: [`
    .placeholder {
      max-width: 700px;
      margin: 5rem auto;
      padding: 2rem;
      color: #26334b;
      font-family: Arial, sans-serif;
    }
    a { color: #6177b5; text-decoration: none; }
  `]
})
export class SettingsComponent {}