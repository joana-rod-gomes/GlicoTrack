import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { adminGuard } from './core/guards/admin.guard';
import { LoginComponent } from './pages/login/login.component';
import { AdminLayoutComponent } from './pages/admin/admin-layout.component';
import { DashboardComponent } from './pages/admin/dashboard/dashboard.component';
import { UsersComponent } from './pages/admin/users/users.component';
import { PermissionsComponent } from './pages/admin/permissions/permissions.component';
import { XmlExportComponent } from './pages/admin/xml-export/xml-export.component';
import { SecurityComponent } from './pages/admin/security/security.component';
import { medicoGuard } from './core/guards/medico.guard';
import { pacienteGuard } from './core/guards/paciente.guard';
import { MedicoLayoutComponent } from './pages/medico/medico-layout.component';
import { PacientesMedicoComponent } from './pages/medico/pacientes/pacientes-medico.component';
import { MedicoPacienteDetalhesComponent } from './pages/medico/paciente-detalhes/medico-paciente-detalhes.component';
import { MedicoPlanoRefeicoesComponent } from './pages/medico/plano-refeicoes/medico-plano-refeicoes.component';
import { MedicoAlertasComponent } from './pages/medico/alertas/medico-alertas.component';
import { MedicoPlanosRefeicoesComponent } from './pages/medico/planos-refeicoes/medico-planos-refeicoes.component';
import { PlanoRefeicoesDetalheComponent } from './pages/medico/plano-refeicoes-detalhe/plano-refeicoes-detalhe.component';
import { PlanoRefeicoesFormComponent } from './pages/medico/plano-refeicoes-form/plano-refeicoes-form.component';
import { MedicoExportacaoXmlComponent } from './pages/medico/exportacao-xml/medico-exportacao-xml.component';
import { MedicoPerfilComponent } from './pages/medico/perfil/medico-perfil.component';
import { MedicoAlterarPasswordComponent } from './pages/medico/alterar-password/medico-alterar-password.component';
import { HistoricoAlimentarComponent } from './pages/medico/historico-alimentar/historico-alimentar.component';
import { HistoricoAlimentarClinicoComponent } from './pages/medico/historico-alimentar-clinico/historico-alimentar-clinico.component';
import { MedicoInsulinaComponent } from './pages/medico/insulina/medico-insulina.component';
import { MedicoAtividadeFisicaComponent } from './pages/medico/atividade-fisica/medico-atividade-fisica.component';
import { ResetPasswordComponent } from './pages/reset-password/reset-password.component';
import { ForgotPasswordComponent } from './pages/forgot-password/forgot-password.component';
import { PlanosRefeicoes } from './pages/paciente/planos-refeicoes/planos-refeicoes';
import { PacientePlanoRefeicoesDetalhe } from './pages/paciente/plano-refeicoes-detalhe/plano-refeicoes-detalhe';

//Pacientes
import { Alertas } from './pages/paciente/alertas/alertas';
import { Atividades } from './pages/paciente/atividades/atividades';
import { CriarRefeicao } from './pages/paciente/criar-refeicao/criar-refeicao';
import { Dashboard } from './pages/paciente/dashboard/dashboard';
import { EditarAtividade } from './pages/paciente/editar-atividade/editar-atividade';
import { EditarInsulina } from './pages/paciente/editar-insulina/editar-insulina';
import { EditarRefeicao } from './pages/paciente/editar-refeicao/editar-refeicao';
import { Insulina } from './pages/paciente/insulina/insulina';
import { Perfil } from './pages/paciente/perfil/perfil';
import { Refeicoes } from './pages/paciente/refeicoes/refeicoes';
import { RegistarAtividade } from './pages/paciente/registar-atividade/registar-atividade';
import { RegistarInsulina } from './pages/paciente/registar-insulina/registar-insulina';
import { PacienteLayoutComponent } from './pages/paciente/paciente-layout.component';





