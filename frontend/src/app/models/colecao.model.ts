/** Collection (grupo) de projetos do painel esquerdo. Resposta de /api/colecoes. */
export interface Colecao {
  id: number;
  nome: string;
  /** Posição no painel (menor primeiro). */
  ordem: number;
  /** Lista de projetos recolhida. */
  recolhida: boolean;
}
