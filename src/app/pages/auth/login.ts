import { Component, inject } from '@angular/core';
import { ButtonModule } from 'primeng/button';
import { RippleModule } from 'primeng/ripple';
import { AppFloatingConfigurator } from '../../layout/component/app.floatingconfigurator';
import { AuthService } from '../../auth/auth.service';

@Component({
    selector: 'app-login',
    standalone: true,
    imports: [ButtonModule, RippleModule, AppFloatingConfigurator],
    template: `
        <app-floating-configurator />
        <div class="min-h-screen min-w-screen overflow-hidden bg-surface-100 dark:bg-surface-950 px-4 py-8 sm:px-6 lg:px-8">
            <div class="mx-auto flex min-h-[calc(100vh-4rem)] max-w-6xl items-center justify-center">
                <div class="grid w-full overflow-hidden rounded-3xl bg-surface-0 shadow-2xl dark:bg-surface-900 lg:grid-cols-2">
                    <div class="hidden bg-primary-600 p-12 text-white lg:flex lg:flex-col lg:justify-between dark:bg-primary-800">
                        <div>
                            <div class="mb-6 text-4xl font-bold">Psicoinner</div>
                            <p class="max-w-md text-lg leading-relaxed text-white/85">Gestión integral para el acompañamiento y seguimiento psicológico.</p>
                        </div>
                        <i class="bi bi-heart-fill text-8xl text-white/20"></i>
                    </div>
                    <div class="p-8 sm:p-12 lg:p-16">
                        <div class="text-center mb-8">
                            <img src="/branding/logo-round.png" alt="Psicoinner" class="mb-8 mx-auto h-20 w-20 rounded-full object-cover" />
                            <div class="text-surface-900 dark:text-surface-0 text-3xl font-semibold mb-3">Bienvenido al sistema Psicoinner</div>
                            <span class="text-muted-color font-medium">Ingresa para continuar</span>
                        </div>
                        <div>
                            <p-button label="Iniciar sesión" styleClass="w-full" (onClick)="login()"></p-button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `
})
export class Login {
    private readonly auth = inject(AuthService);

    login(): void {
        void this.auth.login();
    }
}
