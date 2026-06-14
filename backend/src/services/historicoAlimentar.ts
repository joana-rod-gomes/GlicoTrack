const arredondar = (valor: number, casas = 2) => {
  const fator = 10 ** casas;
  return Math.round((Number(valor) || 0) * fator) / fator;
};

const totaisVazios = () => ({ gordura: 0, hidratos: 0, proteina: 0, calorias: 0 });

const somarTotais = (total: any, item: any) => ({
  gordura: total.gordura + (Number(item.gordura) || 0),
  hidratos: total.hidratos + (Number(item.hidratos) || 0),
  proteina: total.proteina + (Number(item.proteina) || 0),
  calorias: total.calorias + (Number(item.calorias) || 0)
});

const arredondarTotais = (totais: any) => ({
  gordura: arredondar(totais.gordura),
  hidratos: arredondar(totais.hidratos),
  proteina: arredondar(totais.proteina),
  calorias: arredondar(totais.calorias)
});

const mapAlimentoConsumido = (item: any) => {
  const alimento = item?.alimentoId || {};
  const quantidadeGramas = Number(item?.quantidadeGramas) || 0;
  const fator = quantidadeGramas / 100;
  const snapshot = item?.nome ? item : null;
  return {
    nome: snapshot?.nome || alimento.nome || 'Alimento não disponível',
    quantidade: `${arredondar(quantidadeGramas)} g`,
    quantidadeGramas: arredondar(quantidadeGramas),
    gordura: snapshot ? arredondar(snapshot.lipidios) : arredondar((Number(alimento.lipidios ?? alimento.gordura) || 0) * fator),
    hidratos: snapshot ? arredondar(snapshot.hidratosCarbono) : arredondar((Number(alimento.hidratosCarbono) || 0) * fator),
    proteina: snapshot ? arredondar(snapshot.proteina) : arredondar((Number(alimento.proteina) || 0) * fator),
    calorias: snapshot ? arredondar(snapshot.energiaKcal) : arredondar((Number(alimento.energiaKcal ?? alimento.calorias) || 0) * fator)
  };
};

const mapRefeicaoHistorico = (refeicao: any, nome: string) => {
  const alimentos = (refeicao.alimentos || []).map(mapAlimentoConsumido);
  return {
    id: String(refeicao._id),
    tipo: refeicao.tipoRefeicao,
    nome,
    dataHora: refeicao.dataHora,
    observacoes: refeicao.observacoes || '',
    alimentos,
    totais: arredondarTotais(alimentos.reduce(somarTotais, totaisVazios()))
  };
};

const calcularEstatisticas = (totaisDia: any, metas?: any) => {
  const caloriasPlaneadas = Number(metas?.calorias) || 0;
  const percentagemCalorias = caloriasPlaneadas > 0
    ? arredondar((totaisDia.calorias / caloriasPlaneadas) * 100, 1)
    : 0;
  const kcalProteina = totaisDia.proteina * 4;
  const kcalHidratos = totaisDia.hidratos * 4;
  const kcalGordura = totaisDia.gordura * 9;
  const totalMacroKcal = kcalProteina + kcalHidratos + kcalGordura;
  const percentagem = (valor: number) => totalMacroKcal > 0 ? arredondar((valor / totalMacroKcal) * 100, 1) : 0;
  const diferenca = (campo: string) => arredondar((Number(totaisDia[campo]) || 0) - (Number(metas?.[campo]) || 0));

  return {
    percentagemCalorias,
    diferencas: metas ? {
      calorias: diferenca('calorias'),
      proteina: diferenca('proteina'),
      hidratos: diferenca('hidratos'),
      gordura: diferenca('gordura')
    } : null,
    reparticaoMacros: {
      hidratos: percentagem(kcalHidratos),
      gordura: percentagem(kcalGordura),
      proteina: percentagem(kcalProteina)
    },
    estadoMeta: !caloriasPlaneadas ? 'sem_meta' : percentagemCalorias < 90 ? 'abaixo' : percentagemCalorias <= 110 ? 'dentro' : 'acima'
  };
};

module.exports = {
  arredondarTotais,
  calcularEstatisticas,
  mapRefeicaoHistorico,
  somarTotais,
  totaisVazios
};
