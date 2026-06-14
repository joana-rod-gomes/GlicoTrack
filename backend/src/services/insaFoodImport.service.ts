import path = require('path');
import ExcelJS = require('exceljs');

const Alimento = require('../models/alimentos');
const { classificarAlimentoParaDiabetes } = require('./nutritionClassification.service');

const normalizar = (value: unknown) => String(value ?? '')
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .replace(/\s+/g, ' ')
  .trim()
  .toLowerCase();

const texto = (value: unknown) => {
  const result = String(value ?? '').trim();
  return result && result !== 'System.Xml.XmlElement' ? result : '';
};

// O Excel usa células numéricas reais para nutrientes. Marcadores guardados como texto
// (incluindo códigos especiais com aparência numérica) não são tratados como valores.
const nutriente = (value: unknown): number | null =>
  typeof value === 'number' && Number.isFinite(value) ? value : null;

const procurarColuna = (headers: unknown[], candidates: string[], fallback: number) => {
  const normalized = headers.map(normalizar);
  const index = normalized.findIndex((header) => candidates.some((candidate) => header === normalizar(candidate)));
  return index >= 0 ? index : fallback;
};

const importarAlimentosInsa = async (filePath = path.resolve(__dirname, '../../data/insa_tca.xlsx')) => {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.readFile(filePath);
  const worksheet = workbook.worksheets.find((sheet: ExcelJS.Worksheet) =>
    normalizar(sheet.name).includes('insa - bdca')
  ) || workbook.worksheets[0];
  const sheetName = worksheet?.name;
  if (!sheetName) throw new Error('O ficheiro Excel não contém folhas.');
  const sheet = worksheet;
  if (!sheet) throw new Error(`Não foi possível ler a folha "${sheetName}".`);

  const rows: unknown[][] = [];
  sheet.eachRow({ includeEmpty: true }, (row: ExcelJS.Row) => {
    const values = Array.isArray(row.values) ? row.values : [];
    rows.push(values.slice(1));
  });
  const headerIndex = rows.findIndex((row) => Array.isArray(row) && normalizar(row[0]) === 'cod');
  if (headerIndex < 0) throw new Error('Não foi encontrado o cabeçalho "Cod" na folha INSA.');

  const headers = rows[headerIndex];
  if (!headers) throw new Error('O cabeçalho da folha INSA está vazio.');
  const col = {
    codigo: procurarColuna(headers, ['Cod'], 0),
    nome: procurarColuna(headers, ['Nome do alimento'], 1),
    categoria: procurarColuna(headers, ['Nível 1'], 2),
    subcategoria: procurarColuna(headers, ['Nível 2'], 3),
    grupo: procurarColuna(headers, ['Nível 3'], 4),
    kcal: procurarColuna(headers, ['Energia [kcal]'], 5),
    kj: procurarColuna(headers, ['Energia [kJ]'], 6),
    lipidios: procurarColuna(headers, ['Lípidos [g]'], 7),
    saturada: procurarColuna(headers, ['Ácidos gordos saturados [g]'], 8),
    hidratos: procurarColuna(headers, ['Hidratos de carbono [g]'], 13),
    acucares: procurarColuna(headers, ['Açúcares [g]'], 14),
    amido: procurarColuna(headers, ['Amido [g]'], 16),
    sal: procurarColuna(headers, ['Sal [g]'], 17),
    fibra: procurarColuna(headers, ['Fibra [g]'], 18),
    proteina: procurarColuna(headers, ['Proteínas [g]'], 19),
    agua: procurarColuna(headers, ['Água [g]'], 21),
    sodio: procurarColuna(headers, ['Sódio [mg]'], 44),
    potassio: procurarColuna(headers, ['Potássio [mg]'], 45),
    calcio: procurarColuna(headers, ['Cálcio [mg]'], 46),
    fosforo: procurarColuna(headers, ['Fósforo [mg]'], 47),
    magnesio: procurarColuna(headers, ['Magnésio [mg]'], 48),
    ferro: procurarColuna(headers, ['Ferro [mg]'], 49),
    zinco: procurarColuna(headers, ['Zinco [mg]'], 50)
  };

  const operations = [];
  let ignorados = 0;
  for (const row of rows.slice(headerIndex + 1)) {
    const codigoInsa = texto(row[col.codigo]);
    const nome = texto(row[col.nome]);
    if (!codigoInsa || !nome || normalizar(codigoInsa) === 'cod') {
      ignorados += 1;
      continue;
    }
    const categoria = texto(row[col.categoria]);
    const dados: any = {
      codigoInsa,
      nome,
      categoria,
      subcategoria: texto(row[col.subcategoria]),
      grupoDetalhado: texto(row[col.grupo]),
      porcaoBaseGramas: 100,
      unidadeBase: normalizar(categoria).includes('bebidas alcoolicas') ? 'ml' : 'g',
      energiaKcal: nutriente(row[col.kcal]),
      energiaKj: nutriente(row[col.kj]),
      lipidios: nutriente(row[col.lipidios]),
      gorduraSaturada: nutriente(row[col.saturada]),
      hidratosCarbono: nutriente(row[col.hidratos]),
      acucares: nutriente(row[col.acucares]),
      amido: nutriente(row[col.amido]),
      sal: nutriente(row[col.sal]),
      fibra: nutriente(row[col.fibra]),
      proteina: nutriente(row[col.proteina]),
      agua: nutriente(row[col.agua]),
      sodio: nutriente(row[col.sodio]),
      potassio: nutriente(row[col.potassio]),
      calcio: nutriente(row[col.calcio]),
      fosforo: nutriente(row[col.fosforo]),
      magnesio: nutriente(row[col.magnesio]),
      ferro: nutriente(row[col.ferro]),
      zinco: nutriente(row[col.zinco]),
      fonte: 'INSA_TCA',
      ativo: true
    };
    dados.calorias = dados.energiaKcal;
    dados.gordura = dados.lipidios;
    dados.porcaoGramas = 100;
    dados.classificacaoDiabetes = classificarAlimentoParaDiabetes(dados);
    operations.push({
      updateOne: {
        filter: { codigoInsa },
        update: { $set: dados },
        upsert: true
      }
    });
  }

  if (!operations.length) throw new Error('Não foram encontrados alimentos válidos para importar.');
  const result = await Alimento.bulkWrite(operations, { ordered: false });
  return {
    folha: sheetName,
    processados: operations.length,
    criados: result.upsertedCount,
    atualizados: result.modifiedCount,
    ignorados
  };
};

module.exports = { importarAlimentosInsa };
