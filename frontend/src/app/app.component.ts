import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { WebSocketService } from './core/websocket.service';
import { ActivityBarComponent } from './layout/activity-bar/activity-bar.component';
import { DialogoComponent } from './shared/dialogo/dialogo.component';
import { SideBarComponent } from './layout/side-bar/side-bar.component';
import { StatusBarComponent } from './layout/status-bar/status-bar.component';
import { TabsComponent } from './layout/tabs/tabs.component';
import { TabsService } from './layout/tabs/tabs.service';

@Component({
  selector: 'app-root',
  imports: [ActivityBarComponent, SideBarComponent, TabsComponent, StatusBarComponent, DialogoComponent],
  template: `
    <div class="principal">
      <app-activity-bar
        [projetosAtivo]="sideBarVisivel()"
        [configuracaoAtivo]="configuracaoAtiva()"
        (projetosClicado)="alternarSideBar()"
        (configuracaoClicado)="abrirConfiguracao()" />

      @if (sideBarVisivel()) {
        <app-side-bar />
      }

      <app-tabs class="area-abas" />
    </div>

    <app-status-bar />

    <app-dialogo />
  `,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      height: 100vh;
      overflow: hidden;
    }

    .principal {
      display: flex;
      flex: 1;
      min-height: 0;
    }

    .area-abas {
      flex: 1;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AppComponent {

  private readonly tabs = inject(TabsService);

  /** Criado no início do app para que a lista de projetos receba os eventos desde o começo. */
  private readonly webSocket = inject(WebSocketService);

  protected readonly sideBarVisivel = signal(true);
  protected readonly configuracaoAtiva = computed(() => this.tabs.ativaId() === 'configuracao');

  protected alternarSideBar(): void {
    this.sideBarVisivel.update((visivel) => !visivel);
  }

  protected abrirConfiguracao(): void {
    this.tabs.abrir({
      id: 'configuracao',
      titulo: 'Configuração',
      icone: 'codicon-settings-gear',
      tipo: 'configuracao',
    });
  }
}
