import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { HistoriaClinica } from '../models/historia-clinica.model';
import { HistoriaRequest } from '../models/historia-request.model';
import { clinicalApiUrl } from './clinical-api';

@Injectable({ providedIn: 'root' })
export class HistoryService {
    private readonly http = inject(HttpClient);

    listHistories(): Observable<HistoriaClinica[]> {
        return this.http.get<HistoriaClinica[]>(`${clinicalApiUrl}/historias`);
    }

    createHistory(request: HistoriaRequest): Observable<HistoriaClinica> {
        return this.http.post<HistoriaClinica>(`${clinicalApiUrl}/historias`, request);
    }

    updateHistory(id: number, request: HistoriaRequest): Observable<HistoriaClinica> {
        return this.http.put<HistoriaClinica>(`${clinicalApiUrl}/historias/${id}`, request);
    }
}
