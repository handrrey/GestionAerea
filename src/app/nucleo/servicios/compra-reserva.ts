import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { CompraReserva } from '../modelos/compra-reserva.model';

@Injectable({
  providedIn: 'root'
})
export class CompraReservaService {

  private apiUrl = '[https://aplicacion-de-vuelos.onrender.com](https://aplicacion-de-vuelos.onrender.com)/appV1/compra-reserva';

  constructor(private http: HttpClient) {}

  // Crear Reserva (24 horas)
  crearReserva(payload: CompraReserva): Observable<CompraReserva> {
    return this.http.post<CompraReserva>(this.apiUrl, payload);
  }

  // Futura implementación de Compra Directa con Billetera / Tarjeta
  procesarCompraDirecta(payload: CompraReserva): Observable<CompraReserva> {
    return this.http.post<CompraReserva>(`${this.apiUrl}/compra`, payload);
  }

  // Obtener historial de compras y reservas por usuario
  obtenerHistorialPorUsuario(idUsuario: number): Observable<CompraReserva[]> {
    return this.http.get<CompraReserva[]>(`${this.apiUrl}/usuario/${idUsuario}`);
  }

  // Obtener historial de reservas de un usuario por su ID
  obtenerReservasPorUsuario(idUsuario: number): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/${idUsuario}`);
  }

  // Cancelar reserva (usando PATCH o DELETE según tu backend)
  cancelarReserva(idReserva: number): Observable<any> {
    return this.http.delete<any>(`${this.apiUrl}/${idReserva}`, {});
  }

  realizarCheckIn(idPasajero: number, payload: { idReserva: number; telefono?: string; email?: string; checkinRealizado: boolean }): Observable<any> {
  return this.http.patch(`${this.apiUrl}/check-in/${idPasajero}`, payload);
}
}