import fs = require('fs');

const count = (value: string, pattern: RegExp) => (value.match(pattern) || []).length;

const validateGlycoTrackExportXml = (xml: string, xsdPath: string) => {
  const errors: string[] = [];
  if (!fs.existsSync(xsdPath)) return { valid: false, errors: ['Ficheiro XSD não encontrado.'] };

  const xsd = fs.readFileSync(xsdPath, 'utf8');
  if (!xsd.includes('name="glycoTrackExport"')) errors.push('O XSD não define o elemento glycoTrackExport.');
  if (!xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>')) errors.push('Declaração XML UTF-8 em falta.');
  if (!/<glycoTrackExport(\s|>)/.test(xml) || !xml.includes('</glycoTrackExport>')) {
    errors.push('Elemento raiz glycoTrackExport em falta.');
  }

  for (const tag of ['metadata', 'dataGeracao', 'tipoDados', 'paciente', 'id', 'nome', 'email', 'dadosClinicos']) {
    if (!xml.includes(`<${tag}>`) || !xml.includes(`</${tag}>`)) errors.push(`Elemento obrigatório em falta: ${tag}.`);
  }

  const knownTags = [
    'glycoTrackExport', 'metadata', 'dataGeracao', 'tipoDados', 'dataInicio', 'dataFim',
    'paciente', 'id', 'nome', 'email', 'dataNascimento', 'objetivoPrincipal', 'dadosClinicos',
    'refeicoes', 'refeicao', 'dataHora', 'tipoRefeicao', 'glicemiaAntesRefeicao', 'totalCalorias',
    'totalHidratosCarbono', 'totalAcucares', 'observacoes', 'insulinas', 'insulina', 'tipoInsulina',
    'dose', 'unidade', 'associadaARefeicao', 'atividadesFisicas', 'atividadeFisica', 'tipoAtividade',
    'duracaoMinutos', 'intensidade', 'caloriasEstimadas', 'alertas', 'alerta', 'tipoAlerta',
    'mensagem', 'gravidade', 'visualizado', 'planosRefeicoes', 'planoRefeicoes', 'nomePlano',
    'estado', 'avaliacaoGlobal'
  ];

  for (const tag of knownTags) {
    const open = count(xml, new RegExp(`<${tag}(\\s|>)`, 'g'));
    const close = count(xml, new RegExp(`</${tag}>`, 'g'));
    if (open !== close) errors.push(`Elemento XML não balanceado: ${tag}.`);
  }

  const allowedTypes = ['todos', 'refeicoes', 'insulina', 'atividade', 'alertas', 'planos'];
  const type = xml.match(/<tipoDados>(.*?)<\/tipoDados>/)?.[1];
  if (type && !allowedTypes.includes(type)) errors.push(`Tipo de dados inválido: ${type}.`);

  return { valid: errors.length === 0, errors };
};

module.exports = { validateGlycoTrackExportXml };
