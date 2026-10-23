import { afterNextRender, ChangeDetectorRef, Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { TableModule } from 'primeng/table';
import { DialogModule } from 'primeng/dialog';
import { AppointmentService } from '../../services/appointment.service';
import { PatientService } from '../../services/patient.service';
import { PsychologistService } from '../../services/psychologist.service';
import { Cita } from '../../models/cita.model';
import { CitaDetalle } from '../../models/cita-detalle.model';
import { CitaRequest } from '../../models/cita-request.model';
import { Paciente } from '../../models/paciente.model';
import { Psicologo } from '../../models/psicologo.model';
import { TooltipModule } from 'primeng/tooltip';
import { TagModule } from 'primeng/tag';
import { FloatLabelModule } from 'primeng/floatlabel';
import { UppercaseDirective } from '@/app/shared/directives/uppercase';

@Component({
    selector: 'app-appointments',
    standalone: true,
    imports: [CommonModule,
        FormsModule,
        ButtonModule,
        InputTextModule,
        SelectModule,
        TableModule,
        DialogModule,
        TooltipModule,
        TagModule,
        FloatLabelModule,
        UppercaseDirective,
    ],
    templateUrl: './appointments.html'
})
export class Appointments {
    private readonly appointmentService = inject(AppointmentService);
    private readonly patientService = inject(PatientService);
    private readonly psychologistService = inject(PsychologistService);
    private readonly changeDetector = inject(ChangeDetectorRef);
    appointments: Cita[] = [];
    patients: Paciente[] = [];
    treatmentPatients: Paciente[] = [];
    psychologists: Psicologo[] = [];
    detail: CitaDetalle | null = null;
    loading = true;
    lookupsLoading = true;
    editing = false;
    editingId: number | null = null;
    form: CitaRequest = this.emptyForm();

    constructor() {
        afterNextRender(() => {
            this.load();
            this.loadTreatmentPatients();
            this.loadLookups();
        });
    }
    load(): void {
        this.loading = true;
        this.appointmentService.listAppointments().subscribe({
            next: (items) => {
                this.appointments = items;
                this.changeDetector.markForCheck();
            },
            error: () => {
                this.loading = false;
                this.changeDetector.markForCheck();
            },
            complete: () => {
                this.loading = false;
                this.changeDetector.markForCheck();
            }
        });
    }

    loadTreatmentPatients(): void {
        this.loading = true;
        this.patientService.listTreatmentPatients().subscribe({
            next: (items) => {
                this.treatmentPatients = items; // ¡CORREGIDO AQUÍ! Antes decía this.patients
                this.changeDetector.markForCheck();
            },
            error: () => {
                this.loading = false;
                this.changeDetector.markForCheck();
            },
            complete: () => {
                this.loading = false;
                this.changeDetector.markForCheck();
            }
        });
    }


    private loadLookups(): void {
        this.lookupsLoading = true;
        forkJoin({
            patients: this.patientService.listPatients(),
            psychologists: this.psychologistService.listPsychologists()
        }).subscribe({
            next: ({ patients, psychologists }) => {
                this.patients = patients;
                this.psychologists = psychologists;
            },
            error: () => {
                this.lookupsLoading = false;
                this.changeDetector.markForCheck();
            },
            complete: () => {
                this.lookupsLoading = false;
                this.changeDetector.markForCheck();
            }
        });
    }
    startCreate(): void { this.editingId = null; this.form = this.emptyForm(); this.editing = true; }
    startEdit(item: Cita): void { this.editingId = item.idCit; this.form = { pacienteId: item.pacienteId, psicologoId: item.psicologoId, fechaCreacion: item.fechaCreacion, fechaCita: item.fechaCita, estado: item.estado, motivo: item.motivo, observacion: item.observacion, creadaPor: item.creadaPor }; this.editing = true; }
    save(): void {
        const request = this.editingId === null ? this.appointmentService.createAppointment(this.form) : this.appointmentService.updateAppointment(this.editingId, this.form);
        request.subscribe({
            next: () => {
                this.editing = false;
                this.changeDetector.markForCheck();
                this.load();
            }
        });
    }
    showDetail(item: Cita): void {
        this.appointmentService.getAppointmentDetail(item.idCit).subscribe((detail) => {
            this.detail = detail;
            this.changeDetector.markForCheck();
        });
    }
    confirm(item: Cita): void { this.appointmentService.confirmAppointment(item.idCit).subscribe(() => this.load()); }
    cancel(item: Cita): void { this.appointmentService.cancelAppointment(item.idCit).subscribe(() => this.load()); }
    patientName(id: number): string {
        const patient = this.patients.find((item) => item.idPa === id);
        return patient ? `${patient.nombres} ${patient.apellidos}` : `Paciente #${id}`;
    }
    psychologistName(id: number): string {
        const psychologist = this.psychologists.find((item) => item.id === id);
        return psychologist ? `${psychologist.nombres} ${psychologist.apellidos}` : `Psicólogo #${id}`;
    }
    private emptyForm(): CitaRequest { return { pacienteId: 0, psicologoId: 0, fechaCreacion: new Date().toISOString(), fechaCita: '', estado: 'PENDIENTE', motivo: '', observacion: '', creadaPor: '' }; }
}
