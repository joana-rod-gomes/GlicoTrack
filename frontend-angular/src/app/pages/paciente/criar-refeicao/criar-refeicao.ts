import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { PacienteService } from '../../../core/services/paciente.service';
import { AlimentoService } from '../../../core/services/alimento.service';
import { Alimento } from '../../../shared/models/alimento.model';

@Component({
  selector: 'app-criar-refeicao',
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './criar-refeicao.html',
  styleUrl: './criar-refeicao.css'
})
export class CriarRefeicao implements OnInit {
  private readonly pacienteService = inject(PacienteService);
  private readonly alimentoService = inject(AlimentoService);
  private readonly router = inject(Router);

  alimentosDisponiveis: Alimento[] = [];
  sucesso = false;
  erro = '';

  refeicao = {
    pacienteId: 'ID_DO_PACIENTE',
    tipoRefeicao: '',
    dataHora: '',
    glicemiaAntesRefeicao: null,
    observacoes: '',
    alimentos: [
      {
        alimentoId: '',
        alimentoNome: '',
        quantidadeGramas: 0,
        notas: ''
      }
    ],
    totalCalorias: 0,
    totalHidratosCarbono: 0,
    totalAcucares: 0,
    totalFibra: 0,
    totalProteina: 0,
    totalLipidios: 0
  };

  ngOnInit(): void {
    this.carregarAlimentos();
  }

  carregarAlimentos(): void {
    this.alimentoService.pesquisar().subscribe({
      next: (data) => {
        this.alimentosDisponiveis = data;
      },
      error: () => {
        this.erro = 'Erro ao carregar alimentos.';
      }
    });
  }

  pesquisarAlimentos(query: string): void {
    this.alimentoService.pesquisar(query).subscribe({ next: (data) => this.alimentosDisponiveis = data });
  }

  selecionarAlimento(item: any): void {
    const alimento = this.alimentosDisponiveis.find((value) => value.nome === item.alimentoNome);
    item.alimentoId = alimento?._id || '';
    this.calcularResumo();
  }

  adicionarAlimento(): void {
    this.refeicao.alimentos.push({
      alimentoId: '',
      alimentoNome: '',
      quantidadeGramas: 0,
      notas: ''
    });
  }

  removerAlimento(index: number): void {
    this.refeicao.alimentos.splice(index, 1);
    this.calcularResumo();
  }

  calcularResumo(): void {
    let calorias = 0;
    let hidratos = 0;
    let acucares = 0;
    let fibra = 0;
    let proteina = 0;
    let lipidios = 0;

    this.refeicao.alimentos.forEach((item) => {
      const alimento = this.alimentosDisponiveis.find(a => a._id === item.alimentoId);

      if (alimento && item.quantidadeGramas > 0) {
        const fator = item.quantidadeGramas / 100;

        calorias += (alimento.energiaKcal ?? alimento.calorias ?? 0) * fator;
        hidratos += (alimento.hidratosCarbono || 0) * fator;
        acucares += (alimento.acucares || 0) * fator;
        fibra += (alimento.fibra || 0) * fator;
        proteina += (alimento.proteina || 0) * fator;
        lipidios += (alimento.lipidios ?? alimento.gordura ?? 0) * fator;
      }
    });

    this.refeicao.totalCalorias = Math.round(calorias);
    this.refeicao.totalHidratosCarbono = Number(hidratos.toFixed(1));
    this.refeicao.totalAcucares = Number(acucares.toFixed(1));
    this.refeicao.totalFibra = Number(fibra.toFixed(1));
    this.refeicao.totalProteina = Number(proteina.toFixed(1));
    this.refeicao.totalLipidios = Number(lipidios.toFixed(1));
  }

  guardarRefeicao(): void {
    this.erro = '';

    if (!this.refeicao.tipoRefeicao) {
      this.erro = 'Selecione o tipo de refeição.';
      return;
    }

    const alimentosValidos = this.refeicao.alimentos
      .map(item => ({ alimentoId: item.alimentoId, quantidadeGramas: item.quantidadeGramas }))
      .filter(item => item.alimentoId && item.quantidadeGramas > 0);

    if (alimentosValidos.length === 0) {
      this.erro = 'Adicione pelo menos um alimento válido.';
      return;
    }

    const dados = {
      ...this.refeicao,
      alimentos: alimentosValidos
    };

    this.pacienteService.criarRefeicao(dados).subscribe({
      next: () => {
        this.sucesso = true;
      },
      error: () => {
        this.erro = 'Erro ao guardar refeição.';
      }
    });
  }

  verRefeicoes(): void {
    this.router.navigate(['/paciente/refeicoes']);
  }
}
