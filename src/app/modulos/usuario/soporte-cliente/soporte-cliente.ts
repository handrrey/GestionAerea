import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MensajeSoporte } from '../../../nucleo/modelos/soporte.model';
import { AutenticacionService } from '../../../nucleo/servicios/autenticacion';
import { SoporteService } from '../../../nucleo/servicios/soporte.service';

@Component({
  selector: 'app-soporte-cliente',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './soporte-cliente.html',
  styleUrls: ['./soporte-cliente.css']
})
export class SoporteClienteComponent implements OnInit {
  mensajes: MensajeSoporte[] = [];
  cargando = true;
  enviando = false;
  mensajeExito = '';
  mensajeError = '';
  readonly formulario: FormGroup;

  private readonly usuarioNombre: string;

  constructor(
    private formBuilder: FormBuilder,
    private soporteService: SoporteService,
    private cdr: ChangeDetectorRef,
    autenticacionService: AutenticacionService
  ) {
    const usuario = autenticacionService.obtenerUsuarioActual();
    this.usuarioNombre = [usuario?.nombres, usuario?.apellidos].filter(Boolean).join(' ') || 'Cliente';
    this.formulario = formBuilder.group({
      asunto: ['', [Validators.required, Validators.pattern(/\S/), Validators.maxLength(120)]],
      contenido: ['', [Validators.required, Validators.pattern(/\S/), Validators.maxLength(2000)]]
    });
  }

  ngOnInit(): void {
    this.cargarMensajes();
  }

  cargarMensajes(): void {
    this.soporteService.obtenerMensajes(this.usuarioNombre).subscribe({
      next: mensajes => {
        this.mensajes = mensajes;
        this.cargando = false;
        this.cdr.detectChanges();
      },
      error: error => {
        console.error('Error al cargar los mensajes de soporte:', error);
        this.mensajeError = 'No fue posible cargar el historial de consultas.';
        this.cargando = false;
        this.cdr.detectChanges();
      }
    });
  }

  enviarMensaje(): void {
    if (this.formulario.invalid || this.enviando) {
      this.formulario.markAllAsTouched();
      return;
    }

    this.enviando = true;
    this.mensajeExito = '';
    this.mensajeError = '';
    const { asunto, contenido } = this.formulario.getRawValue();

    this.soporteService.crearMensaje({
      asunto: asunto!.trim(),
      contenido: contenido!.trim()
    }, this.usuarioNombre).subscribe({
      next: (nuevoMensaje) => {
        if (!this.mensajes.some(m => m.id === nuevoMensaje.id)) {
          this.mensajes = [nuevoMensaje, ...this.mensajes];
        }
        this.formulario.reset();
        this.enviando = false;
        this.mensajeExito = 'Tu consulta fue enviada a administración.';
        this.cdr.detectChanges();
      },
      error: error => {
        console.error('Error al enviar el mensaje de soporte:', error);
        this.enviando = false;
        this.mensajeError = 'No fue posible enviar tu consulta. Inténtalo nuevamente.';
        this.cdr.detectChanges();
      }
    });
  }
}