import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { AmbienteService } from '../../core/ambiente.service';
import { ApiService } from '../../core/api.service';
import { ConfiguracaoService } from '../../core/configuracao.service';
import { ConfiguracaoGlobal } from '../../models/configuracao-global.model';
import { StatusResponse } from '../../models/status-response.model';

type CampoPasta = 'pastaMaven' | 'jdkPadrao';

const TEMPO_MENSAGEM_SUCESSO_MS = 3000;

/** Conteúdo da aba Configuração, no visual do editor de Settings do VS Code. */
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

  protected readonly form = inject(FormBuilder).nonNullable.group({
    pastaMaven: [''],
    settingsXml: [''],
    jdkPadrao: [''],
    javaOptsPadrao: [''],
  });

  protected readonly salvando = signal(false);
  protected readonly erro = signal<string | null>(null);
  protected readonly sucesso = signal(false);
  protected readonly status = signal<StatusResponse | null>(null);

  private temporizadorSucesso: ReturnType<typeof setTimeout> | undefined;

  ngOnInit(): void {
    this.configuracaoService.buscar().subscribe({
      next: (configuracao) => this.form.patchValue(configuracao),
      error: (resposta: HttpErrorResponse) => this.erro.set(this.mensagemDeErro(resposta)),
    });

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
      error: (resposta: HttpErrorResponse) => {
        this.erro.set(this.mensagemDeErro(resposta));
        this.salvando.set(false);
      },
    });
  }

  private exibirSucesso(): void {
    clearTimeout(this.temporizadorSucesso);
    this.sucesso.set(true);
    this.temporizadorSucesso = setTimeout(() => this.sucesso.set(false), TEMPO_MENSAGEM_SUCESSO_MS);
  }

  private mensagemDeErro(resposta: HttpErrorResponse): string {
    const mensagem: unknown = resposta.error?.mensagem;
    return typeof mensagem === 'string' && mensagem
      ? mensagem
      : 'Não foi possível comunicar com o backend.';
  }
}
