import { Routes } from '@angular/router';

import { InicioSesionComponent } from './modulos/autenticacion/inicio-sesion/inicio-sesion';
import { RegistroComponent } from './modulos/autenticacion/registro/registro';
import { RecuperarClaveComponent } from './modulos/autenticacion/recuperar-clave/recuperar-clave';
import { HomeComponent } from './modulos/usuario/home/home';
import { PerfilComponent } from './modulos/usuario/perfil/perfil';
import { GestionAdministradoresComponent } from './modulos/administracion/gestion-administradores/gestion-administradores';
import { GestionVuelosComponent } from './modulos/administracion/gestion-vuelos/gestion-vuelos';
import { PerfilAdminComponent } from './modulos/administracion/perfil-admin/perfil-admin';
import { BuscarVuelosParametrizadosComponent } from './modulos/usuario/buscar-vuelos-parametrizados/buscar-vuelos-parametrizados';
import { BilleteraVirtualComponent } from './modulos/usuario/billetera-virtual/billetera-virtual';
import { CompraReservaComponent } from './modulos/vuelos/compra-reserva/compra-reserva';
import { MisReservasComponent } from './modulos/usuario/mis-reservas/mis-reservas';
import { CarritoComponent } from './modulos/vuelos/carrito/carrito';
import { AsignacionSillasComponent } from './modulos/vuelos/asignacion-sillas/asignacion-sillas'; 
import { VuelosRealizadosComponent } from './modulos/administracion/vuelos-realizados/vuelos-realizados';
import { CheckInComponent } from './modulos/vuelos/check-in/check-in';
import { SoporteClienteComponent } from './modulos/usuario/soporte-cliente/soporte-cliente';
import { AtencionMensajesComponent } from './modulos/administracion/atencion-mensajes/atencion-mensajes';
import { autenticacionGuard } from './nucleo/guardias/autenticacion-guard';
import { rolGuard } from './nucleo/guardias/rol-guard';

export const routes: Routes = [
  { path: '', redirectTo: 'home', pathMatch: 'full' },
  { path: 'home', component: HomeComponent },
  { path: 'inicio-sesion', component: InicioSesionComponent },
  { path: 'registro', component: RegistroComponent },
  { path: 'recuperar-clave', component: RecuperarClaveComponent },
  { path: 'perfil', component: PerfilComponent },
  { path: 'gestion-administradores', component: GestionAdministradoresComponent },
  { path: 'gestion-vuelos', component: GestionVuelosComponent },
  { path: 'perfil-admin', component: PerfilAdminComponent },
  { path: 'buscar-vuelos-parametrizados', component: BuscarVuelosParametrizadosComponent },
  { path: 'billetera-virtual', component: BilleteraVirtualComponent },
  { path: 'compra-reserva', component: CompraReservaComponent },
  { path: 'mis-reservas', component: MisReservasComponent },
  { path: 'carrito', component: CarritoComponent },
  { path: 'asignacion-sillas', component: AsignacionSillasComponent },
  { path: 'vuelos-realizados', component: VuelosRealizadosComponent },
  { path: 'check-in', component: CheckInComponent },
  { path: 'soporte', component: SoporteClienteComponent },
  { path: 'admin/mensajes', component: AtencionMensajesComponent, canActivate: [autenticacionGuard, rolGuard] },
  { path: '**', redirectTo: 'home' }
];