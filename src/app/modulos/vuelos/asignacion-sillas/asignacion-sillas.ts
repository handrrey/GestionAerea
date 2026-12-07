import { Component, OnInit, ChangeDetectorRef, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { SillaService } from '../../../nucleo/servicios/asignacion-sillas';
import { VuelosService } from '../../../nucleo/servicios/vuelos';

interface PasajeroConSilla {
  idPasajero?: number;
  nombreCompleto: string;
  documento: string;
  clase: 'PRIMERA' | 'ECONOMICA';
  sillaActual: string;
  idSillaActual?: number;
  sillaNueva?: string;
  idSillaNueva?: number;
  cambioRealizado: boolean;
}

interface Asiento {
  idSilla?: number;
  codigo: string;
  numeroSilla: number;
  fila: number;
  letra: string;
  esPrimeraClase: boolean;
  estado: 'available' | 'unavailable' | 'reserved' | 'assigned';
  pasajeroAsignado?: string;
}

@Component({
  selector: 'app-asignacion-sillas',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './asignacion-sillas.html',
  styleUrls: ['./asignacion-sillas.css']
})
export class AsignacionSillasComponent implements OnInit {
  private router = inject(Router);
  private cdr = inject(ChangeDetectorRef);
  private sillaService = inject(SillaService);
  private vuelosService = inject(VuelosService);
  private http = inject(HttpClient);

  private apiReservaUrl = '[https://aplicacion-de-vuelos.onrender.com](https://aplicacion-de-vuelos.onrender.com)/appV1/compra-reserva';

  idVueloReal: number = 0;
  idReservaReal: number = 0;
  vueloInfo: any = null;
  codigoReserva: string = 'RSV-000';
  pasajeros: PasajeroConSilla[] = [];
  pasajeroSeleccionadoIndex: number = 0;
  esVueloNacional: boolean = true;
  cargandoBackend: boolean = false;
  guardandoCambios: boolean = false;

  // Registro real de sillas cargadas desde PostgreSQL (clave: '1A', '1B', etc.)
  sillasDesdeBD: Map<string, { idSilla: number; numeroSilla: string; clase: string; estado: string }> = new Map();

  filas: number[] = [];
  letrasIzquierda: string[] = ['A', 'B', 'C'];
  letrasDerecha: string[] = ['D', 'E', 'F'];

  mapaSillas: Map<string, Asiento> = new Map();
  mensajeNotificacion: string = '';

  ngOnInit(): void {
    let datosContexto = history.state?.vuelo ? history.state : null;

    if (!datosContexto) {
      try {
        const respaldoStr = localStorage.getItem('app_vuelo_para_sillas');
        if (respaldoStr) datosContexto = JSON.parse(respaldoStr);
      } catch (e) {
        console.error('Error al leer contexto:', e);
      }
    }

    const itemRaw = datosContexto?.vuelo || datosContexto || {};
    const vueloInner = itemRaw.vuelo || itemRaw;

    this.idVueloReal = Number(vueloInner.idVuelo || vueloInner.id_vuelo || itemRaw.idVuelo || 0);
    this.idReservaReal = Number(datosContexto?.idReserva || itemRaw.idReserva || itemRaw.id_reserva || 0);
    this.codigoReserva = datosContexto?.codigoReserva || itemRaw.codigoReserva || itemRaw.codigo_reserva || 'RSV-000';

    const codigoVuelo = vueloInner.codigo || vueloInner.codigoVuelo || vueloInner.codigo_vuelo || `GA-${this.idVueloReal}`;
    const origen = vueloInner.origen || vueloInner.ciudadOrigen || vueloInner.ciudad_origen || itemRaw.origen || '';
    const destino = vueloInner.destino || vueloInner.ciudadDestino || vueloInner.ciudad_destino || itemRaw.destino || '';
    const tipoVueloRaw = vueloInner.tipo || vueloInner.tipoVuelo || vueloInner.tipo_vuelo || itemRaw.tipo || '';
    const claseContratada = datosContexto?.clase || itemRaw.clase || vueloInner.clase || 'ECONOMICA';

    this.vueloInfo = {
      codigo: codigoVuelo,
      origen: origen,
      destino: destino,
      tipo: tipoVueloRaw,
      clase: claseContratada
    };

    this.determinarTipoVuelo();

    const listaPasajeros = datosContexto?.pasajeros || itemRaw.pasajeros || vueloInner.pasajeros || [];
    this.cargarPasajeros(listaPasajeros, claseContratada);

    // 1. Generar la estructura inicial de la cabina
    this.generarMapaCabina();

    // 2. Cargar desde PostgreSQL el vuelo real y las sillas reales de la tabla 'sillas'
    if (this.idVueloReal) {
      this.sincronizarInfoVueloYSillasBD();
    }
  }

  private determinarTipoVuelo(): void {
    const origenStr = (this.vueloInfo?.origen || '').toLowerCase();
    const destinoStr = (this.vueloInfo?.destino || '').toLowerCase();
    const tipoStr = (this.vueloInfo?.tipo || '').toLowerCase();
    const ruta = `${origenStr} ${destinoStr}`;

    const palabrasInternacionales = [
      'internacional', 'madrid', '(mad)', 'york', '(nyc)', 'miami', '(mia)',
      'londres', 'london', '(lon)', 'buenos aires', '(bue)', 'panama', 'lima', 'quito'
    ];

    if (palabrasInternacionales.some(p => tipoStr.includes(p) || ruta.includes(p))) {
      this.esVueloNacional = false;
    } else {
      this.esVueloNacional = true;
    }

    const maxFilas = this.esVueloNacional ? 25 : 42;
    this.filas = Array.from({ length: maxFilas }, (_, i) => i + 1);
  }

  private obtenerNumeroCorrelativo(codigoSilla: string): number {
    const limpio = String(codigoSilla || '').trim().toUpperCase();
    const match = limpio.match(/^(\d+)([A-F])$/);
    if (match) {
      const fila = parseInt(match[1], 10);
      const letras = ['A', 'B', 'C', 'D', 'E', 'F'];
      const posLetra = letras.indexOf(match[2]) + 1;
      return (fila - 1) * 6 + posLetra;
    }
    return parseInt(limpio, 10) || 0;
  }

  private cargarPasajeros(lista: any[], claseGlobalReserva: string): void {
    const claseReservaNormalizada: 'PRIMERA' | 'ECONOMICA' =
      String(claseGlobalReserva).toUpperCase().includes('PRIMERA') ? 'PRIMERA' : 'ECONOMICA';

    let sillasCache: string[] = [];
    try {
      const mapaAsientos = JSON.parse(localStorage.getItem('app_asientos_por_reserva') || '{}');
      sillasCache = mapaAsientos[this.idReservaReal] || mapaAsientos[this.codigoReserva] || [];
    } catch {}

    const letras = ['A', 'B', 'C', 'D', 'E', 'F'];
    const limitePrimeraSillas = this.esVueloNacional ? 25 : 50;

    this.pasajeros = (lista || []).map((p, index) => {
      const clasePasajero: 'PRIMERA' | 'ECONOMICA' =
        String(p.clase || claseReservaNormalizada).toUpperCase().includes('PRIMERA') ? 'PRIMERA' : 'ECONOMICA';

      let sillaInicial = String(
        p.sillaActual || p.numeroSilla || p.numero_silla || p.silla || sillasCache[index] || ''
      ).trim().toUpperCase();

      const correlativo = this.obtenerNumeroCorrelativo(sillaInicial);

      if (
        !sillaInicial ||
        correlativo <= 0 ||
        (clasePasajero === 'PRIMERA' && correlativo > limitePrimeraSillas) ||
        (clasePasajero === 'ECONOMICA' && correlativo <= limitePrimeraSillas)
      ) {
        const filaBase = clasePasajero === 'PRIMERA' ? 1 : (this.esVueloNacional ? 6 : 10);
        const fila = filaBase + Math.floor(index / 6);
        const letra = letras[index % 6];
        sillaInicial = `${fila}${letra}`;
      }

      const nombre = (p.nombreCompleto || `${p.nombres || p.nombre || ''} ${p.apellidos || p.apellido || ''}`).trim() || `Pasajero ${index + 1}`;

      return {
        idPasajero: Number(p.idPasajero || p.id_pasajero || p.id || index + 1),
        nombreCompleto: nombre,
        documento: String(p.documento || p.dni || p.cedula || ''),
        clase: clasePasajero,
        sillaActual: sillaInicial,
        idSillaActual: Number(p.idSilla || p.id_silla || 0) || undefined,
        sillaNueva: undefined,
        cambioRealizado: Boolean(p.cambiosSilla === 1 || p.cambios_silla === 1)
      };
    });

    if (this.pasajeros.length === 0) {
      this.pasajeros = [{
        idPasajero: 1,
        nombreCompleto: 'Pasajero Titular',
        documento: '',
        clase: claseReservaNormalizada,
        sillaActual: claseReservaNormalizada === 'PRIMERA' ? '1A' : (this.esVueloNacional ? '6A' : '10A'),
        sillaNueva: undefined,
        cambioRealizado: false
      }];
    }
  }

  generarMapaCabina(): void {
    this.mapaSillas.clear();

    const pasajeroActual = this.pasajeros[this.pasajeroSeleccionadoIndex];
    const clasePasajeroActual = pasajeroActual?.clase || 'ECONOMICA';

    const totalSillasMax = this.esVueloNacional ? 150 : 250;
    const limitePrimeraClase = this.esVueloNacional ? 25 : 50;

    // Conjunto de sillas que pertenecen a los pasajeros de esta reserva (actuales o recién seleccionadas)
    const sillasPropiasReserva = new Set<string>(
      this.pasajeros.map(p => (p.sillaNueva || p.sillaActual || '').trim().toUpperCase())
    );

    let contadorSilla = 0;
    const letrasOrdenadas = ['A', 'B', 'C', 'D', 'E', 'F'];

    for (const f of this.filas) {
      for (const l of letrasOrdenadas) {
        contadorSilla++;

        if (contadorSilla > totalSillasMax) continue;

        const codigo = `${f}${l}`;
        const sillaBD = this.sillasDesdeBD.get(codigo);
        const esPrimera = sillaBD
          ? String(sillaBD.clase || '').toLowerCase().includes('primera')
          : contadorSilla <= limitePrimeraClase;

        let estado: 'available' | 'unavailable' | 'reserved' | 'assigned' = 'available';

        // 1. Validar pertenencia de clase
        if (clasePasajeroActual === 'PRIMERA' && !esPrimera) {
          estado = 'unavailable';
        } else if (clasePasajeroActual === 'ECONOMICA' && esPrimera) {
          estado = 'unavailable';
        } else if (sillaBD) {
          // 2. Validar estado real en PostgreSQL
          const estadoBD = String(sillaBD.estado || 'Disponible').toUpperCase();
          if (estadoBD === 'RESERVADO' || estadoBD === 'OCUPADO' || estadoBD === 'OCUPADA') {
            estado = sillasPropiasReserva.has(codigo) ? 'assigned' : 'reserved';
          } else if (estadoBD === 'NO_DISPONIBLE' || estadoBD === 'INHABILITADO') {
            estado = 'unavailable';
          } else {
            estado = 'available';
          }
        }

        this.mapaSillas.set(codigo, {
          idSilla: sillaBD?.idSilla,
          codigo,
          numeroSilla: contadorSilla,
          fila: f,
          letra: l,
          esPrimeraClase: esPrimera,
          estado
        });
      }
    }

    // 3. Marcar en azul ('assigned') todas las sillas asignadas a los pasajeros de esta reserva
    this.pasajeros.forEach(p => {
      const sillaCod = (p.sillaNueva || p.sillaActual || '').trim().toUpperCase();
      if (this.mapaSillas.has(sillaCod)) {
        const item = this.mapaSillas.get(sillaCod)!;
        item.estado = 'assigned';
        item.pasajeroAsignado = p.nombreCompleto;
      }
    });

    this.cdr.detectChanges();
  }

  sincronizarInfoVueloYSillasBD(): void {
    this.cargandoBackend = true;

    forkJoin({
      vuelos: this.vuelosService.obtenerVuelos().pipe(catchError(() => of([]))),
      sillas: this.vuelosService.obtenerSillasPorVuelo(this.idVueloReal).pipe(
        catchError(() => this.sillaService.obtenerSillasPorVuelo(this.idVueloReal).pipe(catchError(() => of([]))))
      )
    }).subscribe({
      next: ({ vuelos, sillas }) => {
        this.cargandoBackend = false;

        const vueloBD: any = (vuelos || []).find(
          (v: any) => Number(v.idVuelo || v.id_vuelo || v.id) === this.idVueloReal
        );

        if (vueloBD) {
          this.vueloInfo = {
            ...this.vueloInfo,
            codigo: vueloBD.codigoVuelo || vueloBD.codigo || this.vueloInfo.codigo,
            origen: vueloBD.origen || this.vueloInfo.origen,
            destino: vueloBD.destino || this.vueloInfo.destino,
            tipo: vueloBD.tipoVuelo || vueloBD.tipo || this.vueloInfo.tipo
          };
          this.determinarTipoVuelo();
        }

        this.sillasDesdeBD.clear();
        if (Array.isArray(sillas) && sillas.length > 0) {
          for (const s of sillas) {
            const codigo = String(s.numero_silla || s.numeroSilla || s.codigo || '').trim().toUpperCase();
            if (!codigo) continue;

            this.sillasDesdeBD.set(codigo, {
              idSilla: Number(s.id_silla || s.idSilla || 0),
              numeroSilla: codigo,
              clase: String(s.clase || ''),
              estado: String(s.estado || 'Disponible')
            });
          }

          // Asociar idSillaActual a cada pasajero si aún no lo tenía
          this.pasajeros.forEach(p => {
            const infoSilla = this.sillasDesdeBD.get(p.sillaActual);
            if (infoSilla && !p.idSillaActual) {
              p.idSillaActual = infoSilla.idSilla;
            }
          });
        }

        this.generarMapaCabina();
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.cargandoBackend = false;
        console.warn('No se pudo sincronizar sillas desde BD:', err);
        this.generarMapaCabina();
        this.cdr.detectChanges();
      }
    });
  }

  seleccionarPasajero(index: number): void {
    this.pasajeroSeleccionadoIndex = index;
    this.mensajeNotificacion = '';
    this.generarMapaCabina();
  }

  existeSilla(fila: number, letra: string): boolean {
    return this.mapaSillas.has(`${fila}${letra}`);
  }

  esEstado(fila: number, letra: string, estadoRequerido: string): boolean {
    const asiento = this.mapaSillas.get(`${fila}${letra}`);
    return asiento ? asiento.estado === estadoRequerido : false;
  }

  esPrimeraClaseFilaLetra(fila: number, letra: string): boolean {
    return this.mapaSillas.get(`${fila}${letra}`)?.esPrimeraClase || false;
  }

  seleccionarSillaPorFilaYLetra(fila: number, letra: string): void {
    const codigo = `${fila}${letra}`;
    const asiento = this.mapaSillas.get(codigo);
    if (!asiento) return;

    const pasajeroActual = this.pasajeros[this.pasajeroSeleccionadoIndex];

    if (asiento.estado === 'unavailable') {
      if (pasajeroActual.clase === 'PRIMERA' && !asiento.esPrimeraClase) {
        this.mensajeNotificacion = '⚠️ Compraste Primera Clase. No puedes seleccionar asientos de Clase Económica.';
      } else if (pasajeroActual.clase === 'ECONOMICA' && asiento.esPrimeraClase) {
        this.mensajeNotificacion = '⚠️ Compraste Clase Económica. No puedes seleccionar asientos de Primera Clase.';
      } else {
        this.mensajeNotificacion = '⚠️ Este asiento no está disponible para selección.';
      }
      this.cdr.detectChanges();
      return;
    }

    if (asiento.estado === 'reserved') {
      this.mensajeNotificacion = '⚠️ Este asiento ya se encuentra reservado por otro pasajero en la base de datos.';
      this.cdr.detectChanges();
      return;
    }

    if (asiento.estado === 'assigned') {
      this.mensajeNotificacion = 'ℹ️ Este asiento ya está asignado dentro de tu reserva.';
      this.cdr.detectChanges();
      return;
    }

    if (pasajeroActual.cambioRealizado) {
      this.mensajeNotificacion = `⚠️ El pasajero ${pasajeroActual.nombreCompleto} ya consumió su único cambio permitido de silla.`;
      this.cdr.detectChanges();
      return;
    }

    pasajeroActual.sillaNueva = asiento.codigo;
    pasajeroActual.idSillaNueva = asiento.idSilla;
    this.mensajeNotificacion = `🟢 Asiento ${asiento.codigo} seleccionado para ${pasajeroActual.nombreCompleto}.`;
    this.generarMapaCabina();
  }

  confirmarCambioSillas(): void {
    if (this.guardandoCambios) return;

    const pasajerosConCambio = this.pasajeros.filter(p => p.sillaNueva && p.sillaNueva !== p.sillaActual);

    if (pasajerosConCambio.length === 0) {
      alert('No has realizado cambios de silla.');
      this.router.navigate(['/mis-reservas']);
      return;
    }

    this.guardandoCambios = true;

    const peticiones$ = pasajerosConCambio.map(p => {
      const idSillaDestino = Number(p.idSillaNueva || this.sillasDesdeBD.get(p.sillaNueva!)?.idSilla || 0);

      if (this.idReservaReal > 0 && p.idPasajero && idSillaDestino > 0) {
        return this.http.patch(
          `${this.apiReservaUrl}/${this.idReservaReal}/pasajero/${p.idPasajero}/silla`,
          { idSilla: idSillaDestino }
        );
      }

      return this.sillaService.asignarSillaAPasajero({
        idReserva: this.idReservaReal,
        idPasajero: Number(p.idPasajero || 1),
        idSilla: idSillaDestino,
        numeroSilla: p.sillaNueva!
      });
    });

    forkJoin(peticiones$).subscribe({
      next: () => {
        this.guardandoCambios = false;

        this.pasajeros.forEach(p => {
          if (p.sillaNueva && p.sillaNueva !== p.sillaActual) {
            p.sillaActual = p.sillaNueva;
            p.idSillaActual = p.idSillaNueva;
            p.sillaNueva = undefined;
            p.cambioRealizado = true;
          }
        });

        try {
          const mapaAsientos = JSON.parse(localStorage.getItem('app_asientos_por_reserva') || '{}');
          const sillasActualizadas = this.pasajeros.map(p => p.sillaActual);
          if (this.idReservaReal) mapaAsientos[this.idReservaReal] = sillasActualizadas;
          if (this.codigoReserva) mapaAsientos[this.codigoReserva] = sillasActualizadas;
          localStorage.setItem('app_asientos_por_reserva', JSON.stringify(mapaAsientos));
        } catch (e) {
          console.error('Error al sincronizar sillas en localStorage:', e);
        }

        alert('¡Asignación de sillas guardada en la base de datos con éxito!');
        this.router.navigate(['/mis-reservas']);
      },
      error: (err) => {
        this.guardandoCambios = false;
        const msg = err?.error?.message || 'No se pudo actualizar la silla en la base de datos.';
        this.mensajeNotificacion = `⚠️ ${Array.isArray(msg) ? msg[0] : msg}`;
        this.cdr.detectChanges();
      }
    });
  }

  cancelar(): void {
    this.router.navigate(['/mis-reservas']);
  }
}