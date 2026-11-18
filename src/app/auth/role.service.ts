import { Injectable, inject } from '@angular/core';
import { AuthService } from './auth.service';

export const ROLES = {
    ADMIN: 'ADMIN_PSICOINNER',
    USUARIO: 'USER_PSICOINNER',
    PSICOLOGO: 'PSICO_PSICOINNER'
} as const;

@Injectable({ providedIn: 'root' })
export class RoleService {
    private readonly authService = inject(AuthService);

    getUserRoles(): string[] {
        return this.authService.roles();
    }

    hasAnyRole(allowedRoles?: string[]): boolean {
        if (!allowedRoles || allowedRoles.length === 0) {
            return true;
        }
        const userRoles = this.getUserRoles();
        return allowedRoles.some(role => userRoles.includes(role));
    }
}
