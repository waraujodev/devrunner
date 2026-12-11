import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { ColecoesService } from '../../core/colecoes.service';
import { mensagemDeErro } from '../../core/mensagem-erro';
import { Colecao } from '../../models/colecao.model';
import { DialogoService } from '../../shared/dialogo/dialogo.service';

/** Fluxos com diálogo das collections: criar, renomear e excluir. */
@Injectable({ providedIn: 'root' })
export class ColecaoAcoesService {

  private readonly colecoesService = inject(ColecoesService);
  private readonly dialogo = inject(DialogoService);

  /** Pede o nome e cria; um erro do backend (nome repetido etc.) fica no próprio diálogo. */
  async criar(): Promise<void> {
    await this.dialogo.entrada('Nova collection', 'Nome da collection:', '', async (valor) => {
      try {
        await firstValueFrom(this.colecoesService.criar(valor));
        return null;
      } catch (erro) {
        return mensagemDeErro(erro);
      }
    });
  }

  async renomear(colecao: Colecao): Promise<void> {
    await this.dialogo.entrada('Renomear collection', 'Nome da collection:', colecao.nome, async (valor) => {
      try {
        await firstValueFrom(this.colecoesService.renomear(colecao.id, valor));
        return null;
      } catch (erro) {
        return mensagemDeErro(erro);
      }
    });
  }

  /** Só funciona com a collection vazia (o backend recusa e o motivo aparece no aviso). */
  async excluir(colecao: Colecao): Promise<void> {
    const confirmado = await this.dialogo.confirmar(
      'Excluir collection',
      `Excluir a collection "${colecao.nome}"?`,
      'Excluir',
    );
    if (!confirmado) {
      return;
    }
    try {
      await firstValueFrom(this.colecoesService.excluir(colecao.id));
    } catch (erro) {
      await this.dialogo.aviso('Excluir collection', mensagemDeErro(erro));
    }
  }
}
