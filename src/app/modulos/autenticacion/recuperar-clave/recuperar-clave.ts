import { Component, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { AutenticacionService } from '../../../nucleo/servicios/autenticacion';

@Component({
  selector: 'app-recuperar-clave',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './recuperar-clave.html',
  styleUrls: ['./recuperar-clave.css']
})
export class RecuperarClaveComponent {
  paso: 1 | 2 = 1;
  correo: string = '';
  codigo: string = '';
  nuevaContrasena: string = '';
  confirmarContrasena: string = '';

  cargando: boolean = false;
  mensajeExito: string = '';
  mensajeError: string = '';
  previewCorreoUrl: string = '';

  constructor(
    private autenticacionService: AutenticacionService,
    private router: Router,
    private cdr: ChangeDetectorRef
  ) {}

  alEnviar(): void {
    this.mensajeExito = '';
    this.mensajeError = '';
    this.previewCorreoUrl = '';

    const correoLimpio = this.correo.trim();
    if (!correoLimpio) {
      this.mensajeError = 'Por favor ingresa tu correo electrónico.';
      return;
    }

    this.cargando = true;
    this.autenticacionService.recuperarClave(correoLimpio).subscribe({
      next: (respuesta: any) => {
        this.cargando = false;
        this.paso = 2;
        this.mensajeExito = 'Hemos enviado un código de 6 dígitos a tu correo electrónico.';
        if (respuesta?.previewUrl) {
          this.previewCorreoUrl = respuesta.previewUrl;
        }
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.cargando = false;
        const msg = err?.error?.message;
        if (err.status === 404) {
          this.mensajeError = 'El correo electrónico ingresado no se encuentra registrado.';
        } else {
          this.mensajeError = Array.isArray(msg) ? msg[0] : (msg || 'No se pudo enviar el código de recuperación.');
        }
        this.cdr.detectChanges();
      }
    });
  }

  alRestablecerClave(): void {
    this.mensajeExito = '';
    this.mensajeError = '';

    const codigoLimpio = this.codigo.trim();
    const claveLimpia = this.nuevaContrasena.trim();
    const confirmarLimpia = this.confirmarContrasena.trim();

    if (!codigoLimpio || codigoLimpio.length !== 6) {
      this.mensajeError = 'Ingresa el código de 6 dígitos enviado a tu correo.';
      return;
    }

    const regexPassword = /^(?=.*[a-zA-Z])(?=.*\d).{8,}$/;
    if (!regexPassword.test(claveLimpia)) {
      this.mensajeError = 'La nueva contraseña debe tener mínimo 8 caracteres, 1 letra y 1 número.';
      return;
    }

    if (claveLimpia !== confirmarLimpia) {
      this.mensajeError = 'Las contraseñas no coinciden.';
      return;
    }

    this.cargando = true;
    this.autenticacionService.restablecerClave(this.correo.trim(), codigoLimpio, claveLimpia).subscribe({
      next: () => {
        this.cargando = false;
        alert('¡Contraseña actualizada con éxito! Ahora puedes iniciar sesión.');
        this.router.navigate(['/inicio-sesion']);
      },
      error: (err) => {
        this.cargando = false;
        const msg = err?.error?.message;
        this.mensajeError = Array.isArray(msg) ? msg[0] : (msg || 'Error al restablecer la contraseña.');
        this.cdr.detectChanges();
      }
    });
  }

  volverAPaso1(): void {
    this.paso = 1;
    this.codigo = '';
    this.nuevaContrasena = '';
    this.confirmarContrasena = '';
    this.mensajeError = '';
    this.mensajeExito = '';
    this.previewCorreoUrl = '';
  }
}