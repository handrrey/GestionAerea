import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Usuario, UsuarioCreadoResponse } from '../modelos/usuario.model';
import { Subject, Observable, tap } from 'rxjs';

export interface LoginResponse {
  access_token: string;
  token: string;
  usuario: Usuario;
}

@Injectable({
  providedIn: 'root'
})
export class AutenticacionService {
  private API_URL = '[https://aplicacion-de-vuelos.onrender.com](https://aplicacion-de-vuelos.onrender.com)/appV1';
  private LLAVE_USUARIOS = 'app_usuarios';
  private LLAVE_USUARIO_ACTUAL = 'app_usuario_actual';
  private LLAVE_TOKEN = 'jwt_token';

  private usuarioCambioSubject = new Subject<Usuario | null>();
  public usuarioCambio$: Observable<Usuario | null> = this.usuarioCambioSubject.asObservable();

  constructor(private http: HttpClient) {
    this.inicializarBaseDatos();
  }

  private inicializarBaseDatos(): void {
    if (!localStorage.getItem(this.LLAVE_USUARIOS)) {
      const usuariosPorDefecto: Usuario[] = [
        {
          cc: 0,
          nombres: 'Usuario',
          apellidos: 'Root Sistema',
          email: 'root@aerolinea.com',
          usuario: 'root',
          password: '123',
          rol: 'ROOT'
        }
      ];
      localStorage.setItem(this.LLAVE_USUARIOS, JSON.stringify(usuariosPorDefecto));
    }
  }

  obtenerToken(): string | null {
    return localStorage.getItem(this.LLAVE_TOKEN);
  }

  obtenerUsuarios(): Usuario[] {
    return JSON.parse(localStorage.getItem(this.LLAVE_USUARIOS) || '[]');
  }

  obtenerUsuarioActual(): any | null {
    const usuarioData = localStorage.getItem(this.LLAVE_USUARIO_ACTUAL);

    if (!usuarioData || usuarioData === 'undefined' || usuarioData === 'null') {
      return null;
    }

    try {
      const usuario: any = JSON.parse(usuarioData);
      if (usuario && usuario.rol) {
        return usuario;
      }
      return null;
    } catch (e) {
      localStorage.removeItem(this.LLAVE_USUARIO_ACTUAL);
      return null;
    }
  }

  obtenerPerfilUsuario(id: number): Observable<any> {
    const token = this.obtenerToken();
    const headers = new HttpHeaders({
      'Authorization': `Bearer ${token}`
    });

    return this.http.get<any>(`${this.API_URL}/usuario/${id}`, { headers }).pipe(
      tap(usuarioPerfil => {
        const actual = this.obtenerUsuarioActual() || {};
        const suscrito = Boolean(
          usuarioPerfil?.suscritoNoticias ??
          usuarioPerfil?.suscrito_noticias ??
          actual?.suscritoNoticias ??
          actual?.suscrito_noticias
        );

        const fusionado = {
          ...actual,
          ...usuarioPerfil,
          suscritoNoticias: suscrito,
          suscrito_noticias: suscrito
        };

        localStorage.setItem(this.LLAVE_USUARIO_ACTUAL, JSON.stringify(fusionado));
        if (fusionado.id_usuario) {
          localStorage.setItem(`app_suscripcion_noticias_${fusionado.id_usuario}`, String(suscrito));
        }
      })
    );
  }

  iniciarSesion(usuarioOCorreo: string, clave: string): Observable<LoginResponse> {
    const body = { email: usuarioOCorreo, contrasena: clave };

    return this.http.post<any>(`${this.API_URL}/login`, body).pipe(
      tap(respuesta => {
        const token = respuesta.access_token || respuesta.token;
        const u: any = respuesta.usuario || {};
        const uid = u.id_usuario || u.idUsuario;
        const respaldoLocal = uid ? localStorage.getItem(`app_suscripcion_noticias_${uid}`) : null;
        const suscrito = Boolean(
          u.suscritoNoticias ??
          u.suscrito_noticias ??
          (respaldoLocal === 'true')
        );

        const usuarioNormalizado = {
          ...u,
          suscritoNoticias: suscrito,
          suscrito_noticias: suscrito
        };

        localStorage.setItem(this.LLAVE_TOKEN, token);
        localStorage.setItem(this.LLAVE_USUARIO_ACTUAL, JSON.stringify(usuarioNormalizado));
        if (uid) {
          localStorage.setItem(`app_suscripcion_noticias_${uid}`, String(suscrito));
        }
        this.usuarioCambioSubject.next(usuarioNormalizado);
      })
    );
  }

