import { CommonModule } from '@angular/common';
import { Component, computed, inject, OnDestroy, OnInit, signal } from '@angular/core';
import { NavigationEnd, Router, RouterModule } from '@angular/router';
import { filter, Subject, takeUntil } from 'rxjs';
import { ROLES, RoleService } from '@/app/auth/role.service';

interface SidebarMenuItem {
    label: string;
    icon: string;
    routerLink: string;
    roles?: string[];
}

interface MenuSection {
    id: string;
    label: string;
    icon: string;
    items: SidebarMenuItem[];
}

@Component({
    selector: 'app-menu',
    standalone: true,
    imports: [CommonModule, RouterModule],
    templateUrl: './app.menu.html',
    styleUrl: './app.menu.scss'
})
export class AppMenu implements OnInit, OnDestroy {
    private readonly router = inject(Router);

    private readonly roleService = inject(RoleService);

    private readonly destroy$ = new Subject<void>();

    readonly searchTerm = signal('');

    readonly expandedSectionId = signal<string | null>(null);

    readonly homeLink: SidebarMenuItem = {
        label: 'Inicio',
        icon: 'pi pi-home',
        routerLink: '/'
    };

    private readonly sections: MenuSection[] = [
        {
            id: 'administracion',
            label: 'ADMINISTRACIÓN',
            icon: 'pi pi-cog',
            items: [
                { label: 'Psicólogos', icon: 'pi pi-user', routerLink: '/psicologos', roles: [ROLES.ADMIN, ROLES.USUARIO] },
                { label: 'Pacientes', icon: 'pi pi-users', routerLink: '/pacientes', roles: [ROLES.ADMIN, ROLES.PSICOLOGO] }
            ]
        },
        {
            id: 'procesos-clinicos',
            label: 'PROCESOS CLÍNICOS',
            icon: 'pi pi-briefcase',
            items: [
                { label: 'Citas', icon: 'pi pi-calendar', routerLink: '/citas', roles: [ROLES.ADMIN, ROLES.PSICOLOGO, ROLES.USUARIO] },
                { label: 'Citas reservadas', icon: 'pi pi-calendar-clock', routerLink: '/disponibilidades', roles: [ROLES.ADMIN, ROLES.PSICOLOGO] },
                { label: 'Historia Clínica', icon: 'pi pi-file-edit', routerLink: '/historia-clinica', roles: [ROLES.ADMIN, ROLES.PSICOLOGO] },
                { label: 'Plan Psicoterapéutico', icon: 'pi pi-heart', routerLink: '/tratamiento', roles: [ROLES.ADMIN, ROLES.PSICOLOGO] }
            ]
        },
        {
            id: 'reportes',
            label: 'REPORTES',
            icon: 'pi pi-chart-bar',
            items: [
                { label: 'Reporte de historia clínica', icon: 'pi pi-file-pdf', routerLink: '/reportes/historia-clinica', roles: [ROLES.ADMIN, ROLES.PSICOLOGO] },
                {
                    label: 'Reporte de Plan Psicoterapéutico',
                    icon: 'pi pi-chart-line',
                    routerLink: '/reportes/plan-psicoterapeutico',
                    roles: [ROLES.ADMIN, ROLES.PSICOLOGO]
                }
            ]
        }
    ];

    readonly filteredSections = computed(() => {
        const query = this.normalizeText(this.searchTerm().trim());

        return this.sections
            .map((section) => {
                const visibleItems = section.items.filter((item) => this.roleService.hasAnyRole(item.roles));
                const sectionMatches = query.length > 0 && this.normalizeText(section.label).includes(query);
                const items = sectionMatches || !query ? visibleItems : visibleItems.filter((item) => this.normalizeText(item.label).includes(query));

                return { ...section, items };
            })
            .filter((section) => section.items.length > 0);
    });

    ngOnInit(): void {
        this.router.events
            .pipe(
                filter((event) => event instanceof NavigationEnd),
                takeUntil(this.destroy$)
            )
            .subscribe((event) => this.expandSectionForUrl((event as NavigationEnd).urlAfterRedirects));

        this.expandSectionForUrl(this.router.url);
    }

    ngOnDestroy(): void {
        this.destroy$.next();
        this.destroy$.complete();
    }

    onSearchChange(event: Event): void {
        const input = event.target;
        if (input instanceof HTMLInputElement) {
            this.searchTerm.set(input.value);
        }
    }

    isExpanded(sectionId: string): boolean {
        if (this.searchTerm().trim()) {
            return this.filteredSections().some((section) => section.id === sectionId);
        }

        return this.expandedSectionId() === sectionId;
    }

    toggleSection(sectionId: string): void {
        if (this.searchTerm().trim()) {
            return;
        }

        this.expandedSectionId.update((currentId) => (currentId === sectionId ? null : sectionId));
    }

    private expandSectionForUrl(url: string): void {
        const route = url.split(/[?#]/, 1)[0];
        const activeSection = this.sections.find((section) => section.items.some((item) => item.routerLink === route));
        this.expandedSectionId.set(activeSection?.id ?? null);
    }

    private normalizeText(value: string): string {
        return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase();
    }
}
