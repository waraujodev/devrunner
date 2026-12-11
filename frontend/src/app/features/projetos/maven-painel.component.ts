import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { ExecucoesService } from '../../core/execucoes.service';
import { mensagemDeErro } from '../../core/mensagem-erro';
import { ProjetosService } from '../../core/projetos.service';
import { WebSocketService } from '../../core/websocket.service';
import { TabsService } from '../../layout/tabs/tabs.service';
import { MavenObjetivo, Projeto } from '../../models/projeto.model';
import { DialogoService } from '../../shared/dialogo/dialogo.service';
import { ProjetoEstadoService } from './projeto-estado.service';

interface GrupoMaven {
  titulo: string;
  objetivos: { objetivo: MavenObjetivo; goal: string }[];
}

/** Mesma ordem do enum MavenObjetivo do backend (ordem de execução). */
const GRUPOS: GrupoMaven[] = [
  {
    titulo: 'Lifecycle',
    objetivos: [
      { objetivo: 'CLEAN', goal: 'clean' },
      { objetivo: 'VALIDATE', goal: 'validate' },
      { objetivo: 'COMPILE', goal: 'compile' },
      { objetivo: 'TEST', goal: 'test' },
      { objetivo: 'PACKAGE', goal: 'package' },
      { objetivo: 'VERIFY', goal: 'verify' },
      { objetivo: 'INSTALL', goal: 'install' },
      { objetivo: 'SITE', goal: 'site' },
      { objetivo: 'DEPLOY', goal: 'deploy' },
    ],
  },
  {
    titulo: 'Plugins',
    objetivos: [{ objetivo: 'SPRING_BOOT_RUN', goal: 'spring-boot:run' }],
  },
];

const ORDEM: MavenObjetivo[] = GRUPOS.flatMap((grupo) => grupo.objetivos.map((item) => item.objetivo));

/**
 * Painel lateral direito com os objetivos Maven do projeto Java da aba ativa: marca os desejados
 * e executa todos num único comando. As marcações são gravadas no projeto a cada alteração.
 */
@Component({
  selector: 'app-maven-painel',
  templateUrl: './maven-painel.component.html',
  styleUrl: './maven-painel.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MavenPainelComponent {

  private readonly tabs = inject(TabsService);
  private readonly projetosService = inject(ProjetosService);
  private readonly execucoesService = inject(ExecucoesService);
  private readonly webSocket = inject(WebSocketService);
  private readonly dialogo = inject(DialogoService);
  private readonly estadoService = inject(ProjetoEstadoService);

  protected readonly grupos = GRUPOS;

  private readonly projetoId = computed(() => this.tabs.ativa()?.projetoId ?? null);

  protected readonly projeto = computed(() => {
    const id = this.projetoId();
    return id ? this.projetosService.obter(id) : undefined;
  });

  private readonly estado = computed(() => {
    const id = this.projetoId();
    return id ? this.estadoService.estado(id) : null;
  });

  protected readonly execucaoRodando = computed(() => {
    const id = this.projetoId();
    return id ? this.webSocket.execucaoRodando(id) : null;
  });

  protected readonly execucaoDesabilitada = computed(
    () =>
      !this.projeto()?.mavenObjetivos.length || !!this.execucaoRodando() || !!this.estado()?.iniciando(),
  );

  /** Prévia do comando com as marcações atuais, para o tooltip do executar. */
  protected readonly comando = computed(
    () => this.estado()?.acoes().find((acao) => acao.acao === 'MAVEN')?.comando ?? 'Executar',
  );

  protected marcado(projeto: Projeto, objetivo: MavenObjetivo): boolean {
    return projeto.mavenObjetivos.includes(objetivo);
  }

  protected alternarObjetivo(projeto: Projeto, objetivo: MavenObjetivo): void {
    const marcados = this.marcado(projeto, objetivo)
      ? projeto.mavenObjetivos.filter((item) => item !== objetivo)
      : ORDEM.filter((item) => item === objetivo || projeto.mavenObjetivos.includes(item));
    this.salvar(projeto, marcados, projeto.mavenPularTestes);
  }

  protected alternarPularTestes(projeto: Projeto): void {
    this.salvar(projeto, projeto.mavenObjetivos, !projeto.mavenPularTestes);
  }

  protected async executar(): Promise<void> {
    const projetoId = this.projetoId();
    const estado = this.estado();
    if (!projetoId || !estado || this.execucaoDesabilitada()) {
      return;
    }
    estado.iniciando.set(true);
    try {
      const execucao = await firstValueFrom(this.execucoesService.executar(projetoId, { acao: 'MAVEN' }));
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

  /** Atualiza a tela na hora e grava; em erro, volta ao estado anterior. Depois recarrega a prévia do comando. */
  private salvar(projeto: Projeto, objetivos: MavenObjetivo[], pularTestes: boolean): void {
    this.projetosService.atualizarNaLista({ ...projeto, mavenObjetivos: objetivos, mavenPularTestes: pularTestes });
    this.projetosService.salvarMaven(projeto.id, { objetivos, pularTestes }).subscribe({
      next: () => this.carregarPrevia(projeto.id),
      error: (erro: unknown) => {
        this.projetosService.atualizarNaLista(projeto);
        void this.dialogo.aviso('Erro', mensagemDeErro(erro));
      },
    });
  }

  private carregarPrevia(projetoId: number): void {
    this.execucoesService.acoes(projetoId).subscribe({
      next: (acoes) => this.estadoService.estado(projetoId).acoes.set(acoes),
      error: () => undefined,
    });
  }
}
