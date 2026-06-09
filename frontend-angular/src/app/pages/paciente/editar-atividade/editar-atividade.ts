import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { PacienteService } from '../../../core/services/paciente.service';

@Component({
  selector: 'app-editar-atividade',
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './editar-atividade.html',
  styleUrl: './editar-atividade.css'
})
export class EditarAtividade implements OnInit {
  private readonly pacienteService = inject(PacienteService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  atividadeId = '';
  loading = true;
  sucesso = false;
  erro = '';

  atividade = {
    pacienteId: '',
    tipoAtividade: '',
    duracaoMinutos: null as number | null,
    intensidade: '',
    caloriasEstimadas: null as number | null,
    dataHora: '',
    observacoes: ''
  };

  ngOnInit(): void {
    this.atividadeId = this.route.snapshot.paramMap.get('id') || '';

    if (!this.atividadeId) {
      this.erro = 'ID da atividade física não encontrado.';
      this.loading = false;
      return;
    }

    this.carregarAtividade();
  }

  carregarAtividade(): void {
    this.pacienteService.getAtividadeById(this.atividadeId).subscribe({
      next: (data) => {
        this.atividade = {
          pacienteId: data.pacienteId?._id || data.pacienteId || '',
          tipoAtividade: data.tipoAtividade || '',
          duracaoMinutos: data.duracaoMinutos || null,
          intensidade: data.intensidade || '',
          caloriasEstimadas: data.caloriasEstimadas || null,
          dataHora: data.dataHora ? data.dataHora.slice(0, 16) : '',
          observacoes: data.observacoes || ''
        };

        this.loading = false;
      },
      error: () => {
        this.erro = 'Erro ao carregar atividade física.';
        this.loading = false;
      }
    });
  }

  guardarAlteracoes(): void {
    this.erro = '';

    if (!this.atividade.tipoAtividade) {
      this.erro = 'Indique o tipo de atividade.';
      return;
    }

    if (!this.atividade.duracaoMinutos || this.atividade.duracaoMinutos <= 0) {
      this.erro = 'Indique uma duração válida.';
      return;
    }

    if (!this.atividade.intensidade) {
      this.erro = 'Selecione a intensidade.';
      return;
    }

    this.pacienteService.atualizarAtividade(this.atividadeId, this.atividade).subscribe({
      next: () => {
        this.sucesso = true;
      },
      error: () => {
        this.erro = 'Erro ao atualizar atividade física.';
      }
    });
  }

  verAtividades(): void {
    this.router.navigate(['/paciente/atividades']);
  }
}