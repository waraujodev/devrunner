import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { TabsService } from '../tabs/tabs.service';
import { ToolBarService } from './tool-bar.service';

/** Barra vertical da direita, com os botões dos painéis da aba de projeto ativa. */
@Component({
  selector: 'app-tool-bar',
  templateUrl: './tool-bar.component.html',
  styleUrl: './tool-bar.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ToolBarComponent {

  private readonly tabs = inject(TabsService);
  protected readonly toolBar = inject(ToolBarService);

  protected readonly projetoAtivo = computed(() => this.tabs.ativa()?.tipo === 'projeto');
  protected readonly historicoAtivo = computed(() => this.projetoAtivo() && this.toolBar.painelAberto() === 'historico');
}
