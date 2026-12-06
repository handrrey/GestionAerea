import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AutenticacionService } from '../servicios/autenticacion';

export const rolGuard: CanActivateFn = () => {
  const autenticacionService = inject(AutenticacionService);
  const router = inject(Router);
  const rol = String(autenticacionService.obtenerUsuarioActual()?.rol || '')
    .trim()
    .toUpperCase();

  return rol === 'ADMIN' || rol === 'ADMINISTRADOR'
    ? true
    : router.createUrlTree(['/home']);
};
