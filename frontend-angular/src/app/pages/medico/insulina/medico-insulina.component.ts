import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { finalize } from 'rxjs';
import { InsulinaService } from '../../../core/services/insulina.service';
import {
  AdministracaoInsulina,
  TipoInsulina
} from '../../../shared/models/administracao-insulina.model';

type Periodo = 'todos' | '7' | '30' | 'personalizado';
type Associacao = 'todos' | 'sim' | 'nao';

@Component({
  selector: 'app-medico-insulina',
  imports: [CommonModule, FormsModule],
  templateUrl: './medico-insulina.component.html',
  styleUrl: './medico-insulina.component.css'
})
export class MedicoInsulinaComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly service = inject(InsulinaService);
  private readonly changeDetector = inject(ChangeDetectorRef);

  readonly tipos: { valor: TipoInsulina; label: string }[] = [
    { valor: 'rapida', label: 'Rápida' },
    { valor: 'curta_duracao', label: 'Curta duração' },
    { valor: 'intermedia', label: 'Intermédia' },
    { valor: 'longa_duracao', label: 'Longa duração' },
    { valor: 'mistura', label: 'Mistura' }
  ];

  pacienteId = '';
  administracoes: AdministracaoInsulina[] = [];
  periodo: Periodo = 'todos';
  tipo: TipoInsulina | 'todos' = 'todos';
  associacao: Associacao = 'todos';
  dataInicio = '';
  dataFim = '';
  readonly limiteAdministracoesVisiveis = 8;
  mostrarTodasAdministracoes = false;
  loading = true;
  error = '';

  ngOnInit(): void {
    this.pacienteId = this.route.snapshot.paramMap.get('id') || '';
    this.carregar();
  }

  carregar(): void {
    if (!this.pacienteId) {
      this.error = 'Paciente inválido.';
      this.loading = false;
      return;
    }

    this.loading = true;
    this.error = '';
    this.service.getAdministracoesPorPaciente(this.pacienteId).pipe(
      finalize(() => {
        this.loading = false;
        this.changeDetector.markForCheck();
      })
    ).subscribe({
      next: (administracoes) => this.administracoes = administracoes,
      error: () => this.error = 'Não foi possível carregar as administrações de insulina.'
    });
  }

  get filtradas(): AdministracaoInsulina[] {
    const agora = new Date();
    const limite = this.periodo === '7' || this.periodo === '30'
      ? new Date(agora.getTime() - Number(this.periodo) * 24 * 60 * 60 * 1000)
      : null;
    const inicio = this.dataInicio ? new Date(`${this.dataInicio}T00:00:00`) : null;
    const fim = this.dataFim ? new Date(`${this.dataFim}T23:59:59.999`) : null;

    return this.administracoes.filter((item) => {
      const data = new Date(item.dataHora);
      const correspondePeriodo = this.periodo === 'personalizado'
        ? (!inicio || data >= inicio) && (!fim || data <= fim)
        : !limite || data >= limite;
      const correspondeTipo = this.tipo === 'todos' || item.tipoInsulina === this.tipo;
      const correspondeAssociacao = this.associacao === 'todos'
        || (this.associacao === 'sim' && item.associadaARefeicao)
        || (this.associacao === 'nao' && !item.associadaARefeicao);

      return correspondePeriodo && correspondeTipo && correspondeAssociacao;
    });
  }

  get administracoesVisiveis(): AdministracaoInsulina[] {
    return this.mostrarTodasAdministracoes
      ? this.filtradas
      : this.filtradas.slice(0, this.limiteAdministracoesVisiveis);
  }

  get doseTotal(): number {
    return this.filtradas.reduce((total, item) => total + Number(item.dose || 0), 0);
  }

  get doseMedia(): number {
    return this.filtradas.length ? this.doseTotal / this.filtradas.length : 0;
  }

  get associadasARefeicao(): number {
    return this.filtradas.filter((item) => item.associadaARefeicao).length;
  }

  get ultimaAdministracao(): string | null {
    return this.filtradas[0]?.dataHora || null;
  }

  get dosePorDia(): { data: string; label: string; dose: number; percentagem: number }[] {
    const totais = new Map<string, number>();
    this.filtradas.forEach((item) => {
      const chave = item.dataHora.slice(0, 10);
      totais.set(chave, (totais.get(chave) || 0) + Number(item.dose || 0));
    });
    const maximo = Math.max(...totais.values(), 1);

    return [...totais.entries()].slice(0, 7).map(([data, dose]) => ({
      data,
      label: new Date(`${data}T12:00:00`).toLocaleDateString('pt-PT', { day: '2-digit', month: 'short' }),
      dose,
      percentagem: Math.max(4, (dose / maximo) * 100)
    })).reverse();
  }

  get distribuicaoTipos(): { tipo: TipoInsulina; label: string; total: number; percentagem: number }[] {
    const total = this.filtradas.length || 1;
    return this.tipos.map((tipo) => {
      const quantidade = this.filtradas.filter((item) => item.tipoInsulina === tipo.valor).length;
      return { tipo: tipo.valor, label: tipo.label, total: quantidade, percentagem: (quantidade / total) * 100 };
    }).filter((item) => item.total > 0);
  }

  percentagemRefeicao(associada: boolean): number {
    if (!this.filtradas.length) return 0;
    const total = this.filtradas.filter((item) => item.associadaARefeicao === associada).length;
    return (total / this.filtradas.length) * 100;
  }

  tipoLabel(tipo: TipoInsulina): string {
    return this.tipos.find((item) => item.valor === tipo)?.label || tipo;
  }

  limparFiltros(): void {
    this.periodo = 'todos';
    this.tipo = 'todos';
    this.associacao = 'todos';
    this.dataInicio = '';
    this.dataFim = '';
    this.reiniciarAdministracoesVisiveis();
  }

  reiniciarAdministracoesVisiveis(): void {
    this.mostrarTodasAdministracoes = false;
  }

  trackById(_: number, item: AdministracaoInsulina): string {
    return item._id;
  }
}
