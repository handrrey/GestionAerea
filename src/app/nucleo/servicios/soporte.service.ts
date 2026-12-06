import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, delay, map, Observable, of } from 'rxjs';
import { EstadoMensajeSoporte, MensajeSoporte } from '../modelos/soporte.model';

@Injectable({ providedIn: 'root' })
export class SoporteService {
  readonly usarMock = true;
  private readonly API_URL = 'http://localhost:3000/appV1/soporte';
  private readonly mensajesSubject = new BehaviorSubject<MensajeSoporte[]>([
    {
      id: 1,
      asunto: 'Información sobre equipaje',
      contenido: '¿Cuál es el equipaje permitido en mi vuelo?',
      respuesta: 'El equipaje permitido depende de la tarifa de tu reserva. Revisa los detalles de tu itinerario.',
      estado: 'RESPONDIDO',
      fechaCreacion: new Date().toISOString(),
      usuarioNombre: 'Cliente Demo'
    },
    {
      id: 2,
      asunto: 'Cambio de fecha',
      contenido: 'Quisiera conocer las opciones para cambiar la fecha de mi vuelo.',
      respuesta: '',
      estado: 'PENDIENTE',
      fechaCreacion: new Date().toISOString(),
      usuarioNombre: 'Cliente Demo'
    }
  ]);

  constructor(private http: HttpClient) {}

  obtenerMensajes(usuarioNombre?: string): Observable<MensajeSoporte[]> {
    if (!this.usarMock) {
      return this.http.get<MensajeSoporte[]>(`${this.API_URL}/mensajes`);
    }

    return this.mensajesSubject.asObservable().pipe(
      map(mensajes => usuarioNombre
        ? mensajes.filter(mensaje => mensaje.usuarioNombre === usuarioNombre)
        : mensajes),
      delay(500)
    );
  }

  crearMensaje(datos: Pick<MensajeSoporte, 'asunto' | 'contenido' | 'usuarioNombre'>): Observable<MensajeSoporte> {
    if (!this.usarMock) {
      return this.http.post<MensajeSoporte>(`${this.API_URL}/mensajes`, datos);
    }

    const mensaje: MensajeSoporte = {
      ...datos,
      id: Date.now(),
      respuesta: '',
      estado: 'PENDIENTE',
      fechaCreacion: new Date().toISOString()
    };
    this.mensajesSubject.next([...this.mensajesSubject.value, mensaje]);
    return of(mensaje).pipe(delay(500));
  }

  responderMensaje(id: number, respuesta: string): Observable<MensajeSoporte> {
    if (!this.usarMock) {
      return this.http.patch<MensajeSoporte>(`${this.API_URL}/mensajes/${id}/respuesta`, { respuesta });
    }

    let mensajeActualizado: MensajeSoporte | undefined;
    const mensajes = this.mensajesSubject.value.map(mensaje => {
      if (mensaje.id !== id) return mensaje;
      mensajeActualizado = {
        ...mensaje,
        respuesta,
        estado: 'RESPONDIDO' as EstadoMensajeSoporte
      };
      return mensajeActualizado;
    });

    if (!mensajeActualizado) {
      throw new Error(`No se encontró el mensaje de soporte ${id}.`);
    }

    this.mensajesSubject.next(mensajes);
    return of(mensajeActualizado).pipe(delay(500));
  }
}
