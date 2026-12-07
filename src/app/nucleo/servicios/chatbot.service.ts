import { Injectable } from '@angular/core';
import { delay, Observable, of } from 'rxjs';
import { MensajeChat } from '../modelos/soporte.model';

export type CategoriaChat =
  | 'MENU_PRINCIPAL'
  | 'FAQ'
  | 'VUELOS'
  | 'BILLETERA'
  | 'RESERVAS'
  | 'PASAJEROS'
  | 'CHECKIN_SILLAS';

export interface RespuestaBotExtendida extends MensajeChat {
  sugerencias?: string[];
}

@Injectable({ providedIn: 'root' })
export class ChatbotService {
  private categoriaActual: CategoriaChat = 'MENU_PRINCIPAL';

  readonly MENU_PRINCIPAL_TEXTO =
    `¡Hola! 👋 Bienvenido al asistente de Gestión Aérea.\n` +
    `Escribe un número (1 al 6) o una palabra clave sobre tu consulta:\n\n` +
    `1. Preguntas frecuentes\n` +
    `2. Vuelos disponibles y tarifas\n` +
    `3. Billetera virtual y pagos\n` +
    `4. Reservas y carrito de compras\n` +
    `5. Pasajeros y documentación\n` +
    `6. Check-in y selección de sillas`;

  readonly SUGERENCIAS_INICIALES = [
    '1. Preguntas frecuentes',
    '2. Vuelos disponibles',
    '3. Billetera virtual',
    '4. Reservas',
    '5. Pasajeros',
    '6. Check-in y sillas'
  ];

  private readonly MENSAJE_NO_ENTENDIDO =
    'No estoy familiarizado con tu pregunta. Te invito a hablar con uno de nuestros administradores en soporte!!';

