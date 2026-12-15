import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { AmbienteService } from '../../core/ambiente.service';
import { mensagemDeErro } from '../../core/mensagem-erro';
import { ProjetosService } from '../../core/projetos.service';
import { TabsService } from '../../layout/tabs/tabs.service';
import { DeteccaoProjeto, Projeto, TipoProjeto } from '../../models/projeto.model';
import { DialogoService } from '../../shared/dialogo/dialogo.service';
import { ROTULO_TIPO_PROJETO, abaDoProjeto } from './projeto-visual';

const TITULO = 'Adicionar projeto';

/** Fluxo de cadastro: pasta → detecção → tipo → nome → criação → abre a aba. */
@Injectable({ providedIn: 'root' })
export class CadastroProjetoService {

  private readonly ambiente = inject(AmbienteService);
  private readonly projetosService = inject(ProjetosService);
  private readonly dialogo = inject(DialogoService);
  private readonly tabs = inject(TabsService);

  /** Cadastra um projeto dentro da collection informada. */
  async iniciar(colecaoId: number): Promise<void> {
    const pasta = await this.ambiente.selecionarPasta();
    if (!pasta) {
      return;
    }

    let deteccao: DeteccaoProjeto;
    try {
      deteccao = await firstValueFrom(this.projetosService.detectar(pasta));
    } catch (erro) {
      await this.dialogo.aviso(TITULO, mensagemDeErro(erro));
      return;
    }

    const tipo = await this.escolherTipo(deteccao.tipos);
    if (!tipo) {
      return;
    }

    const arquivoBat = tipo === 'BAT' ? await this.escolherBat(deteccao) : undefined;
    if (tipo === 'BAT' && !arquivoBat) {
      return;
    }
    const projeto = await this.criarComNome(deteccao, tipo, colecaoId, arquivoBat ?? undefined);
    if (projeto) {
      this.tabs.abrir(abaDoProjeto(projeto));
    }
  }

  private escolherTipo(tipos: TipoProjeto[]): Promise<TipoProjeto | null> {
    if (tipos.length < 2) {
      return Promise.resolve(tipos[0] ?? null);
    }
    return this.dialogo.escolher<TipoProjeto>(
      'Tipo do projeto',
      'A pasta tem pom.xml e package.json. Qual o tipo do projeto?',
      [
        { rotulo: ROTULO_TIPO_PROJETO.JAVA, valor: 'JAVA' },
        { rotulo: ROTULO_TIPO_PROJETO.ANGULAR, valor: 'ANGULAR' },
      ],
    );
  }

  private async escolherBat(deteccao: DeteccaoProjeto): Promise<string | null> {
    const arquivos = deteccao.arquivosBat;
    const unico = arquivos.length === 1 ? arquivos[0] : undefined;
    if (unico && !unico.cadastrado) {
      const confirmado = await this.dialogo.confirmar(
        TITULO,
        'Deseja cadastrar "' + unico.nome + '" como projeto BAT?',
        'Cadastrar',
      );
      return confirmado ? unico.nome : null;
    }
    const algumDisponivel = arquivos.some((arquivo) => !arquivo.cadastrado);
    return this.dialogo.escolher(
      'Arquivo BAT',
      algumDisponivel
        ? 'Qual arquivo deseja cadastrar como projeto BAT?'
        : 'Todos os arquivos BAT desta pasta já estão cadastrados.',
      arquivos.map((arquivo) => ({
        rotulo: arquivo.cadastrado ? arquivo.nome + ' (já cadastrado)' : arquivo.nome,
        valor: arquivo.nome,
        desabilitada: arquivo.cadastrado,
      })),
    );
  }

  /** Pede o nome e cria o projeto; um erro do backend fica no próprio diálogo para correção. */
  private async criarComNome(
    deteccao: DeteccaoProjeto,
    tipo: TipoProjeto,
    colecaoId: number,
    arquivoBat?: string,
  ): Promise<Projeto | null> {
    const resultado: { projeto: Projeto | null } = { projeto: null };

    const nome = await this.dialogo.entrada(
      'Nome do projeto',
      `Pasta: ${deteccao.pasta}\nTipo: ${ROTULO_TIPO_PROJETO[tipo]}`,
      arquivoBat?.replace(/\.bat$/i, '') ?? deteccao.nomeSugerido,
      async (valor) => {
        const nomeInformado = valor.trim();
        if (!nomeInformado) {
          return 'Informe o nome do projeto.';
        }
        try {
          resultado.projeto = await firstValueFrom(
            this.projetosService.criar({ nome: nomeInformado, tipo, pasta: deteccao.pasta, colecaoId, arquivoBat }),
          );
          return null;
        } catch (erro) {
          return mensagemDeErro(erro);
        }
      },
    );

    return nome === null ? null : resultado.projeto;
  }
}
