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

export interface PatientDocumentSummary {
    id: number;
    pacienteId: number;
    responsableId: number | null;
    psicologoId: number | null;
    creadoEn: string;
    actualizadoEn: string;
}

export interface PatientDocumentRequest<T> {
    pacienteId: number;
    psicologoId: number | null;
    datos: T;
}

export interface TreatmentPlanSession {
    id: number;
    numeroSesion: number;
    mesProgramado: string;
    titulo: string;
    participantes: string;
    objetivo: string;
    actividades: string;
    indicadores: string;
}

export interface TreatmentPlan {
    id: number;
    pacienteId: number;
    psicologoId: number | null;
    fechaPrimeraSesion: string | null;
    fechaHistoriaClinica: string | null;
    motivoConsulta: string | null;
    objetivoPlan: string | null;
    impresionDiagnostica: string | null;
    creadoEn: string;
    actualizadoEn: string;
    sesiones: TreatmentPlanSession[];
}

export interface TreatmentPlanSessionRequest {
    id: number | null;
    numeroSesion: number;
    mesProgramado: string;
    titulo: string;
    participantes: string;
    objetivo: string;
    actividades: string;
    indicadores: string;
}

export interface TreatmentPlanRequest {
    pacienteId: number;
    psicologoId: number | null;
    fechaPrimeraSesion: string | null;
    fechaHistoriaClinica: string | null;
    motivoConsulta: string;
    objetivoPlan: string;
    impresionDiagnostica: string;
    sesiones: TreatmentPlanSessionRequest[];
}

@Injectable({ providedIn: 'root' })
export class PatientDocumentsService {
    private readonly http = inject(HttpClient);

    listClinicalForms<T>(patientId: number): Observable<PatientDocument<T>[]> {
        return this.http.get<PatientDocument<T>[]>(`${clinicalApiUrl}/fichas-clinicas/paciente/${patientId}`);
    }

    listClinicalFormSummaries(patientId: number): Observable<PatientDocumentSummary[]> {
        return this.http.get<PatientDocumentSummary[]>(`${clinicalApiUrl}/fichas-clinicas/paciente/${patientId}/resumen`);
    }

    getClinicalForm<T>(id: number): Observable<PatientDocument<T>> {
        return this.http.get<PatientDocument<T>>(`${clinicalApiUrl}/fichas-clinicas/${id}`);
    }

    createClinicalForm<T>(request: PatientDocumentRequest<T>): Observable<PatientDocument<T>> {
        return this.http.post<PatientDocument<T>>(`${clinicalApiUrl}/fichas-clinicas`, request);
    }

    updateClinicalForm<T>(id: number, datos: T): Observable<PatientDocument<T>> {
        return this.http.put<PatientDocument<T>>(`${clinicalApiUrl}/fichas-clinicas/${id}`, { datos });
    }

    listTreatmentPlanSummaries(patientId: number): Observable<PatientDocumentSummary[]> {
        return this.http.get<PatientDocumentSummary[]>(`${clinicalApiUrl}/planes-psicoterapeuticos/paciente/${patientId}/resumen`);
    }

    getTreatmentPlan(id: number): Observable<TreatmentPlan> {
        return this.http.get<TreatmentPlan>(`${clinicalApiUrl}/planes-psicoterapeuticos/${id}`);
    }

    createTreatmentPlan(request: TreatmentPlanRequest): Observable<TreatmentPlan> {
        return this.http.post<TreatmentPlan>(`${clinicalApiUrl}/planes-psicoterapeuticos`, request);
    }

    updateTreatmentPlan(id: number, request: TreatmentPlanRequest): Observable<TreatmentPlan> {
        return this.http.put<TreatmentPlan>(`${clinicalApiUrl}/planes-psicoterapeuticos/${id}`, request);
    }
}
