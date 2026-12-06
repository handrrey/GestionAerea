import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, delay, map, Observable, of } from 'rxjs';
import {
  CrearMensajeSoporte,
  EstadoMensajeSoporte,
  MensajeSoporte,
  ResponderMensajeSoporte
} from '../modelos/soporte.model';
import { AutenticacionService } from './autenticacion';

@Injectable({ providedIn: 'root' })
export class SoporteService {
  usarMock = true;
  private readonly API_URL = 'http://localhost:3000/appV1/soporte';
  private readonly mensajesSubject = new BehaviorSubject<MensajeSoporte[]>([
    {
      id: 1,
      asunto: 'Información sobre equipaje',
      contenido: '¿Cuál es el equipaje permitido en mi vuelo?',
      respuesta: 'El equipaje permitido depende de la tarifa de tu reserva. Revisa los detalles de tu itinerario.',
      estado: 'RESPONDIDO',
      fechaCreacion: new Date().toISOString(),
      usuario: 'Cliente Demo',
      administradorId: 1,
      administradorNombre: 'Administrador Demo',
      fechaRespuesta: new Date().toISOString()
    },
    {
      id: 2,
      asunto: 'Cambio de fecha',
      contenido: 'Quisiera conocer las opciones para cambiar la fecha de mi vuelo.',
      respuesta: '',
      estado: 'PENDIENTE',
      fechaCreacion: new Date().toISOString(),
      usuario: 'Cliente Demo'
    }
  ]);

  constructor(
    private http: HttpClient,
    private authService: AutenticacionService
  ) {}

  obtenerMensajes(usuarioNombre?: string): Observable<MensajeSoporte[]> {
    if (!this.usarMock) {
      return this.http.get<MensajeSoporte[]>(this.API_URL);
    }

    return this.mensajesSubject.asObservable().pipe(
      map(mensajes => usuarioNombre
        ? mensajes.filter(mensaje => this.nombreUsuario(mensaje.usuario) === usuarioNombre)
        : mensajes)
    );
  }

  crearMensaje(datos: CrearMensajeSoporte, usuarioMock = 'Cliente'): Observable<MensajeSoporte> {
    if (!this.usarMock) {
      return this.http.post<MensajeSoporte>(this.API_URL, datos);
    }

    const mensaje: MensajeSoporte = {
      ...datos,
      id: Date.now(),
      respuesta: '',
      estado: 'PENDIENTE',
      fechaCreacion: new Date().toISOString(),
      usuario: usuarioMock
    };
    this.mensajesSubject.next([...this.mensajesSubject.value, mensaje]);
    return of(mensaje).pipe(delay(500));
  }

  responderMensaje(id: number, respuesta: string): Observable<MensajeSoporte> {
    if (!this.usarMock) {
      const datos: ResponderMensajeSoporte = { respuesta };
      return this.http.patch<MensajeSoporte>(`${this.API_URL}/${id}/responder`, datos);
    }

    const administrador = this.authService.obtenerUsuarioActual();
    const administradorId = administrador?.id_usuario ?? administrador?.idUsuario;
    const administradorNombre =
      [administrador?.nombres, administrador?.apellidos].filter(Boolean).join(' ').trim() ||
      administrador?.usuario ||
      'Administrador';
    const fechaRespuesta = new Date().toISOString();
    let mensajeActualizado: MensajeSoporte | undefined;
    const mensajes = this.mensajesSubject.value.map(mensaje => {
      if (mensaje.id !== id) return mensaje;
      mensajeActualizado = {
        ...mensaje,
        respuesta,
        estado: 'RESPONDIDO' as EstadoMensajeSoporte,
        ...(administradorId !== undefined ? { administradorId } : {}),
        administradorNombre,
        fechaRespuesta
      };
      return mensajeActualizado;
    });

    if (!mensajeActualizado) {
      throw new Error(`No se encontró el mensaje de soporte ${id}.`);
    }

    this.mensajesSubject.next(mensajes);
    return of(mensajeActualizado).pipe(delay(500));
  }

  private nombreUsuario(usuario: MensajeSoporte['usuario']): string {
    if (typeof usuario === 'string') return usuario;
    return [usuario.nombres, usuario.apellidos].filter(Boolean).join(' ') || usuario.usuario;
  }
}
