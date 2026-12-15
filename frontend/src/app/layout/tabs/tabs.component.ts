import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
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
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TabsComponent {

  protected readonly tabs = inject(TabsService);
  private readonly fechamento = inject(FechamentoAbaService);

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
      this.destino.set(null);
    }
  }

  protected encerrar(): void {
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
