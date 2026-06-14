export type ClassificacaoDiabetes = 'verde' | 'amarelo' | 'vermelho';

export type PerfilNutricional = {
  hidratosCarbono?: number | null;
  acucares?: number | null;
  fibra?: number | null;
  proteina?: number | null;
};

const valor = (input: number | null | undefined) => Number.isFinite(Number(input))
  ? Math.max(0, Number(input))
  : 0;

// Triagem informativa baseada apenas nos nutrientes disponíveis por 100 g.
const classificarAlimentoParaDiabetes = (perfil: PerfilNutricional): ClassificacaoDiabetes => {
  const hidratos = valor(perfil.hidratosCarbono);
  const acucares = valor(perfil.acucares);
  const fibra = valor(perfil.fibra);
  const proteina = valor(perfil.proteina);

  if (acucares >= 20 || (hidratos >= 60 && fibra < 3)) {
    return 'vermelho';
  }

  if (acucares >= 8 || hidratos >= 30 || (hidratos >= 15 && fibra < 2 && proteina < 5)) {
    return 'amarelo';
  }

  return 'verde';
};

module.exports = { classificarAlimentoParaDiabetes };
