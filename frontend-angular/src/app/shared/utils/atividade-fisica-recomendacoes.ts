import type { IntensidadeAtividade } from '../models/atividade-fisica.model';

export const OBJETIVO_MODERADA_MIN_SEMANAL = 150;
export const OBJETIVO_MODERADA_MAX_SEMANAL = 300;
export const OBJETIVO_VIGOROSA_MIN_SEMANAL = 75;
export const OBJETIVO_VIGOROSA_MAX_SEMANAL = 150;
export const OBJETIVO_MODERADA_MIN_DIARIO = 21;
export const OBJETIVO_MODERADA_MAX_DIARIO = 43;
export const OBJETIVO_VIGOROSA_MIN_DIARIO = 11;
export const OBJETIVO_VIGOROSA_MAX_DIARIO = 21;

export type ClassificacaoAtividade = 'sem_dados' | 'abaixo_recomendado' | 'dentro_recomendado';
export type PeriodoRecomendacaoAtividade = 'dia' | 'semana' | 'quatroSemanas' | 'ano';

export interface IntervaloRecomendacaoAtividade {
  minimo: number;
  maximo: number;
  descricao: string;
}

export const minutosEquivalentesModerados = (
  minutos: number,
  intensidade: IntensidadeAtividade | string
): number => {
  const duracao = Math.max(0, Number(minutos) || 0);
  if (intensidade === 'alta') return duracao * 2;
  if (intensidade === 'moderada') return duracao;
  return 0;
};

export const recomendacaoModeradaPorPeriodo = (
  periodo: PeriodoRecomendacaoAtividade
): IntervaloRecomendacaoAtividade => {
  if (periodo === 'dia') {
    return { minimo: OBJETIVO_MODERADA_MIN_DIARIO, maximo: OBJETIVO_MODERADA_MAX_DIARIO, descricao: 'Recomendação Diária' };
  }
  if (periodo === 'quatroSemanas') {
    return { minimo: OBJETIVO_MODERADA_MIN_SEMANAL * 4, maximo: OBJETIVO_MODERADA_MAX_SEMANAL * 4, descricao: 'recomendação para 4 semanas' };
  }
  if (periodo === 'ano') {
    return { minimo: OBJETIVO_MODERADA_MIN_SEMANAL * 52, maximo: OBJETIVO_MODERADA_MAX_SEMANAL * 52, descricao: 'recomendação anual baseada na recomendação semanal' };
  }
  return { minimo: OBJETIVO_MODERADA_MIN_SEMANAL, maximo: OBJETIVO_MODERADA_MAX_SEMANAL, descricao: 'recomendação semanal' };
};

export const recomendacaoVigorosaPorPeriodo = (
  periodo: PeriodoRecomendacaoAtividade
): IntervaloRecomendacaoAtividade => {
  if (periodo === 'dia') {
    return { minimo: OBJETIVO_VIGOROSA_MIN_DIARIO, maximo: OBJETIVO_VIGOROSA_MAX_DIARIO, descricao: 'recomendação diária' };
  }
  if (periodo === 'quatroSemanas') {
    return { minimo: OBJETIVO_VIGOROSA_MIN_SEMANAL * 4, maximo: OBJETIVO_VIGOROSA_MAX_SEMANAL * 4, descricao: 'recomendação para 4 semanas' };
  }
  if (periodo === 'ano') {
    return { minimo: OBJETIVO_VIGOROSA_MIN_SEMANAL * 52, maximo: OBJETIVO_VIGOROSA_MAX_SEMANAL * 52, descricao: 'recomendação anual baseada na recomendação semanal' };
  }
  return { minimo: OBJETIVO_VIGOROSA_MIN_SEMANAL, maximo: OBJETIVO_VIGOROSA_MAX_SEMANAL, descricao: 'recomendação semanal' };
};

export const classificarAtividade = (
  minutosEquivalentes: number,
  objetivoMinimo: number,
  temRegistos: boolean
): ClassificacaoAtividade => {
  if (!temRegistos) return 'sem_dados';
  if (minutosEquivalentes < objetivoMinimo) return 'abaixo_recomendado';
  return 'dentro_recomendado';
};
