import { Routes } from '@angular/router';
import { authGuard } from './core/auth.guard';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    redirectTo: 'schools',
  },
  {
    path: 'login',
    loadComponent: () =>
      import('./features/login/login.component').then((m) => m.LoginComponent),
  },
  {
    path: 'dashboard',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/dashboard/dashboard.component').then(
        (m) => m.DashboardComponent,
      ),
  },
  {
    path: 'schools',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/schools/schools.component').then(
        (m) => m.SchoolsComponent,
      ),
  },
  {
    path: 'users',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/users/users.component').then(
        (m) => m.UsersComponent,
      ),
  },
  {
    path: 'roles',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/roles/roles.component').then(
        (m) => m.RolesComponent,
      ),
  },
  {
    path: 'assignments',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/assignments/assignments.component').then(
        (m) => m.AssignmentsComponent,
      ),
  },
  {
    path: 'documents',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/documents/documents.component').then(
        (m) => m.DocumentsComponent,
      ),
  },
  {
    path: 'assistance',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/assistance-sheets/assistance-sheets.component').then(
        (m) => m.AssistanceSheetsComponent,
      ),
  },
  {
    path: 'profile',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/profile/profile.component').then(
        (m) => m.ProfileComponent,
      ),
  },
  {
    path: 'reports',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/answer-reports/answer-reports.component').then(
        (m) => m.AnswerReportsComponent,
      ),
  },
  {
    path: 'activity',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/activity/activity.component').then(
        (m) => m.ActivityComponent,
      ),
  },
  {
    path: 'audit',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/audit/audit.component').then((m) => m.AuditComponent),
  },
  {
    path: '**',
    redirectTo: 'login',
  },
];
