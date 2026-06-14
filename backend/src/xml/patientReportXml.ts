const formatDate = (value: any) => {
  if (!value) {
    return '';
  }

  const date = value instanceof Date ? value : new Date(value);

  if (Number.isNaN(date.getTime())) {
    return '';
  }

  return date.toISOString();
};

const escapeXml = (value: any) => {
  if (value === undefined || value === null) {
    return '';
  }

  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
};

const tag = (name: string, value: any) => `<${name}>${escapeXml(value)}</${name}>`;
const { calcularEstadoPlano } = require('../services/planoRefeicoesEstado');

const getDocumentId = (value: any) => {
  if (!value) {
    return '';
  }

  if (value._id) {
    return String(value._id);
  }

  if (typeof value === 'object') {
    return '';
  }

  return String(value);
};

const buildPatientReportXml = ({
  paciente,
  refeicoes,
  insulinas,
  atividades,
  alertas,
  planosRefeicoes,
  avaliacoesNutricionais
}: any) => {
  const pacienteUser = paciente.userId || {};
  const medico = paciente.medicoId || {};

  const refeicoesXml = refeicoes.map((refeicao: any) => {
    const alimentos = (refeicao.alimentos || []).map((item: any) => {
      const alimento = item.alimentoId || {};

      return [
        '        <alimento>',
        `          ${tag('id', getDocumentId(alimento))}`,
        `          ${tag('nome', item.nome || alimento.nome || '')}`,
        `          ${tag('quantidadeGramas', item.quantidadeGramas || 0)}`,
        '        </alimento>'
      ].join('\n');
    }).join('\n');

    return [
      '    <refeicao>',
      `      ${tag('id', refeicao._id)}`,
      `      ${tag('tipoRefeicao', refeicao.tipoRefeicao)}`,
      `      ${tag('dataHora', formatDate(refeicao.dataHora))}`,
      `      ${tag('glicemiaAntesRefeicao', refeicao.glicemiaAntesRefeicao || '')}`,
      `      ${tag('totalCalorias', refeicao.totalCalorias || '')}`,
      `      ${tag('totalHidratosCarbono', refeicao.totalHidratosCarbono || '')}`,
      `      ${tag('observacoes', refeicao.observacoes || '')}`,
      '      <alimentos>',
      alimentos,
      '      </alimentos>',
      '    </refeicao>'
    ].join('\n');
  }).join('\n');

  const insulinasXml = insulinas.map((insulina: any) => [
    '    <insulina>',
    `      ${tag('id', insulina._id)}`,
    `      ${tag('tipoInsulina', insulina.tipoInsulina)}`,
    `      ${tag('dose', insulina.dose)}`,
    `      ${tag('unidade', insulina.unidade)}`,
    `      ${tag('regular', insulina.regular)}`,
    `      ${tag('associadaARefeicao', insulina.associadaARefeicao)}`,
    `      ${tag('dataHora', formatDate(insulina.dataHora))}`,
    `      ${tag('observacoes', insulina.observacoes || '')}`,
    '    </insulina>'
  ].join('\n')).join('\n');

  const atividadesXml = atividades.map((atividade: any) => [
    '    <atividade>',
    `      ${tag('id', atividade._id)}`,
    `      ${tag('tipoAtividade', atividade.tipoAtividade)}`,
    `      ${tag('duracaoMinutos', atividade.duracaoMinutos)}`,
    `      ${tag('intensidade', atividade.intensidade)}`,
    `      ${tag('caloriasEstimadas', atividade.caloriasEstimadas || '')}`,
    `      ${tag('dataHora', formatDate(atividade.dataHora))}`,
    `      ${tag('observacoes', atividade.observacoes || '')}`,
    '    </atividade>'
  ].join('\n')).join('\n');

  const alertasXml = alertas.map((alerta: any) => [
    '    <alerta>',
    `      ${tag('id', alerta._id)}`,
    `      ${tag('tipoAlerta', alerta.tipoAlerta)}`,
    `      ${tag('mensagem', alerta.mensagem)}`,
    `      ${tag('gravidade', alerta.gravidade)}`,
    `      ${tag('visualizado', alerta.visualizado)}`,
    `      ${tag('dataHora', formatDate(alerta.dataHora))}`,
    '    </alerta>'
  ].join('\n')).join('\n');

  const planosXml = planosRefeicoes.map((plano: any) => {
    const dias = (plano.dias || []).map((dia: any) => {
      const refeicoesDia = (dia.refeicoes || []).map((refeicao: any) => {
        const alimentos = (refeicao.itens || []).map((item: any) => [
          '              <alimento>',
          `                ${tag('nome', item.nomeAlimento || item.descricao || '')}`,
          `                ${tag('quantidadeGramas', item.quantidadeGramas || 0)}`,
          '              </alimento>'
        ].join('\n')).join('\n');
        return [
          '          <refeicao>',
          `            ${tag('tipo', refeicao.tipo)}`,
          `            ${tag('nome', refeicao.nome)}`,
          `            ${tag('horaSugerida', refeicao.horaSugerida || '')}`,
          `            ${tag('avaliacao', refeicao.avaliacao || '')}`,
          '            <alimentos>',
          alimentos,
          '            </alimentos>',
          `            ${tag('calorias', refeicao.totais?.calorias || 0)}`,
          `            ${tag('hidratos', refeicao.totais?.hidratos || 0)}`,
          `            ${tag('proteina', refeicao.totais?.proteina || 0)}`,
          `            ${tag('gordura', refeicao.totais?.gordura || 0)}`,
          `            ${tag('acucares', refeicao.totais?.acucares || 0)}`,
          `            ${tag('fibra', refeicao.totais?.fibra || 0)}`,
          '          </refeicao>'
        ].join('\n');
      }).join('\n');
      return [
        '        <dia>',
        `          ${tag('diaSemana', dia.diaSemana)}`,
        '          <refeicoes>',
        refeicoesDia,
        '          </refeicoes>',
        `          ${tag('calorias', dia.totaisDia?.calorias || 0)}`,
        '        </dia>'
      ].join('\n');
    }).join('\n');
    return [
      '    <planoRefeicoes>',
      `      ${tag('id', plano._id)}`,
      `      ${tag('nomePlano', plano.nomePlano)}`,
      `      ${tag('dataInicio', formatDate(plano.dataInicio))}`,
      `      ${tag('dataFim', formatDate(plano.dataFim))}`,
      `      ${tag('estado', calcularEstadoPlano(plano.dataInicio, plano.dataFim, Boolean(plano.suspenso)))}`,
      `      ${tag('observacoes', plano.observacoes || '')}`,
      '      <dias>',
      dias,
      '      </dias>',
      '    </planoRefeicoes>'
    ].join('\n');
  }).join('\n');

  const avaliacoesXml = avaliacoesNutricionais.map((avaliacao: any) => [
    '    <avaliacaoNutricional>',
    `      ${tag('id', avaliacao._id)}`,
    `      ${tag('refeicaoId', getDocumentId(avaliacao.refeicaoId))}`,
    `      ${tag('classificacao', avaliacao.classificacao)}`,
    `      ${tag('motivo', avaliacao.motivo)}`,
    `      ${tag('dataHora', formatDate(avaliacao.dataHora))}`,
    '    </avaliacaoNutricional>'
  ].join('\n')).join('\n');

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<patientReport xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:noNamespaceSchemaLocation="patient-report.xsd">',
    '  <paciente>',
    `    ${tag('id', paciente._id)}`,
    `    ${tag('dataNascimento', formatDate(paciente.dataNascimento))}`,
    `    ${tag('tipoDiabetes', paciente.tipoDiabetes || '')}`,
    `    ${tag('medicoId', getDocumentId(medico))}`,
    `    ${tag('peso', paciente.peso || '')}`,
    `    ${tag('altura', paciente.altura || '')}`,
    `    ${tag('objetivoPrincipal', paciente.objetivoPrincipal || '')}`,
    `    ${tag('tomaInsulinaRegularmente', paciente.tomaInsulinaRegularmente)}`,
    '  </paciente>',
    '  <utilizador>',
    `    ${tag('id', pacienteUser._id || '')}`,
    `    ${tag('name', pacienteUser.name || '')}`,
    `    ${tag('email', pacienteUser.email || '')}`,
    `    ${tag('role', pacienteUser.role || '')}`,
    `    ${tag('ativo', pacienteUser.ativo)}`,
    '  </utilizador>',
    '  <refeicoes>',
    refeicoesXml,
    '  </refeicoes>',
    '  <insulinas>',
    insulinasXml,
    '  </insulinas>',
    '  <atividades>',
    atividadesXml,
    '  </atividades>',
    '  <alertas>',
    alertasXml,
    '  </alertas>',
    '  <planosRefeicoes>',
    planosXml,
    '  </planosRefeicoes>',
    '  <avaliacoesNutricionais>',
    avaliacoesXml,
    '  </avaliacoesNutricionais>',
    '</patientReport>'
  ].join('\n');
};

module.exports = {
  buildPatientReportXml
};
