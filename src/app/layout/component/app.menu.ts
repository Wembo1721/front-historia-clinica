import { Component, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { MenuItem } from 'primeng/api';
import { AppMenuitem } from './app.menuitem';
import { ROLES, RoleService } from '@/app/auth/role.service';
interface RoleMenuItem extends MenuItem {
    roles?: string[];
    items?: RoleMenuItem[];
}

@Component({
    selector: 'app-menu',
    standalone: true,
    imports: [CommonModule, AppMenuitem, RouterModule],
    template: `<ul class="layout-menu">
        @for (item of model(); track item.label) {
            @if (!item.separator) {
                <li app-menuitem [item]="item" [root]="true"></li>
            } @else {
                <li class="menu-separator"></li>
            }
        }
    </ul>`
})
export class AppMenu {
    private readonly roleService = inject(RoleService);

    private readonly rawMenu: RoleMenuItem[] = [
        {
            label: 'Psicología',
            items: [
                {
                    label: 'Inicio',
                    icon: 'bi bi-house fs-3',
                    routerLink: ['/']
                    // Sin 'roles' = visible para todos los usuarios autenticados
                },
                {
                    label: 'Psicólogos',
                    icon: 'bi bi-person',
                    routerLink: ['/psicologos'],
                    roles: [ROLES.ADMIN, ROLES.USUARIO]
                },
                {
                    label: 'Pacientes',
                    icon: 'bi bi-people',
                    routerLink: ['/pacientes'],
                    roles: [ROLES.ADMIN, ROLES.PSICOLOGO]
                },
                {
                    label: 'Citas',
                    icon: 'bi bi-calendar-event',
                    routerLink: ['/citas'],
                    roles: [ROLES.ADMIN, ROLES.PSICOLOGO, ROLES.USUARIO]
                },
                {
                    label: 'Historia Clínica',
                    icon: 'bi bi-file-earmark-medical',
                    routerLink: ['/historia-clinica'],
                    roles: [ROLES.ADMIN, ROLES.PSICOLOGO]
                },
                {
                    label: 'Plan Psicoterapéutico',
                    icon: 'bi bi-clipboard2-pulse',
                    routerLink: ['/tratamiento'],
                    roles: [ROLES.ADMIN, ROLES.PSICOLOGO]
                },
                {
                    label: 'Reporte de historia clínica',
                    icon: 'bi bi-file-earmark-text',
                    routerLink: ['/reportes/historia-clinica'],
                    roles: [ROLES.ADMIN, ROLES.PSICOLOGO]
                },
                {
                    label: 'Reporte de Plan Psicoterapéutico',
                    icon: 'bi bi-clipboard2-pulse',
                    routerLink: ['/reportes/plan-psicoterapeutico'],
                    roles: [ROLES.ADMIN, ROLES.PSICOLOGO]
                },
                {
                    label: 'Citas reservadas',
                    icon: 'bi bi-calendar2-event',
                    routerLink: ['/disponibilidades'],
                    roles: [ROLES.ADMIN, ROLES.PSICOLOGO]
                }
            ]
        }
    ];

    // Se recalcula automáticamente cuando cambia el signal de roles en AuthService
    readonly model = computed<RoleMenuItem[]>(() => {
        return this.rawMenu
            .map((section) => ({
                ...section,
                items: section.items?.filter((item) => this.roleService.hasAnyRole(item.roles))
            }))
            .filter((section) => (section.items?.length ?? 0) > 0);
    });
}
