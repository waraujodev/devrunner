import { ChangeDetectionStrategy, Component, ElementRef, afterRenderEffect, inject, signal, viewChild } from '@angular/core';
import { ConfiguracaoComponent } from '../../features/configuracao/configuracao.component';
import { ProjetoAbaComponent } from '../../features/projetos/projeto-aba.component';
import { Aba } from './aba.model';
import { FechamentoAbaService } from './fechamento-aba.service';
import { TabsService } from './tabs.service';

const BOTAO_DO_MEIO = 1;

@Component({
  selector: 'app-tabs',
  imports: [ConfiguracaoComponent, ProjetoAbaComponent],
  templateUrl: './tabs.component.html',
  styleUrl: './tabs.component.scss',
  host: { '(document:pointerdown)': 'fecharListaAoClicarFora($event)' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TabsComponent {

  protected readonly tabs = inject(TabsService);
  private readonly fechamento = inject(FechamentoAbaService);

  private readonly faixa = viewChild<ElementRef<HTMLElement>>('faixa');
  private readonly lista = viewChild<ElementRef<HTMLElement>>('lista');
  protected readonly inicioVisivel = signal(true);
  protected readonly fimVisivel = signal(true);
  protected readonly excedeFaixa = signal(false);
  protected readonly listaAberta = signal(false);
  private quadroArraste = 0;
  private velocidadeArraste = 0;

  constructor() {
    afterRenderEffect((limpar) => {
      const faixa = this.faixa()?.nativeElement;
      if (!faixa) {
        this.listaAberta.set(false);
        return;
      }
      const observador = new ResizeObserver(() => this.atualizarRolagem());
      observador.observe(faixa);
      for (const aba of faixa.children) {
        observador.observe(aba);
      }
      limpar(() => observador.disconnect());
    });
    afterRenderEffect(() => {
      const faixa = this.faixa()?.nativeElement;
      const ativa = this.tabs.ativaId();
      const aba = Array.from(faixa?.children ?? []).find(
        (item) => item.getAttribute('data-aba-id') === ativa,
      );
      aba?.scrollIntoView({ inline: 'nearest', block: 'nearest' });
    });
    afterRenderEffect(() => {
      const lista = this.lista()?.nativeElement;
      (lista?.querySelector<HTMLElement>('[aria-checked="true"]')
        ?? lista?.querySelector<HTMLElement>('button'))?.focus();
    });
  }

  protected atualizarRolagem(): void {
    const faixa = this.faixa()?.nativeElement;
    if (!faixa) {
      return;
    }
    const excede = faixa.scrollWidth - faixa.clientWidth > 1;
    this.excedeFaixa.set(excede);
    this.inicioVisivel.set(faixa.scrollLeft <= 1);
    this.fimVisivel.set(faixa.scrollLeft + faixa.clientWidth >= faixa.scrollWidth - 1);
    if (!excede) {
      this.listaAberta.set(false);
    }
  }

  protected rolar(sentido: number): void {
    const faixa = this.faixa()?.nativeElement;
    faixa?.scrollBy({ left: sentido * faixa.clientWidth * 0.8, behavior: 'smooth' });
  }

  protected rolarComMouse(evento: WheelEvent): void {
    const faixa = this.faixa()?.nativeElement;
    if (!faixa || evento.ctrlKey || Math.abs(evento.deltaX) >= Math.abs(evento.deltaY) || !evento.cancelable) {
      return;
    }
    const unidade = evento.deltaMode === 1 ? 16 : evento.deltaMode === 2 ? faixa.clientWidth : 1;
    const limite = faixa.scrollWidth - faixa.clientWidth;
    const destino = Math.min(limite, Math.max(0, faixa.scrollLeft + evento.deltaY * unidade));
    if (limite > 0 && destino !== faixa.scrollLeft) {
      evento.preventDefault();
      faixa.scrollLeft = destino;
    }
  }

  protected teclarNaLista(evento: KeyboardEvent, botaoLista: HTMLButtonElement): void {
    if (evento.key === 'Escape') {
      evento.preventDefault();
      this.listaAberta.set(false);
      botaoLista.focus();
      return;
    }
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(evento.key)) {
      return;
    }
    const itens = Array.from((evento.currentTarget as HTMLElement).querySelectorAll('button'));
    const atual = itens.indexOf(evento.target as HTMLButtonElement);
    const ultimo = itens.length - 1;
    const destino = evento.key === 'Home' ? 0 : evento.key === 'End' ? ultimo
      : evento.key === 'ArrowDown' ? Math.min(atual + 1, ultimo) : Math.max(0, atual - 1);
    evento.preventDefault();
    itens[destino]?.focus();
  }

  protected sairDaLista(evento: FocusEvent, botaoLista: HTMLButtonElement): void {
    const destino = evento.relatedTarget as Node | null;
    if (destino !== botaoLista && !(evento.currentTarget as HTMLElement).contains(destino)) {
      this.listaAberta.set(false);
    }
  }

  protected fecharListaAoClicarFora(evento: PointerEvent): void {
    const lista = this.lista()?.nativeElement;
    if (lista && !lista.parentElement?.contains(evento.target as Node)) {
      this.listaAberta.set(false);
    }
  }

  protected escolherAba(id: string): void {
    this.tabs.ativar(id);
    const faixa = this.faixa()?.nativeElement;
    Array.from(faixa?.children ?? []).find(
      (item) => item.getAttribute('data-aba-id') === id,
    )?.scrollIntoView({ inline: 'nearest', block: 'nearest' });
    this.listaAberta.set(false);
  }

  protected rolarAoArrastar(evento: DragEvent): void {
    const faixa = this.faixa()?.nativeElement;
    if (!faixa || !this.origem) {
      return;
    }
    const limites = faixa.getBoundingClientRect();
    this.velocidadeArraste = evento.clientX < limites.left + 28 ? -8
      : evento.clientX > limites.right - 28 ? 8 : 0;
    if (this.velocidadeArraste && !this.quadroArraste) {
      const rolar = () => {
        faixa.scrollLeft += this.velocidadeArraste;
        this.destino.set(null);
        this.quadroArraste = this.velocidadeArraste ? requestAnimationFrame(rolar) : 0;
      };
      this.quadroArraste = requestAnimationFrame(rolar);
    }
  }

  private origem: string | null = null;
  protected readonly destino = signal<{ id: string; depois: boolean } | null>(null);

  protected iniciar(evento: DragEvent, id: string): void {
    if (!evento.dataTransfer || (evento.target as Element).closest('button')) {
      evento.preventDefault();
      return;
    }
    this.origem = id;
    evento.dataTransfer.effectAllowed = 'move';
    evento.dataTransfer.setData('text/plain', id);
  }

  protected arrastar(evento: DragEvent, id: string): void {
    if (!this.origem || this.origem === id) {
      this.destino.set(null);
      return;
    }
    evento.preventDefault();
    const aba = (evento.currentTarget as HTMLElement).getBoundingClientRect();
    this.destino.set({ id, depois: evento.clientX >= aba.left + aba.width / 2 });
  }

  protected soltar(evento: DragEvent, id: string): void {
    this.arrastar(evento, id);
    const destino = this.destino();
    if (this.origem && destino) {
      this.tabs.mover(this.origem, destino.id, destino.depois);
    }
    this.encerrar();
  }

  protected sairDaFaixa(evento: DragEvent): void {
    if (!(evento.currentTarget as HTMLElement).contains(evento.relatedTarget as Node | null)) {
      this.velocidadeArraste = 0;
      this.destino.set(null);
    }
  }

  protected encerrar(): void {
    this.velocidadeArraste = 0;
    cancelAnimationFrame(this.quadroArraste);
    this.quadroArraste = 0;
    this.origem = null;
    this.destino.set(null);
  }

  protected fechar(evento: Event, aba: Aba): void {
    evento.stopPropagation();
    void this.fechamento.fechar(aba);
  }

  /** Clique do meio fecha a aba, como no VS Code. */
  protected fecharComBotaoDoMeio(evento: MouseEvent, aba: Aba): void {
    if (evento.button === BOTAO_DO_MEIO) {
      evento.preventDefault();
      this.fechar(evento, aba);
    }
  }

  /** Evita a rolagem automática do navegador ao pressionar o botão do meio sobre a aba. */
  protected impedirRolagemAutomatica(evento: MouseEvent): void {
    if (evento.button === BOTAO_DO_MEIO) {
      evento.preventDefault();
    }
  }
}
