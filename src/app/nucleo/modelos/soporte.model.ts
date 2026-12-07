export type EstadoMensajeSoporte = 'PENDIENTE' | 'RESPONDIDO';

export interface RespuestaSoporteItem {
  administradorId?: number | null;
  administradorNombre: string;
  contenido: string;
  fechaRespuesta: string;
}

export interface MensajeSoporte {
  id: number;
  asunto: string;
  contenido: string;
  respuesta: string;
  respuestas?: RespuestaSoporteItem[];
  estado: EstadoMensajeSoporte;
  fechaCreacion: string;
  usuario:
    | string
    | {
        id_usuario?: number;
        usuario: string;
        nombres?: string;
        apellidos?: string;
      };
  administradorId?: number;
  administradorNombre?: string;
  fechaRespuesta?: string;
}

export interface CrearMensajeSoporte {
  asunto: string;
  contenido: string;
}

export interface ResponderMensajeSoporte {
  respuesta: string;
}

export interface MensajeChat {
  id: number;
  mensaje: string;
  emisor: 'usuario' | 'bot' | 'sistema' | string;
  fecha: string;
}