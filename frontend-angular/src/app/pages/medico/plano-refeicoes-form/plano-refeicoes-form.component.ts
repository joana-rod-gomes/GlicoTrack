import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { AbstractControl, FormArray, FormBuilder, FormGroup, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { MedicoService } from '../../../core/services/medico.service';
import { MedicoPaciente } from '../../../shared/models/medico-paciente.model';
import { GuardarPlanoRefeicoesPayload, RefeicaoPlanoRefeicoes, TotaisPlanoRefeicoes } from '../../../shared/models/medico-planos-refeicoes.model';

const categoriasBase = ['Proteína', 'Hidratos de carbono', 'Vegetais', 'Gorduras'];

@Component({
  selector: 'app-plano-refeicoes-form',
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './plano-refeicoes-form.component.html',
  styleUrl: './plano-refeicoes-form.component.css'
})
export class PlanoRefeicoesFormComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly service = inject(MedicoService);
  private readonly fb = inject(FormBuilder);
  private readonly changeDetector = inject(ChangeDetectorRef);

  planoId = '';
  pacienteId = '';
  pacientes: MedicoPaciente[] = [];
  loading = true;
  saving = false;
  submitted = false;
  error = '';

  readonly planoForm = this.fb.group({
    pacienteId: ['', Validators.required],
    nomePlano: ['', [Validators.required, Validators.maxLength(150)]],
    dataInicio: [this.hoje(), Validators.required],
    dataFim: [this.hoje(), Validators.required],
    estado: ['rascunho', Validators.required],
    avaliacaoGlobal: [''],
    observacoes: [''],
    refeicoes: this.fb.array<FormGroup>([])
  });

  ngOnInit(): void {
    this.planoId = this.route.snapshot.paramMap.get('planoId') || '';
    this.pacienteId = this.route.snapshot.paramMap.get('id') || '';
    this.preencherRefeicoesBase();
    this.service.getPacientesDoMedico().subscribe({
      next: (pacientes) => {
        this.pacientes = pacientes;
        if (this.pacienteId) this.planoForm.controls.pacienteId.setValue(this.pacienteId);
        if (this.planoId) this.carregarPlano();
        else {
          this.loading = false;
          this.changeDetector.markForCheck();
        }
      },
      error: () => {
        this.loading = false;
        this.error = 'Não foi possível carregar os pacientes.';
      }
    });
  }

  get refeicoes(): FormArray<FormGroup> {
    return this.planoForm.controls.refeicoes;
  }

  itens(refeicaoIndex: number): FormArray<FormGroup> {
    return this.refeicoes.at(refeicaoIndex).get('itens') as FormArray<FormGroup>;
  }

  adicionarItem(refeicaoIndex: number): void {
    this.itens(refeicaoIndex).push(this.criarItem(''));
  }

  removerItem(refeicaoIndex: number, itemIndex: number): void {
    if (this.itens(refeicaoIndex).length > 1) this.itens(refeicaoIndex).removeAt(itemIndex);
  }

  get totais(): TotaisPlanoRefeicoes {
    return this.refeicoes.controls.reduce((totais, refeicao) => {
      const itens = refeicao.get('itens') as FormArray<FormGroup>;
      itens.controls.forEach((item) => {
        totais.proteina += Number(item.get('proteina')?.value) || 0;
        totais.hidratos += Number(item.get('hidratos')?.value) || 0;
        totais.gordura += Number(item.get('gordura')?.value) || 0;
        totais.calorias += Number(item.get('calorias')?.value) || 0;
      });
      return totais;
    }, { proteina: 0, hidratos: 0, gordura: 0, calorias: 0 });
  }

  carregarPlano(): void {
    this.service.getPlanoRefeicoesById(this.planoId).pipe(finalize(() => {
      this.loading = false;
      this.changeDetector.markForCheck();
    })).subscribe({
      next: (plano) => {
        this.planoForm.patchValue({
          pacienteId: plano.pacienteId,
          nomePlano: plano.nomePlano,
          dataInicio: plano.dataInicio.slice(0, 10),
          dataFim: plano.dataFim.slice(0, 10),
          estado: plano.estado,
          avaliacaoGlobal: plano.avaliacaoGlobal,
          observacoes: plano.observacoes
        });
        if (plano.refeicoes?.length) this.preencherRefeicoes(plano.refeicoes);
      },
      error: () => this.error = 'Não foi possível carregar o plano.'
    });
  }

  guardar(): void {
    this.submitted = true;
    this.error = '';
    if (this.planoForm.invalid) {
      this.planoForm.markAllAsTouched();
      this.error = 'Corrija os campos assinalados antes de guardar o plano.';
      return;
    }

    const raw = this.planoForm.getRawValue();
    const refeicoes = (raw.refeicoes as RefeicaoPlanoRefeicoes[]).map((refeicao) => ({
      ...refeicao,
      itens: refeicao.itens.filter((item) => this.itemPreenchido(item))
    }));
    const payload: GuardarPlanoRefeicoesPayload = {
      pacienteId: raw.pacienteId || undefined,
      nomePlano: raw.nomePlano || '',
      dataInicio: raw.dataInicio || '',
      dataFim: raw.dataFim || '',
      estado: raw.estado || 'rascunho',
      avaliacaoGlobal: raw.avaliacaoGlobal || undefined,
      observacoes: raw.observacoes || '',
      refeicoes,
      totais: this.totais
    };

    this.saving = true;
    const request = this.planoId
      ? this.service.editarPlanoRefeicoes(this.planoId, payload)
      : this.pacienteId
        ? this.service.criarPlanoDoPaciente(this.pacienteId, payload)
        : this.service.criarPlanoRefeicoes(payload);
    request.pipe(finalize(() => {
      this.saving = false;
      this.changeDetector.markForCheck();
    })).subscribe({
      next: (plano) => this.router.navigate(['/medico/planos-refeicoes', plano.id]),
      error: (erro: HttpErrorResponse) => this.error = erro.error?.error || 'Não foi possível guardar o plano de refeições.'
    });
  }

  cancelarLink(): unknown[] {
    return this.pacienteId ? ['/medico/pacientes', this.pacienteId, 'planos'] : ['/medico/planos-refeicoes'];
  }

  private preencherRefeicoesBase(): void {
    this.preencherRefeicoes([
      { tipo: 'pequeno_almoco', nome: 'Pequeno-almoço', itens: categoriasBase.map((categoria) => this.itemVazio(categoria)) },
      { tipo: 'almoco', nome: 'Almoço', itens: categoriasBase.map((categoria) => this.itemVazio(categoria)) },
      { tipo: 'lanche', nome: 'Lanche', itens: categoriasBase.map((categoria) => this.itemVazio(categoria)) },
      { tipo: 'jantar', nome: 'Jantar', itens: categoriasBase.map((categoria) => this.itemVazio(categoria)) }
    ]);
  }

  private preencherRefeicoes(refeicoes: RefeicaoPlanoRefeicoes[]): void {
    this.refeicoes.clear();
    refeicoes.forEach((refeicao) => this.refeicoes.push(this.criarRefeicao(refeicao)));
  }

  private criarRefeicao(refeicao: RefeicaoPlanoRefeicoes): FormGroup {
    return this.fb.group({
      tipo: [refeicao.tipo, Validators.required],
      nome: [refeicao.nome, Validators.required],
      itens: this.fb.array(refeicao.itens.map((item) => this.criarItem(item.categoria, item)))
    }, { validators: this.refeicaoValida });
  }

  private criarItem(categoria: string, item = this.itemVazio(categoria)): FormGroup {
    const numero = [Validators.required, Validators.min(0)];
    return this.fb.group({
      categoria: [item.categoria, Validators.required],
      descricao: [item.descricao],
      quantidade: [item.quantidade],
      proteina: [item.proteina, numero],
      hidratos: [item.hidratos, numero],
      gordura: [item.gordura, numero],
      calorias: [item.calorias, numero]
    }, { validators: this.quantidadeObrigatoria });
  }

  private readonly refeicaoValida = (control: AbstractControl): ValidationErrors | null => {
    const itens = control.get('itens') as FormArray<FormGroup> | null;
    return itens?.controls.some((item) => this.itemPreenchido(item.getRawValue())) ? null : { semItensValidos: true };
  };

  private readonly quantidadeObrigatoria = (control: AbstractControl): ValidationErrors | null => {
    const item = control.value;
    return this.itemPreenchido(item) && !String(item.quantidade || '').trim() ? { quantidadeObrigatoria: true } : null;
  };

  private itemPreenchido(item: any): boolean {
    return Boolean(
      String(item?.descricao || '').trim() ||
      String(item?.quantidade || '').trim() ||
      ['proteina', 'hidratos', 'gordura', 'calorias'].some((campo) => Number(item?.[campo]) > 0)
    );
  }

  private itemVazio(categoria: string) {
    return { categoria, descricao: '', quantidade: '', proteina: 0, hidratos: 0, gordura: 0, calorias: 0 };
  }

  private hoje(): string {
    return new Date().toISOString().slice(0, 10);
  }
}
