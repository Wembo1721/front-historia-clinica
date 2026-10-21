import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';

@Component({
    selector: 'app-auth-callback',
    standalone: true,
    template: `<div class="flex flex-col items-center justify-center min-h-screen gap-3">
        <i class="bi bi-arrow-repeat text-3xl"></i>
        <span>Autenticando...</span>
    </div>`
})
export class AuthCallback {
    private readonly router = inject(Router);

    constructor() {
        void this.router.navigateByUrl('/');
    }
}
