import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { ExecucoesService } from '../../core/execucoes.service';
import { mensagemDeErro } from '../../core/mensagem-erro';
import { ProjetosService } from '../../core/projetos.service';
import { WebSocketService } from '../../core/websocket.service';
import { TabsService } from '../../layout/tabs/tabs.service';
import { ExecutarRequest } from '../../models/execucao.model';
import { NpmPasso, Projeto } from '../../models/projeto.model';
import { DialogoService } from '../../shared/dialogo/dialogo.service';
import { EstadoProjeto, ProjetoEstadoService } from './projeto-estado.service';

type CampoPasso = 'maxsockets' | 'porta';

interface ItemNpm {
  passo: NpmPasso;
  rotulo: string;
  campo?: CampoPasso;
}

/** Mesma ordem do enum NpmPasso do backend (ordem de execução). */
const ITENS: ItemNpm[] = [
  { passo: 'INSTALL', rotulo: 'install', campo: 'maxsockets' },
  { passo: 'BUILD', rotulo: 'build' },
  { passo: 'SERVE', rotulo: 'serve', campo: 'porta' },
];

const ORDEM: NpmPasso[] = ITENS.map((item) => item.passo);

/**
 * Painel lateral direito com os passos npm do projeto Angular da aba ativa: marca os desejados e executa
 * em sequência (cada passo só inicia se o anterior terminar bem). As marcações são gravadas no projeto.
 */
