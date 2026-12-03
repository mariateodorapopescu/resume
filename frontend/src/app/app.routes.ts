import { Routes } from '@angular/router';
import { adminGuard } from './core/admin.guard';
import { Home } from './pages/home/home';

// Paginile aplicației. Admin-ul e încărcat doar când e nevoie („lazy loading”),
// deci vizitatorii obișnuiți nu descarcă deloc codul lui.
export const routes: Routes = [
  { path: '', component: Home, title: 'Maria-Teodora Popescu · CV' },
  {
    path: 'projects',
    loadComponent: () => import('./pages/projects/projects').then((m) => m.Projects),
    title: 'Projects · Maria-Teodora Popescu',
  },
  {
    path: 'projects/:slug',
    loadComponent: () => import('./pages/project-detail/project-detail').then((m) => m.ProjectDetail),
  },
  {
    path: 'admin/login',
    loadComponent: () => import('./admin/login/login').then((m) => m.Login),
    title: 'Administrare',
  },
  {
    path: 'admin',
    canActivate: [adminGuard],
    loadComponent: () => import('./admin/dashboard/dashboard').then((m) => m.Dashboard),
    title: 'Administrare',
  },
  { path: '**', loadComponent: () => import('./pages/not-found/not-found').then((m) => m.NotFound), title: 'Not found' },
];
