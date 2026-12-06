export type EstadoMensajeSoporte = 'PENDIENTE' | 'RESPONDIDO';

export interface MensajeSoporte {
  id: number;
  asunto: string;
  contenido: string;
  respuesta: string;
  estado: EstadoMensajeSoporte;
  fechaCreacion: string;
  usuarioNombre: string;
}

export interface MensajeChat {
  id: number;
  contenido: string;
  emisor: 'USUARIO' | 'BOT';
  fecha: string;
}