@Component({
  selector: 'app-npm-painel',
  templateUrl: './npm-painel.component.html',
  styleUrl: './npm-painel.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NpmPainelComponent {

  private readonly tabs = inject(TabsService);
  private readonly projetosService = inject(ProjetosService);
  private readonly execucoesService = inject(ExecucoesService);
  private readonly webSocket = inject(WebSocketService);
  private readonly dialogo = inject(DialogoService);
  private readonly estadoService = inject(ProjetoEstadoService);

  protected readonly itens = ITENS;

  private readonly projetoId = computed(() => this.tabs.ativa()?.projetoId ?? null);

  protected readonly projeto = computed(() => {
    const id = this.projetoId();
    return id ? this.projetosService.obter(id) : undefined;
  });

  protected readonly estado = computed(() => {
    const id = this.projetoId();
    return id ? this.estadoService.estado(id) : null;
  });

  protected readonly execucaoRodando = computed(() => {
    const id = this.projetoId();
    return id ? this.webSocket.execucaoRodando(id) : null;
  });

  protected readonly execucaoDesabilitada = computed(
    () => !this.projeto()?.npmPassos.length || !!this.execucaoRodando() || !!this.estado()?.iniciando(),
  );

  protected readonly instalacaoDesabilitada = computed(() => !!this.execucaoRodando() || !!this.estado()?.iniciando());

  /** Prévia dos comandos com as marcações atuais, para o tooltip do executar. */
  protected readonly comando = computed(
    () => this.estado()?.acoes().find((acao) => acao.acao === 'NPM')?.comando ?? 'Executar',
  );

  protected marcado(projeto: Projeto, passo: NpmPasso): boolean {
    return projeto.npmPassos.includes(passo);
  }

  protected alternarPasso(projeto: Projeto, passo: NpmPasso): void {
    const anterior = projeto;
    const passos = this.marcado(projeto, passo)
      ? projeto.npmPassos.filter((item) => item !== passo)
      : ORDEM.filter((item) => item === passo || projeto.npmPassos.includes(item));

    this.projetosService.atualizarNaLista({ ...projeto, npmPassos: passos });
    this.projetosService.salvarNpm(projeto.id, { passos }).subscribe({
      next: () => this.carregarPrevia(projeto.id),
      error: (erro: unknown) => {
        this.projetosService.atualizarNaLista(anterior);
        void this.dialogo.aviso('Erro', mensagemDeErro(erro));
      },
    });
  }

  protected valorDoCampo(estado: EstadoProjeto, campo: CampoPasso): string {
    return campo === 'maxsockets' ? estado.maxsockets() : estado.porta();
  }

  protected alterarCampo(estado: EstadoProjeto, campo: CampoPasso, evento: Event): void {
    const valor = (evento.target as HTMLInputElement).value;
    (campo === 'maxsockets' ? estado.maxsockets : estado.porta).set(valor);
  }

  /** Ao sair do campo, grava maxsockets/porta no projeto; em erro, volta ao valor gravado. */
  protected gravarCampo(projeto: Projeto, estado: EstadoProjeto, campo: CampoPasso): void {
    const valor = (campo === 'maxsockets' ? estado.maxsockets() : estado.porta()).trim();
    const gravado = campo === 'maxsockets' ? projeto.installMaxsockets : projeto.servePort;
    if (valor === gravado) {
      return;
    }
    const request =
      campo === 'maxsockets'
        ? { passos: projeto.npmPassos, maxsockets: valor }
        : { passos: projeto.npmPassos, porta: valor };
    this.projetosService.salvarNpm(projeto.id, request).subscribe({
      next: () => this.carregarPrevia(projeto.id),
      error: (erro: unknown) => {
        (campo === 'maxsockets' ? estado.maxsockets : estado.porta).set(gravado);
        void this.dialogo.aviso('Erro', mensagemDeErro(erro));
      },
    });
  }

  protected async executar(): Promise<void> {
    const projeto = this.projeto();
    const estado = this.estado();
    if (!projeto || !estado || this.execucaoDesabilitada()) {
      return;
    }
    estado.iniciando.set(true);
    try {
      const request = await this.montarRequest(projeto, estado);
      if (request) {
        const execucao = await firstValueFrom(this.execucoesService.executar(projeto.id, request));
        this.webSocket.registrar(execucao);
      }
    } catch (erro) {
      await this.dialogo.aviso('Erro', mensagemDeErro(erro));
    } finally {
      estado.iniciando.set(false);
    }
  }

  /** Instala o serve global na versão digitada (vazia = latest). */
  protected async instalarServe(): Promise<void> {
    const projeto = this.projeto();
    const estado = this.estado();
    if (!projeto || !estado || this.instalacaoDesabilitada()) {
      return;
    }
    estado.iniciando.set(true);
    try {
      const execucao = await firstValueFrom(
        this.execucoesService.executar(projeto.id, { acao: 'INSTALAR_SERVE', versao: estado.versaoServe().trim() }),
      );
      this.webSocket.registrar(execucao);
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

  /**
   * Corpo do executar; `null` quando o usuário cancela ou falta a dist.
   * Com serve: sem build, a dist precisa existir agora; com build, ela é escolhida agora só se já houver
   * mais de uma (com 0 ou 1 o backend resolve depois do build).
   */
  private async montarRequest(projeto: Projeto, estado: EstadoProjeto): Promise<ExecutarRequest | null> {
    const request: ExecutarRequest = { acao: 'NPM' };
    if (projeto.npmPassos.includes('INSTALL')) {
      request.maxsockets = estado.maxsockets();
    }
    if (!projeto.npmPassos.includes('SERVE')) {
      return request;
    }
    request.porta = estado.porta();

    const dists = await firstValueFrom(this.execucoesService.dists(projeto.id));
    const comBuild = projeto.npmPassos.includes('BUILD');
    if (comBuild && dists.length <= 1) {
      return request;
    }
    if (!comBuild && dists.length === 0) {
      await this.dialogo.aviso('Serve', 'Nenhuma pasta com index.html em dist\\. Marque também o build.');
      return null;
    }
    const dist =
      dists.length === 1
        ? dists[0]
        : await this.dialogo.escolher(
            'Escolha a pasta',
            comBuild ? 'Qual pasta servir após o build?' : 'Qual pasta servir?',
            dists.map((opcao) => ({ rotulo: opcao, valor: opcao })),
          );
    return dist ? { ...request, dist } : null;
  }

  private carregarPrevia(projetoId: number): void {
    this.execucoesService.acoes(projetoId).subscribe({
      next: (acoes) => this.estadoService.estado(projetoId).acoes.set(acoes),
      error: () => undefined,
    });
  }
}
