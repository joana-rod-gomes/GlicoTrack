import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

export const medicoGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);

  if (auth.isMedico()) {
    return true;
  }

  return router.createUrlTree(['/login'], {
    queryParams: { error: 'medico-required' }
  });
};
