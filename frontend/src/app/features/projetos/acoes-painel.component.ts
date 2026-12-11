import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { ExecucoesService } from '../../core/execucoes.service';
import { mensagemDeErro } from '../../core/mensagem-erro';
import { ProjetosService } from '../../core/projetos.service';
import { WebSocketService } from '../../core/websocket.service';
import { TabsService } from '../../layout/tabs/tabs.service';
import { Acao, ExecutarRequest } from '../../models/execucao.model';
import { TipoProjeto } from '../../models/projeto.model';
import { DialogoService } from '../../shared/dialogo/dialogo.service';
import { ROTULO_ACAO } from './execucao-visual';
import { EstadoProjeto, ProjetoEstadoService } from './projeto-estado.service';

type CampoAcao = 'maxsockets' | 'porta';

interface BotaoAcao {
  acao: Acao;
  icone: string;
  separadorAntes?: boolean;
  campo?: CampoAcao;
}

const BOTOES_POR_TIPO: Record<TipoProjeto, BotaoAcao[]> = {
  JAVA: [
    { acao: 'JAVA_RUN', icone: 'codicon-play' },
    { acao: 'SPRING_BOOT_RUN', icone: 'codicon-run-all' },
    { acao: 'CLEAN_PACKAGE', icone: 'codicon-package', separadorAntes: true },
    { acao: 'CLEAN_PACKAGE_SKIP_TESTS', icone: 'codicon-package' },
    { acao: 'CLEAN_INSTALL', icone: 'codicon-tools' },
    { acao: 'CLEAN_INSTALL_SKIP_TESTS', icone: 'codicon-tools' },
  ],
  ANGULAR: [
    { acao: 'NPM_INSTALL', icone: 'codicon-cloud-download', campo: 'maxsockets' },
    { acao: 'NPM_BUILD', icone: 'codicon-tools' },
    { acao: 'SERVE', icone: 'codicon-globe', campo: 'porta' },
    { acao: 'BUILD_SERVE', icone: 'codicon-run-all' },
    { acao: 'INSTALAR_SERVE', icone: 'codicon-extensions', separadorAntes: true },
  ],
};

/** Painel lateral direito com as ações do projeto da aba ativa, além de Parar, Limpar e Configurações. */
@Component({
  selector: 'app-acoes-painel',
  templateUrl: './acoes-painel.component.html',
  styleUrl: './acoes-painel.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AcoesPainelComponent {

  private readonly tabs = inject(TabsService);
  private readonly projetosService = inject(ProjetosService);
  private readonly execucoesService = inject(ExecucoesService);
  private readonly webSocket = inject(WebSocketService);
  private readonly dialogo = inject(DialogoService);
  private readonly estadoService = inject(ProjetoEstadoService);

  protected readonly rotulos = ROTULO_ACAO;

  private readonly projetoId = computed(() => this.tabs.ativa()?.projetoId ?? null);

  protected readonly projeto = computed(() => {
    const id = this.projetoId();
    return id ? this.projetosService.obter(id) : undefined;
  });

  protected readonly estado = computed(() => {
    const id = this.projetoId();
    return id ? this.estadoService.estado(id) : null;
  });

  protected readonly botoes = computed(() => {
    const projeto = this.projeto();
    return projeto ? BOTOES_POR_TIPO[projeto.tipo] : [];
  });

  /** Comando de prévia de cada ação, para o tooltip. */
  protected readonly comandos = computed(
    () => new Map((this.estado()?.acoes() ?? []).map((acao) => [acao.acao, acao.comando] as const)),
  );

  protected readonly execucaoRodando = computed(() => {
    const id = this.projetoId();
    return id ? this.webSocket.execucaoRodando(id) : null;
  });

  protected readonly acoesDesabilitadas = computed(
    () => !!this.execucaoRodando() || !!this.estado()?.iniciando(),
  );

  protected valorDoCampo(estado: EstadoProjeto, campo: CampoAcao): string {
    return campo === 'maxsockets' ? estado.maxsockets() : estado.porta();
  }

  protected alterarCampo(estado: EstadoProjeto, campo: CampoAcao, evento: Event): void {
    const valor = (evento.target as HTMLInputElement).value;
    (campo === 'maxsockets' ? estado.maxsockets : estado.porta).set(valor);
  }

  protected async executar(acao: Acao): Promise<void> {
    const projetoId = this.projetoId();
    const estado = this.estado();
    if (!projetoId || !estado || this.acoesDesabilitadas()) {
      return;
    }
    estado.iniciando.set(true);
    try {
      const request = await this.montarRequest(projetoId, estado, acao);
      if (request) {
        const execucao = await firstValueFrom(this.execucoesService.executar(projetoId, request));
        this.webSocket.registrar(execucao);
      }
    } catch (erro) {
      await this.dialogo.aviso('Erro', mensagemDeErro(erro));
    } finally {
      estado.iniciando.set(false);
    }
  }

  protected async parar(): Promise<void> {
    const execucao = this.execucaoRodando();
    if (!execucao) {
      return;
    }
    try {
      await firstValueFrom(this.execucoesService.parar(execucao.id));
    } catch (erro) {
      await this.dialogo.aviso('Erro', mensagemDeErro(erro));
    }
  }

  protected limpar(): void {
    this.estado()?.limpeza.next();
  }

  protected abrirConfiguracoes(): void {
    this.estado()?.configuracoesAbertas.set(true);
  }

  /** Monta o corpo do executar; `null` quando o usuário cancela ou falta o artefato necessário. */
  private async montarRequest(projetoId: number, estado: EstadoProjeto, acao: Acao): Promise<ExecutarRequest | null> {
    switch (acao) {
      case 'JAVA_RUN': {
        const jars = await firstValueFrom(this.execucoesService.jars(projetoId));
        if (jars.length === 0) {
          await this.dialogo.aviso('Run', 'Nenhum .jar em target\\. Rode um Clean package antes.');
          return null;
        }
        const jar = jars.length === 1 ? jars[0] : await this.escolher('Escolha o jar', 'Qual .jar executar?', jars);
        return jar ? { acao, jar } : null;
      }
      case 'SERVE': {
        const dists = await firstValueFrom(this.execucoesService.dists(projetoId));
        if (dists.length === 0) {
          await this.dialogo.aviso('Serve', 'Nenhuma pasta com index.html em dist\\. Rode o Build antes.');
          return null;
        }
        const dist =
          dists.length === 1 ? dists[0] : await this.escolher('Escolha a pasta', 'Qual pasta servir?', dists);
        return dist ? { acao, dist, porta: estado.porta() } : null;
      }
      case 'BUILD_SERVE': {
        // Com 0 ou 1 pasta o backend resolve depois do build.
        const dists = await firstValueFrom(this.execucoesService.dists(projetoId));
        if (dists.length <= 1) {
          return { acao, porta: estado.porta() };
        }
        const dist = await this.escolher('Escolha a pasta', 'Qual pasta servir após o build?', dists);
        return dist ? { acao, dist, porta: estado.porta() } : null;
      }
      case 'NPM_INSTALL':
        return { acao, maxsockets: estado.maxsockets() };
      default:
        return { acao };
    }
  }

  private escolher(titulo: string, mensagem: string, opcoes: string[]): Promise<string | null> {
    return this.dialogo.escolher(
      titulo,
      mensagem,
      opcoes.map((opcao) => ({ rotulo: opcao, valor: opcao })),
    );
  }
}
