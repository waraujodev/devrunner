import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { ProjetosService } from '../../core/projetos.service';
import { TipoProjeto } from '../../models/projeto.model';
import { ProjetoEstadoService } from '../../features/projetos/projeto-estado.service';
import { excedeLimite, resumoLogs } from '../../features/projetos/execucao-visual';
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
  private readonly estadoService = inject(ProjetoEstadoService);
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

  protected readonly configuracoesProjeto = computed(() => {
    const id = this.tabs.ativa()?.projetoId;
    const tipo = this.tipoAtivo();
    return id && (tipo === 'JAVA' || tipo === 'ANGULAR')
      ? this.estadoService.estado(id).configuracoesAbertas
      : null;
  });

  /** Logs do projeto ativo passaram do limite: o botão Histórico ganha um pontinho de aviso. */
  protected readonly logsExcedidos = computed(() => {
    const id = this.tabs.ativa()?.projetoId;
    return id ? excedeLimite(resumoLogs(this.estadoService.estado(id).historico())) : false;
  });

  protected ativo(botao: BotaoFerramenta): boolean {
    return this.habilitado(botao) && this.toolBar.painelAberto() === botao.painel;
  }
}
