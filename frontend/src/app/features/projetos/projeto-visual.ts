import { Aba } from '../../layout/tabs/aba.model';
import { Projeto, TipoProjeto } from '../../models/projeto.model';

/** Classes do ícone de cada tipo (a cor vem de styles.scss). */
export const ICONE_TIPO_PROJETO: Record<TipoProjeto, string> = {
  BAT: 'codicon-terminal',
  JAVA: 'codicon-coffee icone-java',
  ANGULAR: 'codicon-symbol-class icone-angular',
};

export const ROTULO_TIPO_PROJETO: Record<TipoProjeto, string> = {
  BAT: 'Arquivo BAT',
  JAVA: 'Java',
  ANGULAR: 'Angular',
};

export function abaDoProjeto(projeto: Projeto): Aba {
  return {
    id: `projeto-${projeto.id}`,
    titulo: projeto.nome,
    icone: ICONE_TIPO_PROJETO[projeto.tipo],
    tipo: 'projeto',
    projetoId: projeto.id,
    dica: caminhoExibidoDoProjeto(projeto),
  };
}

export function caminhoExibidoDoProjeto(projeto: Projeto): string {
  return projeto.tipo === 'BAT' ? projeto.pasta + '\\' + projeto.arquivoBat : projeto.pasta;
}
