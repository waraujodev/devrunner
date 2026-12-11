import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { mensagemDeErro } from '../../core/mensagem-erro';
import { ProjetosService } from '../../core/projetos.service';
import { TabsService } from '../../layout/tabs/tabs.service';
import { Projeto } from '../../models/projeto.model';
import { CadastroProjetoService } from './cadastro-projeto.service';
import { ROTULO_ACAO, ROTULO_STATUS, tempoRelativo } from './execucao-visual';
import { ICONE_TIPO_PROJETO, abaDoProjeto } from './projeto-visual';

/** Intervalo de atualização do tempo relativo dos tooltips. */
const INTERVALO_RELOGIO_MS = 30_000;

/** Lista de projetos da side bar, no visual da lista do Explorer do VS Code. */
@Component({
  selector: 'app-projeto-lista',
  templateUrl: './projeto-lista.component.html',
  styleUrl: './projeto-lista.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProjetoListaComponent implements OnInit {

  private readonly projetosService = inject(ProjetosService);
  private readonly cadastro = inject(CadastroProjetoService);
  private readonly tabs = inject(TabsService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly projetos = this.projetosService.projetos;
  protected readonly ativaId = this.tabs.ativaId;
  protected readonly icones = ICONE_TIPO_PROJETO;

  protected readonly carregado = signal(false);
  protected readonly erro = signal<string | null>(null);

  /** Relógio dos tooltips ("há 5 min"). */
  private readonly agora = signal(Date.now());

  ngOnInit(): void {
    const relogio = setInterval(() => this.agora.set(Date.now()), INTERVALO_RELOGIO_MS);
    this.destroyRef.onDestroy(() => clearInterval(relogio));

    this.projetosService.carregar().subscribe({
      next: () => this.carregado.set(true),
      error: (erro: unknown) => {
        this.erro.set(mensagemDeErro(erro));
        this.carregado.set(true);
      },
    });
  }

  protected tooltip(projeto: Projeto): string {
    const execucao = projeto.ultimaExecucao;
    if (!execucao) {
      return `${projeto.pasta}\nSem execuções`;
    }
    const quando = tempoRelativo(execucao.fim ?? execucao.inicio, this.agora());
    return `${projeto.pasta}\nÚltima: ${ROTULO_ACAO[execucao.acao]} — ${ROTULO_STATUS[execucao.status]} — ${quando}`;
  }

  protected abrir(projeto: Projeto): void {
    this.tabs.abrir(abaDoProjeto(projeto));
  }

  protected adicionar(): void {
    void this.cadastro.iniciar();
  }
}
