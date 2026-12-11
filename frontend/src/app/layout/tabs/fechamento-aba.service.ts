import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { ExecucoesService } from '../../core/execucoes.service';
import { WebSocketService } from '../../core/websocket.service';
import { ROTULO_ACAO } from '../../features/projetos/execucao-visual';
import { DialogoService } from '../../shared/dialogo/dialogo.service';
import { Aba } from './aba.model';
import { TabsService } from './tabs.service';

/**
 * Fechamento de aba iniciado pelo usuário: se o projeto da aba tem execução RODANDO,
 * confirma, para o comando e só então fecha. Para fechar sem perguntar, use `TabsService.fechar`.
 */
@Injectable({ providedIn: 'root' })
export class FechamentoAbaService {

  private readonly tabs = inject(TabsService);
  private readonly webSocket = inject(WebSocketService);
  private readonly execucoesService = inject(ExecucoesService);
  private readonly dialogo = inject(DialogoService);

  async fechar(aba: Aba): Promise<void> {
    const execucao = aba.projetoId ? this.webSocket.execucaoRodando(aba.projetoId) : null;
    if (!execucao) {
      this.tabs.fechar(aba.id);
      return;
    }

    const confirmado = await this.dialogo.confirmar(
      'Fechar aba',
      `O comando ${ROTULO_ACAO[execucao.acao]} está em execução. Encerrar e fechar a aba?`,
      'Encerrar e fechar',
      'Cancelar',
    );
    if (!confirmado) {
      return;
    }

    try {
      await firstValueFrom(this.execucoesService.parar(execucao.id));
    } catch {
      // Falha ao parar (ex.: 400 porque o comando já terminou) não impede o fechamento.
    }
    this.tabs.fechar(aba.id);
  }
}
