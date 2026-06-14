export type ClassificacaoDiabetes = 'verde' | 'amarelo' | 'vermelho';

export interface Alimento {
  _id: string;
  codigoInsa?: string;
  nome: string;
  categoria?: string;
  subcategoria?: string;
  unidadeBase?: 'g' | 'ml';
  energiaKcal?: number | null;
  calorias?: number | null;
  hidratosCarbono?: number | null;
  acucares?: number | null;
  fibra?: number | null;
  proteina?: number | null;
  lipidios?: number | null;
  gordura?: number | null;
  sal?: number | null;
  classificacaoDiabetes: ClassificacaoDiabetes;
}
