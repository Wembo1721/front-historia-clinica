import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { MenuItem } from 'primeng/api';
import { AppMenuitem } from './app.menuitem';

@Component({
    selector: 'app-menu',
    standalone: true,
    imports: [CommonModule, AppMenuitem, RouterModule],
    template: `<ul class="layout-menu">
        @for (item of model; track item.label) {
            @if (!item.separator) {
                <li app-menuitem [item]="item" [root]="true"></li>
            } @else {
                <li class="menu-separator"></li>
            }
        }
    </ul> `,
})
export class AppMenu {
    model: MenuItem[] = [];

    ngOnInit() {
        this.model = [
            {
                label: 'Psicología',
                items: [
                    { label: 'Inicio', icon: 'bi bi-house fs-3', routerLink: ['/'] },
                    { label: 'Psicólogos', icon: 'bi bi-person', routerLink: ['/psicologos'] },
                    { label: 'Pacientes', icon: 'bi bi-people', routerLink: ['/pacientes'] },
                    { label: 'Citas', icon: 'bi bi-calendar-event', routerLink: ['/citas'] },
                    { label: 'Historia Clínica', icon: 'bi bi-file-earmark-medical', routerLink: ['/historia-clinica'] },
                    { label: 'Plan Psicoterapéutico', icon: 'bi bi-clipboard2-pulse', routerLink: ['/tratamiento'] },
                    { label: 'Citas reservadas', icon: 'bi bi-calendar2-event', routerLink: ['/disponibilidades'] }
                ]
            }
        ];
    }
}
