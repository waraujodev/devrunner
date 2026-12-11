import { ChangeDetectionStrategy, Component, DestroyRef, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { AmbienteService } from '../../core/ambiente.service';
import { ApiService } from '../../core/api.service';
import { ConfiguracaoService } from '../../core/configuracao.service';
import { ExecucoesService } from '../../core/execucoes.service';
import { mensagemDeErro } from '../../core/mensagem-erro';
import { ConfiguracaoGlobal } from '../../models/configuracao-global.model';
import { StatusResponse } from '../../models/status-response.model';
import { DialogoService } from '../../shared/dialogo/dialogo.service';
import { textoLimpezaLogs, textoResumoLogs } from '../projetos/execucao-visual';

type CampoPasta = 'pastaMaven' | 'jdkPadrao';

const TEMPO_MENSAGEM_SUCESSO_MS = 3000;

/** Conteúdo da aba Configurações gerais, no visual do editor de Settings do VS Code. */
@Component({
  selector: 'app-configuracao',
  imports: [ReactiveFormsModule],
  templateUrl: './configuracao.component.html',
  styleUrl: './configuracao.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConfiguracaoComponent implements OnInit, OnDestroy {

  private readonly configuracaoService = inject(ConfiguracaoService);
  private readonly apiService = inject(ApiService);
  private readonly ambiente = inject(AmbienteService);
  private readonly execucoesService = inject(ExecucoesService);
  private readonly dialogo = inject(DialogoService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly form = inject(FormBuilder).nonNullable.group({
    pastaMaven: [''],
    settingsXml: [''],
    jdkPadrao: [''],
    javaOptsPadrao: [''],
    logsNaBarraStatus: [true],
  });

  protected readonly salvando = signal(false);
  protected readonly erro = signal<string | null>(null);
  protected readonly sucesso = signal(false);
  protected readonly status = signal<StatusResponse | null>(null);
  protected readonly limpando = signal(false);

  /** "3.412 execuções · 1,2 GB" de todos os projetos; null enquanto carrega. */
  protected readonly resumo = signal<string | null>(null);

  private temporizadorSucesso: ReturnType<typeof setTimeout> | undefined;

  ngOnInit(): void {
    this.configuracaoService.buscar().subscribe({
      next: (configuracao) => this.form.patchValue(configuracao),
      error: (erro: unknown) => this.erro.set(mensagemDeErro(erro)),
    });

    this.carregarResumo();
    this.execucoesService.logsLimpos
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.carregarResumo());

    this.apiService.buscarStatus().subscribe({
      next: (status) => this.status.set(status),
    });
  }

  ngOnDestroy(): void {
    clearTimeout(this.temporizadorSucesso);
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
    this.salvando.set(true);
    this.erro.set(null);
    this.sucesso.set(false);

    const configuracao: ConfiguracaoGlobal = this.form.getRawValue();
    this.configuracaoService.salvar(configuracao).subscribe({
      next: (salva) => {
        this.form.patchValue(salva);
        this.salvando.set(false);
        this.exibirSucesso();
      },
      error: (erro: unknown) => {
        this.erro.set(mensagemDeErro(erro));
        this.salvando.set(false);
      },
    });
  }

  /** Os históricos das abas abertas e a lista de projetos se atualizam pelo `logsLimpos`. */
  protected async limparTodosOsLogs(): Promise<void> {
    const confirmado = await this.dialogo.confirmar(
      'Limpar logs',
      'Apagar o histórico e os logs de todos os projetos? As execuções em andamento são mantidas.',
    );
    if (!confirmado) {
      return;
    }

    this.limpando.set(true);
    try {
      const resultado = await firstValueFrom(this.execucoesService.limparTodos());
      await this.dialogo.aviso('Limpar logs', textoLimpezaLogs(resultado));
    } catch (erro) {
      await this.dialogo.aviso('Limpar logs', mensagemDeErro(erro));
    } finally {
      this.limpando.set(false);
    }
  }

  private carregarResumo(): void {
    this.execucoesService.resumo().subscribe({
      next: (resumo) => this.resumo.set(`${textoResumoLogs(resumo)} no total`),
      error: () => this.resumo.set(null),
    });
  }

  private exibirSucesso(): void {
    clearTimeout(this.temporizadorSucesso);
    this.sucesso.set(true);
    this.temporizadorSucesso = setTimeout(() => this.sucesso.set(false), TEMPO_MENSAGEM_SUCESSO_MS);
  }
}
