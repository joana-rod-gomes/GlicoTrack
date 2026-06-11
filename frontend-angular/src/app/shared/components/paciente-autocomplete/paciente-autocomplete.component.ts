import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, OnChanges, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';

export interface PacienteAutocompleteItem {
  id: string;
  nome: string;
  email: string;
}

@Component({
  selector: 'app-paciente-autocomplete',
  imports: [CommonModule, FormsModule],
  templateUrl: './paciente-autocomplete.component.html',
  styleUrl: './paciente-autocomplete.component.css'
})
export class PacienteAutocompleteComponent implements OnChanges {
  @Input() pacientes: PacienteAutocompleteItem[] = [];
  @Input() selectedPacienteId = '';
  @Input() label = 'Paciente';
  @Input() placeholder = 'Pesquisar paciente por nome ou email';
  @Input() disabled = false;
  @Input() required = false;
  @Input() invalid = false;
  @Output() selectedPacienteIdChange = new EventEmitter<string>();
  @Output() pacienteSelected = new EventEmitter<PacienteAutocompleteItem>();
  @Output() pacienteCleared = new EventEmitter<void>();

  pesquisa = '';
  mostrarResultados = false;

  ngOnChanges(): void {
    const selecionado = this.pacienteSelecionado;
    if (selecionado && (!this.mostrarResultados || this.disabled)) {
      this.pesquisa = this.textoPaciente(selecionado);
    } else if (!this.selectedPacienteId) {
      this.pesquisa = '';
    }
  }

  get pacienteSelecionado(): PacienteAutocompleteItem | undefined {
    return this.pacientes.find((paciente) => paciente.id === this.selectedPacienteId);
  }

  get pacientesFiltrados(): PacienteAutocompleteItem[] {
    const pesquisa = this.normalizar(this.pesquisa);
    if (!pesquisa) return this.pacientes.slice(0, 8);
    return this.pacientes.filter((paciente) =>
      this.normalizar(paciente.nome).includes(pesquisa)
      || this.normalizar(paciente.email).includes(pesquisa)
    ).slice(0, 8);
  }

  pesquisar(): void {
    if (this.disabled) return;
    if (this.pacienteSelecionado && this.pesquisa !== this.textoPaciente(this.pacienteSelecionado)) {
      this.emitirSelecao('');
    }
    this.mostrarResultados = true;
  }

  selecionar(paciente: PacienteAutocompleteItem): void {
    this.pesquisa = this.textoPaciente(paciente);
    this.mostrarResultados = false;
    this.emitirSelecao(paciente.id);
    this.pacienteSelected.emit(paciente);
  }

  limpar(): void {
    if (this.disabled) return;
    this.pesquisa = '';
    this.mostrarResultados = true;
    this.emitirSelecao('');
    this.pacienteCleared.emit();
  }

  private emitirSelecao(id: string): void {
    this.selectedPacienteId = id;
    this.selectedPacienteIdChange.emit(id);
  }

  private textoPaciente(paciente: PacienteAutocompleteItem): string {
    return `${paciente.nome} - ${paciente.email}`;
  }

  private normalizar(value: string): string {
    return String(value || '').trim().replace(/\s+/g, ' ').toLocaleLowerCase('pt-PT')
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  }
}
