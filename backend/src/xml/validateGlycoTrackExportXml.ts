import fs = require('fs');

const count = (value: string, pattern: RegExp) => (value.match(pattern) || []).length;

const hasWellFormedTags = (xml: string) => {
  const stack: string[] = [];
  const tags = xml.match(/<[^>]+>/g) || [];

  for (const rawTag of tags) {
    if (rawTag.startsWith('<?') || rawTag.startsWith('<!') || rawTag.endsWith('/>')) continue;
    const tagName = rawTag.match(/^<\/?\s*([^\s>]+)/)?.[1];
    if (!tagName) return false;

    if (rawTag.startsWith('</')) {
      if (stack.pop() !== tagName) return false;
    } else {
      stack.push(tagName);
    }
  }

  return stack.length === 0;
};

const validateGlycoTrackExportXml = (xml: string, xsdPath: string) => {
  const errors: string[] = [];
  if (!fs.existsSync(xsdPath)) return { valid: false, errors: ['Ficheiro XSD não encontrado.'] };

  const xsd = fs.readFileSync(xsdPath, 'utf8');
  if (!hasWellFormedTags(xml)) errors.push('Estrutura XML mal formada.');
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
    'paciente', 'id', 'nome', 'email', 'dataNascimento', 'tipoDiabetes', 'objetivoPrincipal', 'dadosClinicos',
    'refeicoes', 'refeicao', 'dataHora', 'tipoRefeicao', 'glicemiaAntesRefeicao', 'totalCalorias',
    'totalHidratosCarbono', 'totalAcucares', 'observacoes', 'insulinas', 'insulina', 'tipoInsulina',
    'dose', 'unidade', 'associadaARefeicao', 'atividadesFisicas', 'atividadeFisica', 'tipoAtividade',
    'duracaoMinutos', 'intensidade', 'caloriasEstimadas', 'alertas', 'alerta', 'tipoAlerta',
    'mensagem', 'gravidade', 'visualizado', 'planosRefeicoes', 'planoRefeicoes', 'nomePlano',
    'estado'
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
