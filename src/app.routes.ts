import { Routes } from '@angular/router';
import { AppLayout } from './app/layout/component/app.layout';
import { Dashboard } from './app/pages/dashboard/dashboard';
import { Notfound } from './app/pages/notfound/notfound';
import { authGuard } from './app/auth/auth.guard';
import { Psychologists } from './app/pages/psychologists/psychologists';
import { Patients } from './app/pages/patients/patients';
import { HistoriaClinicaFormPage } from './app/pages/historia-clinica/historia-clinica-form';
import { Tratamiento } from './app/pages/tratamiento/plan-psicoterapeutico';
import { Appointments } from './app/pages/appointments/appointments';
import { Availability } from './app/pages/availability/availability';

export const appRoutes: Routes = [
    { path: 'auth', loadChildren: () => import('./app/pages/auth/auth.routes') },
    { path: 'notfound', component: Notfound },
    {
        path: '',
        component: AppLayout,
        canActivate: [authGuard],
        children: [
            { path: '', component: Dashboard },
            { path: 'psicologos', component: Psychologists },
            { path: 'pacientes', component: Patients },
            { path: 'citas', component: Appointments },
            { path: 'historia-clinica', component: HistoriaClinicaFormPage },
            { path: 'tratamiento', component: Tratamiento },
            { path: 'disponibilidades', component: Availability },
            { path: '**', redirectTo: '' }
        ]
    },
    { path: '**', redirectTo: '/notfound' }
];
