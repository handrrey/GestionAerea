import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot, UrlTree } from '@angular/router';
import { AutenticacionService } from '../servicios/autenticacion';
import { rolGuard } from './rol-guard';

describe('rolGuard', () => {
  let rolUsuario: string | null;
  const destino = {} as UrlTree;

  beforeEach(() => {
    rolUsuario = null;
    TestBed.configureTestingModule({
      providers: [
        {
          provide: AutenticacionService,
          useValue: { obtenerUsuarioActual: () => rolUsuario ? { rol: rolUsuario } : null }
        },
        {
          provide: Router,
          useValue: { createUrlTree: () => destino }
        }
      ]
    });
  });

  function ejecutarGuard() {
    return TestBed.runInInjectionContext(() =>
      rolGuard({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot)
    );
  }

  it('allows administrators to access the messages module', () => {
    rolUsuario = 'ADMIN';
    expect(ejecutarGuard()).toBe(true);
  });

  it('denies ROOT access to the messages module', () => {
    rolUsuario = 'ROOT';
    expect(ejecutarGuard()).toBe(destino);
  });

  it('denies access when there is no authenticated user', () => {
    expect(ejecutarGuard()).toBe(destino);
  });
});
