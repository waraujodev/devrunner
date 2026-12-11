import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

@Component({
  selector: 'app-activity-bar',
  templateUrl: './activity-bar.component.html',
  styleUrl: './activity-bar.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ActivityBarComponent {

  readonly projetosAtivo = input(false);
  readonly configuracaoAtivo = input(false);

  readonly projetosClicado = output<void>();
  readonly configuracaoClicado = output<void>();
}
