import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ConfiguracaoComponent } from '../../features/configuracao/configuracao.component';
import { ProjetoAbaComponent } from '../../features/projetos/projeto-aba.component';
import { TabsService } from './tabs.service';

@Component({
  selector: 'app-tabs',
  imports: [ConfiguracaoComponent, ProjetoAbaComponent],
  templateUrl: './tabs.component.html',
  styleUrl: './tabs.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TabsComponent {

  protected readonly tabs = inject(TabsService);

  protected fechar(evento: Event, id: string): void {
    evento.stopPropagation();
    this.tabs.fechar(id);
  }
}
