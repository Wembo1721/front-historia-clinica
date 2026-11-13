import { afterNextRender, ChangeDetectorRef, Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { HttpErrorResponse } from '@angular/common/http';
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
import { AuthService } from '@/app/auth/auth.service';
import { MessageService } from 'primeng/api';
import { ToastModule } from 'primeng/toast';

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
        ToastModule,
        UppercaseDirective,
    ],
    providers: [MessageService],
    templateUrl: './appointments.html'
})
export class Appointments {
    private readonly appointmentService = inject(AppointmentService);
    private readonly patientService = inject(PatientService);
    private readonly psychologistService = inject(PsychologistService);
    private readonly changeDetector = inject(ChangeDetectorRef);
    private readonly auth = inject(AuthService);
    private readonly messageService = inject(MessageService);
    readonly userName = this.auth.userName;
    appointments: Cita[] = [];
    patients: Paciente[] = [];
    treatmentPatients: Paciente[] = [];
    psychologists: Psicologo[] = [];
    detail: CitaDetalle | null = null;
    appointmentsLoading = false;
    appointmentsLoadError = '';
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
        this.appointmentsLoading = true;
        this.appointmentsLoadError = '';
        this.appointmentService.listAppointments().subscribe({
            next: (items) => {
                this.appointments = items;
                this.changeDetector.markForCheck();
            },
            error: () => {
                this.loading = false;
                this.appointmentsLoading = false;
                this.appointmentsLoadError = 'No se pudieron cargar las citas existentes para validar el horario.';
                this.changeDetector.markForCheck();
            },
            complete: () => {
                this.loading = false;
                this.appointmentsLoading = false;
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
    startCreate(): void {
        this.editingId = null;
        this.form = this.emptyForm();
        this.editing = true;
        this.load();
    }

    startEdit(item: Cita): void {
        this.editingId = item.idCit;
        this.form = {
            pacienteId: item.pacienteId,
            psicologoId: item.psicologoId,
            fechaCreacion: item.fechaCreacion,
            fechaCita: item.fechaCita.slice(0, 16),
            estado: item.estado,
            motivo: item.motivo,
            observacion: item.observacion,
            creadaPor: this.userName()
        };
        this.editing = true;
        this.load();
    }

    get appointmentsForSelectedDate(): Cita[] {
        if (!this.form.psicologoId || !this.form.fechaCita) return [];
        const selectedDate = this.form.fechaCita.slice(0, 10);
        return this.appointments
            .filter((appointment) =>
                appointment.psicologoId === this.form.psicologoId &&
                appointment.estado?.toUpperCase() !== 'CANCELADA' &&
                appointment.fechaCita.startsWith(selectedDate)
            )
            .sort((left, right) => left.fechaCita.localeCompare(right.fechaCita));
    }

    get appointmentConflict(): Cita | undefined {
        if (!this.form.psicologoId || this.form.fechaCita.length < 16) return undefined;
        const selectedDateTime = this.form.fechaCita.slice(0, 16);
        return this.appointments.find((appointment) =>
            appointment.idCit !== this.editingId &&
            appointment.psicologoId === this.form.psicologoId &&
            appointment.estado?.toUpperCase() !== 'CANCELADA' &&
            appointment.fechaCita.slice(0, 16) === selectedDateTime
        );
    }

    get appointmentValidationMessage(): string {
        if (this.appointmentsLoading || this.appointmentsLoadError || this.form.fechaCita.length < 16) return '';
        return this.appointmentConflict
            ? 'Este psicólogo ya tiene una cita reservada para esa fecha y hora.'
            : '';
    }

    save(): void {
        if (
            !this.form.fechaCita ||
            this.form.fechaCita.length < 16 ||
            this.appointmentsLoading ||
            !!this.appointmentsLoadError ||
            !!this.appointmentConflict
        ) return;

        const requestBody = {
            ...this.form,
            fechaCita: this.form.fechaCita.length === 16 ? `${this.form.fechaCita}:00` : this.form.fechaCita
        };
        const appointmentId = this.editingId;
        const isEditing = appointmentId !== null;
        const request = appointmentId === null
            ? this.appointmentService.createAppointment(requestBody)
            : this.appointmentService.updateAppointment(appointmentId, requestBody);
        request.subscribe({
            next: () => {
                this.messageService.add({
                    severity: 'success',
                    summary: isEditing ? 'Cita actualizada' : 'Cita creada',
                    detail: isEditing
                        ? 'Los cambios de la cita se guardaron correctamente.'
                        : 'La cita se reservó correctamente.'
                });
                this.editing = false;
                this.changeDetector.markForCheck();
                this.load();
            },
            error: (error: HttpErrorResponse) => {
                this.messageService.add({
                    severity: 'error',
                    summary: 'No se pudo guardar la cita',
                    detail: this.errorMessage(error) ?? 'Verifica los datos e inténtalo nuevamente.'
                });
                this.changeDetector.markForCheck();
            }
        });
    }

    appointmentTime(appointment: Cita): string {
        return appointment.fechaCita.slice(11, 16);
    }

    private errorMessage(error: HttpErrorResponse): string | null {
        const message = error.error?.message;
        return typeof message === 'string' ? message : null;
    }
    showDetail(item: Cita): void {
        this.appointmentService.getAppointmentDetail(item.idCit).subscribe((detail) => {
            this.detail = detail;
            this.changeDetector.markForCheck();
        });
    }
    confirm(item: Cita): void {
        this.appointmentService.confirmAppointment(item.idCit).subscribe({
            next: () => {
                this.messageService.add({
                    severity: 'success',
                    summary: 'Cita confirmada',
                    detail: 'La cita se confirmó correctamente.'
                });
                this.load();
            },
            error: () => this.messageService.add({
                severity: 'error',
                summary: 'No se pudo confirmar',
                detail: 'No se pudo confirmar la cita. Inténtalo nuevamente.'
            })
        });
    }

    cancel(item: Cita): void {
        this.appointmentService.cancelAppointment(item.idCit).subscribe({
            next: () => {
                this.messageService.add({
                    severity: 'success',
                    summary: 'Cita cancelada',
                    detail: 'La cita se canceló correctamente.'
                });
                this.load();
            },
            error: () => this.messageService.add({
                severity: 'error',
                summary: 'No se pudo cancelar',
                detail: 'No se pudo cancelar la cita. Inténtalo nuevamente.'
            })
        });
    }
    patientName(id: number): string {
        const patient = this.patients.find((item) => item.idPa === id);
        return patient ? `${patient.nombres} ${patient.apellidos}` : `Paciente #${id}`;
    }
    psychologistName(id: number): string {
        const psychologist = this.psychologists.find((item) => item.id === id);
        return psychologist ? `${psychologist.nombres} ${psychologist.apellidos}` : `Psicólogo #${id}`;
    }
    private emptyForm(): CitaRequest { 
        return { 
            pacienteId: 0, 
            psicologoId: 0, 
            fechaCreacion: new Date().toISOString(), 
            fechaCita: '', 
            estado: 'PENDIENTE', 
            motivo: '', 
            observacion: '', 
            creadaPor: this.userName() 
        }; 
    }
}
