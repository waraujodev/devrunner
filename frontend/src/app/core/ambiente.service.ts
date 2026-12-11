import { Injectable } from '@angular/core';
import { DevRunnerApi } from './devrunner-api';

/**
 * Centraliza o acesso ao ambiente: dados do preload do Electron ou,
 * no navegador (ng serve), porta/token lidos do localStorage.
 */
@Injectable({ providedIn: 'root' })
export class AmbienteService {

  private readonly devrunner: DevRunnerApi | undefined = window.devrunner;

  readonly porta: number | null = this.devrunner?.porta ?? this.lerPortaLocal();
  readonly token: string | null = this.devrunner?.token ?? localStorage.getItem('devrunner.token');
  readonly versao: string = this.devrunner?.versao ?? 'dev';

  /** Base da API do backend local, ou string vazia se a porta for desconhecida. */
  readonly apiUrl: string = this.porta ? `http://127.0.0.1:${this.porta}/api` : '';

  selecionarPasta(): Promise<string | null> {
    return this.devrunner ? this.devrunner.selecionarPasta() : Promise.resolve(null);
  }

  /** "Salvar como" do backup; false se cancelado ou fora do Electron. */
  salvarBackup(nome: string, conteudo: string): Promise<boolean> {
    return this.devrunner ? this.devrunner.salvarBackup(nome, conteudo) : Promise.resolve(false);
  }

  /** Abre um arquivo de backup e devolve o texto; null se cancelado ou fora do Electron. */
  abrirBackup(): Promise<string | null> {
    return this.devrunner ? this.devrunner.abrirBackup() : Promise.resolve(null);
  }

  /** Seletor de arquivo .xml (ex.: settings.xml); null se cancelado ou fora do Electron. */
  selecionarArquivoXml(): Promise<string | null> {
    return this.devrunner ? this.devrunner.selecionarArquivoXml() : Promise.resolve(null);
  }

  private lerPortaLocal(): number | null {
    const porta = Number(localStorage.getItem('devrunner.porta'));
    return Number.isInteger(porta) && porta > 0 ? porta : null;
  }
}
