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
import { LayoutService } from './layout/layout.service';
import { ConfiguracaoService } from './core/configuracao.service';
import { DivisorComponent } from './shared/divisor/divisor.component';
import { TitleBarComponent } from './layout/title-bar/title-bar.component';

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
    DivisorComponent,
    TitleBarComponent,
  ],
  template: `
    <app-title-bar />

    <div class="principal">
      <app-activity-bar
        [projetosAtivo]="sideBarVisivel()"
        [configuracaoAtivo]="configuracaoAtiva()"
        (projetosClicado)="alternarSideBar()"
        (configuracaoClicado)="abrirConfiguracao()" />

      @if (sideBarVisivel()) {
        <app-side-bar [style.width.px]="layout.larguraEsquerda()" />
        <app-divisor (arrastar)="layout.redimensionar('esquerda', $event)" (restaurar)="layout.restaurar('esquerda')" />
      }

      <app-tabs class="area-abas" />

      @if (painelDireito(); as painel) {
        <app-divisor (arrastar)="layout.redimensionar('direita', -$event)" (restaurar)="layout.restaurar('direita')" />
        <div class="painel-direito" [style.width.px]="layout.larguraDireita()">
          @switch (painel) {
            @case ('acoes') {
              <app-acoes-painel />
            }
            @case ('maven') {
              <app-maven-painel />
            }
            @case ('npm') {
              <app-npm-painel />
            }
            @case ('historico') {
              <app-historico-painel />
            }
          }
        </div>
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

    /* Painéis em "ilhas" sobre o fundo da janela; o gap entre elas é o próprio divisor arrastável. */
    .principal {
      display: flex;
      flex: 1;
      min-height: 0;
      padding: 0 0 var(--gap-ilhas);
      background: var(--cor-janela);
    }

    app-side-bar,
    .area-abas,
    .painel-direito {
      border-radius: var(--raio-ilha);
      overflow: hidden;
    }

    .area-abas {
      flex: 1;
      min-width: 0;
    }

    app-side-bar,
    .painel-direito {
      flex-shrink: 0;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AppComponent {

  private readonly tabs = inject(TabsService);
  private readonly projetosService = inject(ProjetosService);
  protected readonly layout = inject(LayoutService);

  /** Lida no início para a barra de status saber se mostra os logs. */
  private readonly carregarConfiguracao = inject(ConfiguracaoService).buscar().subscribe({ error: () => undefined });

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

  /** Painel direito a exibir: o aberto na barra de ferramentas, se fizer sentido para o projeto ativo. */
  protected readonly painelDireito = computed(() => {
    const painel = this.toolBar.painelAberto();
    const tipo = this.tipoProjetoAtivo();
    if (!this.projetoAtivo() || !painel) {
      return null;
    }
    if ((painel === 'maven' && tipo !== 'JAVA') || (painel === 'npm' && tipo !== 'ANGULAR')) {
      return null;
    }
    return painel;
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
