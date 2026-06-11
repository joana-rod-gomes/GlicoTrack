import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

export const pacienteGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);

  if (auth.getRole() === 'paciente') {
    return true;
  }

  return router.createUrlTree(['/login'], {
    queryParams: { error: 'paciente-required' }
  });
};
