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
    pacienteId: 'ID_DO_PACIENTE',
    tipoInsulina: '',
    dose: null,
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

    this.pacienteService.criarInsulina(this.insulina).subscribe({
      next: () => {
        this.sucesso = true;
      },
      error: () => {
        this.erro = 'Erro ao guardar registo de insulina.';
      }
    });
  }

  verInsulina(): void {
    this.router.navigate(['/paciente/insulina']);
  }
}