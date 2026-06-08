import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { adminGuard } from './core/guards/admin.guard';
import { LoginComponent } from './pages/login/login.component';
import { AdminLayoutComponent } from './pages/admin/admin-layout.component';
import { DashboardComponent } from './pages/admin/dashboard/dashboard.component';
import { UsersComponent } from './pages/admin/users/users.component';
import { PermissionsComponent } from './pages/admin/permissions/permissions.component';
import { AlertsComponent } from './pages/admin/alerts/alerts.component';
import { XmlExportComponent } from './pages/admin/xml-export/xml-export.component';
import { LogsComponent } from './pages/admin/logs/logs.component';
import { medicoGuard } from './core/guards/medico.guard';
import { MedicoLayoutComponent } from './pages/medico/medico-layout.component';
import { PacientesMedicoComponent } from './pages/medico/pacientes/pacientes-medico.component';
import { MedicoPacienteDetalhesComponent } from './pages/medico/paciente-detalhes/medico-paciente-detalhes.component';
import { MedicoPlanoRefeicoesComponent } from './pages/medico/plano-refeicoes/medico-plano-refeicoes.component';
import { MedicoAlertasComponent } from './pages/medico/alertas/medico-alertas.component';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'login' },
  { path: 'login', component: LoginComponent },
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
      { path: 'alerts', component: AlertsComponent },
      { path: 'xml-export', component: XmlExportComponent },
      { path: 'logs', component: LogsComponent }
    ]
  },
  {
    path: 'medico',
    component: MedicoLayoutComponent,
    canActivate: [authGuard, medicoGuard],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'pacientes' },
      { path: 'pacientes', component: PacientesMedicoComponent },
      { path: 'alertas', component: MedicoAlertasComponent },
      { path: 'pacientes/:id/plano-refeicoes', component: MedicoPlanoRefeicoesComponent },
      { path: 'pacientes/:id', component: MedicoPacienteDetalhesComponent }
    ]
  },
  { path: '**', redirectTo: 'login' }
];