  responder(consulta: string): Observable<RespuestaBotExtendida> {
    const limpio = this.normalizar(consulta);

    // Extraer prefijo numérico si viene de un botón rápido (ej. "0. Volver...", "1.3 Horarios...", "2. Vuelos...")
    const matchPrefijoSub = limpio.match(/^([1-6])[.\-]([1-4])(?:\b|\s|$)/);
    const matchPrefijoPrincipal = limpio.match(/^([0-6])(?:\.|\b|\s|$)/);
    const codigoPrincipal = matchPrefijoPrincipal ? matchPrefijoPrincipal[1] : null;

    // 1. Volver al menú principal (0, "0. Volver...", "menu", saludos)
    if (
      codigoPrincipal === '0' ||
      limpio.includes('menu principal') ||
      limpio === 'menu' ||
      limpio === 'inicio' ||
      limpio === 'volver' ||
      /^(hola|buenos dias|buenas tardes|buenas noches|buenas|saludos|ayuda|opciones)$/.test(limpio)
    ) {
      this.categoriaActual = 'MENU_PRINCIPAL';
      return this.crearRespuesta(this.MENU_PRINCIPAL_TEXTO, [...this.SUGERENCIAS_INICIALES]);
    }

    // 2. Despedidas o agradecimientos
    if (/^(gracias|muchas gracias|adios|chao|hasta luego|ok|listo|perfecto)$/.test(limpio)) {
      this.categoriaActual = 'MENU_PRINCIPAL';
      return this.crearRespuesta(
        '¡Con gusto! ✈️ Si necesitas consultar algo más, escribe "0" o "menu" para ver todas las opciones disponibles.',
        ['0. Volver al menú principal']
      );
    }

    // 3. Acceso directo por código compuesto (ej. "1.3", "1.3 Horarios aeropuerto", "2.1 Buscar vuelos")
    if (matchPrefijoSub) {
      const cat = this.mapNumeroACategoria(matchPrefijoSub[1]);
      if (cat) {
        this.categoriaActual = cat;
        const resultadoSub = this.resolverSubopcion(cat, matchPrefijoSub[2]);
        if (resultadoSub) {
          return this.crearRespuesta(resultadoSub.texto, resultadoSub.sugerencias);
        }
      }
    }

    // 4. Navegación por submenú cuando el usuario ya está dentro de una categoría (1..6) y escribe 1, 2, 3 o 4
    if (this.categoriaActual !== 'MENU_PRINCIPAL' && /^[1-4]$/.test(limpio)) {
      const resultadoSub = this.resolverSubopcion(this.categoriaActual, limpio);
      if (resultadoSub) {
        return this.crearRespuesta(resultadoSub.texto, resultadoSub.sugerencias);
      }
    }

    // 5. Categoría 1: Preguntas Frecuentes
    if (
      codigoPrincipal === '1' ||
      this.contieneAlguna(limpio, ['pregunta frecuente', 'preguntas frecuentes', 'faq', 'equipaje', 'maleta', 'mascota', 'aeropuerto', 'soporte humano'])
    ) {
      this.categoriaActual = 'FAQ';
      if (this.contieneAlguna(limpio, ['equipaje', 'maleta'])) {
        return this.crearRespuesta(
          '🧳 Equipaje permitido:\n' +
          '• Clase Económica: 1 artículo personal + 1 maleta de mano (10 kg) + 1 maleta de bodega (23 kg).\n' +
          '• Primera Clase: 1 artículo personal + 2 maletas de mano + 2 maletas de bodega (32 kg c/u).\n\n' +
          'Escribe otro número de esta sección (1-4) o "0" para volver al menú.',
          ['1.2 Mascotas en cabina', '1.3 Horarios aeropuerto', '0. Volver al menú principal']
        );
      }
      if (this.contieneAlguna(limpio, ['mascota', 'perro', 'gato'])) {
        return this.crearRespuesta(
          '🐾 Viaje con mascotas:\n' +
          'Se permiten perros y gatos pequeños en cabina dentro de guacal flexible (máx. 8 kg en total) presentando carné de vacunación vigente.\n\n' +
          'Escribe otro número de esta sección (1-4) o "0" para volver al menú.',
          ['1.1 Equipaje permitido', '1.3 Horarios aeropuerto', '0. Volver al menú principal']
        );
      }
      return this.crearRespuesta(
        '📌 1. Preguntas Frecuentes — Elige una opción (1 al 4):\n\n' +
        '1. Equipaje permitido en cabina y bodega\n' +
        '2. Viaje con mascotas\n' +
        '3. Anticipación recomendada en aeropuerto\n' +
        '4. Hablar con un administrador en Soporte\n\n' +
        'Escribe el número (1-4) o "0" para volver al menú.',
        ['1.1 Equipaje', '1.2 Mascotas', '1.3 Horarios aeropuerto', '1.4 Soporte humano', '0. Volver al menú principal']
      );
    }

    // 6. Categoría 2: Vuelos Disponibles y Tarifas
    if (
      codigoPrincipal === '2' ||
      this.contieneAlguna(limpio, ['vuelo', 'destino', 'ruta', 'nacional', 'internacional', 'tarifa', 'precio', 'primera clase', 'economica'])
    ) {
      this.categoriaActual = 'VUELOS';
      if (this.contieneAlguna(limpio, ['nacional', 'internacional', 'capacidad'])) {
        return this.crearRespuesta(
          '✈️ Tipos de vuelos y capacidad:\n' +
          '• Vuelos Nacionales (Colombia): 150 sillas (25 Primera Clase y 125 Clase Económica).\n' +
          '• Vuelos Internacionales: 250 sillas (50 Primera Clase y 200 Clase Económica).\n\n' +
          'Escribe otro número de esta sección (1-3) o "0" para volver al menú.',
          ['2.1 Buscar vuelos', '2.3 Clases y tarifas', '0. Volver al menú principal']
        );
      }
      if (this.contieneAlguna(limpio, ['tarifa', 'precio', 'primera clase', 'economica'])) {
        return this.crearRespuesta(
          '💺 Clases y tarifas:\n' +
          '• Clase Económica: tarifa base publicada en el buscador.\n' +
          '• Primera Clase: incremento del +40% sobre la tarifa base, incluye asientos en filas delanteras y mayor franquicia de equipaje.\n\n' +
          'Escribe otro número de esta sección (1-3) o "0" para volver al menú.',
          ['2.1 Buscar vuelos', '2.2 Nacional vs Internacional', '0. Volver al menú principal']
        );
      }
      return this.crearRespuesta(
        '✈️ 2. Vuelos Disponibles y Tarifas — Elige una opción (1 al 3):\n\n' +
        '1. ¿Cómo buscar y filtrar vuelos?\n' +
        '2. Vuelos Nacionales vs. Internacionales\n' +
        '3. Diferencia entre Clase Económica y Primera Clase\n\n' +
        'Escribe el número (1-3) o "0" para volver al menú.',
        ['2.1 Buscar vuelos', '2.2 Nacional vs Internacional', '2.3 Clases y tarifas', '0. Volver al menú principal']
      );
    }

    // 7. Categoría 3: Billetera Virtual y Pagos
    if (
      codigoPrincipal === '3' ||
      this.contieneAlguna(limpio, ['billetera', 'saldo', 'recarga', 'recargar', 'tarjeta', 'pago', 'pagar', 'reembolso'])
    ) {
      this.categoriaActual = 'BILLETERA';
      if (this.contieneAlguna(limpio, ['recarga', 'recargar', 'saldo'])) {
        return this.crearRespuesta(
          '💳 Recargar Billetera Virtual:\n' +
          'Ingresa a la sección "Billetera Virtual" desde tu panel de cliente, selecciona el monto a recargar en COP y confirma la operación para tener saldo disponible al instante.\n\n' +
          'Escribe otro número de esta sección (1-4) o "0" para volver al menú.',
          ['3.2 Métodos de pago', '3.3 Pagar reserva', '0. Volver al menú principal']
        );
      }
      if (this.contieneAlguna(limpio, ['reembolso', 'devolucion'])) {
        return this.crearRespuesta(
          '💰 Reembolsos:\n' +
          'Al cancelar un tiquete pagado dentro de los plazos permitidos, el valor se reintegra automáticamente al saldo de tu Billetera Virtual.\n\n' +
          'Escribe otro número de esta sección (1-4) o "0" para volver al menú.',
          ['3.1 Recargar billetera', '3.2 Métodos de pago', '0. Volver al menú principal']
        );
      }
      return this.crearRespuesta(
        '💳 3. Billetera Virtual y Pagos — Elige una opción (1 al 4):\n\n' +
        '1. ¿Cómo recargar mi Billetera Virtual?\n' +
        '2. Métodos de pago aceptados\n' +
        '3. ¿Cómo pagar una reserva pendiente?\n' +
        '4. Política de reembolsos a la billetera\n\n' +
        'Escribe el número (1-4) o "0" para volver al menú.',
        ['3.1 Recargar billetera', '3.2 Métodos de pago', '3.3 Pagar reserva', '3.4 Reembolsos', '0. Volver al menú principal']
      );
    }

    // 8. Categoría 4: Reservas y Carrito
    if (
      codigoPrincipal === '4' ||
      this.contieneAlguna(limpio, ['reserva', 'reservar', 'carrito', '24 horas', '24h', 'expira', 'cancelar', 'politica'])
    ) {
      this.categoriaActual = 'RESERVAS';
      if (this.contieneAlguna(limpio, ['24', 'expira', 'plazo', 'tiempo'])) {
        return this.crearRespuesta(
          '⏳ Validez de 24 horas:\n' +
          'Toda reserva sin pago inmediato separa tus asientos durante 24 horas exactas. Si no se realiza el pago antes de la fecha límite, expira y los asientos se liberan automáticamente.\n\n' +
          'Escribe otro número de esta sección (1-4) o "0" para volver al menú.',
          ['4.2 Carrito vs Reserva', '4.3 Cancelaciones', '0. Volver al menú principal']
        );
      }
      if (this.contieneAlguna(limpio, ['carrito', 'compra'])) {
        return this.crearRespuesta(
          '🛒 Carrito de Compras:\n' +
          'Desde la ficha del vuelo puedes pulsar "Añadir al carrito" para acumular tus tiquetes y pagarlos de forma directa con tu Billetera Virtual o Tarjeta.\n\n' +
          'Escribe otro número de esta sección (1-4) o "0" para volver al menú.',
          ['4.1 Reserva 24h', '4.3 Cancelaciones', '0. Volver al menú principal']
        );
      }
      return this.crearRespuesta(
        '📌 4. Reservas y Carrito — Elige una opción (1 al 4):\n\n' +
        '1. ¿Cómo funciona la reserva por 24 horas?\n' +
        '2. Diferencia entre Reservar y Añadir al carrito\n' +
        '3. ¿Cómo cancelar una reserva o compra?\n' +
        '4. ¿Dónde veo mis códigos de reserva?\n\n' +
        'Escribe el número (1-4) o "0" para volver al menú.',
        ['4.1 Reserva 24h', '4.2 Carrito vs Reserva', '4.3 Cancelaciones', '4.4 Códigos', '0. Volver al menú principal']
      );
    }

    // 9. Categoría 5: Pasajeros y Documentación
    if (
      codigoPrincipal === '5' ||
      this.contieneAlguna(limpio, ['pasajero', 'menor', 'nino', 'edad', 'documento', 'cedula', 'acompanante', 'contacto'])
    ) {
      this.categoriaActual = 'PASAJEROS';
      if (this.contieneAlguna(limpio, ['menor', 'nino', 'edad', 'adulto'])) {
        return this.crearRespuesta(
          '👨‍👧 Viaje de menores de edad:\n' +
          'Un menor de 18 años no puede viajar solo en una reserva. Siempre debe haber al menos un pasajero adulto (18 años o más) registrado en el mismo grupo.\n\n' +
          'Escribe otro número de esta sección (1-4) o "0" para volver al menú.',
          ['5.1 Máximo de pasajeros', '5.3 Documentación', '0. Volver al menú principal']
        );
      }
      return this.crearRespuesta(
        '👥 5. Pasajeros y Documentación — Elige una opción (1 al 4):\n\n' +
        '1. ¿Cuántos pasajeros puedo incluir por reserva?\n' +
        '2. Reglas para menores de edad\n' +
        '3. Documentos y datos obligatorios\n' +
        '4. Autocompletado de datos por cédula\n\n' +
        'Escribe el número (1-4) o "0" para volver al menú.',
        ['5.1 Máximo de pasajeros', '5.2 Menores de edad', '5.3 Documentación', '5.4 Autocompletado', '0. Volver al menú principal']
      );
    }

    // 10. Categoría 6: Check-in y Selección de Sillas
    if (
      codigoPrincipal === '6' ||
      this.contieneAlguna(limpio, ['check-in', 'checkin', 'check in', 'silla', 'asiento', 'pase de abordar', 'abordar'])
    ) {
      this.categoriaActual = 'CHECKIN_SILLAS';
      if (this.contieneAlguna(limpio, ['silla', 'asiento', 'cambiar'])) {
        return this.crearRespuesta(
          '💺 Selección y cambio de silla:\n' +
          'En "Mis Vuelos" selecciona "Cambiar Silla". Verás en verde los asientos disponibles de tu misma clase (Económica o Primera Clase), en azul los tuyos y en rojo los ocupados.\n\n' +
          'Escribe otro número de esta sección (1-3) o "0" para volver al menú.',
          ['6.1 Hacer Check-in', '6.3 Pase de abordar', '0. Volver al menú principal']
        );
      }
      return this.crearRespuesta(
        '🎫 6. Check-in y Selección de Sillas — Elige una opción (1 al 3):\n\n' +
        '1. ¿Cuándo y cómo hacer Check-in?\n' +
        '2. ¿Cómo cambiar mi silla asignada?\n' +
        '3. ¿Dónde descargo mi pase de abordar?\n\n' +
        'Escribe el número (1-3) o "0" para volver al menú.',
        ['6.1 Hacer Check-in', '6.2 Cambiar silla', '6.3 Pase de abordar', '0. Volver al menú principal']
      );
    }

    // 11. Cualquier consulta fuera de los temas soportados
    return this.crearRespuesta(this.MENSAJE_NO_ENTENDIDO, [
      '0. Volver al menú principal',
      '1. Preguntas frecuentes'
    ]);
  }

