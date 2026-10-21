import { afterNextRender, ChangeDetectorRef, Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { InputNumberModule } from 'primeng/inputnumber';
import { TableModule } from 'primeng/table';
import { DialogModule } from 'primeng/dialog';
import { AppointmentService } from '../../services/appointment.service';
import { Cita } from '../../models/cita.model';
import { CitaDetalle } from '../../models/cita-detalle.model';
import { CitaRequest } from '../../models/cita-request.model';

@Component({
    selector: 'app-appointments',
    standalone: true,
    imports: [CommonModule, FormsModule, ButtonModule, InputTextModule, InputNumberModule, TableModule, DialogModule],
    templateUrl: './appointments.html'
})
export class Appointments {
    private readonly appointmentService = inject(AppointmentService);
    private readonly changeDetector = inject(ChangeDetectorRef);
    appointments: Cita[] = [];
    detail: CitaDetalle | null = null;
    loading = true;
    editing = false;
    editingId: number | null = null;
    form: CitaRequest = this.emptyForm();

    constructor() {
        afterNextRender(() => this.load());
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
    private emptyForm(): CitaRequest { return { pacienteId: 0, psicologoId: 0, fechaCreacion: new Date().toISOString(), fechaCita: '', estado: 'PENDIENTE', motivo: '', observacion: '', creadaPor: '' }; }
}
