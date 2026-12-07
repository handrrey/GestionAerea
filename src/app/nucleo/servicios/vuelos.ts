import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Vuelo } from '../modelos/vuelos.model';

export interface FiltrosBusqueda {
  origen?: string;
  destino?: string;
  fecha?: string;
  precioMaximo?: number;
}

@Injectable({ providedIn: 'root' })
export class VuelosService {
  private API_URL = '[https://aplicacion-de-vuelos.onrender.com](https://aplicacion-de-vuelos.onrender.com)/appV1/vuelos';

  constructor(private http: HttpClient) {}

  obtenerVuelos(): Observable<Vuelo[]> {
    return this.http.get<Vuelo[]>(`${this.API_URL}`);
  }

  obtenerSillasPorVuelo(idVuelo: number): Observable<any[]> {
    return this.http.get<any[]>(`${this.API_URL}/${idVuelo}/sillas`);
  }

  crearVuelo(vuelo: Vuelo): Observable<Vuelo> {
    return this.http.post<Vuelo>(`${this.API_URL}`, vuelo);
  }

  editarVuelo(id: number, vuelo: Vuelo): Observable<Vuelo> {
    return this.http.patch<Vuelo>(`${this.API_URL}/${id}`, vuelo);
  }

  cancelarVuelo(id: number): Observable<void> {
    return this.http.delete<void>(`${this.API_URL}/${id}`);
  }

  buscarVuelosParametrizados(filtros: FiltrosBusqueda): Observable<Vuelo[]> {
    let params = new HttpParams();

    if (filtros.origen) {
      const origenLimpio = filtros.origen.split('(')[0].trim();
      params = params.set('origen', origenLimpio);
    }

    if (filtros.destino) {
      const destinoLimpio = filtros.destino.split('(')[0].trim();
      params = params.set('destino', destinoLimpio);
    }

    if (filtros.fecha) {
      params = params.set('fecha', filtros.fecha);
    }

    if (filtros.precioMaximo && filtros.precioMaximo > 0) {
      params = params.set('precioMaximo', filtros.precioMaximo.toString());
    }

    return this.http.get<Vuelo[]>(`${this.API_URL}/busquedaParametrizada`, { params });
  }
}