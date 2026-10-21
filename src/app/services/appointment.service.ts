import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { CitaDetalle } from '../models/cita-detalle.model';
import { Cita } from '../models/cita.model';
import { CitaRequest } from '../models/cita-request.model';
import { clinicalApiUrl } from './clinical-api';

@Injectable({ providedIn: 'root' })
export class AppointmentService {
    private readonly http = inject(HttpClient);

    listAppointments(): Observable<Cita[]> {
        return this.http.get<Cita[]>(`${clinicalApiUrl}/citas`);
    }

    createAppointment(request: CitaRequest): Observable<Cita> {
        return this.http.post<Cita>(`${clinicalApiUrl}/citas`, request);
    }

    updateAppointment(id: number, request: CitaRequest): Observable<Cita> {
        return this.http.put<Cita>(`${clinicalApiUrl}/citas/${id}`, request);
    }

    getAppointmentDetail(id: number): Observable<CitaDetalle> {
        return this.http.get<CitaDetalle>(`${clinicalApiUrl}/citas/${id}/detalle`);
    }

    confirmAppointment(id: number): Observable<void> {
        return this.http.put<void>(`${clinicalApiUrl}/citas/${id}/confirmar`, {});
    }

    cancelAppointment(id: number): Observable<void> {
        return this.http.put<void>(`${clinicalApiUrl}/citas/${id}/cancelar`, {});
    }
}
