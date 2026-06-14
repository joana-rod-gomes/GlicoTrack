import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { PacienteService } from '../../../core/services/paciente.service';

@Component({
  selector: 'app-registar-atividade',
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './registar-atividade.html',
  styleUrl: './registar-atividade.css'
})
export class RegistarAtividade {
  private readonly pacienteService = inject(PacienteService);
  private readonly router = inject(Router);

  sucesso = false;
  erro = '';

  atividade = {
  tipoAtividade: '',
  duracaoMinutos: null as number | null,
  intensidade: '',
  caloriasEstimadas: null as number | null,
  dataHora: '',
  observacoes: ''
};

  guardarAtividade(): void {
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

  const payload = {
    ...this.atividade,
    dataHora: this.atividade.dataHora || new Date().toISOString()
  };

  this.pacienteService.criarAtividade(payload).subscribe({
    next: () => {
      this.sucesso = true;
    },
    error: (error) => {
      console.error('Erro ao guardar atividade:', error);
      this.erro = error.error?.error || 'Erro ao guardar atividade física.';
    }
  });
}

  verAtividades(): void {
    this.router.navigate(['/paciente/atividades']);
  }
}