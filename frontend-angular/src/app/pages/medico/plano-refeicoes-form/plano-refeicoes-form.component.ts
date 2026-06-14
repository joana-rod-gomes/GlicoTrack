import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { AbstractControl, FormArray, FormBuilder, FormGroup, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { finalize, forkJoin } from 'rxjs';
import { AlimentoService } from '../../../core/services/alimento.service';
import { MedicoService } from '../../../core/services/medico.service';
import { PacienteAutocompleteComponent } from '../../../shared/components/paciente-autocomplete/paciente-autocomplete.component';
import { Alimento } from '../../../shared/models/alimento.model';
import { DiaPlanoRefeicoes, GuardarPlanoRefeicoesPayload, TotaisPlanoRefeicoes } from '../../../shared/models/medico-planos-refeicoes.model';
import { MedicoPaciente } from '../../../shared/models/medico-paciente.model';

const DIAS = [
  ['segunda', 'Segunda-feira'], ['terca', 'Terça-feira'], ['quarta', 'Quarta-feira'],
  ['quinta', 'Quinta-feira'], ['sexta', 'Sexta-feira'], ['sabado', 'Sábado'], ['domingo', 'Domingo']
];
const REFEICOES = [
  ['pequeno_almoco', 'Pequeno-almoço', '08:00'],
  ['lanche_manha', 'Lanche da manhã', '10:30'],
  ['almoco', 'Almoço', '13:00'],
  ['lanche_tarde', 'Lanche da tarde', '16:30'],
  ['jantar', 'Jantar', '20:00'],
  ['ceia', 'Ceia', '22:00']
];
const DEMO_QUERIES = [
  'Pão de mistura', 'Flocos de aveia', 'Iogurte natural', 'Iogurte magro', 'Leite meio gordo',
  'Ovo de galinha inteiro', 'Frango, peito', 'Peru, peito', 'Pescada cozida', 'Salmão cozido',
  'Atum fresco grelhado', 'Arroz integral', 'Batata doce', 'Batata cozida', 'Lentilhas',
  'Grão-de-bico', 'Feijão', 'Sopa de', 'Brócolos cozidos', 'Salada de alface', 'Cenoura cozida',
  'Maçã', 'Pera', 'Laranja', 'Quivi', 'Amêndoa', 'Noz, miolo', 'Azeite'
];
const DEMO_ALIASES = {
  pao: ['Pão de mistura de trigo e centeio', 'Pão de mistura'],
  aveia: ['Flocos de aveia'],
  iogurte: ['Iogurte magro, natural', 'Iogurte grego magro natural', 'Iogurte grego natural'],
  leite: ['Leite meio gordo, UHT', 'Leite meio gordo de pastagem, UHT'],
  ovo: ['Ovo de galinha inteiro, cozido', 'Ovo de galinha inteiro, cru'],
  frango: ['Frango, peito com pele, cozido', 'Frango, peito sem pele', 'Frango, peito'],
  peru: ['Peru, peito sem pele, assado', 'Peru, peito sem pele estufado', 'Peru, peito'],
  pescada: ['Pescada cozida (valor médio)', 'Pescada cozida'],
  salmao: ['Salmão cozido', 'Salmão grelhado'],
  atum: ['Atum fresco grelhado', 'Atum fresco'],
  arroz: ['Arroz integral cru', 'Arroz integral'],
  batataDoce: ['Batata doce assada', 'Batata doce'],
  batata: ['Batata cozida'],
  lentilhas: ['Lentilhas, secas, demolhadas, cozidas', 'Lentilhas'],
  grao: ['Grão-de-bico, demolhado, cozido', 'Grão-de-bico'],
  feijao: ['Feijão encarnado, seco, demolhado, cozido', 'Feijão branco, demolhado, cozido', 'Feijão'],
  sopa: ['Sopa de agrião', 'Sopa de espinafres', 'Sopa de cenoura', 'Sopa de abóbora'],
  brocolos: ['Brócolos cozidos'],
  salada: ['Salada de alface e tomate temperada com azeite e vinagre'],
  cenoura: ['Cenoura cozida'],
  maca: ['Maçã (média com e sem casca)', 'Maçã'],
  pera: ['Pera (5 variedades)', 'Pera'],
  laranja: ['Laranja (3 variedades)', 'Laranja'],
  kiwi: ['Quivi, "Kiwi"', 'Quivi'],
  amendoa: ['Amêndoa, miolo, com pele', 'Amêndoa, miolo'],
  noz: ['Noz, miolo'],
  azeite: ['Azeite (4 marcas)', 'Azeite']
} as const;
type PapelDemo = keyof typeof DEMO_ALIASES;
type CatalogoDemo = Record<PapelDemo, Alimento>;
interface ItemDemo { papel: PapelDemo; quantidade: number; }
interface RefeicaoDemo { tipo: string; nome: string; horaSugerida: string; observacoes: string; itens: ItemDemo[]; }
const vazio = (): TotaisPlanoRefeicoes => ({ proteina: 0, hidratos: 0, acucares: 0, fibra: 0, gordura: 0, calorias: 0 });
const periodoValido = (control: AbstractControl): ValidationErrors | null => {
  const inicio = control.get('dataInicio')?.value;
  const fim = control.get('dataFim')?.value;
  return inicio && fim && fim < inicio ? { periodoInvalido: true } : null;
};

@Component({
  selector: 'app-plano-refeicoes-form',
  imports: [CommonModule, ReactiveFormsModule, RouterLink, PacienteAutocompleteComponent],
  templateUrl: './plano-refeicoes-form.component.html',
  styleUrl: './plano-refeicoes-form.component.css'
})
export class PlanoRefeicoesFormComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly service = inject(MedicoService);
  private readonly alimentoService = inject(AlimentoService);
  private readonly fb = inject(FormBuilder);
  private readonly cdr = inject(ChangeDetectorRef);

  readonly tiposRefeicao = REFEICOES.map(([tipo, nome]) => [tipo, nome]);
  planoId = '';
  pacienteId = '';
  pacientes: MedicoPaciente[] = [];
  alimentosDisponiveis: Alimento[] = [];
  loading = true;
  saving = false;
  demoLoading = false;
  submitted = false;
  error = '';

  readonly planoForm = this.fb.group({
    pacienteId: ['', Validators.required],
    nomePlano: ['', [Validators.required, Validators.maxLength(150)]],
    dataInicio: [this.hoje(), Validators.required],
    dataFim: [this.adicionarDias(this.hoje(), 6), Validators.required],
    observacoes: [''],
    dias: this.fb.array<FormGroup>([])
  }, { validators: periodoValido });

  ngOnInit(): void {
    this.planoId = this.route.snapshot.paramMap.get('planoId') || '';
    this.pacienteId = this.route.snapshot.paramMap.get('id') || '';
    this.inicializarSemana();
    this.pesquisarAlimentos('');
    this.service.getPacientesDoMedico().subscribe({
      next: (pacientes) => {
        this.pacientes = pacientes;
        if (this.pacienteId) this.planoForm.controls.pacienteId.setValue(this.pacienteId);
        if (this.planoId) this.carregarPlano();
        else { this.loading = false; this.cdr.markForCheck(); }
      },
      error: () => { this.loading = false; this.error = 'Não foi possível carregar os pacientes.'; }
    });
  }

  get dias(): FormArray<FormGroup> { return this.planoForm.controls.dias; }
  refeicoes(dia: number): FormArray<FormGroup> { return this.dias.at(dia).get('refeicoes') as FormArray<FormGroup>; }
  itens(dia: number, refeicao: number): FormArray<FormGroup> { return this.refeicoes(dia).at(refeicao).get('itens') as FormArray<FormGroup>; }
  diaLabel(valor: string): string { return DIAS.find(([id]) => id === valor)?.[1] || valor; }

  adicionarRefeicao(dia: number): void { this.refeicoes(dia).push(this.criarRefeicao(this.refeicaoVazia())); }
  removerRefeicao(dia: number, refeicao: number): void { if (this.refeicoes(dia).length > 1) this.refeicoes(dia).removeAt(refeicao); }
  atualizarNomeRefeicao(dia: number, refeicao: number): void {
    const grupo = this.refeicoes(dia).at(refeicao);
    grupo.get('nome')?.setValue(this.refeicaoLabel(grupo.get('tipo')?.value));
  }
  adicionarAlimento(dia: number, refeicao: number): void { this.itens(dia, refeicao).push(this.criarItem()); }
  removerAlimento(dia: number, refeicao: number, item: number): void { if (this.itens(dia, refeicao).length > 1) this.itens(dia, refeicao).removeAt(item); }
  selecionarPacienteId(id: string): void { this.planoForm.controls.pacienteId.setValue(id); }
  get pacienteContexto(): MedicoPaciente | undefined { return this.pacientes.find((p) => p.id === (this.pacienteId || this.planoForm.controls.pacienteId.value)); }

  pesquisarAlimentos(query: string): void {
    this.alimentoService.pesquisar(query, 50).subscribe({ next: (data) => this.alimentosDisponiveis = data });
  }

  selecionarAlimento(dia: number, refeicao: number, itemIndex: number): void {
    const item = this.itens(dia, refeicao).at(itemIndex);
    const alimento = this.alimentosDisponiveis.find((a) => a.nome === item.get('nomeAlimento')?.value);
    item.patchValue({ alimentoId: alimento?._id || '', quantidadeGramas: alimento ? Number(item.get('quantidadeGramas')?.value) || 100 : 0 });
    this.atualizarNutrientes(dia, refeicao, itemIndex);
  }

  atualizarNutrientes(dia: number, refeicao: number, itemIndex: number): void {
    const item = this.itens(dia, refeicao).at(itemIndex);
    const alimento = this.alimentosDisponiveis.find((a) => a._id === item.get('alimentoId')?.value);
    const quantidade = Number(item.get('quantidadeGramas')?.value) || 0;
    if (!alimento || quantidade <= 0) return;
    const valor = (input: number | null | undefined) => Math.round((Number(input) || 0) * quantidade) / 100;
    item.patchValue({
      categoria: alimento.categoria || 'Alimento', descricao: alimento.nome, quantidade: `${quantidade} g`,
      proteina: valor(alimento.proteina), hidratos: valor(alimento.hidratosCarbono), acucares: valor(alimento.acucares),
      fibra: valor(alimento.fibra), gordura: valor(alimento.lipidios ?? alimento.gordura), calorias: valor(alimento.energiaKcal ?? alimento.calorias)
    }, { emitEvent: false });
  }

  totaisRefeicao(dia: number, refeicao: number): TotaisPlanoRefeicoes {
    return this.somar(this.itens(dia, refeicao).controls.map((item) => item.value));
  }
  totaisDia(dia: number): TotaisPlanoRefeicoes {
    return this.somar(this.refeicoes(dia).controls.map((_, refeicao) => this.totaisRefeicao(dia, refeicao)));
  }
  get totais(): TotaisPlanoRefeicoes { return this.somar(this.dias.controls.map((_, dia) => this.totaisDia(dia))); }

  preencherDemonstracao(): void {
    this.demoLoading = true;
    this.error = '';
    forkJoin(DEMO_QUERIES.map((query) => this.alimentoService.pesquisar(query, 20)))
      .pipe(finalize(() => { this.demoLoading = false; this.cdr.markForCheck(); })).subscribe({
      next: (resultados) => {
        const alimentos = this.alimentosUnicos(resultados.flat());
        const catalogo = this.criarCatalogoDemonstracao(alimentos);
        if (!catalogo) return;
        this.alimentosDisponiveis = this.alimentosUnicos([...this.alimentosDisponiveis, ...alimentos]);
        this.dias.clear();
        DIAS.forEach(([diaSemana], diaIndex) => {
          const refeicoes = this.criarRefeicoesDemonstracao(catalogo, diaIndex);
          this.dias.push(this.criarDia({ diaSemana, refeicoes }));
        });
        const media = Math.round(this.totais.calorias / 7);
        this.planoForm.patchValue({
          nomePlano: 'Plano semanal equilibrado para diabetes tipo 2',
          dataFim: this.adicionarDias(this.planoForm.controls.dataInicio.value || this.hoje(), 6),
          observacoes: `Plano de demonstração com hidratos distribuídos ao longo do dia e média aproximada de ${media} kcal/dia.`
        });
      },
      error: () => this.error = 'Não foi possível obter alimentos para o plano de demonstração.'
    });
  }

  carregarPlano(): void {
    this.service.getPlanoRefeicoesById(this.planoId).pipe(finalize(() => { this.loading = false; this.cdr.markForCheck(); })).subscribe({
      next: (plano) => {
        this.pacienteId ||= plano.pacienteId;
        this.planoForm.patchValue({ pacienteId: plano.pacienteId, nomePlano: plano.nomePlano, dataInicio: plano.dataInicio.slice(0, 10), dataFim: plano.dataFim.slice(0, 10), observacoes: plano.observacoes });
        const diasExistentes = plano.dias.length
          ? plano.dias
          : [{ diaSemana: 'segunda', refeicoes: plano.refeicoes }];
        this.inicializarSemana(diasExistentes);
      },
      error: () => this.error = 'Não foi possível carregar o plano.'
    });
  }

  guardar(): void {
    this.submitted = true;
    this.error = '';
    this.sincronizarNomesRefeicoes();
    if (!this.semanaCompletaValida()) {
      this.error = 'O plano semanal deve incluir os sete dias da semana.';
      return;
    }
    if (this.planoForm.invalid) { this.planoForm.markAllAsTouched(); this.error = 'Corrija os campos assinalados antes de guardar.'; return; }
    const raw = this.planoForm.getRawValue();
    const payload: GuardarPlanoRefeicoesPayload = {
      pacienteId: raw.pacienteId || undefined, nomePlano: raw.nomePlano || '', dataInicio: raw.dataInicio || '',
      dataFim: raw.dataFim || '', observacoes: raw.observacoes || '', dias: raw.dias as DiaPlanoRefeicoes[]
    };
    this.saving = true;
    const request = this.planoId ? this.service.editarPlanoRefeicoes(this.planoId, payload)
      : this.pacienteId ? this.service.criarPlanoDoPaciente(this.pacienteId, payload) : this.service.criarPlanoRefeicoes(payload);
    request.pipe(finalize(() => { this.saving = false; this.cdr.markForCheck(); })).subscribe({
      next: (plano) => this.router.navigate(['/medico/pacientes', this.pacienteId || raw.pacienteId, 'planos', plano.id]),
      error: (erro: HttpErrorResponse) => this.error = erro.error?.error || 'Não foi possível guardar o plano semanal.'
    });
  }

  cancelarLink(): unknown[] { return this.pacienteId ? ['/medico/pacientes', this.pacienteId, 'planos'] : ['/medico/pacientes']; }
  private criarDia(dia: any): FormGroup { return this.fb.group({ diaSemana: [dia.diaSemana, Validators.required], refeicoes: this.fb.array((dia.refeicoes || []).map((r: any) => this.criarRefeicao(r))) }); }
  private criarRefeicao(refeicao: any): FormGroup {
    const tipo = refeicao.tipo || 'pequeno_almoco';
    return this.fb.group({ tipo: [tipo, Validators.required], nome: [this.refeicaoLabel(tipo), Validators.required], horaSugerida: [refeicao.horaSugerida || ''], observacoes: [refeicao.observacoes || ''], itens: this.fb.array((refeicao.itens || []).map((i: any) => this.criarItem(i))) });
  }
  private criarItem(item: any = {}): FormGroup { return this.fb.group({ alimentoId: [item.alimentoId || '', Validators.required], nomeAlimento: [item.nomeAlimento || item.descricao || '', Validators.required], quantidadeGramas: [item.quantidadeGramas || 0, [Validators.required, Validators.min(0.1), Validators.max(5000)]], categoria: [item.categoria || 'Alimento'], descricao: [item.descricao || ''], quantidade: [item.quantidade || ''], proteina: [item.proteina || 0], hidratos: [item.hidratos || 0], acucares: [item.acucares || 0], fibra: [item.fibra || 0], gordura: [item.gordura || 0], calorias: [item.calorias || 0] }); }
  private refeicaoVazia() { return { tipo: 'pequeno_almoco', nome: 'Pequeno-almoço', horaSugerida: '08:00', observacoes: '', itens: [{}] }; }
  private itemDeAlimento(alimento: Alimento, quantidadeGramas: number) { const f = quantidadeGramas / 100; const n = (v: number | null | undefined) => Math.round((Number(v) || 0) * f * 100) / 100; return { alimentoId: alimento._id, nomeAlimento: alimento.nome, quantidadeGramas, categoria: alimento.categoria || 'Alimento', descricao: alimento.nome, quantidade: `${quantidadeGramas} g`, proteina: n(alimento.proteina), hidratos: n(alimento.hidratosCarbono), acucares: n(alimento.acucares), fibra: n(alimento.fibra), gordura: n(alimento.lipidios ?? alimento.gordura), calorias: n(alimento.energiaKcal ?? alimento.calorias) }; }
  private criarCatalogoDemonstracao(alimentos: Alimento[]): CatalogoDemo | null {
    const catalogo = {} as CatalogoDemo;
    const emFalta: string[] = [];
    (Object.keys(DEMO_ALIASES) as PapelDemo[]).forEach((papel) => {
      const alimento = this.encontrarAlimento(alimentos, DEMO_ALIASES[papel]);
      if (alimento) catalogo[papel] = alimento;
      else emFalta.push(papel);
    });
    if (emFalta.length) {
      this.error = `Não existem alimentos adequados suficientes para preencher a demonstração: ${emFalta.join(', ')}.`;
      return null;
    }
    return catalogo;
  }
  private criarRefeicoesDemonstracao(c: CatalogoDemo, dia: number): any[] {
    const frutas: PapelDemo[] = ['maca', 'pera', 'laranja', 'kiwi'];
    const pequenos: ItemDemo[][] = [
      [{ papel: 'aveia', quantidade: 50 }, { papel: 'leite', quantidade: 250 }, { papel: frutas[dia % frutas.length]!, quantidade: 150 }, { papel: 'amendoa', quantidade: 15 }],
      [{ papel: 'pao', quantidade: 70 }, { papel: 'ovo', quantidade: 100 }, { papel: 'leite', quantidade: 200 }, { papel: frutas[(dia + 1) % frutas.length]!, quantidade: 130 }],
      [{ papel: 'iogurte', quantidade: 170 }, { papel: 'aveia', quantidade: 45 }, { papel: frutas[(dia + 2) % frutas.length]!, quantidade: 150 }, { papel: 'noz', quantidade: 15 }]
    ];
    const principaisAlmoco: ItemDemo[][] = [
      [{ papel: 'frango', quantidade: 160 }, { papel: 'arroz', quantidade: 65 }],
      [{ papel: 'peru', quantidade: 170 }, { papel: 'batataDoce', quantidade: 190 }],
      [{ papel: 'atum', quantidade: 160 }, { papel: 'grao', quantidade: 180 }],
      [{ papel: 'lentilhas', quantidade: 230 }, { papel: 'ovo', quantidade: 100 }],
      [{ papel: 'frango', quantidade: 160 }, { papel: 'feijao', quantidade: 180 }],
      [{ papel: 'pescada', quantidade: 190 }, { papel: 'arroz', quantidade: 65 }],
      [{ papel: 'peru', quantidade: 170 }, { papel: 'lentilhas', quantidade: 190 }]
    ];
    const principaisJantar: ItemDemo[][] = [
      [{ papel: 'pescada', quantidade: 190 }, { papel: 'batata', quantidade: 260 }],
      [{ papel: 'salmao', quantidade: 130 }, { papel: 'batata', quantidade: 220 }],
      [{ papel: 'peru', quantidade: 160 }, { papel: 'batataDoce', quantidade: 170 }],
      [{ papel: 'atum', quantidade: 160 }, { papel: 'batata', quantidade: 250 }],
      [{ papel: 'pescada', quantidade: 190 }, { papel: 'grao', quantidade: 160 }],
      [{ papel: 'frango', quantidade: 150 }, { papel: 'batataDoce', quantidade: 180 }],
      [{ papel: 'salmao', quantidade: 125 }, { papel: 'batata', quantidade: 220 }]
    ];
    const refeicoes: RefeicaoDemo[] = [
      this.refeicaoDemo('pequeno_almoco', pequenos[dia % pequenos.length]!),
      this.refeicaoDemo('lanche_manha', [{ papel: 'iogurte', quantidade: 125 }, { papel: frutas[(dia + 1) % frutas.length]!, quantidade: 120 }]),
      this.refeicaoDemo('almoco', [...principaisAlmoco[dia]!, { papel: 'brocolos', quantidade: 180 }, { papel: 'salada', quantidade: 160 }, { papel: 'azeite', quantidade: 10 }]),
      this.refeicaoDemo('lanche_tarde', [{ papel: 'pao', quantidade: 50 }, { papel: dia % 2 ? 'noz' : 'amendoa', quantidade: 15 }, { papel: frutas[(dia + 3) % frutas.length]!, quantidade: 130 }]),
      this.refeicaoDemo('jantar', [{ papel: 'sopa', quantidade: 250 }, ...principaisJantar[dia]!, { papel: 'cenoura', quantidade: 160 }, { papel: 'azeite', quantidade: 7 }]),
      this.refeicaoDemo('ceia', [{ papel: 'leite', quantidade: 200 }, { papel: 'pao', quantidade: 25 }])
    ];
    const ajustadas = this.ajustarRefeicoesParaCalorias(refeicoes, c);
    return ajustadas.map((refeicao) => ({
      ...refeicao,
      itens: refeicao.itens.map((item) => this.itemDeAlimento(c[item.papel], item.quantidade))
    }));
  }
  private refeicaoDemo(tipo: string, itens: ItemDemo[]): RefeicaoDemo {
    const definicao = REFEICOES.find(([valor]) => valor === tipo);
    return { tipo, nome: definicao?.[1] || tipo, horaSugerida: definicao?.[2] || '', observacoes: '', itens };
  }
  private ajustarRefeicoesParaCalorias(refeicoes: RefeicaoDemo[], catalogo: CatalogoDemo): RefeicaoDemo[] {
    const calorias = refeicoes.reduce((total, refeicao) => total + refeicao.itens.reduce(
      (soma, item) => soma + this.caloriasPor100(catalogo[item.papel]) * item.quantidade / 100, 0
    ), 0);
    if (calorias >= 1900 && calorias <= 2100) return refeicoes;
    const fator = Math.min(1.25, Math.max(0.75, 2000 / Math.max(calorias, 1)));
    return refeicoes.map((refeicao) => ({
      ...refeicao,
      itens: refeicao.itens.map((item) => ({ ...item, quantidade: Math.max(5, Math.round(item.quantidade * fator / 5) * 5) }))
    }));
  }
  private encontrarAlimento(alimentos: Alimento[], aliases: readonly string[]): Alimento | undefined {
    const candidatos = alimentos.filter((alimento) => alimento.classificacaoDiabetes !== 'vermelho' && this.caloriasPor100(alimento) > 0);
    for (const alias of aliases) {
      const procurado = this.normalizarTexto(alias);
      const exato = candidatos.find((alimento) => this.normalizarTexto(alimento.nome) === procurado);
      if (exato) return exato;
      const parcial = candidatos.find((alimento) => this.normalizarTexto(alimento.nome).includes(procurado));
      if (parcial) return parcial;
    }
    return undefined;
  }
  private alimentosUnicos(alimentos: Alimento[]): Alimento[] {
    return [...new Map(alimentos.map((alimento) => [alimento._id, alimento])).values()];
  }
  private caloriasPor100(alimento: Alimento): number {
    return Number(alimento.energiaKcal ?? alimento.calorias) || 0;
  }
  private normalizarTexto(valor: string): string {
    return String(valor || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
  }
  private somar(valores: any[]): TotaisPlanoRefeicoes { const t = vazio(); valores.forEach((v) => Object.keys(t).forEach((c) => (t as any)[c] += Number(v?.[c]) || 0)); Object.keys(t).forEach((c) => (t as any)[c] = Math.round((t as any)[c] * 100) / 100); return t; }
  private refeicaoLabel(tipo: string): string { return REFEICOES.find(([valor]) => valor === tipo)?.[1] || tipo; }
  private sincronizarNomesRefeicoes(): void {
    this.dias.controls.forEach((_, dia) => this.refeicoes(dia).controls.forEach((refeicao) => {
      refeicao.get('nome')?.setValue(this.refeicaoLabel(refeicao.get('tipo')?.value), { emitEvent: false });
    }));
  }
  private inicializarSemana(diasExistentes: any[] = []): void {
    const diasValidos = new Set(DIAS.map(([diaSemana]) => diaSemana));
    const diasPorSemana = new Map<string, any>();
    diasExistentes.forEach((dia) => {
      const diaSemana = String(dia?.diaSemana || '');
      if (diasValidos.has(diaSemana) && !diasPorSemana.has(diaSemana)) diasPorSemana.set(diaSemana, dia);
    });

    this.dias.clear();
    DIAS.forEach(([diaSemana]) => {
      const diaExistente = diasPorSemana.get(diaSemana);
      this.dias.push(this.criarDia({
        diaSemana,
        refeicoes: diaExistente?.refeicoes?.length ? diaExistente.refeicoes : [this.refeicaoVazia()]
      }));
    });
  }
  private semanaCompletaValida(): boolean {
    const diasAtuais = this.dias.controls.map((dia) => String(dia.get('diaSemana')?.value || ''));
    return diasAtuais.length === DIAS.length
      && new Set(diasAtuais).size === DIAS.length
      && DIAS.every(([diaSemana]) => diasAtuais.includes(diaSemana));
  }
  private hoje(): string { return new Date().toISOString().slice(0, 10); }
  private adicionarDias(data: string, dias: number): string { const d = new Date(`${data}T12:00:00`); d.setDate(d.getDate() + dias); return d.toISOString().slice(0, 10); }
}
