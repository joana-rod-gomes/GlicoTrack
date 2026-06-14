const Alimento = require('../models/alimentos');

const arredondar = (value: number) => Math.round(value * 100) / 100;
const numero = (value: unknown) => Number.isFinite(Number(value)) ? Number(value) : 0;

const calcularValorConsumido = (valorPor100: unknown, quantidadeGramas: number) =>
  arredondar(numero(valorPor100) * quantidadeGramas / 100);

const calcularClassificacaoRefeicao = (itens: any[]) => {
  const vermelhos = itens.filter((item) => item.classificacaoDiabetes === 'vermelho').length;
  const amarelos = itens.filter((item) => item.classificacaoDiabetes === 'amarelo').length;
  if (vermelhos >= 2 || (vermelhos === 1 && vermelhos >= Math.ceil(itens.length / 2))) return 'vermelho';
  if (vermelhos > 0 || amarelos > 0) return 'amarelo';
  return 'verde';
};

const calcularRefeicao = async (input: unknown) => {
  if (!Array.isArray(input) || input.length === 0) {
    throw new Error('Adicione pelo menos um alimento à refeição.');
  }

  const pedidos = input.map((item: any) => {
    const alimentoId = String(item?.alimentoId || '');
    const quantidadeGramas = Number(item?.quantidadeGramas);
    if (!alimentoId || !Number.isFinite(quantidadeGramas) || quantidadeGramas <= 0 || quantidadeGramas > 5000) {
      throw new Error('Cada alimento deve ter um ID válido e uma quantidade entre 0,1 g e 5000 g.');
    }
    return { alimentoId, quantidadeGramas };
  });

  const alimentos = await Alimento.find({
    _id: { $in: pedidos.map((item) => item.alimentoId) },
    ativo: { $ne: false }
  });
  const porId = new Map(alimentos.map((alimento: any) => [String(alimento._id), alimento]));

  const itens = pedidos.map(({ alimentoId, quantidadeGramas }) => {
    const alimento: any = porId.get(alimentoId);
    if (!alimento) throw new Error(`Alimento não encontrado ou inativo: ${alimentoId}`);
    return {
      alimentoId: alimento._id,
      nome: alimento.nome,
      quantidadeGramas,
      energiaKcal: calcularValorConsumido(alimento.energiaKcal ?? alimento.calorias, quantidadeGramas),
      hidratosCarbono: calcularValorConsumido(alimento.hidratosCarbono, quantidadeGramas),
      acucares: calcularValorConsumido(alimento.acucares, quantidadeGramas),
      proteina: calcularValorConsumido(alimento.proteina, quantidadeGramas),
      lipidios: calcularValorConsumido(alimento.lipidios ?? alimento.gordura, quantidadeGramas),
      fibra: calcularValorConsumido(alimento.fibra, quantidadeGramas),
      sal: calcularValorConsumido(alimento.sal, quantidadeGramas),
      classificacaoDiabetes: alimento.classificacaoDiabetes || 'amarelo'
    };
  });

  const total = (field: string) => arredondar(itens.reduce((sum, item: any) => sum + numero(item[field]), 0));
  return {
    alimentos: itens,
    totalCalorias: total('energiaKcal'),
    totalHidratosCarbono: total('hidratosCarbono'),
    totalAcucares: total('acucares'),
    totalFibra: total('fibra'),
    totalProteina: total('proteina'),
    totalLipidios: total('lipidios'),
    totalSal: total('sal'),
    classificacao: calcularClassificacaoRefeicao(itens)
  };
};

module.exports = { calcularRefeicao, calcularValorConsumido };
