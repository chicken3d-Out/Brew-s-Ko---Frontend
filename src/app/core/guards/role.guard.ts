import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { EmployeeRole } from '../models/employee.model';

export function roleGuard(allowedRoles: EmployeeRole[]): CanActivateFn {
  return () => {
    const auth = inject(AuthService);
    const router = inject(Router);

    const role = auth.currentRole();
    if (role && allowedRoles.includes(role)) {
      return true;
    }
    return router.parseUrl('/login');
  };
}