  private resolverSubopcion(
    categoria: CategoriaChat,
    opcion: string
  ): { texto: string; sugerencias: string[] } | null {
    const mapa: Record<string, { textos: Record<string, string>; sugerencias: string[] }> = {
      FAQ: {
        textos: {
          '1':
            '🧳 Equipaje permitido:\n' +
            '• Económica: 1 artículo personal + 1 maleta de mano (10 kg) + 1 maleta de bodega (23 kg).\n' +
            '• Primera Clase: 1 artículo personal + 2 maletas de mano + 2 maletas de bodega (32 kg c/u).',
          '2':
            '🐾 Viaje con mascotas:\n' +
            'Se admiten perros y gatos pequeños en cabina dentro de guacal flexible (máx. 8 kg) con certificado de vacunación vigente.',
          '3':
            '⏰ Anticipación en aeropuerto:\n' +
            'Preséntate 2 horas antes para vuelos nacionales y 3 horas antes para vuelos internacionales.',
          '4':
            '💬 Soporte personalizado:\n' +
            'Si tu caso requiere atención directa, ingresa a la sección "Centro de Soporte" en tu menú de usuario y un administrador responderá tu consulta.'
        },
        sugerencias: ['1.1 Equipaje', '1.2 Mascotas', '1.3 Horarios aeropuerto', '1.4 Soporte humano', '0. Volver al menú principal']
      },
      VUELOS: {
        textos: {
          '1':
            '🔍 Buscar vuelos:\n' +
            'Ve a "Buscar Vuelos", elige ciudad de origen, ciudad de destino y fecha de viaje para ver horarios y tarifas disponibles.',
          '2':
            '🌍 Nacionales vs. Internacionales:\n' +
            '• Nacionales: rutas dentro de Colombia con aeronaves de 150 sillas (25 Primera / 125 Económica).\n' +
            '• Internacionales: rutas al exterior con aeronaves de 250 sillas (50 Primera / 200 Económica).',
          '3':
            '⭐ Clases de boleto:\n' +
            '• Clase Económica: tarifa estándar del vuelo.\n' +
            '• Primera Clase: tarifa +40%, asientos en las primeras filas del avión y prioridad de equipaje.'
        },
        sugerencias: ['2.1 Buscar vuelos', '2.2 Nacional vs Internacional', '2.3 Clases y tarifas', '0. Volver al menú principal']
      },
      BILLETERA: {
        textos: {
          '1':
            '💳 Recargar Billetera Virtual:\n' +
            'Abre "Billetera Virtual" en tu panel de cliente, ingresa el monto en COP y confirma para acreditar saldo al instante.',
          '2':
            '💰 Métodos de pago:\n' +
            'Puedes pagar tus tiquetes usando el saldo de tu Billetera Virtual o mediante Tarjeta registrada en el Carrito de Compras.',
          '3':
            '🧾 Pagar reserva pendiente:\n' +
            'Entra a "Mis Vuelos", ubica la reserva con estado "Pendiente" (antes de que pasen 24h) y pulsa el botón de pago.',
          '4':
            '🔄 Reembolsos:\n' +
            'Las cancelaciones válidas reembolsan el monto pagado directamente al saldo de tu Billetera Virtual.'
        },
        sugerencias: ['3.1 Recargar billetera', '3.2 Métodos de pago', '3.3 Pagar reserva', '3.4 Reembolsos', '0. Volver al menú principal']
      },
      RESERVAS: {
        textos: {
          '1':
            '⏳ Reserva por 24 horas:\n' +
            'Separa tus asientos sin pagar de inmediato. Tienes 24 horas para completar el pago antes de que la reserva expire.',
          '2':
            '🛒 Reservar vs. Carrito:\n' +
            '• Reservar (24h): bloquea los cupos con estado "Pendiente" para pagar después.\n' +
            '• Añadir al carrito: permite pagar de inmediato con estado "Pagado".',
          '3':
            '❌ Cancelaciones:\n' +
            'Desde "Mis Vuelos" puedes cancelar reservas pendientes o tiquetes pagados según las condiciones de tu vuelo.',
          '4':
            '📋 Códigos de reserva:\n' +
            'Tus reservas se identifican con código RSV-XXXXX (pendientes) y tus compras directas con CMP-XXXXX (pagadas) en "Mis Vuelos".'
        },
        sugerencias: ['4.1 Reserva 24h', '4.2 Carrito vs Reserva', '4.3 Cancelaciones', '4.4 Códigos', '0. Volver al menú principal']
      },
      PASAJEROS: {
        textos: {
          '1':
            '👥 Límite de pasajeros:\n' +
            'Puedes registrar entre 1 y 5 pasajeros en una misma reserva o compra.',
          '2':
            '👨‍👧 Menores de edad:\n' +
            'No se permiten reservas donde todos los pasajeros sean menores de 18 años; debe viajar al menos un adulto responsable.',
          '3':
            '🪪 Datos obligatorios:\n' +
            'Cada pasajero requiere nombre completo, documento (8 a 10 dígitos), fecha de nacimiento, género, teléfono, correo y contacto de emergencia.',
          '4':
            '✨ Autocompletado:\n' +
            'El Pasajero 1 se rellena automáticamente con los datos de tu cuenta, y si ingresas la cédula de un usuario ya registrado, sus datos se cargan solos.'
        },
        sugerencias: ['5.1 Máximo de pasajeros', '5.2 Menores de edad', '5.3 Documentación', '5.4 Autocompletado', '0. Volver al menú principal']
      },
      CHECKIN_SILLAS: {
        textos: {
          '1':
            '✅ Hacer Check-in:\n' +
            'Ingresa a "Mis Vuelos" cuando tu tiquete esté "Pagado" y pulsa "Hacer Check-in" para confirmar tu asistencia al vuelo. Recuerda que el Check-in se puede hacer desde 48 horas antes de la salida del vuelo.',
          '2':
            '💺 Cambiar silla:\n' +
            'En "Mis Vuelos" pulsa "Cambiar Silla". Solo podrás elegir asientos verdes de la misma clase que compraste. Este cambio solo se podrá hacer una vez por vuelo y no se puede revertir.',
          '3':
            '🎫 Pase de abordar:\n' +
            'Una vez realizado el check-in, podrás visualizar tu asiento confirmado y los datos de embarque en "Mis Vuelos".'
        },
        sugerencias: ['6.1 Hacer Check-in', '6.2 Cambiar silla', '6.3 Pase de abordar', '0. Volver al menú principal']
      }
    };

    const bloque = mapa[categoria];
    const texto = bloque?.textos?.[opcion];
    if (!texto) return null;

    return {
      texto: `${texto}\n\nEscribe otro número de esta sección o "0" para volver al menú principal.`,
      sugerencias: bloque.sugerencias
    };
  }

  private mapNumeroACategoria(num: string): CategoriaChat | null {
    switch (num) {
      case '1': return 'FAQ';
      case '2': return 'VUELOS';
      case '3': return 'BILLETERA';
      case '4': return 'RESERVAS';
      case '5': return 'PASAJEROS';
      case '6': return 'CHECKIN_SILLAS';
      default: return null;
    }
  }

  private normalizar(texto: string): string {
    return String(texto || '')
      .trim()
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[¿?¡!]/g, '')
      .replace(/\s+/g, ' ');
  }

  private contieneAlguna(texto: string, palabrasClave: string[]): boolean {
    return palabrasClave.some((palabra) => texto.includes(palabra));
  }

  private crearRespuesta(mensaje: string, sugerencias: string[]): Observable<RespuestaBotExtendida> {
    return of<RespuestaBotExtendida>({
      id: Date.now() + Math.floor(Math.random() * 1000),
      mensaje,
      emisor: 'BOT',
      fecha: new Date().toISOString(),
      sugerencias
    }).pipe(delay(300));
  }
}