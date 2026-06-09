import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useLocalSearchParams, useNavigation, useRouter } from 'expo-router';
import { listar, salvar, excluir, formatarData, dataHoje } from '../../src/storage';
import { Abastecimento } from '../../src/types';

interface Erros {
  data?: string;
  odometro?: string;
  litros?: string;
  valorTotal?: string;
}

export default function AbastecimentoScreen() {
  const { id, novo } = useLocalSearchParams<{ id: string; novo?: string }>();
  const router = useRouter();
  const navigation = useNavigation();
  const isNovo = novo === 'true';

  const [data, setData] = useState(dataHoje());
  const [odometro, setOdometro] = useState('');
  const [litros, setLitros] = useState('');
  const [valorTotal, setValorTotal] = useState('');
  const [erros, setErros] = useState<Erros>({});
  const [carregando, setCarregando] = useState(!isNovo);
  const [odometroMinimo, setOdometroMinimo] = useState<number | null>(null);
  const [existente, setExistente] = useState<Abastecimento | null>(null);

  useLayoutEffect(() => {
    navigation.setOptions({
      title: isNovo ? 'Novo abastecimento' : 'Editar abastecimento',
    });
  }, [isNovo, navigation]);

  useEffect(() => {
    async function carregar() {
      const lista = await listar();
      const sorted = [...lista].sort((a, b) => a.odometro - b.odometro);

      if (!isNovo) {
        const item = lista.find((a) => a.id === id);
        if (item) {
          setExistente(item);
          setData(item.data);
          setOdometro(String(item.odometro));
          setLitros(String(item.litros));
          setValorTotal(String(item.valorTotal));

          // mínimo é o anterior a este
          const idx = sorted.findIndex((a) => a.id === id);
          if (idx > 0) {
            setOdometroMinimo(sorted[idx - 1].odometro);
          }
        }
      } else {
        // novo: mínimo é o último registrado
        if (sorted.length > 0) {
          setOdometroMinimo(sorted[sorted.length - 1].odometro);
        }
      }
      setCarregando(false);
    }
    carregar();
  }, [id, isNovo]);

  function parseBR(str: string): number {
    return parseFloat(str.replace(',', '.'));
  }

  function formatarDataInput(texto: string): string {
    const nums = texto.replace(/\D/g, '').slice(0, 8);
    if (nums.length <= 2) return nums;
    if (nums.length <= 4) return `${nums.slice(0, 2)}/${nums.slice(2)}`;
    return `${nums.slice(0, 2)}/${nums.slice(2, 4)}/${nums.slice(4)}`;
  }

  function dataInputParaISO(texto: string): string | null {
    const parts = texto.split('/');
    if (parts.length !== 3 || parts[2].length !== 4) return null;
    const iso = `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
    return iso;
  }

  function dataDisplayValue(): string {
    // mostra no formato DD/MM/YYYY
    const parts = data.split('-');
    if (parts.length === 3) return `${parts[2]}/${parts[1]}/${parts[0]}`;
    return data;
  }

  function validar(): boolean {
    const novosErros: Erros = {};
    const iso = dataInputParaISO(dataDisplayValue());
    if (!iso) novosErros.data = 'Data inválida. Use DD/MM/AAAA.';

    const odo = parseBR(odometro);
    if (!odometro || isNaN(odo) || odo <= 0) {
      novosErros.odometro = 'Informe uma quilometragem válida.';
    } else if (odometroMinimo !== null && odo <= odometroMinimo) {
      novosErros.odometro = `Deve ser maior que ${odometroMinimo} km.`;
    }

    const lit = parseBR(litros);
    if (!litros || isNaN(lit) || lit <= 0) {
      novosErros.litros = 'Informe a quantidade de litros.';
    }

    const val = parseBR(valorTotal);
    if (!valorTotal || isNaN(val) || val <= 0) {
      novosErros.valorTotal = 'Informe o valor total pago.';
    }

    setErros(novosErros);
    return Object.keys(novosErros).length === 0;
  }

  async function handleSalvar() {
    if (!validar()) return;
    const iso = dataInputParaISO(dataDisplayValue()) ?? data;
    await salvar({
      id: id ?? '',
      data: iso,
      odometro: parseBR(odometro),
      litros: parseBR(litros),
      valorTotal: parseBR(valorTotal),
    });
    router.back();
  }

  function handleExcluir() {
    Alert.alert(
      'Excluir abastecimento',
      'Tem certeza? Esta ação não pode ser desfeita.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Excluir',
          style: 'destructive',
          onPress: async () => {
            await excluir(id ?? '');
            router.back();
          },
        },
      ]
    );
  }

  if (carregando) {
    return (
      <View style={styles.loading}>
        <Text style={styles.loadingText}>Carregando…</Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        <Campo
          label="Data"
          value={dataDisplayValue()}
          onChangeText={(t) => {
            const fmt = formatarDataInput(t);
            const iso = dataInputParaISO(fmt);
            setData(iso ?? fmt);
          }}
          placeholder="DD/MM/AAAA"
          keyboardType="numeric"
          erro={erros.data}
          maxLength={10}
        />

        <Campo
          label="Quilometragem do odômetro (km)"
          value={odometro}
          onChangeText={setOdometro}
          placeholder={odometroMinimo !== null ? `Mínimo: ${odometroMinimo + 1}` : 'Ex: 42500'}
          keyboardType="decimal-pad"
          erro={erros.odometro}
        />

        <Campo
          label="Litros abastecidos"
          value={litros}
          onChangeText={setLitros}
          placeholder="Ex: 40,5"
          keyboardType="decimal-pad"
          erro={erros.litros}
        />

        <Campo
          label="Valor total pago (R$)"
          value={valorTotal}
          onChangeText={setValorTotal}
          placeholder="Ex: 250,00"
          keyboardType="decimal-pad"
          erro={erros.valorTotal}
        />

        {odometro && litros && valorTotal && !isNaN(parseBR(litros)) && parseBR(litros) > 0 && (
          <View style={styles.preview}>
            <Text style={styles.previewLabel}>Preço por litro estimado</Text>
            <Text style={styles.previewValue}>
              R$ {(parseBR(valorTotal) / parseBR(litros)).toLocaleString('pt-BR', {
                minimumFractionDigits: 3,
                maximumFractionDigits: 3,
              })}
            </Text>
          </View>
        )}

        <TouchableOpacity style={styles.btnSalvar} onPress={handleSalvar} activeOpacity={0.8}>
          <Text style={styles.btnSalvarText}>Salvar abastecimento</Text>
        </TouchableOpacity>

        {!isNovo && existente && (
          <TouchableOpacity style={styles.btnExcluir} onPress={handleExcluir} activeOpacity={0.8}>
            <Text style={styles.btnExcluirText}>Excluir registro</Text>
          </TouchableOpacity>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Campo({
  label,
  value,
  onChangeText,
  placeholder,
  keyboardType,
  erro,
  maxLength,
}: {
  label: string;
  value: string;
  onChangeText: (t: string) => void;
  placeholder?: string;
  keyboardType?: any;
  erro?: string;
  maxLength?: number;
}) {
  return (
    <View style={campoStyles.container}>
      <Text style={campoStyles.label}>{label}</Text>
      <TextInput
        style={[campoStyles.input, erro ? campoStyles.inputErro : null]}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor="#94A3B8"
        keyboardType={keyboardType}
        maxLength={maxLength}
      />
      {erro && <Text style={campoStyles.erro}>{erro}</Text>}
    </View>
  );
}

const campoStyles = StyleSheet.create({
  container: { marginBottom: 18 },
  label: { fontSize: 13, fontWeight: '600', color: '#334155', marginBottom: 6 },
  input: {
    backgroundColor: '#fff',
    borderWidth: 1.5,
    borderColor: '#CBD5E0',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    color: '#1A3A5C',
  },
  inputErro: { borderColor: '#EF4444' },
  erro: { fontSize: 12, color: '#EF4444', marginTop: 4 },
});

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F0F4F8' },
  content: { padding: 20, paddingBottom: 60 },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  loadingText: { color: '#64748B' },
  preview: {
    backgroundColor: '#EBF5FF',
    borderRadius: 10,
    padding: 14,
    marginBottom: 24,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  previewLabel: { fontSize: 13, color: '#2D7DD2', fontWeight: '500' },
  previewValue: { fontSize: 16, color: '#1A3A5C', fontWeight: '700' },
  btnSalvar: {
    backgroundColor: '#2D7DD2',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    marginBottom: 12,
  },
  btnSalvarText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  btnExcluir: {
    backgroundColor: '#FEF2F2',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  btnExcluirText: { color: '#EF4444', fontSize: 15, fontWeight: '600' },
});
