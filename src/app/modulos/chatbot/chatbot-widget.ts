import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MensajeChat } from '../../nucleo/modelos/soporte.model';
import { ChatbotService } from '../../nucleo/servicios/chatbot.service';

@Component({
  selector: 'app-chatbot-widget',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './chatbot-widget.html',
  styleUrls: ['./chatbot-widget.css']
})
export class ChatbotWidgetComponent {
  abierto = false;
  consultando = false;
  consulta = '';
  mensajes: MensajeChat[] = [{
    id: 0,
    contenido: '¡Hola! Puedo ayudarte con tus vuelos, el check-in y las reservas.',
    emisor: 'BOT',
    fecha: new Date().toISOString()
  }];

  readonly preguntasRapidas = [
    'Vuelos disponibles',
    '¿Cómo hacer check-in?',
    'Políticas de reserva'
  ];

  constructor(private chatbotService: ChatbotService) {}

  enviarConsulta(texto = this.consulta): void {
    const consulta = texto.trim();
    if (!consulta || this.consultando) return;

    this.mensajes = [...this.mensajes, {
      id: Date.now(),
      contenido: consulta,
      emisor: 'USUARIO',
      fecha: new Date().toISOString()
    }];
    this.consulta = '';
    this.consultando = true;

    this.chatbotService.responder(consulta).subscribe({
      next: respuesta => {
        this.mensajes = [...this.mensajes, respuesta];
        this.consultando = false;
      },
      error: error => {
        console.error('Error al consultar el chatbot:', error);
        this.mensajes = [...this.mensajes, {
          id: Date.now(),
          contenido: 'No fue posible obtener una respuesta en este momento.',
          emisor: 'BOT',
          fecha: new Date().toISOString()
        }];
        this.consultando = false;
      }
    });
  }
}
