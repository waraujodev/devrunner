import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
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
