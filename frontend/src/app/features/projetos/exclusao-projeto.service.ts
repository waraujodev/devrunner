import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { mensagemDeErro } from '../../core/mensagem-erro';
import { ProjetosService } from '../../core/projetos.service';
import { WebSocketService } from '../../core/websocket.service';
import { TabsService } from '../../layout/tabs/tabs.service';
import { Projeto } from '../../models/projeto.model';
import { DialogoService } from '../../shared/dialogo/dialogo.service';
import { abaDoProjeto } from './projeto-visual';

const TITULO = 'Excluir projeto';

/** Fluxo de exclusão (aba e lista): bloqueio se rodando → confirmação → histórico → DELETE → fecha a aba. */
@Injectable({ providedIn: 'root' })
export class ExclusaoProjetoService {

  private readonly projetosService = inject(ProjetosService);
  private readonly webSocket = inject(WebSocketService);
  private readonly dialogo = inject(DialogoService);
  private readonly tabs = inject(TabsService);

  async excluir(projeto: Projeto): Promise<void> {
    if (this.webSocket.execucaoRodando(projeto.id)) {
      await this.dialogo.aviso(TITULO, 'Pare o comando em execução antes de excluir o projeto.');
      return;
    }

    const confirmado = await this.dialogo.confirmar(
      TITULO,
      `Remover ${projeto.nome} do DevRunner? A pasta do projeto não é apagada.`,
      'Excluir',
      'Cancelar',
    );
    if (!confirmado) {
      return;
    }

    const apagarHistorico = await this.dialogo.escolher<boolean>(
      'Histórico e logs',
      'Apagar também o histórico e os logs deste projeto?',
      [
        { rotulo: 'Apagar', valor: true },
        { rotulo: 'Manter arquivos', valor: false },
      ],
    );
    if (apagarHistorico === null) {
      return;
    }

    try {
      await firstValueFrom(this.projetosService.excluir(projeto.id, apagarHistorico));
      this.tabs.fechar(abaDoProjeto(projeto).id);
    } catch (erro) {
      await this.dialogo.aviso(TITULO, mensagemDeErro(erro));
    }
  }
}
