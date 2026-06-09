import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { PacienteService } from '../../../core/services/paciente.service';

@Component({
  selector: 'app-editar-insulina',
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './editar-insulina.html',
  styleUrl: './editar-insulina.css'
})
export class EditarInsulina implements OnInit {
  private readonly pacienteService = inject(PacienteService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  insulinaId = '';
  loading = true;
  sucesso = false;
  erro = '';

  insulina = {
    pacienteId: '',
    tipoInsulina: '',
    dose: null as number | null,
    unidade: 'UI',
    dataHora: '',
    regular: false,
    associadaARefeicao: false,
    observacoes: ''
  };

  ngOnInit(): void {
    this.insulinaId = this.route.snapshot.paramMap.get('id') || '';

    if (!this.insulinaId) {
      this.erro = 'ID do registo de insulina não encontrado.';
      this.loading = false;
      return;
    }

    this.carregarInsulina();
  }

  carregarInsulina(): void {
    this.pacienteService.getInsulinaById(this.insulinaId).subscribe({
      next: (data) => {
        this.insulina = {
          pacienteId: data.pacienteId?._id || data.pacienteId || '',
          tipoInsulina: data.tipoInsulina || '',
          dose: data.dose || null,
          unidade: data.unidade || 'UI',
          dataHora: data.dataHora ? data.dataHora.slice(0, 16) : '',
          regular: !!data.regular,
          associadaARefeicao: !!data.associadaARefeicao,
          observacoes: data.observacoes || ''
        };

        this.loading = false;
      },
      error: () => {
        this.erro = 'Erro ao carregar registo de insulina.';
        this.loading = false;
      }
    });
  }

  guardarAlteracoes(): void {
    this.erro = '';

    if (!this.insulina.tipoInsulina) {
      this.erro = 'Selecione o tipo de insulina.';
      return;
    }

    if (!this.insulina.dose || this.insulina.dose <= 0) {
      this.erro = 'Indique uma dose válida.';
      return;
    }

    this.pacienteService.atualizarInsulina(this.insulinaId, this.insulina).subscribe({
      next: () => {
        this.sucesso = true;
      },
      error: () => {
        this.erro = 'Erro ao atualizar registo de insulina.';
      }
    });
  }

  verInsulina(): void {
    this.router.navigate(['/paciente/insulina']);
  }
}