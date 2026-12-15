import { Acao, ExecucaoResponse, LimpezaLogsResponse, ResumoLogs, StatusExecucao } from '../../models/execucao.model';

/** Rótulo exibido de cada ação (botões, histórico, tooltips). */
export const ROTULO_ACAO: Record<Acao, string> = {
  BAT_RUN: 'Executar',
  JAVA_RUN: 'Run',
  SPRING_BOOT_RUN: 'Spring Boot run',
  MAVEN: 'Maven',
  // Legadas: só em execuções antigas do histórico.
  CLEAN_PACKAGE: 'Clean package',
  CLEAN_PACKAGE_SKIP_TESTS: 'Clean package sem testes',
  CLEAN_INSTALL: 'Clean install',
  CLEAN_INSTALL_SKIP_TESTS: 'Clean install sem testes',
  BUILD_SERVE: 'Build + Serve',
  // Angular.
  NPM: 'npm',
  NPM_INSTALL: 'Install',
  NPM_BUILD: 'Build',
  SERVE: 'Serve',
  NPM_SCRIPT: 'Script',
  INSTALAR_SERVE: 'Instalar serve global',
};

export const ROTULO_STATUS: Record<StatusExecucao, string> = {
  RODANDO: 'em execução',
  OK: 'OK',
  ERRO: 'erro',
  INTERROMPIDO: 'interrompido',
};

/** Classes do ícone de cada status (a cor vem das classes `status-*` de styles.scss). */
export const ICONE_STATUS: Record<StatusExecucao, string> = {
  RODANDO: 'codicon-debug-start status-rodando',
  OK: 'codicon-pass status-ok',
  ERRO: 'codicon-error status-erro',
  INTERROMPIDO: 'codicon-debug-stop status-interrompido',
};

/** Duração no formato hh:mm:ss. */
export function formatarDuracao(totalSegundos: number): string {
  const segundos = Math.max(0, Math.round(totalSegundos));
  const partes = [Math.floor(segundos / 3600), Math.floor((segundos % 3600) / 60), segundos % 60];
  return partes.map((parte) => String(parte).padStart(2, '0')).join(':');
}

/** Tempo decorrido desde uma data ISO sem fuso (hora local): "agora", "há 5 min", "há 2 h", "há 3 dias". */
export function tempoRelativo(dataIso: string, agora: number): string {
  const minutos = Math.floor((agora - new Date(dataIso).getTime()) / 60000);
  if (Number.isNaN(minutos) || minutos < 1) {
    return 'agora';
  }
  if (minutos < 60) {
    return `há ${minutos} min`;
  }
  const horas = Math.floor(minutos / 60);
  if (horas < 24) {
    return `há ${horas} h`;
  }
  const dias = Math.floor(horas / 24);
  return dias === 1 ? 'há 1 dia' : `há ${dias} dias`;
}

/** Resultado de uma limpeza de logs: "N log(s) apagado(s)." e, se houver, " M mantido(s) (em uso).". */
export function textoLimpezaLogs({ apagados, mantidos }: LimpezaLogsResponse): string {
  const texto = `${apagados} log(s) apagado(s).`;
  return mantidos > 0 ? `${texto} ${mantidos} mantido(s) (em uso).` : texto;
}

/** A partir daqui os logs de um projeto aparecem com aviso (amarelo). */
export const LIMITE_LOGS_BYTES = 200 * 1024 * 1024;
export const LIMITE_LOGS_EXECUCOES = 500;

/** Tamanho legível: "850 KB", "2,3 MB", "1,2 GB". */
export function formatarTamanho(bytes: number): string {
  const unidades = ['B', 'KB', 'MB', 'GB', 'TB'];
  let valor = Math.max(0, bytes);
  let indice = 0;
  while (valor >= 1024 && indice < unidades.length - 1) {
    valor /= 1024;
    indice++;
  }
  const casas = indice === 0 || valor >= 100 ? 0 : 1;
  return `${valor.toLocaleString('pt-BR', { maximumFractionDigits: casas })} ${unidades[indice]}`;
}

/** Quantidade de execuções e soma dos logs de uma lista. */
export function resumoLogs(execucoes: ExecucaoResponse[]): ResumoLogs {
  return { quantidade: execucoes.length, bytes: execucoes.reduce((total, execucao) => total + execucao.tamanhoLog, 0) };
}

export function excedeLimite({ quantidade, bytes }: ResumoLogs): boolean {
  return quantidade > LIMITE_LOGS_EXECUCOES || bytes > LIMITE_LOGS_BYTES;
}

/** "128 execuções · 45 MB". */
export function textoResumoLogs({ quantidade, bytes }: ResumoLogs): string {
  const rotulo = quantidade === 1 ? 'execução' : 'execuções';
  return `${quantidade.toLocaleString('pt-BR')} ${rotulo} · ${formatarTamanho(bytes)}`;
}
