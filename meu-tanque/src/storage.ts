import AsyncStorage from '@react-native-async-storage/async-storage';
import { Abastecimento, Estatisticas } from './types';

const STORAGE_KEY = '@meutanque/abastecimentos';

function recalcularDerivados(lista: Abastecimento[]): Abastecimento[] {
  const sorted = [...lista].sort((a, b) => {
    if (a.data !== b.data) return a.data.localeCompare(b.data);
    return a.odometro - b.odometro;
  });

  return sorted.map((item, idx) => {
    const precoPorLitro = item.litros > 0 ? item.valorTotal / item.litros : 0;
    let consumoKmL: number | null = null;
    if (idx > 0) {
      const anterior = sorted[idx - 1];
      const kmPercorridos = item.odometro - anterior.odometro;
      if (kmPercorridos > 0 && item.litros > 0) {
        consumoKmL = kmPercorridos / item.litros;
      }
    }
    return { ...item, precoPorLitro, consumoKmL };
  });
}

export async function listar(): Promise<Abastecimento[]> {
  try {
    const json = await AsyncStorage.getItem(STORAGE_KEY);
    if (!json) return [];
    const lista: Abastecimento[] = JSON.parse(json);
    return recalcularDerivados(lista).reverse();
  } catch {
    return [];
  }
}

export async function salvar(item: Omit<Abastecimento, 'precoPorLitro' | 'consumoKmL'>): Promise<void> {
  const json = await AsyncStorage.getItem(STORAGE_KEY);
  const lista: Abastecimento[] = json ? JSON.parse(json) : [];

  const idx = lista.findIndex((a) => a.id === item.id);
  const novo: Abastecimento = { ...item, precoPorLitro: 0, consumoKmL: null };

  if (idx >= 0) {
    lista[idx] = novo;
  } else {
    lista.push(novo);
  }

  const recalculados = recalcularDerivados(lista);
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(recalculados));
}

export async function excluir(id: string): Promise<void> {
  const json = await AsyncStorage.getItem(STORAGE_KEY);
  if (!json) return;
  const lista: Abastecimento[] = JSON.parse(json);
  const filtrada = lista.filter((a) => a.id !== id);
  const recalculados = recalcularDerivados(filtrada);
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(recalculados));
}

export function calcularEstatisticas(lista: Abastecimento[]): Estatisticas {
  const totalGasto = lista.reduce((acc, a) => acc + a.valorTotal, 0);
  const totalLitros = lista.reduce((acc, a) => acc + a.litros, 0);

  const sorted = [...lista].sort((a, b) => a.odometro - b.odometro);
  const totalKm =
    sorted.length >= 2
      ? sorted[sorted.length - 1].odometro - sorted[0].odometro
      : 0;

  const comConsumo = lista.filter((a) => a.consumoKmL !== null);
  const consumoMedio =
    comConsumo.length > 0
      ? comConsumo.reduce((acc, a) => acc + (a.consumoKmL ?? 0), 0) / comConsumo.length
      : null;

  const custoPorKm =
    totalKm > 0 ? totalGasto / totalKm : null;

  return { consumoMedio, custoPorKm, totalGasto, totalLitros, totalKm };
}

export function formatarMoeda(valor: number): string {
  return valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export function formatarData(iso: string): string {
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}

export function formatarNumero(n: number, casas = 2): string {
  return n.toLocaleString('pt-BR', {
    minimumFractionDigits: casas,
    maximumFractionDigits: casas,
  });
}

export function dataHoje(): string {
  return new Date().toISOString().split('T')[0];
}

export function gerarId(): string {
  return Math.random().toString(36).substr(2, 9) + Date.now().toString(36);
}