export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'login' },
  { path: 'login', component: LoginComponent },
  { path: 'forgot-password', component: ForgotPasswordComponent },
  { path: 'reset-password/:token', component: ResetPasswordComponent },
  { path: 'reset-password', component: ResetPasswordComponent },
  {
    path: 'admin',
    component: AdminLayoutComponent,
    canActivate: [authGuard, adminGuard],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      { path: 'dashboard', component: DashboardComponent },
      { path: 'users', component: UsersComponent },
      { path: 'permissoes', component: PermissionsComponent },
      { path: 'permissions', component: PermissionsComponent },
      { path: 'xml-export', component: XmlExportComponent },
      { path: 'logs', component: SecurityComponent }
    ]
  },


  {
    path: 'medico',
    component: MedicoLayoutComponent,
    canActivate: [authGuard, medicoGuard],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'pacientes' },
      { path: 'pacientes', component: PacientesMedicoComponent },
      { path: 'alertas', redirectTo: 'pacientes', pathMatch: 'full' },
      { path: 'planos-refeicoes/novo', redirectTo: 'pacientes', pathMatch: 'full' },
      { path: 'planos-refeicoes/:planoId/editar', component: PlanoRefeicoesFormComponent },
      { path: 'planos-refeicoes/:planoId', component: PlanoRefeicoesDetalheComponent },
      { path: 'planos-refeicoes', redirectTo: 'pacientes', pathMatch: 'full' },
      { path: 'exportacao-xml/resultado', redirectTo: 'pacientes', pathMatch: 'full' },
      { path: 'exportacao-xml', redirectTo: 'pacientes', pathMatch: 'full' },
      { path: 'perfil/alterar-password', component: MedicoAlterarPasswordComponent },
      { path: 'perfil/editar', redirectTo: 'perfil', pathMatch: 'full' },
      { path: 'perfil', component: MedicoPerfilComponent },
      { path: 'pacientes/:id/exportar', component: MedicoExportacaoXmlComponent },
      { path: 'pacientes/:id/exportar-xml', component: MedicoExportacaoXmlComponent },
      { path: 'pacientes/:id/perfil', component: MedicoPerfilComponent },
      { path: 'pacientes/:id/perfil/alterar-password', component: MedicoAlterarPasswordComponent },
      { path: 'pacientes/:id/alertas', component: MedicoAlertasComponent },
      { path: 'pacientes/:id/planos/novo', component: PlanoRefeicoesFormComponent },
      { path: 'pacientes/:id/planos/:planoId/editar', component: PlanoRefeicoesFormComponent },
      { path: 'pacientes/:id/planos/:planoId', component: PlanoRefeicoesDetalheComponent },
      { path: 'pacientes/:id/planos', component: MedicoPlanosRefeicoesComponent },
      { path: 'pacientes/:id/plano-refeicoes', component: MedicoPlanoRefeicoesComponent },
      { path: 'pacientes/:id/recomendacoes', component: MedicoPlanoRefeicoesComponent },
      { path: 'pacientes/:id/historico-alimentar', component: HistoricoAlimentarComponent },
      { path: 'pacientes/:id/historico-alimentar-clinico', component: HistoricoAlimentarClinicoComponent },
      { path: 'pacientes/:id/insulina', component: MedicoInsulinaComponent },
      { path: 'pacientes/:id/atividade-fisica', component: MedicoAtividadeFisicaComponent },
      { path: 'pacientes/:id', component: MedicoPacienteDetalhesComponent }
    ]
  },

  {
    path: 'paciente',
    component: PacienteLayoutComponent,
    canActivate: [authGuard, pacienteGuard],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },

      { path: 'dashboard', component: Dashboard },

      { path: 'refeicoes', component: Refeicoes },
      { path: 'criar-refeicao', component: CriarRefeicao },
      { path: 'editar-refeicao/:id', component: EditarRefeicao },

      { path: 'insulina', component: Insulina },
      { path: 'registar-insulina', component: RegistarInsulina },
      { path: 'editar-insulina/:id', component: EditarInsulina },

      { path: 'atividades', component: Atividades },
      { path: 'registar-atividade', component: RegistarAtividade },
      { path: 'editar-atividade', component: EditarAtividade },
      { path: 'planos-refeicoes', component: PlanosRefeicoes },
      { path: 'planos-refeicoes/:id', component: PacientePlanoRefeicoesDetalhe },

     

      { path: 'alertas', component: Alertas },

      { path: 'perfil', component: Perfil }

    ]
  },






  { path: '**', redirectTo: 'login' }
];
