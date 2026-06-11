const numeroNaoNegativo = (value: unknown, campo: string) => {
  const numero = Number(value ?? 0);
  if (!Number.isFinite(numero) || numero < 0) {
    throw new Error(`${campo} deve ser um número não negativo.`);
  }
  return numero;
};

const normalizarRefeicoesPlano = (value: unknown) => {
  if (!Array.isArray(value) || value.length === 0) {
    throw new Error('O plano deve ter pelo menos uma refeição.');
  }

  return value.map((refeicao: any) => {
    const tipo = String(refeicao?.tipo || '').trim();
    const nome = String(refeicao?.nome || '').trim();
    if (!tipo || !nome || !Array.isArray(refeicao?.itens) || refeicao.itens.length === 0) {
      throw new Error('Cada refeição deve ter um nome, tipo e pelo menos um item válido.');
    }

    const itens = refeicao.itens.map((item: any) => {
      const categoria = String(item?.categoria || '').trim();
      const quantidade = String(item?.quantidade || '').trim();
      if (!categoria || !quantidade) {
        throw new Error('A categoria e a quantidade são obrigatórias em todos os itens.');
      }
      return {
        categoria,
        descricao: String(item?.descricao || '').trim(),
        quantidade,
        proteina: numeroNaoNegativo(item?.proteina, 'A proteína'),
        hidratos: numeroNaoNegativo(item?.hidratos, 'Os hidratos'),
        gordura: numeroNaoNegativo(item?.gordura, 'A gordura'),
        calorias: numeroNaoNegativo(item?.calorias, 'As calorias')
      };
    });

    return { tipo, nome, itens };
  });
};

const calcularTotaisPlano = (refeicoes: any[]) => refeicoes.reduce(
  (totais, refeicao) => refeicao.itens.reduce((subtotal: any, item: any) => ({
    proteina: subtotal.proteina + item.proteina,
    hidratos: subtotal.hidratos + item.hidratos,
    gordura: subtotal.gordura + item.gordura,
    calorias: subtotal.calorias + item.calorias
  }), totais),
  { proteina: 0, hidratos: 0, gordura: 0, calorias: 0 }
);

module.exports = { normalizarRefeicoesPlano, calcularTotaisPlano };
