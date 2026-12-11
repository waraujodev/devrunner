import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { WebSocketService } from './core/websocket.service';
import { ActivityBarComponent } from './layout/activity-bar/activity-bar.component';
import { DialogoComponent } from './shared/dialogo/dialogo.component';
import { SideBarComponent } from './layout/side-bar/side-bar.component';
import { StatusBarComponent } from './layout/status-bar/status-bar.component';
import { TabsComponent } from './layout/tabs/tabs.component';
import { TabsService } from './layout/tabs/tabs.service';
import { ToolBarComponent } from './layout/tool-bar/tool-bar.component';
import { ToolBarService } from './layout/tool-bar/tool-bar.service';
import { AcoesPainelComponent } from './features/projetos/acoes-painel.component';
import { HistoricoPainelComponent } from './features/projetos/historico-painel.component';
import { MavenPainelComponent } from './features/projetos/maven-painel.component';
import { NpmPainelComponent } from './features/projetos/npm-painel.component';
import { ProjetosService } from './core/projetos.service';

@Component({
  selector: 'app-root',
  imports: [
    ActivityBarComponent,
    SideBarComponent,
    TabsComponent,
    AcoesPainelComponent,
    MavenPainelComponent,
    NpmPainelComponent,
    HistoricoPainelComponent,
    ToolBarComponent,
    StatusBarComponent,
    DialogoComponent,
  ],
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

      @if (projetoAtivo()) {
        @switch (toolBar.painelAberto()) {
          @case ('acoes') {
            <app-acoes-painel />
          }
          @case ('maven') {
            @if (tipoProjetoAtivo() === 'JAVA') {
              <app-maven-painel />
            }
          }
          @case ('npm') {
            @if (tipoProjetoAtivo() === 'ANGULAR') {
              <app-npm-painel />
            }
          }
          @case ('historico') {
            <app-historico-painel />
          }
        }
      }

      <app-tool-bar />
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
  private readonly projetosService = inject(ProjetosService);

  /** Criado no início do app para que a lista de projetos receba os eventos desde o começo. */
  private readonly webSocket = inject(WebSocketService);

  protected readonly sideBarVisivel = signal(true);
  protected readonly toolBar = inject(ToolBarService);

  protected readonly configuracaoAtiva = computed(() => this.tabs.ativaId() === 'configuracao');
  protected readonly projetoAtivo = computed(() => this.tabs.ativa()?.tipo === 'projeto');
  protected readonly tipoProjetoAtivo = computed(() => {
    const id = this.tabs.ativa()?.projetoId;
    return id ? this.projetosService.obter(id)?.tipo : undefined;
  });

  protected alternarSideBar(): void {
    this.sideBarVisivel.update((visivel) => !visivel);
  }

  protected abrirConfiguracao(): void {
    this.tabs.abrir({
      id: 'configuracao',
      titulo: 'Configurações gerais',
      icone: 'codicon-settings-gear',
      tipo: 'configuracao',
    });
  }
}
