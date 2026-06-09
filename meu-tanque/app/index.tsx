import React, { useCallback, useEffect, useState } from 'react';
import {
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  Dimensions,
  ScrollView,
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import Svg, { Line, Polyline, Circle, Text as SvgText, Rect } from 'react-native-svg';
import {
  listar,
  calcularEstatisticas,
  formatarMoeda,
  formatarData,
  formatarNumero,
  gerarId,
} from '../src/storage';
import { Abastecimento, Estatisticas } from '../src/types';

const SCREEN_W = Dimensions.get('window').width;
const CHART_W = SCREEN_W - 32;
const CHART_H = 160;
const PAD = { top: 20, right: 16, bottom: 32, left: 48 };

function GraficoConsumo({ dados }: { dados: Abastecimento[] }) {
  const comConsumo = [...dados]
    .filter((a) => a.consumoKmL !== null)
    .sort((a, b) => a.data.localeCompare(b.data));

  if (comConsumo.length < 2) {
    return (
      <View style={styles.chartEmpty}>
        <Text style={styles.chartEmptyText}>
          📊 Registre pelo menos 2 abastecimentos para ver o gráfico
        </Text>
      </View>
    );
  }

  const valores = comConsumo.map((a) => a.consumoKmL as number);
  const minVal = Math.min(...valores);
  const maxVal = Math.max(...valores);
  const range = maxVal - minVal || 1;

  const innerW = CHART_W - PAD.left - PAD.right;
  const innerH = CHART_H - PAD.top - PAD.bottom;

  const toX = (i: number) =>
    PAD.left + (i / (comConsumo.length - 1)) * innerW;
  const toY = (v: number) =>
    PAD.top + innerH - ((v - minVal) / range) * innerH;

  const points = comConsumo
    .map((a, i) => `${toX(i)},${toY(a.consumoKmL as number)}`)
    .join(' ');

  const yLabels = [minVal, minVal + range / 2, maxVal];

  return (
    <View style={styles.chartContainer}>
      <Text style={styles.sectionTitle}>Evolução do consumo (km/L)</Text>
      <Svg width={CHART_W} height={CHART_H}>
        {/* Grid lines */}
        {yLabels.map((v, i) => {
          const y = toY(v);
          return (
            <React.Fragment key={i}>
              <Line
                x1={PAD.left}
                y1={y}
                x2={CHART_W - PAD.right}
                y2={y}
                stroke="#CBD5E0"
                strokeWidth="1"
                strokeDasharray="4,4"
              />
              <SvgText
                x={PAD.left - 4}
                y={y + 4}
                fontSize="10"
                fill="#64748B"
                textAnchor="end"
              >
                {formatarNumero(v, 1)}
              </SvgText>
            </React.Fragment>
          );
        })}

        {/* Axis */}
        <Line
          x1={PAD.left}
          y1={PAD.top}
          x2={PAD.left}
          y2={CHART_H - PAD.bottom}
          stroke="#94A3B8"
          strokeWidth="1"
        />
        <Line
          x1={PAD.left}
          y1={CHART_H - PAD.bottom}
          x2={CHART_W - PAD.right}
          y2={CHART_H - PAD.bottom}
          stroke="#94A3B8"
          strokeWidth="1"
        />

        {/* Line */}
        <Polyline
          points={points}
          fill="none"
          stroke="#2D7DD2"
          strokeWidth="2.5"
          strokeLinejoin="round"
          strokeLinecap="round"
        />

        {/* Points */}
        {comConsumo.map((a, i) => (
          <React.Fragment key={a.id}>
            <Circle
              cx={toX(i)}
              cy={toY(a.consumoKmL as number)}
              r={4}
              fill="#2D7DD2"
              stroke="#fff"
              strokeWidth="1.5"
            />
            {comConsumo.length <= 8 && (
              <SvgText
                x={toX(i)}
                y={CHART_H - PAD.bottom + 14}
                fontSize="9"
                fill="#64748B"
                textAnchor="middle"
              >
                {formatarData(a.data).slice(0, 5)}
              </SvgText>
            )}
          </React.Fragment>
        ))}
      </Svg>
    </View>
  );
}

function PainelEstatisticas({ stats, total }: { stats: Estatisticas; total: number }) {
  if (total === 0) return null;
  return (
    <View style={styles.statsContainer}>
      <Text style={styles.sectionTitle}>Resumo geral</Text>
      <View style={styles.statsGrid}>
        <StatCard
          label="Consumo médio"
          value={stats.consumoMedio !== null ? `${formatarNumero(stats.consumoMedio)} km/L` : '—'}
          color="#2D7DD2"
        />
        <StatCard
          label="Custo por km"
          value={stats.custoPorKm !== null ? `${formatarMoeda(stats.custoPorKm)}/km` : '—'}
          color="#E07B39"
        />
        <StatCard
          label="Total gasto"
          value={formatarMoeda(stats.totalGasto)}
          color="#2E9E5B"
        />
        <StatCard
          label="Total litros"
          value={`${formatarNumero(stats.totalLitros)} L`}
          color="#7C3AED"
        />
        <StatCard
          label="Total km"
          value={`${formatarNumero(stats.totalKm, 0)} km`
          }
          color="#0891B2"
        />
        <StatCard
          label="Abastecimentos"
          value={String(total)}
          color="#64748B"
        />
      </View>
    </View>
  );
}

function StatCard({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <View style={[styles.statCard, { borderLeftColor: color }]}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={[styles.statValue, { color }]}>{value}</Text>
    </View>
  );
}

function ItemAbastecimento({
  item,
  onPress,
}: {
  item: Abastecimento;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity style={styles.itemCard} onPress={onPress} activeOpacity={0.7}>
      <View style={styles.itemHeader}>
        <Text style={styles.itemData}>{formatarData(item.data)}</Text>
        <Text style={styles.itemOdo}>{formatarNumero(item.odometro, 0)} km</Text>
      </View>
      <View style={styles.itemRow}>
        <View style={styles.itemCol}>
          <Text style={styles.itemSubLabel}>Litros</Text>
          <Text style={styles.itemSubVal}>{formatarNumero(item.litros)} L</Text>
        </View>
        <View style={styles.itemCol}>
          <Text style={styles.itemSubLabel}>Total pago</Text>
          <Text style={styles.itemSubVal}>{formatarMoeda(item.valorTotal)}</Text>
        </View>
        <View style={styles.itemCol}>
          <Text style={styles.itemSubLabel}>R$/L</Text>
          <Text style={styles.itemSubVal}>{formatarMoeda(item.precoPorLitro)}</Text>
        </View>
        <View style={[styles.itemCol, styles.itemColLast]}>
          <Text style={styles.itemSubLabel}>km/L</Text>
          <Text
            style={[
              styles.itemSubVal,
              item.consumoKmL !== null ? styles.itemConsumo : styles.itemSemConsumo,
            ]}
          >
            {item.consumoKmL !== null ? formatarNumero(item.consumoKmL) : '—'}
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );
}

export default function HomeScreen() {
  const [abastecimentos, setAbastecimentos] = useState<Abastecimento[]>([]);
  const [stats, setStats] = useState<Estatisticas>({
    consumoMedio: null,
    custoPorKm: null,
    totalGasto: 0,
    totalLitros: 0,
    totalKm: 0,
  });
  const router = useRouter();

  useFocusEffect(
    useCallback(() => {
      listar().then((lista) => {
        setAbastecimentos(lista);
        setStats(calcularEstatisticas(lista));
      });
    }, [])
  );

  const novoAbastecimento = () => {
    router.push(`/abastecimento/${gerarId()}?novo=true`);
  };

  if (abastecimentos.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyEmoji}>⛽</Text>
        <Text style={styles.emptyTitle}>Bem-vindo ao Meu Tanque</Text>
        <Text style={styles.emptySubtitle}>
          Registre seus abastecimentos e acompanhe o consumo e custo do seu veículo.
        </Text>
        <TouchableOpacity style={styles.btnPrimary} onPress={novoAbastecimento}>
          <Text style={styles.btnPrimaryText}>+ Registrar primeiro abastecimento</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={abastecimentos}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={
          <>
            <PainelEstatisticas stats={stats} total={abastecimentos.length} />
            <GraficoConsumo dados={abastecimentos} />
            <Text style={[styles.sectionTitle, { marginHorizontal: 16, marginTop: 8 }]}>
              Histórico de abastecimentos
            </Text>
          </>
        }
        renderItem={({ item }) => (
          <ItemAbastecimento
            item={item}
            onPress={() => router.push(`/abastecimento/${item.id}`)}
          />
        )}
        contentContainerStyle={styles.listContent}
      />
      <TouchableOpacity style={styles.fab} onPress={novoAbastecimento} activeOpacity={0.85}>
        <Text style={styles.fabText}>+</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F0F4F8' },
  listContent: { paddingBottom: 100 },

  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
    backgroundColor: '#F0F4F8',
  },
  emptyEmoji: { fontSize: 64, marginBottom: 16 },
  emptyTitle: { fontSize: 22, fontWeight: '700', color: '#1A3A5C', marginBottom: 8, textAlign: 'center' },
  emptySubtitle: { fontSize: 15, color: '#64748B', textAlign: 'center', lineHeight: 22, marginBottom: 32 },
  btnPrimary: {
    backgroundColor: '#2D7DD2',
    borderRadius: 12,
    paddingHorizontal: 24,
    paddingVertical: 14,
  },
  btnPrimaryText: { color: '#fff', fontSize: 16, fontWeight: '600' },

  sectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#64748B',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 8,
  },

  statsContainer: { margin: 16, marginBottom: 0 },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  statCard: {
    flex: 1,
    minWidth: '44%',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 12,
    borderLeftWidth: 4,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  statLabel: { fontSize: 11, color: '#94A3B8', marginBottom: 4, fontWeight: '500' },
  statValue: { fontSize: 16, fontWeight: '700' },

  chartContainer: { margin: 16, backgroundColor: '#fff', borderRadius: 12, padding: 12, elevation: 2 },
  chartEmpty: {
    margin: 16,
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
    elevation: 2,
  },
  chartEmptyText: { color: '#94A3B8', textAlign: 'center', fontSize: 13, lineHeight: 20 },

  itemCard: {
    backgroundColor: '#fff',
    marginHorizontal: 16,
    marginBottom: 10,
    borderRadius: 12,
    padding: 14,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 4,
  },
  itemHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
  itemData: { fontSize: 14, fontWeight: '700', color: '#1A3A5C' },
  itemOdo: { fontSize: 13, color: '#64748B', fontWeight: '500' },
  itemRow: { flexDirection: 'row' },
  itemCol: { flex: 1, borderRightWidth: 1, borderRightColor: '#F0F4F8', paddingRight: 8 },
  itemColLast: { borderRightWidth: 0 },
  itemSubLabel: { fontSize: 10, color: '#94A3B8', marginBottom: 2 },
  itemSubVal: { fontSize: 13, color: '#334155', fontWeight: '600' },
  itemConsumo: { color: '#2D7DD2' },
  itemSemConsumo: { color: '#CBD5E0' },

  fab: {
    position: 'absolute',
    bottom: 28,
    right: 24,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#2D7DD2',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 6,
    shadowColor: '#2D7DD2',
    shadowOpacity: 0.4,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
  },
  fabText: { color: '#fff', fontSize: 28, lineHeight: 32, fontWeight: '300' },
});
