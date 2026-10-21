import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Psicologo } from '../models/psicologo.model';
import { PsicologoRequest } from '../models/psicologo-request.model';
import { clinicalApiUrl } from './clinical-api';

@Injectable({ providedIn: 'root' })
export class PsychologistService {
    private readonly http = inject(HttpClient);

    listPsychologists(): Observable<Psicologo[]> {
        return this.http.get<Psicologo[]>(`${clinicalApiUrl}/psicologos`);
    }

    createPsychologist(request: PsicologoRequest): Observable<Psicologo> {
        return this.http.post<Psicologo>(`${clinicalApiUrl}/psicologos`, request);
    }

    updatePsychologist(id: number, request: PsicologoRequest): Observable<Psicologo> {
        return this.http.put<Psicologo>(`${clinicalApiUrl}/psicologos/${id}`, request);
    }

    deletePsychologist(id: number): Observable<void> {
        return this.http.delete<void>(`${clinicalApiUrl}/psicologos/${id}`);
    }
}
