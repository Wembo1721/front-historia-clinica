import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { HistoriaClinica } from '../models/historia-clinica.model';
import { HistoriaRequest } from '../models/historia-request.model';
import { Paciente } from '../models/paciente.model';
import { clinicalApiUrl } from './clinical-api';

// 🔥 Interfaz que empareja al Objeto de Dominio del Backend
export interface ExpedienteClinico {
    paciente: Paciente;
    historialDeSesiones: HistoriaClinica[];
}

@Injectable({ providedIn: 'root' })
export class HistoryService {
    private readonly http = inject(HttpClient);

    listHistories(): Observable<HistoriaClinica[]> {
        return this.http.get<HistoriaClinica[]>(`${clinicalApiUrl}/historias`);
    }

    // 🔥 NUEVO MÉTODO: Consume el endpoint unificado y cronológico del paciente
    getExpedienteCompleto(pacienteId: number): Observable<ExpedienteClinico> {
        return this.http.get<ExpedienteClinico>(`${clinicalApiUrl}/historias/paciente/${pacienteId}/expediente`);
    }

    createHistory(request: HistoriaRequest): Observable<HistoriaClinica> {
        return this.http.post<HistoriaClinica>(`${clinicalApiUrl}/historias`, request);
    }

    updateHistory(id: number, request: HistoriaRequest): Observable<HistoriaClinica> {
        return this.http.put<HistoriaClinica>(`${clinicalApiUrl}/historias/${id}`, request);
    }
}
