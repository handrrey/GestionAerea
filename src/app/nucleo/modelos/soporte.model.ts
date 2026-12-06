import { Usuario } from './usuario.model';

export type EstadoMensajeSoporte = 'PENDIENTE' | 'RESPONDIDO';

export interface CrearMensajeSoporte {
  asunto: string;
  contenido: string;
}

export interface ResponderMensajeSoporte {
  respuesta: string;
}

export interface MensajeSoporte {
  id: number;
  asunto: string;
  contenido: string;
  respuesta: string;
  estado: EstadoMensajeSoporte;
  fechaCreacion: string;
  usuario: string | Usuario;
  administradorId?: number;
  administradorNombre?: string;
  fechaRespuesta?: string;
}

export interface MensajeChat {
  id: number;
  mensaje: string;
  emisor: 'USUARIO' | 'BOT';
  fecha: string;
}
