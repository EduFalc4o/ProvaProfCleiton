export interface Abastecimento {
  id: string;
  data: string; // ISO 8601 YYYY-MM-DD
  odometro: number;
  litros: number;
  valorTotal: number;
  precoPorLitro: number;
  consumoKmL: number | null;
}

export interface Estatisticas {
  consumoMedio: number | null;
  custoPorKm: number | null;
  totalGasto: number;
  totalLitros: number;
  totalKm: number;
}
