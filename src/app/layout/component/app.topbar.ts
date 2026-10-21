import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { RouterModule } from '@angular/router';
import { MenuItem, ConfirmationService } from 'primeng/api'; // Importa ConfirmationService
import { StyleClassModule } from 'primeng/styleclass';
import { TooltipModule } from 'primeng/tooltip'; // Importa TooltipModule
import { ConfirmDialogModule } from 'primeng/confirmdialog'; // Importa ConfirmDialogModule
import { AuthService } from '@/app/auth/auth.service';
import { LayoutService } from '@/app/layout/service/layout.service';
import { AppConfigurator } from './app.configurator';

@Component({
    selector: 'app-topbar',
    standalone: true,
    // Agrega TooltipModule y ConfirmDialogModule aquí
    imports: [RouterModule, CommonModule, StyleClassModule, AppConfigurator, TooltipModule, ConfirmDialogModule], 
    providers: [ConfirmationService], // Provee el servicio de confirmación aquí
    template: ` <div class="layout-topbar">
        <div class="layout-topbar-logo-container">
            <button class="layout-menu-button layout-topbar-action" (click)="layoutService.onMenuToggle()">
                <i class="bi bi-list"></i>
            </button>
            <a class="layout-topbar-logo" routerLink="/">
                <img src="/branding/logo-round.png" alt="Psicoinner icono" class="layout-topbar-logo-icon" />
                <span class="layout-topbar-logo-name">Psicoinner</span>
            </a>
        </div>

        <div class="layout-topbar-actions">
            <div class="layout-config-menu">
                <button type="button" class="layout-topbar-action" (click)="toggleDarkMode()">
                    <i [ngClass]="isDarkTheme() ? 'bi bi-moon' : 'bi bi-sun'"></i>
                </button>
                <div class="relative">
                    <button
                        class="layout-topbar-action layout-topbar-action-highlight"
                        pStyleClass="@next"
                        enterFromClass="hidden"
                        enterActiveClass="animate-scalein"
                        leaveToClass="hidden"
                        leaveActiveClass="animate-fadeout"
                        [hideOnOutsideClick]="true"
                    >
                        <i class="bi bi-palette"></i>
                    </button>
                    <app-configurator />
                </div>
            </div>

            <button class="layout-topbar-menu-button layout-topbar-action" pStyleClass="@next" enterFromClass="hidden" enterActiveClass="animate-scalein" leaveToClass="hidden" leaveActiveClass="animate-fadeout" [hideOnOutsideClick]="true">
                <i class="bi bi-three-dots-vertical"></i>
            </button>

            <div class="layout-topbar-menu hidden lg:block">
                <div class="layout-topbar-menu-content">
                    <button type="button" class="layout-topbar-action">
                        <i class="bi bi-calendar-event"></i>
                        <span>Calendario</span>
                    </button>
                    <button type="button" class="layout-topbar-action">
                        <i class="bi bi-inbox"></i>
                        <span>Mensajes</span>
                    </button>
                    <button 
                        type="button" 
                        class="layout-topbar-action" 
                        pTooltip="Cerrar sesión" 
                        tooltipPosition="bottom" 
                        (click)="confirmarLogout()"> 
                        <i class="bi bi-box-arrow-right"></i> 
                        <span>Cerrar sesión</span> 
                    </button>
                </div>
            </div>
        </div>
    </div>
    <!-- Ventana de confirmación -->
    <p-confirmDialog></p-confirmDialog>`
})
export class AppTopbar {
    items!: MenuItem[];

    layoutService = inject(LayoutService);
    private readonly auth = inject(AuthService);
    // Inyecta el ConfirmationService
    private readonly confirmationService = inject(ConfirmationService); 

    isDarkTheme = this.layoutService.isDarkTheme;

    confirmarLogout(): void {
        this.confirmationService.confirm({
            message: '¿Estás seguro de que deseas cerrar la sesión actual?',
            header: 'Confirmación de Salida',
            icon: 'bi bi-exclamation-triangle',
            acceptLabel: 'Sí, salir',
            rejectLabel: 'Cancelar',
            acceptButtonStyleClass: 'p-button-danger',
            rejectButtonStyleClass: 'p-button-text',
            accept: () => {
                this.logout();
            }
        });
    }

    logout(): void {
        void this.auth.logout();
    }

    toggleDarkMode() {
        this.layoutService.layoutConfig.update((state) => ({
            ...state,
            darkTheme: !state.darkTheme
        }));
    }
}
