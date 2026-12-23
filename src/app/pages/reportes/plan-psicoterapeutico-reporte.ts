import { afterNextRender, ChangeDetectorRef, Component, inject, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { HttpErrorResponse } from '@angular/common/http';
import { of, switchMap } from 'rxjs';
import { ButtonModule } from 'primeng/button';
import { SelectModule } from 'primeng/select';
import { Paciente } from '../../models/paciente.model';
import { ClinicalHistoryPdfField, ClinicalHistoryPdfGroup, ClinicalHistoryPdfSection, ClinicalHistoryPdfService } from '../../services/clinical-history-pdf.service';
import { PatientDocumentsService, TreatmentPlan } from '../../services/patient-documents.service';
import { PatientService } from '../../services/patient.service';

interface PlanReporte {
    paciente: Paciente;
    plan: TreatmentPlan | null;
}

@Component({
    selector: 'app-plan-psicoterapeutico-reporte',
    standalone: true,
    imports: [CommonModule, FormsModule, ButtonModule, SelectModule],
    templateUrl: './plan-psicoterapeutico-reporte.html',
    styles: [
        `
            :host {
                display: block;
            }
            .report-page {
                display: grid;
                gap: 1.25rem;
                max-width: 1000px;
                margin: 0 auto;
                color: #292633;
            }
            .report-header,
            .report-viewer {
                overflow: hidden;
                border: 1px solid #e7e3ed;
                border-radius: 1rem;
                background: #fff;
                box-shadow: 0 5px 20px rgb(34 27 49 / 5%);
            }
            .report-heading {
                padding: 1.5rem;
                background: linear-gradient(110deg, #f8f6fc, #fff);
            }
            .report-eyebrow {
                color: #766696;
                font-size: 0.75rem;
                font-weight: 800;
                letter-spacing: 0.12em;
                text-transform: uppercase;
            }
            .report-title {
                margin: 0.25rem 0 0;
                color: #403653;
                font-size: clamp(1.35rem, 3vw, 1.8rem);
                font-weight: 800;
            }
            .report-description {
                margin: 0.5rem 0 0;
                color: #777280;
            }
            .report-toolbar {
                display: flex;
                flex-wrap: wrap;
                align-items: end;
                justify-content: space-between;
                gap: 1rem;
                padding: 1rem 1.5rem;
                border-top: 1px solid #e7e3ed;
            }
            .report-actions {
                display: flex;
                flex-wrap: wrap;
                gap: 0.6rem;
            }
            .report-message,
            .report-ready {
                display: flex;
                align-items: center;
                gap: 0.65rem;
                padding: 1rem 1.25rem;
                border: 1px solid #e7e3ed;
                border-radius: 0.75rem;
                background: #fff;
                color: #625e69;
            }
            .report-error {
                border-color: #f3c7c4;
                background: #fff8f7;
                color: #b42318;
            }
            .report-ready {
                border-color: #bbdfc8;
                background: #f4fbf6;
                color: #28643a;
            }
            .report-viewer-header {
                padding: 0.85rem 1.25rem;
                border-bottom: 1px solid #e7e3ed;
            }
            .report-viewer-header h2 {
                margin: 0.15rem 0 0;
                color: #403653;
                font-size: 0.95rem;
            }
            .report-frame {
                display: block;
                width: 100%;
                height: min(75vh, 820px);
                border: 0;
                background: #f1f0f4;
            }
            @media (max-width: 650px) {
                .report-toolbar {
                    align-items: stretch;
                }
                .report-actions {
                    display: grid;
                    grid-template-columns: 1fr;
                }
            }
        `
    ]
})
export class PlanPsicoterapeuticoReportePage implements OnDestroy {
    private readonly patientService = inject(PatientService);
    private readonly patientDocumentsService = inject(PatientDocumentsService);
    private readonly reportService = inject(ClinicalHistoryPdfService);
    private readonly changeDetector = inject(ChangeDetectorRef);
    private readonly sanitizer = inject(DomSanitizer);

    patients: Paciente[] = [];
    selectedPatientId: number | null = null;
    report: PlanReporte | null = null;
    loadingPatients = true;
    loadingReport = false;
    errorMessage = '';
    reportUrl: SafeResourceUrl | null = null;
    private reportObjectUrl: string | null = null;

    constructor() {
        afterNextRender(() => {
            this.patientService.listPatients().subscribe({
                next: (patients) => {
                    this.patients = patients;
                    this.loadingPatients = false;
                    this.changeDetector.markForCheck();
                },
                error: (error: unknown) => {
                    this.loadingPatients = false;
                    this.errorMessage = this.getErrorMessage(error, 'No se pudo cargar la lista de pacientes.');
                    this.changeDetector.markForCheck();
                }
            });
        });
    }

    onPatientChange(patientId: number | null): void {
        this.clearReport();
        this.errorMessage = '';
        this.selectedPatientId = patientId;
        if (patientId === null) {
            this.loadingReport = false;
            return;
        }

        const patient = this.patients.find((item) => item.idPa === patientId);
        if (!patient) {
            this.errorMessage = 'No se encontró el paciente seleccionado.';
            this.changeDetector.markForCheck();
            return;
        }

        this.loadingReport = true;
        this.patientDocumentsService
            .listTreatmentPlanSummaries(patientId)
            .pipe(switchMap((documents) => (documents.length ? this.patientDocumentsService.getTreatmentPlan(documents[0].id) : of(null))))
            .subscribe({
                next: (plan) => {
                    if (this.selectedPatientId !== patientId) return;
                    this.report = { paciente: patient, plan };
                    this.updateReport();
                    this.changeDetector.markForCheck();
                },
                error: (error: unknown) => {
                    if (this.selectedPatientId !== patientId) return;
                    this.errorMessage = this.getErrorMessage(error, 'No se pudo cargar el plan psicoterapéutico.');
                    this.loadingReport = false;
                    this.changeDetector.markForCheck();
                },
                complete: () => {
                    if (this.selectedPatientId === patientId) {
                        this.loadingReport = false;
                        this.changeDetector.markForCheck();
                    }
                }
            });
    }

    updateReport(): void {
        if (!this.report) return;
        this.clearReportUrl();
        this.reportObjectUrl = URL.createObjectURL(this.createReportHtml());
        this.reportUrl = this.sanitizer.bypassSecurityTrustResourceUrl(this.reportObjectUrl);
    }

    clearReport(): void {
        this.clearReportUrl();
        this.report = null;
    }

    private clearReportUrl(): void {
        if (this.reportObjectUrl) URL.revokeObjectURL(this.reportObjectUrl);
        this.reportObjectUrl = null;
        this.reportUrl = null;
    }

    printReport(): void {
        if (!this.report) return;
        const reportWindow = window.open('', '_blank');
        if (!reportWindow) {
            this.errorMessage = 'El navegador bloqueó la ventana del reporte. Habilita las ventanas emergentes e inténtalo de nuevo.';
            this.changeDetector.markForCheck();
            return;
        }
        void this.createReportHtml()
            .text()
            .then((html) => {
                reportWindow.document.open();
                reportWindow.document.write(html);
                reportWindow.document.close();
                setTimeout(() => {
                    if (reportWindow.closed) return;
                    reportWindow.focus();
                    reportWindow.print();
                }, 250);
            })
            .catch(() => {
                reportWindow.close();
                this.errorMessage = 'No se pudo preparar el plan imprimible. Inténtalo de nuevo.';
                this.changeDetector.markForCheck();
            });
    }

    ngOnDestroy(): void {
        this.clearReport();
    }

    private createReportHtml(): Blob {
        if (!this.report) throw new Error('No hay un plan psicoterapéutico cargado para generar el reporte.');

        const { paciente, plan } = this.report;
        const patientName = `${paciente.nombres} ${paciente.apellidos}`.trim();
        const age = this.calculateAge(paciente.fechaNacimiento);
        const generalFields: ClinicalHistoryPdfField[] = [
            { label: 'Paciente', value: patientName },
            { label: 'Cédula', value: paciente.cedula || 'No registrada' },
            { label: 'Edad', value: age ? `${age} años` : 'No registrada' },
            { label: 'Fecha de nacimiento', value: paciente.fechaNacimiento || 'No registrada' },
            { label: 'Teléfono', value: paciente.telefono || 'No registrado' },
            { label: 'Correo', value: paciente.email || 'No registrado' },
            { label: 'Dirección', value: paciente.direccion || 'No registrada', wide: true }
        ];

        if (age !== '' && Number(age) < 18 && paciente.responsable) {
            generalFields.push(
                {
                    label: `Representante · ${paciente.parentescoResponsable || 'Parentesco no registrado'}`,
                    value: `${paciente.responsable.nombres} ${paciente.responsable.apellidos}`.trim()
                },
                { label: 'Cédula del representante', value: paciente.responsable.cedula || 'No registrada' },
                { label: 'Teléfono del representante', value: paciente.responsable.telefono || 'No registrado' }
            );
        }

        const planFields: ClinicalHistoryPdfField[] = plan
            ? [
                  { label: 'Fecha de primera sesión', value: this.formatDate(plan.fechaPrimeraSesion) || 'No registrada' },
                  { label: 'Fecha de historia clínica', value: this.formatDate(plan.fechaHistoriaClinica) || 'No registrada' },
                  { label: 'Impresión diagnóstica', value: plan.impresionDiagnostica || 'No registrada', wide: true },
                  { label: 'Motivo de consulta', value: plan.motivoConsulta || 'No registrado', wide: true },
                  { label: 'Objetivo del plan', value: plan.objetivoPlan || 'No registrado', wide: true }
              ]
            : [{ label: 'Estado', value: 'No hay un plan psicoterapéutico guardado para este paciente.', wide: true }];

        const sessionGroups: ClinicalHistoryPdfGroup[] = plan?.sesiones.length
            ? plan.sesiones.map((session) => ({
                  title: `Sesión ${session.numeroSesion}${session.titulo ? ` · ${session.titulo}` : ''}`,
                  fields: [
                      { label: 'Mes programado', value: this.formatDate(session.mesProgramado) || 'No registrado' },
                      { label: 'Participantes', value: session.participantes || 'No registrados' },
                      { label: 'Objetivo', value: session.objetivo || 'No registrado', wide: true },
                      { label: 'Actividades', value: session.actividades || 'No registradas', wide: true },
                      { label: 'Indicadores de avance', value: session.indicadores || 'No registrados', wide: true }
                  ]
              }))
            : [{ title: 'Sesiones', fields: [{ label: 'Estado', value: 'No hay sesiones registradas.', wide: true }] }];

        const sections: ClinicalHistoryPdfSection[] = [
            { title: 'Datos del paciente', fields: generalFields },
            { title: 'Plan psicoterapéutico', fields: planFields },
            { title: 'Sesiones planificadas', fields: [], groups: sessionGroups }
        ];
        return this.reportService.generateHtml('REPORTE DE PLAN PSICOTERAPÉUTICO', patientName, paciente.cedula || 'No registrada', 'No aplica', 'Psicoinner NS', sections, 'Datos del paciente');
    }

    private calculateAge(birthDate: string): string {
        if (!birthDate) return '';
        const date = new Date(`${birthDate}T00:00:00`);
        if (Number.isNaN(date.getTime())) return '';
        const today = new Date();
        let age = today.getFullYear() - date.getFullYear();
        const beforeBirthday = today.getMonth() < date.getMonth() || (today.getMonth() === date.getMonth() && today.getDate() < date.getDate());
        if (beforeBirthday) age--;
        return age >= 0 ? String(age) : '';
    }

    private formatDate(value: string | null | undefined): string {
        if (!value) return '';
        const date = new Date(value);
        return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat('es-EC', { dateStyle: 'medium' }).format(date);
    }

    private getErrorMessage(error: unknown, fallback: string): string {
        if (error instanceof HttpErrorResponse && typeof error.error?.message === 'string') {
            return error.error.message;
        }
        return fallback;
    }
}