  registrarCliente(nuevoUsuario: any): Observable<UsuarioCreadoResponse> {
    const suscrito = Boolean(nuevoUsuario.suscritoNoticias);

    const payloadBackend = {
      usuario: nuevoUsuario.usuario,
      password: nuevoUsuario.password,
      email: nuevoUsuario.email,
      rol: nuevoUsuario.rol,
      suscritoNoticias: suscrito,
      cc: Number(nuevoUsuario.cc),
      nombres: nuevoUsuario.nombres,
      apellidos: nuevoUsuario.apellidos,
      fechaNacimiento: nuevoUsuario.fechaNacimiento || "2000-01-01",
      lugarNacimiento: nuevoUsuario.lugarNacimiento || "No especificado",
      direccionFacturacion: nuevoUsuario.direccionFacturacion || "No especificada",
      genero: nuevoUsuario.genero || "No especificado",
      imagenUrl: nuevoUsuario.imagenUrl || "sin-imagen"
    };

    return this.http.post<UsuarioCreadoResponse>(`${this.API_URL}/usuario`, payloadBackend);
  }

  recuperarClave(correo: string): Observable<any> {
    return this.http.post(`${this.API_URL}/login/recuperar-clave`, { correo });
  }

  restablecerClave(correo: string, codigo: string, nuevaContrasena: string): Observable<any> {
    return this.http.post(`${this.API_URL}/login/restablecer-clave`, {
      correo,
      codigo,
      nuevaContrasena,
    });
  }

  crearAdministrador(nuevoAdmin: Usuario): Observable<UsuarioCreadoResponse> {
    return this.http.post<UsuarioCreadoResponse>(`${this.API_URL}/usuario/crearAdmin`, nuevoAdmin);
  }

  eliminarAdministrador(id: number): Observable<void> {
    return this.http.delete<void>(`${this.API_URL}/usuario/${id}`);
  }

  obtenerAdministradores(): Observable<Usuario[]> {
    const token = this.obtenerToken();
    const headers = new HttpHeaders({
      'Authorization': `Bearer ${token}`
    });

    return this.http.get<Usuario[]>(`${this.API_URL}/usuario/listaAdministradores`, { headers });
  }

  actualizarPerfil(usuarioActualizado: any): Observable<any> {
    const token = this.obtenerToken();
    const headers = token ? new HttpHeaders({ 'Authorization': `Bearer ${token}` }) : undefined;

    return this.http.patch<any>(`${this.API_URL}/usuario`, usuarioActualizado, { headers }).pipe(
      tap(usuarioResp => {
        const actual = this.obtenerUsuarioActual() || {};
        const suscrito = Boolean(
          usuarioResp?.suscritoNoticias ??
          usuarioResp?.suscrito_noticias ??
          usuarioActualizado?.suscritoNoticias ??
          actual?.suscritoNoticias
        );

        const fusionado = {
          ...actual,
          ...usuarioResp,
          suscritoNoticias: suscrito,
          suscrito_noticias: suscrito
        };

        localStorage.setItem(this.LLAVE_USUARIO_ACTUAL, JSON.stringify(fusionado));
        if (fusionado.id_usuario) {
          localStorage.setItem(`app_suscripcion_noticias_${fusionado.id_usuario}`, String(suscrito));
        }
        this.usuarioCambioSubject.next(fusionado);
      })
    );
  }

  actualizarSuscripcionNoticias(suscrito: boolean): Observable<any> {
    return this.actualizarPerfil({ suscritoNoticias: suscrito });
  }

  cerrarSesion(): void {
    localStorage.removeItem(this.LLAVE_TOKEN);
    localStorage.removeItem(this.LLAVE_USUARIO_ACTUAL);
    this.usuarioCambioSubject.next(null);
  }
}