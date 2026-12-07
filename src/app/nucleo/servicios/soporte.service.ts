import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import {
  CrearMensajeSoporte,
  MensajeSoporte,
  ResponderMensajeSoporte,
} from '../modelos/soporte.model';

@Injectable({ providedIn: 'root' })
export class SoporteService {
  usarMock = false;
  private readonly API_URL = '[https://aplicacion-de-vuelos.onrender.com](https://aplicacion-de-vuelos.onrender.com)/appV1/soporte';

  constructor(private http: HttpClient) {}

  private getHeaders(): HttpHeaders {
    const token =
      localStorage.getItem('jwt_token') ||
      localStorage.getItem('token') ||
      localStorage.getItem('access_token') ||
      '';
    return new HttpHeaders({
      Authorization: `Bearer ${token}`,
    });
  }

  obtenerMensajes(_usuarioNombre?: string): Observable<MensajeSoporte[]> {
    return this.http.get<MensajeSoporte[]>(this.API_URL, {
      headers: this.getHeaders(),
    });
  }

  crearMensaje(datos: CrearMensajeSoporte, _usuarioMock?: string): Observable<MensajeSoporte> {
    return this.http.post<MensajeSoporte>(this.API_URL, datos, {
      headers: this.getHeaders(),
    });
  }

  responderMensaje(id: number, respuesta: string): Observable<MensajeSoporte> {
    const datos: ResponderMensajeSoporte = { respuesta };
    return this.http.patch<MensajeSoporte>(`${this.API_URL}/${id}/responder`, datos, {
      headers: this.getHeaders(),
    });
  }
}