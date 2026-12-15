import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { Observable, forkJoin } from 'rxjs';
import { ColecoesService } from '../../core/colecoes.service';
import { mensagemDeErro } from '../../core/mensagem-erro';
import { ProjetosService } from '../../core/projetos.service';
import { TabsService } from '../../layout/tabs/tabs.service';
import { Colecao } from '../../models/colecao.model';
import { Projeto } from '../../models/projeto.model';
import { DialogoService } from '../../shared/dialogo/dialogo.service';
import { CadastroProjetoService } from './cadastro-projeto.service';
import { ColecaoAcoesService } from './colecao-acoes.service';
import { ExclusaoProjetoService } from './exclusao-projeto.service';
import { ROTULO_ACAO, ROTULO_STATUS, tempoRelativo } from './execucao-visual';
import { ProjetoEstadoService } from './projeto-estado.service';
import { ICONE_TIPO_PROJETO, abaDoProjeto, caminhoExibidoDoProjeto } from './projeto-visual';

/** Intervalo de atualização do tempo relativo dos tooltips. */
const INTERVALO_RELOGIO_MS = 30_000;

/** Tamanho aproximado do menu de contexto, para mantê-lo dentro da janela. */
const LARGURA_MENU = 200;
const ALTURA_MENU = 96;

type MenuContexto =
  | { tipo: 'projeto'; projeto: Projeto; x: number; y: number }
  | { tipo: 'colecao'; colecao: Colecao; x: number; y: number };

/** O que está sendo arrastado. */
type Arrasto = { tipo: 'projeto'; id: number } | { tipo: 'colecao'; id: number };

/** Onde vai cair: antes/depois de um item, ou dentro (no fim) de uma collection. */
interface Alvo {
  tipo: 'projeto' | 'colecao';
  id: number;
  posicao: 'antes' | 'depois' | 'dentro';
}

interface Grupo {
  colecao: Colecao;
  projetos: Projeto[];
}

/** Árvore de collections e projetos do painel esquerdo, no visual do Explorer do VS Code. */
@Component({
  selector: 'app-projeto-lista',
  templateUrl: './projeto-lista.component.html',
  styleUrl: './projeto-lista.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:click)': 'fecharMenu()',
    '(document:contextmenu)': 'fecharMenu()',
    '(document:keydown.escape)': 'fecharMenu()',
    '(window:blur)': 'fecharMenu()',
    '(window:resize)': 'fecharMenu()',
  },
})
export class ProjetoListaComponent implements OnInit {

