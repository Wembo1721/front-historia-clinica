import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { clinicalApiUrl } from './clinical-api';

export interface PatientDocument<T> {
    id: number;
    pacienteId: number;
    responsableId: number | null;
    psicologoId: number | null;
    datos: T;
    creadoEn: string;
    actualizadoEn: string;
}

export interface PatientDocumentRequest<T> {
    pacienteId: number;
    psicologoId: number | null;
    datos: T;
}

@Injectable({ providedIn: 'root' })
export class PatientDocumentsService {
    private readonly http = inject(HttpClient);

    listClinicalForms<T>(patientId: number): Observable<PatientDocument<T>[]> {
        return this.http.get<PatientDocument<T>[]>(`${clinicalApiUrl}/fichas-clinicas/paciente/${patientId}`);
    }

    createClinicalForm<T>(request: PatientDocumentRequest<T>): Observable<PatientDocument<T>> {
        return this.http.post<PatientDocument<T>>(`${clinicalApiUrl}/fichas-clinicas`, request);
    }

    updateClinicalForm<T>(id: number, datos: T): Observable<PatientDocument<T>> {
        return this.http.put<PatientDocument<T>>(`${clinicalApiUrl}/fichas-clinicas/${id}`, { datos });
    }

    listTreatmentPlans<T>(patientId: number): Observable<PatientDocument<T>[]> {
        return this.http.get<PatientDocument<T>[]>(`${clinicalApiUrl}/planes-psicoterapeuticos/paciente/${patientId}`);
    }

    createTreatmentPlan<T>(request: PatientDocumentRequest<T>): Observable<PatientDocument<T>> {
        return this.http.post<PatientDocument<T>>(`${clinicalApiUrl}/planes-psicoterapeuticos`, request);
    }

    updateTreatmentPlan<T>(id: number, datos: T): Observable<PatientDocument<T>> {
        return this.http.put<PatientDocument<T>>(`${clinicalApiUrl}/planes-psicoterapeuticos/${id}`, { datos });
    }
}
