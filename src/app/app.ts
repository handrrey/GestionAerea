import { Component, signal, OnInit } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { NavegacionComponent } from './modulos/navegacion/navegacion';
import { AutenticacionService } from './nucleo/servicios/autenticacion';
import { ChatbotWidgetComponent } from './modulos/chatbot/chatbot-widget';

@Component({
  imports: [RouterOutlet, FormsModule, ReactiveFormsModule, NavegacionComponent, ChatbotWidgetComponent],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  protected readonly title = signal('GestionAerea');
}