import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnDestroy,
  OnInit,
  afterNextRender,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { AmbienteService } from '../../core/ambiente.service';
import { ConfiguracaoService } from '../../core/configuracao.service';
import { ExecucoesService } from '../../core/execucoes.service';
import { mensagemDeErro } from '../../core/mensagem-erro';
import { ProjetosService } from '../../core/projetos.service';
import { ConfiguracaoGlobal } from '../../models/configuracao-global.model';
import { Projeto, ProjetoAtualizarRequest } from '../../models/projeto.model';
import { DialogoService } from '../../shared/dialogo/dialogo.service';
import { textoLimpezaLogs } from './execucao-visual';
import { ExclusaoProjetoService } from './exclusao-projeto.service';
import { ICONE_TIPO_PROJETO } from './projeto-visual';

type CampoPasta = 'pasta' | 'jdk' | 'pastaMaven';

const TEMPO_MENSAGEM_SUCESSO_MS = 3000;

/** Configurações de um projeto, exibidas dentro da aba no lugar do terminal e do histórico. */
@Component({
  selector: 'app-projeto-configuracao',
  imports: [ReactiveFormsModule],
  templateUrl: './projeto-configuracao.component.html',
  styleUrl: './projeto-configuracao.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { tabindex: '-1', '(keydown.escape)': 'aoPressionarEsc()' },
})
export class ProjetoConfiguracaoComponent implements OnInit, OnDestroy {

  private readonly projetosService = inject(ProjetosService);
  private readonly execucoesService = inject(ExecucoesService);
  private readonly configuracaoService = inject(ConfiguracaoService);
  private readonly ambiente = inject(AmbienteService);
  private readonly dialogo = inject(DialogoService);
  private readonly exclusao = inject(ExclusaoProjetoService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly projeto = input.required<Projeto>();

  readonly fechar = output<void>();
  readonly salvo = output<Projeto>();

  protected readonly icones = ICONE_TIPO_PROJETO;

  protected readonly form = inject(FormBuilder).nonNullable.group({
    nome: [''],
    pasta: [''],
    jdk: [''],
    javaOpts: [''],
    pastaMaven: [''],
    settingsXml: [''],
    installOpts: [''],
    buildOpts: [''],
    serveOpts: [''],
  });

  /** Configurações gerais, para os placeholders de JDK, opções da JVM, pasta do Maven e settings.xml. */
  protected readonly global = signal<ConfiguracaoGlobal | null>(null);

  protected readonly salvando = signal(false);
  protected readonly erro = signal<string | null>(null);
  protected readonly sucesso = signal(false);
  protected readonly limpando = signal(false);

  private temporizadorSucesso: ReturnType<typeof setTimeout> | undefined;

  /** Foco no painel para que o Esc funcione logo após abrir. */
  private readonly focar = afterNextRender(() => this.host.nativeElement.focus());

  ngOnInit(): void {
    this.preencher(this.projeto());

    if (this.projeto().tipo === 'JAVA') {
      this.configuracaoService.buscar().subscribe({
        next: (configuracao) => this.global.set(configuracao),
        error: () => this.global.set(null),
      });
    }
  }

  ngOnDestroy(): void {
    clearTimeout(this.temporizadorSucesso);
  }

  /** O Esc de um diálogo aberto é dele (o DialogoService escuta no document, depois deste). */
  protected aoPressionarEsc(): void {
    if (!this.dialogo.atual()) {
      this.fechar.emit();
    }
  }

  protected async selecionarPasta(campo: CampoPasta): Promise<void> {
    const pasta = await this.ambiente.selecionarPasta();
    if (pasta) {
      this.form.controls[campo].setValue(pasta);
    }
  }

  protected async selecionarSettingsXml(): Promise<void> {
    const arquivo = await this.ambiente.selecionarArquivoXml();
    if (arquivo) {
      this.form.controls.settingsXml.setValue(arquivo);
    }
  }

  protected salvar(): void {
    this.erro.set(null);
    this.sucesso.set(false);

    const valores = this.form.getRawValue();
    if (!valores.nome.trim()) {
      this.erro.set('Informe o nome do projeto.');
      return;
    }

    const request: ProjetoAtualizarRequest = {
      nome: valores.nome.trim(),
      pasta: valores.pasta.trim(),
      jdk: valores.jdk.trim(),
      javaOpts: valores.javaOpts.trim(),
      pastaMaven: valores.pastaMaven.trim(),
      settingsXml: valores.settingsXml.trim(),
      installOpts: valores.installOpts.trim(),
      buildOpts: valores.buildOpts.trim(),
      serveOpts: valores.serveOpts.trim(),
    };

    this.salvando.set(true);
    this.projetosService.atualizar(this.projeto().id, request).subscribe({
      next: (projeto) => {
        this.preencher(projeto);
        this.salvando.set(false);
        this.exibirSucesso();
        this.salvo.emit(projeto);
      },
      error: (erro: unknown) => {
        this.erro.set(mensagemDeErro(erro));
        this.salvando.set(false);
      },
    });
  }

  protected async limparLogs(): Promise<void> {
    const confirmado = await this.dialogo.confirmar(
      'Limpar logs',
      'Apagar o histórico e os logs deste projeto? A execução em andamento é mantida.',
    );
    if (!confirmado) {
      return;
    }

    this.limpando.set(true);
    try {
      const resultado = await firstValueFrom(this.execucoesService.limparDoProjeto(this.projeto().id));
      await this.dialogo.aviso('Limpar logs', textoLimpezaLogs(resultado));
    } catch (erro) {
      await this.dialogo.aviso('Limpar logs', mensagemDeErro(erro));
    } finally {
      this.limpando.set(false);
    }
  }

  protected excluir(): void {
    void this.exclusao.excluir(this.projeto());
  }

  protected placeholderJdk(): string {
    return this.global()?.jdkPadrao || 'JAVA_HOME/PATH do sistema';
  }

  protected placeholderJavaOpts(): string {
    return this.global()?.javaOptsPadrao ?? '';
  }

  protected placeholderPastaMaven(): string {
    return this.global()?.pastaMaven || 'mvn do PATH';
  }

  protected placeholderSettingsXml(): string {
    return this.global()?.settingsXml || 'settings padrão do Maven';
  }

  private preencher(projeto: Projeto): void {
    this.form.setValue({
      nome: projeto.nome,
      pasta: projeto.pasta,
      jdk: projeto.jdk,
      javaOpts: projeto.javaOpts,
      pastaMaven: projeto.pastaMaven,
      settingsXml: projeto.settingsXml,
      installOpts: projeto.installOpts,
      buildOpts: projeto.buildOpts,
      serveOpts: projeto.serveOpts,
    });
  }

  private exibirSucesso(): void {
    clearTimeout(this.temporizadorSucesso);
    this.sucesso.set(true);
    this.temporizadorSucesso = setTimeout(() => this.sucesso.set(false), TEMPO_MENSAGEM_SUCESSO_MS);
  }
}
