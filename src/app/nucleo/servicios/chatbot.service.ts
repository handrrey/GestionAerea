import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { delay, Observable, of } from 'rxjs';
import { MensajeChat } from '../modelos/soporte.model';

@Injectable({ providedIn: 'root' })
export class ChatbotService {
  usarMock = true;
  private readonly API_URL = 'http://localhost:3000/appV1/chatbot';

  constructor(private http: HttpClient) {}

  responder(consulta: string): Observable<MensajeChat> {
    if (!this.usarMock) {
      return this.http.post<MensajeChat>(`${this.API_URL}/mensajes`, { mensaje: consulta });
    }

    const normalizada = consulta.toLocaleLowerCase('es');
    let contenido: string;

    if (normalizada.includes('vuelo')) {
      contenido = 'Puedes consultar los vuelos disponibles en “Buscar Vuelos” y filtrar por origen, destino y fecha.';
    } else if (normalizada.includes('check-in') || normalizada.includes('check in')) {
      contenido = 'Inicia sesión, abre “Mis Vuelos” y selecciona “Hacer Check-in” cuando falten 48 horas o menos para tu vuelo.';
    } else if (normalizada.includes('política') || normalizada.includes('reserva')) {
      contenido = 'Las condiciones de cambio y cancelación dependen de la tarifa. Consulta los detalles de tu reserva o envía una consulta a soporte.';
    } else {
      contenido = 'Puedo ayudarte con vuelos disponibles, check-in y políticas de reserva. También puedes enviar una consulta a soporte.';
    }

    return of<MensajeChat>({
      id: Date.now(),
      mensaje: contenido,
      emisor: 'BOT',
      fecha: new Date().toISOString()
    }).pipe(delay(500));
  }
}
