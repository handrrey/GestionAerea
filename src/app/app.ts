import { Component, OnDestroy, OnInit, signal } from '@angular/core';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { Subscription, filter } from 'rxjs';
import { NavegacionComponent } from './modulos/navegacion/navegacion';
import { AutenticacionService } from './nucleo/servicios/autenticacion';
import { ChatbotWidgetComponent } from './modulos/chatbot/chatbot-widget';
import { Usuario } from './nucleo/modelos/usuario.model';

@Component({
  imports: [RouterOutlet, FormsModule, ReactiveFormsModule, NavegacionComponent, ChatbotWidgetComponent],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App implements OnInit, OnDestroy {
  protected readonly title = signal('GestionAerea');
  usuarioActual: Usuario | null;
  rutaActual: string;
  private readonly subscripciones = new Subscription();
  private readonly rutasAdministrativas = [
    '/administracion',
    '/root',
    '/admin',
    '/gestion-vuelos',
    '/gestion-administradores',
    '/perfil-admin',
    '/vuelos-realizados'
  ];

  constructor(
    private autenticacionService: AutenticacionService,
    private router: Router
  ) {
    this.usuarioActual = this.autenticacionService.obtenerUsuarioActual();
    this.rutaActual = this.router.url;
  }

  ngOnInit(): void {
    this.subscripciones.add(
      this.autenticacionService.usuarioCambio$.subscribe(usuario => {
        this.usuarioActual = usuario;
      })
    );
    this.subscripciones.add(
      this.router.events.pipe(
        filter((evento): evento is NavigationEnd => evento instanceof NavigationEnd)
      ).subscribe(evento => {
        this.rutaActual = evento.urlAfterRedirects;
      })
    );
  }

  ngOnDestroy(): void {
    this.subscripciones.unsubscribe();
  }

  get mostrarChatbot(): boolean {
    const ruta = this.rutaActual.split(/[?#]/, 1)[0].replace(/\/+$/, '') || '/';
    const enRutaAdministrativa = this.rutasAdministrativas.some(
      prefijo => ruta === prefijo || ruta.startsWith(`${prefijo}/`)
    );

    if (enRutaAdministrativa) return false;
    if (!this.usuarioActual) return true;

    const rol = String(this.usuarioActual.rol || '').trim().toUpperCase();
    if (['ADMIN', 'ADMINISTRADOR', 'ROOT'].includes(rol)) return false;
    return ['CLIENTE', 'USUARIO'].includes(rol);
  }
}