import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { ExecucoesService } from '../../core/execucoes.service';
import { mensagemDeErro } from '../../core/mensagem-erro';
import { ExecucaoResponse } from '../../models/execucao.model';
import { TabsService } from '../../layout/tabs/tabs.service';
import { DialogoService } from '../../shared/dialogo/dialogo.service';
import {
  ICONE_STATUS,
  ROTULO_ACAO,
  excedeLimite,
  formatarDuracao,
  formatarTamanho,
  resumoLogs,
  textoLimpezaLogs,
  textoResumoLogs,
} from './execucao-visual';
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
  private readonly execucoesService = inject(ExecucoesService);
  private readonly dialogo = inject(DialogoService);

  protected readonly rotulos = ROTULO_ACAO;
  protected readonly iconesStatus = ICONE_STATUS;
  protected readonly formatarDuracao = formatarDuracao;
  protected readonly formatarTamanho = formatarTamanho;

  protected readonly limpando = signal(false);

  private readonly projetoId = computed(() => this.tabs.ativa()?.projetoId ?? null);

  protected readonly estado = computed(() => {
    const projetoId = this.projetoId();
    return projetoId ? this.estadoService.estado(projetoId) : null;
  });

  private readonly resumo = computed(() => resumoLogs(this.estado()?.historico() ?? []));
  protected readonly textoResumo = computed(() => textoResumoLogs(this.resumo()));
  protected readonly excedido = computed(() => excedeLimite(this.resumo()));

  /** A aba do projeto trata a seleção (mostra o log no terminal). */
  protected selecionar(execucao: ExecucaoResponse): void {
    this.estado()?.selecao.next(execucao);
  }

  /** Apaga uma execução do histórico (registro e log), com confirmação. */
  protected async excluir(execucao: ExecucaoResponse): Promise<void> {
    const confirmado = await this.dialogo.confirmar(
      'Excluir execução',
      `Apagar a execução de ${this.rotulos[execucao.acao]} e o log dela?`,
    );
    if (!confirmado) {
      return;
    }

    this.limpando.set(true);
    try {
      await firstValueFrom(this.execucoesService.excluir(execucao));
    } catch (erro) {
      await this.dialogo.aviso('Excluir execução', mensagemDeErro(erro));
    } finally {
      this.limpando.set(false);
    }
  }

  /** Apaga o histórico e os logs do projeto; a aba recarrega o histórico pelo `logsLimpos`. */
  protected async limpar(): Promise<void> {
    const projetoId = this.projetoId();
    if (!projetoId) {
      return;
    }
    const confirmado = await this.dialogo.confirmar(
      'Limpar histórico',
      'Apagar o histórico e os logs deste projeto? A execução em andamento é mantida.',
    );
    if (!confirmado) {
      return;
    }

    this.limpando.set(true);
    try {
      const resultado = await firstValueFrom(this.execucoesService.limparDoProjeto(projetoId));
      await this.dialogo.aviso('Limpar histórico', textoLimpezaLogs(resultado));
    } catch (erro) {
      await this.dialogo.aviso('Limpar histórico', mensagemDeErro(erro));
    } finally {
      this.limpando.set(false);
    }
  }
}
