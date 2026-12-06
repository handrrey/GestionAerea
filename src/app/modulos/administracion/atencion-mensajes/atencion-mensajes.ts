import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnDestroy, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { Subscription } from 'rxjs';
import { EstadoMensajeSoporte, MensajeSoporte } from '../../../nucleo/modelos/soporte.model';
import { AutenticacionService } from '../../../nucleo/servicios/autenticacion';
import { SoporteService } from '../../../nucleo/servicios/soporte.service';
import { Usuario } from '../../../nucleo/modelos/usuario.model';

type FiltroMensajes = 'TODOS' | EstadoMensajeSoporte;

@Component({
  selector: 'app-atencion-mensajes',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './atencion-mensajes.html',
  styleUrls: ['./atencion-mensajes.css']
})
export class AtencionMensajesComponent implements OnInit, OnDestroy {
  mensajes: MensajeSoporte[] = [];
  respuestas: Record<number, string> = {};
  filtroEstado: FiltroMensajes = 'TODOS';
  cargando = true;
  mensajeError = '';
  guardandoId: number | null = null;
  usuarioActual: Usuario | null;
  private suscripcion?: Subscription;

  constructor(
    private soporteService: SoporteService,
    private changeDetector: ChangeDetectorRef,
    private router: Router,
    private autenticacionService: AutenticacionService
  ) {
    this.usuarioActual = autenticacionService.obtenerUsuarioActual();
  }

  ngOnInit(): void {
    this.suscripcion = this.soporteService.obtenerMensajes().subscribe({
      next: mensajes => {
        this.mensajes = mensajes;
        for (const mensaje of mensajes) {
          if (this.respuestas[mensaje.id] === undefined) {
            this.respuestas[mensaje.id] = mensaje.respuesta;
          }
        }
        this.cargando = false;
        this.changeDetector.detectChanges();
      },
      error: error => {
        console.error('Error al cargar los mensajes recibidos:', error);
        this.mensajeError = 'No fue posible cargar los mensajes recibidos.';
        this.cargando = false;
        this.changeDetector.detectChanges();
      }
    });
  }

  cerrarSesion(): void {
    this.autenticacionService.cerrarSesion();
    this.router.navigate(['/inicio-sesion']);
  }

  ngOnDestroy(): void {
    this.suscripcion?.unsubscribe();
  }

  get mensajesFiltrados(): MensajeSoporte[] {
    return this.filtroEstado === 'TODOS'
      ? this.mensajes
      : this.mensajes.filter(mensaje => mensaje.estado === this.filtroEstado);
  }

  nombreUsuario(usuario: MensajeSoporte['usuario']): string {
    if (typeof usuario === 'string') return usuario;
    return [usuario.nombres, usuario.apellidos].filter(Boolean).join(' ') || usuario.usuario;
  }

  guardarRespuesta(mensaje: MensajeSoporte): void {
    const respuesta = (this.respuestas[mensaje.id] || mensaje.respuesta).trim();
    if (!respuesta || this.guardandoId !== null) return;

    this.guardandoId = mensaje.id;
    this.mensajeError = '';
    this.soporteService.responderMensaje(mensaje.id, respuesta).subscribe({
      next: () => {
        this.guardandoId = null;
        this.respuestas[mensaje.id] = respuesta;
        this.changeDetector.detectChanges();
      },
      error: error => {
        console.error('Error al guardar la respuesta de soporte:', error);
        this.guardandoId = null;
        this.mensajeError = 'No fue posible guardar la respuesta. Inténtalo nuevamente.';
        this.changeDetector.detectChanges();
      }
    });
  }
}
