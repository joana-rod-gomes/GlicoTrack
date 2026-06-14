const formatDate = (value: any) => {
  if (!value) return '';
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? '' : date.toISOString();
};

const escapeXml = (value: any) => String(value ?? '')
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')
  .replace(/'/g, '&apos;');

const tag = (name: string, value: any) => `<${name}>${escapeXml(value)}</${name}>`;
const { calcularEstadoPlano } = require('../services/planoRefeicoesEstado');

const section = (name: string, items: string[]) => [
  `    <${name}>`,
  ...items,
  `    </${name}>`
].join('\n');

const buildGlycoTrackExportXml = ({
  paciente,
  tipoDados,
  dataInicio,
  dataFim,
  dataGeracao,
  refeicoes,
  insulinas,
  atividades,
  alertas,
  planos
}: any) => {
  const user = paciente.userId || {};

  const refeicoesXml = refeicoes.map((item: any) => [
    '      <refeicao>',
    `        ${tag('id', item._id)}`,
    `        ${tag('dataHora', formatDate(item.dataHora))}`,
    `        ${tag('tipoRefeicao', item.tipoRefeicao)}`,
    `        ${tag('glicemiaAntesRefeicao', item.glicemiaAntesRefeicao)}`,
    `        ${tag('totalCalorias', item.totalCalorias)}`,
    `        ${tag('totalHidratosCarbono', item.totalHidratosCarbono)}`,
    `        ${tag('totalAcucares', item.totalAcucares)}`,
    `        ${tag('observacoes', item.observacoes)}`,
    '      </refeicao>'
  ].join('\n'));

  const insulinasXml = insulinas.map((item: any) => [
    '      <insulina>',
    `        ${tag('id', item._id)}`,
    `        ${tag('tipoInsulina', item.tipoInsulina)}`,
    `        ${tag('dose', item.dose)}`,
    `        ${tag('unidade', item.unidade)}`,
    `        ${tag('dataHora', formatDate(item.dataHora))}`,
    `        ${tag('associadaARefeicao', item.associadaARefeicao)}`,
    `        ${tag('observacoes', item.observacoes)}`,
    '      </insulina>'
  ].join('\n'));

  const atividadesXml = atividades.map((item: any) => [
    '      <atividadeFisica>',
    `        ${tag('id', item._id)}`,
    `        ${tag('tipoAtividade', item.tipoAtividade)}`,
    `        ${tag('duracaoMinutos', item.duracaoMinutos)}`,
    `        ${tag('intensidade', item.intensidade)}`,
    `        ${tag('caloriasEstimadas', item.caloriasEstimadas)}`,
    `        ${tag('dataHora', formatDate(item.dataHora))}`,
    `        ${tag('observacoes', item.observacoes)}`,
    '      </atividadeFisica>'
  ].join('\n'));

  const alertasXml = alertas.map((item: any) => [
    '      <alerta>',
    `        ${tag('id', item._id)}`,
    `        ${tag('tipoAlerta', item.tipoAlerta)}`,
    `        ${tag('mensagem', item.mensagem)}`,
    `        ${tag('gravidade', item.gravidade)}`,
    `        ${tag('visualizado', item.visualizado)}`,
    `        ${tag('dataHora', formatDate(item.dataHora))}`,
    '      </alerta>'
  ].join('\n'));

  const planosXml = planos.map((item: any) => [
    '      <planoRefeicoes>',
    `        ${tag('id', item._id)}`,
    `        ${tag('nomePlano', item.nomePlano)}`,
    `        ${tag('dataInicio', formatDate(item.dataInicio))}`,
    `        ${tag('dataFim', formatDate(item.dataFim))}`,
    `        ${tag('estado', calcularEstadoPlano(item.dataInicio, item.dataFim, Boolean(item.suspenso)))}`,
    `        ${tag('observacoes', item.observacoes)}`,
    '      </planoRefeicoes>'
  ].join('\n'));

  const sections: string[] = [];
  if (tipoDados === 'todos' || tipoDados === 'refeicoes') sections.push(section('refeicoes', refeicoesXml));
  if (tipoDados === 'todos' || tipoDados === 'insulina') sections.push(section('insulinas', insulinasXml));
  if (tipoDados === 'todos' || tipoDados === 'atividade') sections.push(section('atividadesFisicas', atividadesXml));
  if (tipoDados === 'todos' || tipoDados === 'alertas') sections.push(section('alertas', alertasXml));
  if (tipoDados === 'todos' || tipoDados === 'planos') sections.push(section('planosRefeicoes', planosXml));

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<glycoTrackExport xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:noNamespaceSchemaLocation="glycotrack-export.xsd">',
    '  <metadata>',
    `    ${tag('dataGeracao', formatDate(dataGeracao))}`,
    `    ${tag('tipoDados', tipoDados)}`,
    `    ${tag('dataInicio', dataInicio || '')}`,
    `    ${tag('dataFim', dataFim || '')}`,
    '  </metadata>',
    '  <paciente>',
    `    ${tag('id', paciente._id)}`,
    `    ${tag('nome', user.name)}`,
    `    ${tag('email', user.email)}`,
    `    ${tag('dataNascimento', formatDate(paciente.dataNascimento))}`,
    `    ${tag('tipoDiabetes', paciente.tipoDiabetes)}`,
    `    ${tag('objetivoPrincipal', paciente.objetivoPrincipal)}`,
    '  </paciente>',
    '  <dadosClinicos>',
    ...sections,
    '  </dadosClinicos>',
    '</glycoTrackExport>'
  ].join('\n');
};

module.exports = { buildGlycoTrackExportXml };
