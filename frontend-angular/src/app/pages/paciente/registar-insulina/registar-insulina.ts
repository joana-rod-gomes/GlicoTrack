import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { PacienteService } from '../../../core/services/paciente.service';

@Component({
  selector: 'app-registar-insulina',
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './registar-insulina.html',
  styleUrl: './registar-insulina.css'
})
export class RegistarInsulina {
  private readonly pacienteService = inject(PacienteService);
  private readonly router = inject(Router);

  sucesso = false;
  erro = '';

  insulina = {
  tipoInsulina: '',
  dose: null as number | null,
  unidade: 'UI',
  dataHora: '',
  regular: false,
  associadaARefeicao: false,
  observacoes: ''
};

  guardarInsulina(): void {
  this.erro = '';

  if (!this.insulina.tipoInsulina) {
    this.erro = 'Selecione o tipo de insulina.';
    return;
  }

  if (!this.insulina.dose || this.insulina.dose <= 0) {
    this.erro = 'Indique uma dose válida.';
    return;
  }

  const payload = {
    ...this.insulina,
    dataHora: this.insulina.dataHora || new Date().toISOString()
  };

  this.pacienteService.criarInsulina(payload).subscribe({
    next: () => {
      this.sucesso = true;
    },
    error: (error) => {
      console.error('Erro ao guardar insulina:', error);
      this.erro = error.error?.error || 'Erro ao guardar registo de insulina.';
    }
  });
}

  verInsulina(): void {
    this.router.navigate(['/paciente/insulina']);
  }
}