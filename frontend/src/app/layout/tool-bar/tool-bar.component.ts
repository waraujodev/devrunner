import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { ProjetosService } from '../../core/projetos.service';
import { TipoProjeto } from '../../models/projeto.model';
import { TabsService } from '../tabs/tabs.service';
import { PainelFerramenta, ToolBarService } from './tool-bar.service';

interface BotaoFerramenta {
  painel: PainelFerramenta;
  icone: string;
  titulo: string;
  /** Só aparece para projetos deste tipo; sem ele, aparece sempre (habilitado com qualquer projeto ativo). */
  tipo?: TipoProjeto;
}

const BOTOES: BotaoFerramenta[] = [
  { painel: 'acoes', icone: 'codicon-play', titulo: 'Ações' },
  { painel: 'maven', icone: 'codicon-checklist', titulo: 'Maven', tipo: 'JAVA' },
  { painel: 'npm', icone: 'codicon-package', titulo: 'npm', tipo: 'ANGULAR' },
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
  private readonly projetosService = inject(ProjetosService);
  protected readonly toolBar = inject(ToolBarService);

  protected readonly botoes = BOTOES;

  /** Tipo do projeto da aba ativa; null quando a aba ativa não é de projeto. */
  private readonly tipoAtivo = computed(() => {
    const id = this.tabs.ativa()?.projetoId;
    return id ? (this.projetosService.obter(id)?.tipo ?? null) : null;
  });

  /** Botões de um tipo de projeto (Maven, npm) só aparecem no contexto desse tipo. */
  protected visivel(botao: BotaoFerramenta): boolean {
    return !botao.tipo || botao.tipo === this.tipoAtivo();
  }

  protected habilitado(botao: BotaoFerramenta): boolean {
    return this.tipoAtivo() !== null && this.visivel(botao);
  }

  protected ativo(botao: BotaoFerramenta): boolean {
    return this.habilitado(botao) && this.toolBar.painelAberto() === botao.painel;
  }
}
