import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { ExecucaoResponse } from '../../models/execucao.model';
import { TabsService } from '../../layout/tabs/tabs.service';
import { ICONE_STATUS, ROTULO_ACAO, formatarDuracao } from './execucao-visual';
import { ProjetoEstadoService } from './projeto-estado.service';

/** Painel lateral direito com o histórico de execuções do projeto da aba ativa. */
@Component({
  selector: 'app-historico-painel',
  imports: [DatePipe],
  templateUrl: './historico-painel.component.html',
  styleUrl: './historico-painel.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HistoricoPainelComponent {

  private readonly tabs = inject(TabsService);
  private readonly estadoService = inject(ProjetoEstadoService);

  protected readonly rotulos = ROTULO_ACAO;
  protected readonly iconesStatus = ICONE_STATUS;
  protected readonly formatarDuracao = formatarDuracao;

  protected readonly estado = computed(() => {
    const projetoId = this.tabs.ativa()?.projetoId;
    return projetoId ? this.estadoService.estado(projetoId) : null;
  });

  /** A aba do projeto trata a seleção (mostra o log no terminal). */
  protected selecionar(execucao: ExecucaoResponse): void {
    this.estado()?.selecao.next(execucao);
  }
}
