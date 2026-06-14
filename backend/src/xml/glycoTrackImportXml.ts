import path = require('path');

const { XMLParser, XMLValidator } = require('fast-xml-parser');
const { validateGlycoTrackXmlAgainstXsd } = require('./validateGlycoTrackXmlAgainstXsd');

const xsdPath = path.resolve(__dirname, '../xsd/glycotrack-export.xsd');
const tiposRefeicao = ['pequeno_almoco', 'almoco', 'jantar', 'lanche', 'ceia'];
const tiposInsulina = ['rapida', 'curta_duracao', 'intermedia', 'longa_duracao', 'mistura'];
const intensidades = ['baixa', 'moderada', 'alta'];

const parser = new XMLParser({
  ignoreAttributes: false,
  parseTagValue: false,
  trimValues: true
});

const asArray = <T>(value: T | T[] | undefined): T[] => value === undefined ? [] : Array.isArray(value) ? value : [value];
const text = (value: unknown) => value === undefined || value === null ? '' : String(value).trim();
const optionalNumber = (value: unknown) => text(value) === '' ? undefined : Number(text(value));
const validNumber = (value: unknown, minimum = 0) => {
  const number = Number(text(value));
  return Number.isFinite(number) && number >= minimum;
};
const validDate = (value: unknown) => text(value) !== '' && !Number.isNaN(new Date(text(value)).getTime());
const validBoolean = (value: unknown) => ['true', 'false'].includes(text(value).toLowerCase());
const booleanValue = (value: unknown) => text(value).toLowerCase() === 'true';

const hasOnlyFields = (item: Record<string, unknown>, allowed: string[]) => {
  return Object.keys(item).every((field) => allowed.includes(field));
};

const friendlyStructureErrors = (errors: string[]) => {
  const hasMissingField = errors.some((error) =>
    error.includes('obrigatório em falta')
  );

  const hasInvalidDataType = errors.some((error) =>
    error.includes('Tipo de dados inválido')
  );

  const hasInvalidStructure = errors.some((error) =>
    error.includes('mal formada') ||
    error.includes('não balanceado') ||
    error.includes('raiz')
  );

  if (hasMissingField) {
    return [
      'O ficheiro não é válido porque falta informação obrigatória. Os dados não foram importados.'
    ];
  }

  if (hasInvalidDataType) {
    return [
      'O ficheiro não é válido porque contém dados num formato incorreto. Os dados não foram importados.'
    ];
  }

  if (hasInvalidStructure) {
    return [
      'O ficheiro não é válido porque a sua estrutura está incorreta. Os dados não foram importados.'
    ];
  }

  return [];
};

