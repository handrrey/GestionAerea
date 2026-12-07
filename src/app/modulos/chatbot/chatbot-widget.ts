import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, ElementRef, ViewChild } from '@angular/core';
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
  @ViewChild('chatHistory') chatHistory?: ElementRef<HTMLDivElement>;

  abierto = false;
  consultando = false;
  consulta = '';
  mensajes: MensajeChat[] = [];
  preguntasRapidas: string[] = [];

  constructor(
    private chatbotService: ChatbotService,
    private changeDetector: ChangeDetectorRef
  ) {
    this.preguntasRapidas = [...this.chatbotService.SUGERENCIAS_INICIALES];
    this.mensajes = [{
      id: 0,
      mensaje: this.chatbotService.MENU_PRINCIPAL_TEXTO,
      emisor: 'BOT',
      fecha: new Date().toISOString()
    }];
  }

  enviarConsulta(texto = this.consulta): void {
    const consulta = texto.trim();
    if (!consulta || this.consultando) return;

    this.mensajes = [...this.mensajes, {
      id: Date.now(),
      mensaje: consulta,
      emisor: 'USUARIO',
      fecha: new Date().toISOString()
    }];
    this.consulta = '';
    this.consultando = true;
    this.scrollAlFinal();

    this.chatbotService.responder(consulta).subscribe({
      next: respuesta => {
        this.mensajes = [...this.mensajes, respuesta];
        if (respuesta.sugerencias && respuesta.sugerencias.length > 0) {
          this.preguntasRapidas = respuesta.sugerencias;
        }
        this.consultando = false;
        this.changeDetector.detectChanges();
        this.scrollAlFinal();
      },
      error: error => {
        console.error('Error al consultar el chatbot:', error);
        this.mensajes = [...this.mensajes, {
          id: Date.now(),
          mensaje: 'No fue posible obtener una respuesta en este momento.',
          emisor: 'BOT',
          fecha: new Date().toISOString()
        }];
        this.consultando = false;
        this.changeDetector.detectChanges();
        this.scrollAlFinal();
      }
    });
  }

  private scrollAlFinal(): void {
    setTimeout(() => {
      const el = this.chatHistory?.nativeElement;
      if (el) {
        el.scrollTop = el.scrollHeight;
      }
    }, 40);
  }
}