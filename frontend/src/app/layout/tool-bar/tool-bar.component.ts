import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { TabsService } from '../tabs/tabs.service';
import { PainelFerramenta, ToolBarService } from './tool-bar.service';

interface BotaoFerramenta {
  painel: PainelFerramenta;
  icone: string;
  titulo: string;
}

const BOTOES: BotaoFerramenta[] = [
  { painel: 'acoes', icone: 'codicon-play', titulo: 'Ações' },
  { painel: 'historico', icone: 'codicon-history', titulo: 'Histórico' },
];

/** Barra vertical da direita, com os botões dos painéis da aba de projeto ativa. */
@Component({
  selector: 'app-tool-bar',
  templateUrl: './tool-bar.component.html',
  styleUrl: './tool-bar.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ToolBarComponent {

  private readonly tabs = inject(TabsService);
  protected readonly toolBar = inject(ToolBarService);

  protected readonly botoes = BOTOES;
  protected readonly projetoAtivo = computed(() => this.tabs.ativa()?.tipo === 'projeto');

  protected ativo(painel: PainelFerramenta): boolean {
    return this.projetoAtivo() && this.toolBar.painelAberto() === painel;
  }
}
