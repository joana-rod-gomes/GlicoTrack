import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { PacienteService } from '../../../core/services/paciente.service';

@Component({
  selector: 'app-perfil',
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './perfil.html',
  styleUrl: './perfil.css'
})
export class Perfil implements OnInit {
  private readonly pacienteService = inject(PacienteService);
  private readonly cdr = inject(ChangeDetectorRef);
  loading = true;
  sucesso = false;
  erro = '';

paciente = {
  nome: '',
  email: '',
  dataNascimento: '',
  tipoDiabetes: '',
  peso: null as number | null,
  altura: null as number | null,
  objetivoPrincipal: '',
  tomaInsulinaRegularmente: false,
  glicemiaAntesRefeicaoAplicavel: false,
  medicoResponsavel: ''
};

  ngOnInit(): void {
    this.carregarPerfil();
  }

 carregarPerfil(): void {
  this.loading = true;

  this.pacienteService.getPerfilPaciente().subscribe({
    next: (data) => {
      this.paciente = {
        nome: data.userId?.nome || data.userId?.name || '',
        email: data.userId?.email || '',
        dataNascimento: data.dataNascimento ? data.dataNascimento.slice(0, 10) : '',
        tipoDiabetes: data.tipoDiabetes || '',
        peso: data.peso || null,
        altura: data.altura || null,
        objetivoPrincipal: data.objetivoPrincipal || '',
        tomaInsulinaRegularmente: !!data.tomaInsulinaRegularmente,
        glicemiaAntesRefeicaoAplicavel: !!data.glicemiaAntesRefeicaoAplicavel,
        medicoResponsavel: data.medicoId?.userId?.nome || data.medicoId?.userId?.name || data.medicoId?.nome || 'Não associado'
      };

      this.loading = false;
      this.cdr.detectChanges();
    },
    error: () => {
      this.erro = 'Erro ao carregar perfil.';
      this.loading = false;
      this.cdr.detectChanges();
    }
  });
}

  guardarPerfil(): void {
    this.erro = '';
    this.sucesso = false;

    if (!this.paciente.nome) {
      this.erro = 'Indique o nome.';
      return;
    }

    this.pacienteService.atualizarPerfilPaciente(this.paciente).subscribe({
      next: () => {
        this.sucesso = true;
      },
      error: () => {
        this.erro = 'Erro ao atualizar perfil.';
      }
    });
  }
}