  private readonly projetosService = inject(ProjetosService);
  private readonly colecoesService = inject(ColecoesService);
  private readonly cadastro = inject(CadastroProjetoService);
  private readonly colecaoAcoes = inject(ColecaoAcoesService);
  private readonly exclusao = inject(ExclusaoProjetoService);
  private readonly dialogo = inject(DialogoService);
  private readonly tabs = inject(TabsService);
  private readonly estadoService = inject(ProjetoEstadoService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly ativaId = this.tabs.ativaId;
  protected readonly icones = ICONE_TIPO_PROJETO;

  protected readonly carregado = signal(false);
  protected readonly erro = signal<string | null>(null);

  /** Collections com os seus projetos, cada lista na ordem gravada (e por nome no empate). */
  protected readonly grupos = computed<Grupo[]>(() => {
    const projetos = this.projetosService.projetos();
    return this.colecoesService.colecoes().map((colecao) => ({
      colecao,
      projetos: projetos
        .filter((projeto) => projeto.colecaoId === colecao.id)
        .sort((a, b) => a.ordem - b.ordem || a.nome.localeCompare(b.nome, 'pt-BR', { sensitivity: 'base' })),
    }));
  });

  /** Menu de contexto aberto (botão direito numa collection ou projeto), ou `null`. */
  protected readonly menu = signal<MenuContexto | null>(null);

  protected readonly arrasto = signal<Arrasto | null>(null);
  protected readonly alvo = signal<Alvo | null>(null);

  /** Relógio dos tooltips ("há 5 min"). */
  private readonly agora = signal(Date.now());

  ngOnInit(): void {
    const relogio = setInterval(() => this.agora.set(Date.now()), INTERVALO_RELOGIO_MS);
    this.destroyRef.onDestroy(() => clearInterval(relogio));
    this.recarregar();
  }

  protected tooltip(projeto: Projeto): string {
    const execucao = projeto.ultimaExecucao;
    if (!execucao) {
      return `${caminhoExibidoDoProjeto(projeto)}\nSem execuções`;
    }
    const quando = tempoRelativo(execucao.fim ?? execucao.inicio, this.agora());
    return `${caminhoExibidoDoProjeto(projeto)}\nÚltima: ${ROTULO_ACAO[execucao.acao]} — ${ROTULO_STATUS[execucao.status]} — ${quando}`;
  }

  protected abrir(projeto: Projeto): void {
    this.tabs.abrir(abaDoProjeto(projeto));
  }

  protected alternar(colecao: Colecao): void {
    this.colecoesService.alternarRecolhida(colecao);
  }

  protected adicionar(colecao: Colecao, evento?: Event): void {
    evento?.stopPropagation();
    void this.cadastro.iniciar(colecao.id);
  }

  // ---- menu de contexto ----

  /** Abre o menu na posição do clique; o stopPropagation evita que o document:contextmenu o feche. */
  protected abrirMenuProjeto(evento: MouseEvent, projeto: Projeto): void {
    this.abrirMenu(evento, { tipo: 'projeto', projeto, x: 0, y: 0 });
  }

  protected abrirMenuColecao(evento: MouseEvent, colecao: Colecao): void {
    this.abrirMenu(evento, { tipo: 'colecao', colecao, x: 0, y: 0 });
  }

  protected fecharMenu(): void {
    if (this.menu()) {
      this.menu.set(null);
    }
  }

  protected abrirDoMenu(projeto: Projeto): void {
    this.fecharMenu();
    this.abrir(projeto);
  }

  protected configurarDoMenu(projeto: Projeto): void {
    this.abrirDoMenu(projeto);
    this.estadoService.estado(projeto.id).configuracoesAbertas.set(true);
  }

  protected excluirDoMenu(projeto: Projeto): void {
    this.fecharMenu();
    void this.exclusao.excluir(projeto);
  }

  protected adicionarDoMenu(colecao: Colecao): void {
    this.fecharMenu();
    this.adicionar(colecao);
  }

  protected renomearDoMenu(colecao: Colecao): void {
    this.fecharMenu();
    void this.colecaoAcoes.renomear(colecao);
  }

  protected excluirColecaoDoMenu(colecao: Colecao): void {
    this.fecharMenu();
    void this.colecaoAcoes.excluir(colecao);
  }

  // ---- arrastar e soltar (HTML5) ----

  protected iniciarArrasto(evento: DragEvent, arrasto: Arrasto): void {
    this.fecharMenu();
    this.arrasto.set(arrasto);
    if (evento.dataTransfer) {
      evento.dataTransfer.effectAllowed = 'move';
      evento.dataTransfer.setData('text/plain', `${arrasto.tipo}:${arrasto.id}`);
    }
  }

  protected terminarArrasto(): void {
    this.arrasto.set(null);
    this.alvo.set(null);
  }

  /** Sobre um projeto: só aceita projeto (entra antes ou depois, pela metade da linha). */
  protected sobreProjeto(evento: DragEvent, projeto: Projeto): void {
    const arrasto = this.arrasto();
    if (arrasto?.tipo !== 'projeto' || arrasto.id === projeto.id) {
      return;
    }
    this.aceitar(evento, { tipo: 'projeto', id: projeto.id, posicao: this.metade(evento) });
  }

  /** Sobre a linha da collection: projeto vai para o fim dela; collection entra antes ou depois. */
  protected sobreColecao(evento: DragEvent, colecao: Colecao): void {
    const arrasto = this.arrasto();
    if (!arrasto) {
      return;
    }
    if (arrasto.tipo === 'projeto') {
      this.aceitar(evento, { tipo: 'colecao', id: colecao.id, posicao: 'dentro' });
    } else if (arrasto.id !== colecao.id) {
      this.aceitar(evento, { tipo: 'colecao', id: colecao.id, posicao: this.metade(evento) });
    }
  }

  protected soltar(evento: DragEvent): void {
    evento.preventDefault();
    const arrasto = this.arrasto();
    const alvo = this.alvo();
    this.terminarArrasto();
    if (!arrasto || !alvo) {
      return;
    }
    const pedido = arrasto.tipo === 'projeto' ? this.moverProjeto(arrasto.id, alvo) : this.moverColecao(arrasto.id, alvo);
    pedido?.subscribe({
      error: (erro: unknown) => {
        this.recarregar();
        void this.dialogo.aviso('Mover', mensagemDeErro(erro));
      },
    });
  }

  protected classeAlvo(tipo: 'projeto' | 'colecao', id: number): string {
    const alvo = this.alvo();
    return alvo && alvo.tipo === tipo && alvo.id === id ? `alvo-${alvo.posicao}` : '';
  }

  private aceitar(evento: DragEvent, alvo: Alvo): void {
    evento.preventDefault();
    if (evento.dataTransfer) {
      evento.dataTransfer.dropEffect = 'move';
    }
    const atual = this.alvo();
    if (!atual || atual.tipo !== alvo.tipo || atual.id !== alvo.id || atual.posicao !== alvo.posicao) {
      this.alvo.set(alvo);
    }
  }

  private metade(evento: DragEvent): 'antes' | 'depois' {
    const caixa = (evento.currentTarget as HTMLElement).getBoundingClientRect();
    return evento.clientY < caixa.top + caixa.height / 2 ? 'antes' : 'depois';
  }

  /** Monta a nova lista de projetos da collection de destino e grava. */
  private moverProjeto(projetoId: number, alvo: Alvo): Observable<unknown> | null {
    const colecaoId =
      alvo.tipo === 'colecao' ? alvo.id : this.projetosService.obter(alvo.id)?.colecaoId;
    const grupo = this.grupos().find((item) => item.colecao.id === colecaoId);
    if (!grupo) {
      return null;
    }
    const ids = grupo.projetos.map((projeto) => projeto.id).filter((id) => id !== projetoId);
    const indice =
      alvo.tipo === 'colecao' ? ids.length : ids.indexOf(alvo.id) + (alvo.posicao === 'depois' ? 1 : 0);
    ids.splice(indice, 0, projetoId);
    return this.colecoesService.definirProjetos(grupo.colecao.id, ids);
  }

  private moverColecao(colecaoId: number, alvo: Alvo): Observable<unknown> | null {
    const ids = this.colecoesService.colecoes().map((colecao) => colecao.id).filter((id) => id !== colecaoId);
    const indice = ids.indexOf(alvo.id);
    if (indice < 0) {
      return null;
    }
    ids.splice(indice + (alvo.posicao === 'depois' ? 1 : 0), 0, colecaoId);
    return this.colecoesService.reordenar(ids);
  }

  private abrirMenu(evento: MouseEvent, menu: MenuContexto): void {
    evento.preventDefault();
    evento.stopPropagation();
    this.menu.set({
      ...menu,
      x: Math.max(0, Math.min(evento.clientX, window.innerWidth - LARGURA_MENU)),
      y: Math.max(0, Math.min(evento.clientY, window.innerHeight - ALTURA_MENU)),
    });
  }

  private recarregar(): void {
    forkJoin([this.colecoesService.carregar(), this.projetosService.carregar()]).subscribe({
      next: () => {
        this.erro.set(null);
        this.carregado.set(true);
      },
      error: (erro: unknown) => {
        this.erro.set(mensagemDeErro(erro));
        this.carregado.set(true);
      },
    });
  }
}
