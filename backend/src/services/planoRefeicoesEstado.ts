const inicioDoDia = (value: Date | string) => {
  const data = new Date(value);
  data.setHours(0, 0, 0, 0);
  return data;
};

const validarDatasPlano = (dataInicio: Date | string, dataFim: Date | string) => {
  const inicio = inicioDoDia(dataInicio);
  const fim = inicioDoDia(dataFim);
  if (Number.isNaN(inicio.getTime()) || Number.isNaN(fim.getTime())) {
    throw new Error('As datas de início e de fim são obrigatórias.');
  }
  if (fim < inicio) {
    throw new Error('A data de fim não pode ser anterior à data de início.');
  }
};

const calcularEstadoPlano = (
  dataInicio: Date | string,
  dataFim: Date | string,
  suspenso = false
) => {
  validarDatasPlano(dataInicio, dataFim);
  if (suspenso) return 'suspenso';
  const hoje = inicioDoDia(new Date());
  const inicio = inicioDoDia(dataInicio);
  const fim = inicioDoDia(dataFim);
  if (hoje < inicio) return 'por_iniciar';
  if (hoje > fim) return 'finalizado';
  return 'ativo';
};

const estadoPlanoLabel = (estado: string) => {
  if (estado === 'por_iniciar') return 'Por iniciar';
  if (estado === 'finalizado') return 'Finalizado';
  if (estado === 'suspenso') return 'Suspenso';
  return 'Ativo';
};

module.exports = { calcularEstadoPlano, estadoPlanoLabel, validarDatasPlano };
