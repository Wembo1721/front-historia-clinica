import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { RoleService } from './role.service';

export const roleGuard: CanActivateFn = (route) => {
    const roleService = inject(RoleService);
    const router = inject(Router);

    const allowedRoles = route.data?.['roles'] as string[] | undefined;

    if (roleService.hasAnyRole(allowedRoles)) {
        return true;
    }

    // Si intenta entrar por URL sin permiso, lo mandamos al inicio (o a /auth/access)
    return router.createUrlTree(['/']);
};
