import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { mensagemDeErro } from '../../core/mensagem-erro';
import { ProjetosService } from '../../core/projetos.service';
import { TabsService } from '../../layout/tabs/tabs.service';
import { Projeto } from '../../models/projeto.model';
import { CadastroProjetoService } from './cadastro-projeto.service';
import { ICONE_TIPO_PROJETO, abaDoProjeto } from './projeto-visual';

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

  protected readonly projetos = this.projetosService.projetos;
  protected readonly ativaId = this.tabs.ativaId;
  protected readonly icones = ICONE_TIPO_PROJETO;

  protected readonly carregado = signal(false);
  protected readonly erro = signal<string | null>(null);

  ngOnInit(): void {
    this.projetosService.carregar().subscribe({
      next: () => this.carregado.set(true),
      error: (erro: unknown) => {
        this.erro.set(mensagemDeErro(erro));
        this.carregado.set(true);
      },
    });
  }

  protected abrir(projeto: Projeto): void {
    this.tabs.abrir(abaDoProjeto(projeto));
  }

  protected adicionar(): void {
    void this.cadastro.iniciar();
  }
}
