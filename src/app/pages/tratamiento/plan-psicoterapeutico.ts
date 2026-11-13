import { afterNextRender, Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { SelectModule } from 'primeng/select';
import { TextareaModule } from 'primeng/textarea';
import { HttpErrorResponse } from '@angular/common/http';
import { MessageService } from 'primeng/api';
import { ToastModule } from 'primeng/toast';
import { of, switchMap } from 'rxjs';
import { Paciente } from '../../models/paciente.model';
import { PatientService } from '../../services/patient.service';
import {
    PatientDocumentsService,
    TreatmentPlan,
    TreatmentPlanRequest
} from '../../services/patient-documents.service';

interface PlanSesion {
    id: number;
    pacienteId: number;
    numeroSesion: number;
    mes: string;
    nombre: string;
    participantes: string;
    objetivo: string;
    actividades: string;
    indicadores: string;
}

type PlanSesionForm = Omit<PlanSesion, 'id' | 'pacienteId' | 'numeroSesion'>;

interface PlanCabecera {
    nombrePaciente: string;
    cedulaPaciente: string;
    edad: string;
    nombreRepresentante: string;
    cedulaRepresentante: string;
    motivoConsulta: string;
    objetivoPlan: string;
    fechaPrimeraSesion: string;
    fechaHistoriaClinica: string;
    impresionDiagnostica: string;
}

@Component({
    selector: 'app-tratamiento',
    standalone: true,
    imports: [CommonModule, FormsModule, ButtonModule, DialogModule, SelectModule, TextareaModule, ToastModule],
    providers: [MessageService],
    templateUrl: './plan-psicoterapeutico.html',
    styles: [`
        :host { display: block; }
        .plan-sheet { width: 100%; max-width: 1280px; margin: 0 auto; overflow: visible; border: 1px solid #e1deea; border-radius: 1rem; background: #fff; box-shadow: 0 8px 28px rgb(34 27 49 / 6%); }
        .plan-title { margin: 0; padding: 1.1rem 1rem; border-bottom: 1px solid #e1deea; background: #fbfaff; color: #403653; text-align: left; }
        .plan-title h1 { margin: 0.25rem 0 0.35rem; font-size: clamp(1.25rem, 3vw, 1.7rem); font-weight: 800; line-height: 1.2; }
        .plan-title p { margin: 0; color: #706b7a; font-size: 0.9rem; }
        .plan-eyebrow { color: #68578c; font-size: 0.75rem; font-weight: 700; letter-spacing: 0.12em; text-transform: uppercase; }
        .plan-tools { display: flex; flex-wrap: wrap; align-items: end; justify-content: space-between; gap: 1rem; padding: 1rem; border-bottom: 1px solid #e1deea; }
        .plan-header { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); }
        .plan-field { min-width: 0; padding: 0.65rem 0.75rem; border-right: 1px solid #cbd2d0; border-bottom: 1px solid #cbd2d0; }
        .plan-field:nth-child(4n) { border-right: 0; }
        .plan-field.wide { grid-column: 1 / -1; border-right: 0; }
        .plan-label { display: block; margin-bottom: 0.3rem; color: #34313c; font-size: 0.77rem; font-weight: 700; }
        .plan-control { width: 100%; min-height: 2.4rem; padding: 0.45rem 0.55rem; border: 1px solid #c5c1ce; border-radius: 2px; background: #fff; color: #24232a; font: inherit; }
        textarea.plan-control { min-height: 5rem; resize: vertical; }
        .plan-table-wrap { overflow-x: auto; }
        .plan-table { width: 100%; min-width: 800px; border-collapse: collapse; table-layout: fixed; }
        .plan-table th, .plan-table td { border: 1px solid #cbd2d0; padding: 0.6rem; text-align: left; vertical-align: top; overflow-wrap: anywhere; }
        .plan-table th { background: #356b58; color: #fff; font-size: 0.75rem; }
        .plan-table td { color: #313a37; font-size: 0.78rem; line-height: 1.45; white-space: pre-line; }
        .plan-table tbody tr:nth-child(even) { background: #f3f6f5; }
        .empty-plan { padding: 2rem 1rem; color: #687571; text-align: center; }
        .month-title { margin: 0; padding: 0.75rem; border-top: 1px solid #e1deea; border-bottom: 1px solid #e1deea; background: #fbfaff; color: #403653; font-size: 0.95rem; font-weight: 800; text-transform: capitalize; }
        @media (max-width: 760px) {
            .plan-header { grid-template-columns: repeat(2, minmax(0, 1fr)); }
            .plan-field:nth-child(4n) { border-right: 1px solid #cbd2d0; }
            .plan-field:nth-child(2n) { border-right: 0; }
            .plan-tools { align-items: stretch; }
        }
        @media (max-width: 420px) {
            .plan-sheet { border-radius: 0.75rem; }
            .plan-title, .plan-tools { padding: 0.75rem; }
            .plan-header { grid-template-columns: 1fr; }
            .plan-field, .plan-field:nth-child(2n), .plan-field:nth-child(4n) { border-right: 0; }
            .plan-field.wide { grid-column: auto; }
        }
        @media print {
            .no-print { display: none !important; }
            .plan-sheet { max-width: none; border: 0; border-radius: 0; box-shadow: none; }
            .plan-title, .plan-table th { print-color-adjust: exact; -webkit-print-color-adjust: exact; }
            .plan-control { border: 0; padding-left: 0; }
            textarea.plan-control { min-height: 2rem; }
            .plan-table-wrap { overflow: visible; }
            .plan-table { min-width: 0; }
        }
    `]
})
export class Tratamiento {
    private readonly patientService = inject(PatientService);
    private readonly patientDocumentsService = inject(PatientDocumentsService);
    private readonly messageService = inject(MessageService);

    patients: Paciente[] = [];
    selectedPatientId: number | null = null;
    sessions: PlanSesion[] = [];
    readonly loadingPlan = signal(false);
    readonly saving = signal(false);
    loadError = '';
    readonly plan: PlanCabecera = this.emptyPlan();
    private readonly planByPatient: Record<number, PlanCabecera> = {};
    private loadedPlanPatientId: number | null = null;
    private planDocumentId: number | null = null;
    editing = false;
    editingId: number | null = null;
    form: PlanSesionForm = this.emptyForm();
    private nextSessionId = -1;

    get selectedPatient(): Paciente | undefined {
        return this.patients.find((patient) => patient.idPa === this.selectedPatientId);
    }

    get selectedPatientIsMinor(): boolean {
        const age = this.calculateAge(this.selectedPatient?.fechaNacimiento ?? '');
        return age !== '' && Number(age) < 18;
    }

    get patientSessions(): PlanSesion[] {
        return this.sessions.filter((session) => session.pacienteId === this.selectedPatientId);
    }

    get patientMonths(): string[] {
        return [...new Set(this.patientSessions.map((session) => session.mes))].sort();
    }

    sessionsForMonth(month: string): PlanSesion[] {
        return this.patientSessions.filter((session) => session.mes === month);
    }

    monthLabel(month: string): string {
        const [year, value] = month.split('-').map(Number);
        return new Date(year, value - 1, 1).toLocaleDateString('es-EC', { month: 'long', year: 'numeric' });
    }

    constructor() {
        afterNextRender(() => {
            this.patientService.listPatients().subscribe({
                next: (patients) => this.patients = patients
            });
        });
    }

    startCreate(): void {
        if (this.selectedPatientId === null || this.loadingPlan() || this.loadError) return;
        this.editingId = null;
        this.form = this.emptyForm();
        this.form.mes = this.currentMonth();
        this.form.nombre = '';
        if (this.selectedPatient) {
            this.form.participantes = `${this.selectedPatient.nombres} ${this.selectedPatient.apellidos}`;
        }
        this.editing = true;
    }

    startEdit(session: PlanSesion): void {
        if (this.saving() || this.loadingPlan() || this.loadError) return;
        this.editingId = session.id;
        this.form = {
            mes: session.mes,
            nombre: session.nombre,
            participantes: session.participantes,
            objetivo: session.objetivo,
            actividades: session.actividades,
            indicadores: session.indicadores
        };
        this.editing = true;
    }

    save(): void {
        const patientId = this.selectedPatientId;
        if (patientId === null || this.saving() || this.loadingPlan() || this.loadError) return;

        const nextSessions = this.editingId === null
            ? [...this.sessions, {
                id: this.nextSessionId--,
                pacienteId: patientId,
                numeroSesion: this.patientSessions.length + 1,
                ...this.form
            }]
            : this.sessions.map((session) => session.id === this.editingId
                && session.pacienteId === patientId
                ? { ...session, ...this.form }
                : session);
        this.persistPlan(patientId, nextSessions, true);
    }

    savePlan(): void {
        const patientId = this.selectedPatientId;
        if (patientId === null || this.saving() || this.loadingPlan() || this.loadError) return;
        this.persistPlan(patientId, this.patientSessions, false);
    }

    private emptyForm(): PlanSesionForm {
        return { mes: this.currentMonth(), nombre: '', participantes: '', objetivo: '', actividades: '', indicadores: '' };
    }

    onPatientChange(patientId: number | null): void {
        if (this.loadedPlanPatientId !== null) {
            this.planByPatient[this.loadedPlanPatientId] = { ...this.plan };
        }
        this.loadedPlanPatientId = patientId;
        this.planDocumentId = null;
        this.loadError = '';
        Object.assign(this.plan, patientId === null
            ? this.emptyPlan()
            : this.planByPatient[patientId] ?? this.emptyPlan());
        const patient = this.patients.find((item) => item.idPa === patientId);
        if (patientId === null || !patient) {
            this.loadingPlan.set(false);
            return;
        }
        this.populatePatientData(patient);

        this.loadingPlan.set(true);
        this.patientDocumentsService.listTreatmentPlanSummaries(patientId).pipe(
            switchMap((documents) => documents.length
                ? this.patientDocumentsService.getTreatmentPlan(documents[0].id)
                : of(null))
        ).subscribe({
            next: (document) => {
                if (this.selectedPatientId !== patientId) return;
                if (document) this.loadPlanDocument(document, patientId);
            },
            error: (error: unknown) => {
                if (this.selectedPatientId === patientId) {
                    this.loadError = this.errorMessage(error, 'No se pudo cargar el plan guardado.');
                    this.messageService.add({
                        severity: 'error',
                        summary: 'Error al cargar',
                        detail: this.loadError
                    });
                    this.loadingPlan.set(false);
                }
            },
            complete: () => {
                if (this.selectedPatientId === patientId) this.loadingPlan.set(false);
            }
        });
    }

    printPlan(): void {
        window.print();
    }

    private currentMonth(): string {
        const now = new Date();
        return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    }

    sessionLabel(session: PlanSesion): string {
        const title = session.nombre.trim();
        const numberPrefix = new RegExp(`^${session.numeroSesion}\\s*[.\\-:]?\\s*`);
        return numberPrefix.test(title) ? title : `${session.numeroSesion}. ${title}`;
    }

    private persistPlan(patientId: number, sessions: PlanSesion[], closeEditor: boolean): void {
        this.saving.set(true);
        const request = this.planRequest(patientId, sessions);
        const planDocumentId = this.planDocumentId;
        const isCreatingDocument = planDocumentId === null;
        const isCreatingSession = closeEditor && this.editingId === null;
        const saveRequest = planDocumentId === null
            ? this.patientDocumentsService.createTreatmentPlan(request)
            : this.patientDocumentsService.updateTreatmentPlan(planDocumentId, request);

        saveRequest.subscribe({
            next: (document) => {
                if (this.selectedPatientId !== patientId) return;
                this.loadPlanDocument(document, patientId);
                this.planByPatient[patientId] = { ...this.plan };
                this.messageService.add({
                    severity: 'success',
                    summary: closeEditor
                        ? isCreatingSession ? 'Sesión creada' : 'Sesión actualizada'
                        : isCreatingDocument ? 'Plan creado' : 'Plan actualizado',
                    detail: closeEditor
                        ? isCreatingSession
                            ? 'La sesión se agregó correctamente al plan.'
                            : 'Los cambios de la sesión se guardaron correctamente.'
                        : 'Los datos del plan psicoterapéutico se guardaron correctamente.'
                });
                if (closeEditor) this.editing = false;
            },
            error: (error: unknown) => {
                if (this.selectedPatientId === patientId) {
                    this.messageService.add({
                        severity: 'error',
                        summary: 'Error al guardar',
                        detail: this.errorMessage(error, 'No se pudo guardar el plan ni la sesión.')
                    });
                }
                this.saving.set(false);
            },
            complete: () => this.saving.set(false)
        });
    }

    private loadPlanDocument(document: TreatmentPlan, patientId: number): void {
        this.planDocumentId = document.id;
        this.plan.motivoConsulta = document.motivoConsulta ?? '';
        this.plan.objetivoPlan = document.objetivoPlan ?? '';
        this.plan.fechaPrimeraSesion = document.fechaPrimeraSesion ?? '';
        this.plan.fechaHistoriaClinica = document.fechaHistoriaClinica ?? '';
        this.plan.impresionDiagnostica = document.impresionDiagnostica ?? '';
        const patient = this.patients.find((item) => item.idPa === patientId);
        if (patient) this.populatePatientData(patient);
        this.planByPatient[patientId] = { ...this.plan };
        const sessions: PlanSesion[] = document.sesiones.map((session) => ({
            id: session.id,
            pacienteId: patientId,
            numeroSesion: session.numeroSesion,
            mes: session.mesProgramado.slice(0, 7),
            nombre: session.titulo,
            participantes: session.participantes,
            objetivo: session.objetivo,
            actividades: session.actividades,
            indicadores: session.indicadores
        }));
        this.sessions = [...this.sessions.filter((session) => session.pacienteId !== patientId), ...sessions];
        this.nextSessionId = -1;
    }

    private planRequest(patientId: number, sessions: PlanSesion[]): TreatmentPlanRequest {
        return {
            pacienteId: patientId,
            psicologoId: null,
            motivoConsulta: this.plan.motivoConsulta,
            objetivoPlan: this.plan.objetivoPlan,
            fechaPrimeraSesion: this.plan.fechaPrimeraSesion || null,
            fechaHistoriaClinica: this.plan.fechaHistoriaClinica || null,
            impresionDiagnostica: this.plan.impresionDiagnostica,
            sesiones: sessions.map((session) => ({
                id: session.id > 0 ? session.id : null,
                numeroSesion: session.numeroSesion,
                mesProgramado: `${session.mes}-01`,
                titulo: session.nombre,
                participantes: session.participantes,
                objetivo: session.objetivo,
                actividades: session.actividades,
                indicadores: session.indicadores
            }))
        };
    }

    private populatePatientData(patient: Paciente): void {
        const age = this.calculateAge(patient.fechaNacimiento);
        this.plan.nombrePaciente = `${patient.nombres} ${patient.apellidos}`.trim();
        this.plan.cedulaPaciente = patient.cedula || '';
        this.plan.edad = age;
        if (age !== '' && Number(age) < 18 && patient.responsable) {
            this.plan.nombreRepresentante = `${patient.responsable.nombres} ${patient.responsable.apellidos}`.trim();
            this.plan.cedulaRepresentante = patient.responsable.cedula;
        } else {
            this.plan.nombreRepresentante = '';
            this.plan.cedulaRepresentante = '';
        }
    }

    private errorMessage(error: unknown, fallback: string): string {
        if (error instanceof HttpErrorResponse && typeof error.error?.message === 'string') {
            return error.error.message;
        }
        return fallback;
    }

    private calculateAge(birthDate: string): string {
        if (!birthDate) return '';
        const birth = new Date(birthDate);
        if (Number.isNaN(birth.getTime())) return '';
        const now = new Date();
        let age = now.getFullYear() - birth.getFullYear();
        if (now.getMonth() < birth.getMonth()
            || (now.getMonth() === birth.getMonth() && now.getDate() < birth.getDate())) age--;
        return String(age);
    }

    private emptyPlan(): PlanCabecera {
        return {
            nombrePaciente: '', cedulaPaciente: '', edad: '', nombreRepresentante: '',
            cedulaRepresentante: '', motivoConsulta: '', objetivoPlan: '', fechaPrimeraSesion: '',
            fechaHistoriaClinica: '', impresionDiagnostica: ''
        };
    }
}