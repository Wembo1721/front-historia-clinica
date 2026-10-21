import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Disponibilidad } from '../models/disponibilidad.model';
import { DisponibilidadRequest } from '../models/disponibilidad-request.model';
import { clinicalApiUrl } from './clinical-api';

@Injectable({ providedIn: 'root' })
export class AvailabilityService {
    private readonly http = inject(HttpClient);

    listAvailability(psychologistId: number): Observable<Disponibilidad[]> {
        return this.http.get<Disponibilidad[]>(`${clinicalApiUrl}/psicologos/${psychologistId}/disponibilidades`);
    }

    createAvailability(psychologistId: number, request: DisponibilidadRequest): Observable<Disponibilidad> {
        return this.http.post<Disponibilidad>(`${clinicalApiUrl}/psicologos/${psychologistId}/disponibilidades`, request);
    }

    deleteAvailability(psychologistId: number, id: number): Observable<void> {
        return this.http.delete<void>(`${clinicalApiUrl}/psicologos/${psychologistId}/disponibilidades/${id}`);
    }
}
