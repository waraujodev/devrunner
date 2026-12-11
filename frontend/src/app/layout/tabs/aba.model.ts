export type TipoAba = 'projeto' | 'configuracao';

export interface Aba {
  id: string;
  titulo: string;
  icone: string;
  tipo: TipoAba;
  projetoId?: number;
  /** Tooltip da aba; sem ela, usa o título. */
  dica?: string;
}
