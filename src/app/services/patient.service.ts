import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Paciente } from '../models/paciente.model';
import { PacienteRequest } from '../models/paciente-request.model';
import { clinicalApiUrl } from './clinical-api';

@Injectable({ providedIn: 'root' })
export class PatientService {
    private readonly http = inject(HttpClient);

    listPatients(): Observable<Paciente[]> {
        return this.http.get<Paciente[]>(`${clinicalApiUrl}/pacientes`);
    }

    listTreatmentPatients(): Observable<Paciente[]> {
        return this.http.get<Paciente[]>(`${clinicalApiUrl}/pacientes/en-tratamiento`);
    }

    createPatient(request: PacienteRequest): Observable<Paciente> {
        return this.http.post<Paciente>(`${clinicalApiUrl}/pacientes`, request);
    }

    updatePatient(id: number, request: PacienteRequest): Observable<Paciente> {
        return this.http.put<Paciente>(`${clinicalApiUrl}/pacientes/${id}`, request);
    }

    changePatientStatus(id: number, action: 'en-tratamiento' | 'alta' | 'activar'): Observable<void> {
        return this.http.post<void>(`${clinicalApiUrl}/pacientes/${id}/${action}`, {});
    }

    findPatientByIdNumber(cedula: string): Observable<Paciente> {
        return this.http.get<Paciente>(`${clinicalApiUrl}/pacientes/cedula/${encodeURIComponent(cedula)}`);
    }

    searchPatientsByLastName(apellidos: string): Observable<Paciente[]> {
        return this.http.get<Paciente[]>(`${clinicalApiUrl}/pacientes/apellidos/${encodeURIComponent(apellidos)}`);
    }
}
