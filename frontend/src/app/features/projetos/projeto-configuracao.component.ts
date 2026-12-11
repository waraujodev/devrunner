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

type CampoPasta = 'pasta' | 'jdk';

const TEMPO_MENSAGEM_SUCESSO_MS = 3000;
const INTEIRO = /^\d+$/;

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
    installMaxsockets: [''],
    installOpts: [''],
    buildOpts: [''],
    servePort: [''],
    serveOpts: [''],
    npmScriptPorta: [''],
  });

  /** Configuração global, para os placeholders de JDK e java.opts. */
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

  protected salvar(): void {
    this.erro.set(null);
    this.sucesso.set(false);

    const valores = this.form.getRawValue();
    const invalido = this.validar(valores.nome, valores.installMaxsockets, valores.servePort, valores.npmScriptPorta);
    if (invalido) {
      this.erro.set(invalido);
      return;
    }

    const request: ProjetoAtualizarRequest = {
      nome: valores.nome.trim(),
      pasta: valores.pasta.trim(),
      jdk: valores.jdk.trim(),
      javaOpts: valores.javaOpts.trim(),
      installMaxsockets: valores.installMaxsockets.trim(),
      installOpts: valores.installOpts.trim(),
      buildOpts: valores.buildOpts.trim(),
      servePort: valores.servePort.trim(),
      serveOpts: valores.serveOpts.trim(),
      npmScriptPorta: valores.npmScriptPorta.trim(),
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

  /** Espelha a validação do backend para evitar a ida ao servidor; quem garante a regra é o backend. */
  private validar(nome: string, maxsockets: string, porta: string, portaScript: string): string | null {
    if (!nome.trim()) {
      return 'Informe o nome do projeto.';
    }
    if (!this.inteiroNaFaixa(maxsockets, 1, 1000)) {
      return 'install.maxsockets deve ser um número entre 1 e 1000, ou vazio.';
    }
    if (!this.inteiroNaFaixa(porta, 1, 65535)) {
      return 'serve.port deve ser um número entre 1 e 65535, ou vazio.';
    }
    if (!this.inteiroNaFaixa(portaScript, 1, 65535)) {
      return 'npm.run.port deve ser um número entre 1 e 65535, ou vazio.';
    }
    return null;
  }

  /** Vazio é válido. */
  private inteiroNaFaixa(texto: string, minimo: number, maximo: number): boolean {
    const valor = texto.trim();
    if (!valor) {
      return true;
    }
    return INTEIRO.test(valor) && Number(valor) >= minimo && Number(valor) <= maximo;
  }

  private preencher(projeto: Projeto): void {
    this.form.setValue({
      nome: projeto.nome,
      pasta: projeto.pasta,
      jdk: projeto.jdk,
      javaOpts: projeto.javaOpts,
      installMaxsockets: projeto.installMaxsockets,
      installOpts: projeto.installOpts,
      buildOpts: projeto.buildOpts,
      servePort: projeto.servePort,
      serveOpts: projeto.serveOpts,
      npmScriptPorta: projeto.npmScriptPorta,
    });
  }

  private exibirSucesso(): void {
    clearTimeout(this.temporizadorSucesso);
    this.sucesso.set(true);
    this.temporizadorSucesso = setTimeout(() => this.sucesso.set(false), TEMPO_MENSAGEM_SUCESSO_MS);
  }
}
