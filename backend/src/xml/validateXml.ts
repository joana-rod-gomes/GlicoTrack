import fs = require('fs');

const countMatches = (xml: string, pattern: RegExp) => {
  return (xml.match(pattern) || []).length;
};

const hasBalancedTag = (xml: string, tagName: string) => {
  const openCount = countMatches(xml, new RegExp(`<${tagName}(\\s|>)`, 'g'));
  const closeCount = countMatches(xml, new RegExp(`</${tagName}>`, 'g'));
  return openCount === closeCount;
};

const validateXmlAgainstPatientReportXsd = (xml: string, xsdPath: string) => {
  if (!fs.existsSync(xsdPath)) {
    return {
      valid: false,
      errors: ['Ficheiro XSD nao encontrado']
    };
  }

  const xsd = fs.readFileSync(xsdPath, 'utf8');
  const errors: string[] = [];

  if (!xsd.includes('name="patientReport"')) {
    errors.push('XSD invalido: elemento patientReport nao definido');
  }

  if (!xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>')) {
    errors.push('XML sem declaracao UTF-8 esperada');
  }

  if (!/<patientReport(\s|>)/.test(xml) || !xml.includes('</patientReport>')) {
    errors.push('Elemento raiz patientReport em falta');
  }

  const requiredTags = [
    'paciente',
    'utilizador',
    'refeicoes',
    'insulinas',
    'atividades',
    'alertas',
    'planosRefeicoes',
    'avaliacoesNutricionais'
  ];

  for (const tagName of requiredTags) {
    if (!xml.includes(`<${tagName}>`) || !xml.includes(`</${tagName}>`)) {
      errors.push(`Elemento obrigatorio em falta: ${tagName}`);
    }

    if (!hasBalancedTag(xml, tagName)) {
      errors.push(`Elemento XML nao balanceado: ${tagName}`);
    }
  }

  const order = requiredTags.map((tagName) => xml.indexOf(`<${tagName}>`));

  let invalidOrder = order.some((index) => index === -1);

  for (let i = 1; i < order.length; i += 1) {
    const previous = order[i - 1];
    const current = order[i];

    if (previous === undefined || current === undefined || current < previous) {
      invalidOrder = true;
    }
  }

  if (invalidOrder) {
    errors.push('Ordem dos elementos nao corresponde ao XSD');
  }

  return {
    valid: errors.length === 0,
    errors
  };
};

module.exports = {
  validateXmlAgainstPatientReportXsd
};
