export interface AlertaClinico {
  id: string;
  pacienteId: string;
  pacienteNome: string;
  tipoAlerta: string;
  descricao: string;
  gravidade: 'Baixa' | 'Média' | 'Alta' | 'Crítica' | string;
  data: string;
  estado: 'Pendente' | 'Visto' | string;
}

export interface AlertaFiltros {
  pacienteId?: string;
  tipoAlerta?: string;
  gravidade?: string;
  estado?: string;
}
