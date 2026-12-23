import { Routes } from '@angular/router';
import { Notfound } from './app/pages/notfound/notfound';
import { AppLayout } from './app/layout/component/app.layout';
import { authGuard } from './app/auth/auth.guard';
import { Dashboard } from './app/pages/dashboard/dashboard';
import { Psychologists } from './app/pages/psychologists/psychologists';
import { ROLES } from './app/auth/role.service';
import { Patients } from './app/pages/patients/patients';
import { Appointments } from './app/pages/appointments/appointments';
import { HistoriaClinicaFormPage } from './app/pages/historia-clinica/historia-clinica-form';
import { Tratamiento } from './app/pages/tratamiento/plan-psicoterapeutico';
import { Availability } from './app/pages/availability/availability';
import { HistoriaClinicaReportePage } from './app/pages/reportes/historia-clinica-reporte';
import { PlanPsicoterapeuticoReportePage } from './app/pages/reportes/plan-psicoterapeutico-reporte';
import { roleGuard } from './app/auth/role.guard';

export const appRoutes: Routes = [
    { path: 'auth', loadChildren: () => import('./app/pages/auth/auth.routes') },
    { path: 'notfound', component: Notfound },
    {
        path: '',
        component: AppLayout,
        canActivate: [authGuard],
        children: [
            {
                path: '',
                component: Dashboard
                // Accesible para todos los autenticados
            },
            {
                path: 'psicologos',
                component: Psychologists,
                canActivate: [roleGuard],
                data: { roles: [ROLES.ADMIN, ROLES.USUARIO] }
            },
            {
                path: 'pacientes',
                component: Patients,
                canActivate: [roleGuard],
                data: { roles: [ROLES.ADMIN, ROLES.PSICOLOGO] }
            },
            {
                path: 'citas',
                component: Appointments,
                canActivate: [roleGuard],
                data: { roles: [ROLES.ADMIN, ROLES.PSICOLOGO, ROLES.USUARIO] }
            },
            {
                path: 'historia-clinica',
                component: HistoriaClinicaFormPage,
                canActivate: [roleGuard],
                canDeactivate: [(component: HistoriaClinicaFormPage) => component.canDeactivate()],
                data: { roles: [ROLES.ADMIN, ROLES.PSICOLOGO] }
            },
            {
                path: 'tratamiento',
                component: Tratamiento,
                canActivate: [roleGuard],
                data: { roles: [ROLES.ADMIN, ROLES.PSICOLOGO] }
            },
            {
                path: 'reportes/historia-clinica',
                component: HistoriaClinicaReportePage,
                canActivate: [roleGuard],
                data: { roles: [ROLES.ADMIN, ROLES.PSICOLOGO] }
            },
            {
                path: 'reportes/plan-psicoterapeutico',
                component: PlanPsicoterapeuticoReportePage,
                canActivate: [roleGuard],
                data: { roles: [ROLES.ADMIN, ROLES.PSICOLOGO] }
            },
            {
                path: 'disponibilidades',
                component: Availability,
                canActivate: [roleGuard],
                data: { roles: [ROLES.ADMIN, ROLES.PSICOLOGO] }
            },
            { path: '**', redirectTo: '' }
        ]
    },
    { path: '**', redirectTo: '/notfound' }
];