const parseGlycoTrackImportXml = (xml: string) => {
  const errors: string[] = [];
  const xmlValidation = XMLValidator.validate(xml);
  if (xmlValidation !== true) errors.push('Estrutura do ficheiro inválida.');

  const structureValidation = validateGlycoTrackXmlAgainstXsd(xml, xsdPath);
  if (!structureValidation.valid) errors.push(...friendlyStructureErrors(structureValidation.errors));

  if (errors.length) return { valid: false, errors: [...new Set(errors)], data: null };

  let report: any;
  try {
    report = parser.parse(xml)?.glycoTrackExport;
  } catch (_error) {
    return { valid: false, errors: ['Estrutura do ficheiro inválida.'], data: null };
  }

  if (!report || !report.dadosClinicos || !report.paciente) {
    return { valid: false, errors: ['Campo obrigatório em falta.'], data: null };
  }

  const allowedSections = ['refeicoes', 'insulinas', 'atividadesFisicas', 'alertas', 'planosRefeicoes'];
  if (!hasOnlyFields(report.dadosClinicos, allowedSections)) errors.push('O ficheiro contém secções desconhecidas.');

  const refeicoes = asArray(report.dadosClinicos.refeicoes?.refeicao);
  const insulinas = asArray(report.dadosClinicos.insulinas?.insulina);
  const atividades = asArray(report.dadosClinicos.atividadesFisicas?.atividadeFisica);

  const refeicoesNormalizadas = refeicoes.map((item: any, index) => {
    const allowed = ['id', 'dataHora', 'tipoRefeicao', 'glicemiaAntesRefeicao', 'totalCalorias', 'totalHidratosCarbono', 'totalAcucares', 'observacoes'];
    if (!hasOnlyFields(item, allowed)) errors.push(`Refeição ${index + 1}: contém campos desconhecidos.`);
    if (!validDate(item.dataHora)) errors.push(`Refeição ${index + 1}: formato de data inválido.`);
    if (!tiposRefeicao.includes(text(item.tipoRefeicao))) errors.push(`Refeição ${index + 1}: tipo de refeição inválido.`);
    for (const field of ['glicemiaAntesRefeicao', 'totalCalorias', 'totalHidratosCarbono', 'totalAcucares']) {
      if (text(item[field]) !== '' && !validNumber(item[field])) errors.push(`Refeição ${index + 1}: valor numérico inválido.`);
    }
    return {
      dataHora: new Date(text(item.dataHora)),
      tipoRefeicao: text(item.tipoRefeicao),
      glicemiaAntesRefeicao: optionalNumber(item.glicemiaAntesRefeicao),
      totalCalorias: optionalNumber(item.totalCalorias),
      totalHidratosCarbono: optionalNumber(item.totalHidratosCarbono),
      totalAcucares: optionalNumber(item.totalAcucares),
      observacoes: text(item.observacoes)
    };
  });

  const insulinasNormalizadas = insulinas.map((item: any, index) => {
    const allowed = ['id', 'tipoInsulina', 'dose', 'unidade', 'dataHora', 'associadaARefeicao', 'observacoes'];
    if (!hasOnlyFields(item, allowed)) errors.push(`Administração de insulina ${index + 1}: contém campos desconhecidos.`);
    if (!validDate(item.dataHora)) errors.push(`Administração de insulina ${index + 1}: formato de data inválido.`);
    if (!tiposInsulina.includes(text(item.tipoInsulina))) errors.push(`Administração de insulina ${index + 1}: tipo inválido.`);
    if (!validNumber(item.dose, 0.01)) errors.push(`Administração de insulina ${index + 1}: dose inválida.`);
    if (!validBoolean(item.associadaARefeicao)) errors.push(`Administração de insulina ${index + 1}: associação a refeição inválida.`);
    return {
      tipoInsulina: text(item.tipoInsulina),
      dose: Number(text(item.dose)),
      unidade: text(item.unidade) || 'UI',
      dataHora: new Date(text(item.dataHora)),
      associadaARefeicao: booleanValue(item.associadaARefeicao),
      observacoes: text(item.observacoes)
    };
  });

  const atividadesNormalizadas = atividades.map((item: any, index) => {
    const allowed = ['id', 'tipoAtividade', 'duracaoMinutos', 'intensidade', 'caloriasEstimadas', 'dataHora', 'observacoes'];
    if (!hasOnlyFields(item, allowed)) errors.push(`Atividade física ${index + 1}: contém campos desconhecidos.`);
    if (!validDate(item.dataHora)) errors.push(`Atividade física ${index + 1}: formato de data inválido.`);
    if (!text(item.tipoAtividade)) errors.push(`Atividade física ${index + 1}: tipo obrigatório em falta.`);
    if (!validNumber(item.duracaoMinutos, 1)) errors.push(`Atividade física ${index + 1}: duração inválida.`);
    if (!intensidades.includes(text(item.intensidade))) errors.push(`Atividade física ${index + 1}: intensidade inválida.`);
    if (text(item.caloriasEstimadas) !== '' && !validNumber(item.caloriasEstimadas)) errors.push(`Atividade física ${index + 1}: calorias inválidas.`);
    return {
      tipoAtividade: text(item.tipoAtividade),
      duracaoMinutos: Number(text(item.duracaoMinutos)),
      intensidade: text(item.intensidade),
      caloriasEstimadas: optionalNumber(item.caloriasEstimadas),
      dataHora: new Date(text(item.dataHora)),
      observacoes: text(item.observacoes)
    };
  });

  return {
    valid: errors.length === 0,
    errors: [...new Set(errors)].slice(0, 8),
    data: errors.length ? null : {
      refeicoes: refeicoesNormalizadas,
      insulinas: insulinasNormalizadas,
      atividades: atividadesNormalizadas
    }
  };
};

module.exports = { parseGlycoTrackImportXml };
