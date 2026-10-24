import { afterNextRender, ChangeDetectorRef, Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { ButtonModule } from 'primeng/button';
import { SelectModule } from 'primeng/select';
import { TextareaModule } from 'primeng/textarea';
import { TableModule } from 'primeng/table';
import { DialogModule } from 'primeng/dialog';
import { HistoryService } from '../../services/history.service';
import { AppointmentService } from '../../services/appointment.service';
import { PatientService } from '../../services/patient.service';
import { PsychologistService } from '../../services/psychologist.service';
import { Cita } from '../../models/cita.model';
import { HistoriaClinica } from '../../models/historia-clinica.model';
import { HistoriaRequest } from '../../models/historia-request.model';
import { Paciente } from '../../models/paciente.model';
import { Psicologo } from '../../models/psicologo.model';
import { UppercaseDirective } from '@/app/shared/directives/uppercase';
import { FloatLabelModule } from 'primeng/floatlabel';

@Component({
    selector: 'app-histories',
    standalone: true,
    imports: [CommonModule, FormsModule, ButtonModule, SelectModule, TextareaModule, TableModule, DialogModule, FloatLabelModule, UppercaseDirective],
    templateUrl: './histories.html'
})
export class Histories {
    private readonly historyService = inject(HistoryService);
    private readonly appointmentService = inject(AppointmentService);
    private readonly patientService = inject(PatientService);
    private readonly psychologistService = inject(PsychologistService);
    private readonly changeDetector = inject(ChangeDetectorRef);
    
    histories: HistoriaClinica[] = [];
    pacienteSeleccionadoId: number | null = null;

    appointments: Cita[] = [];
    patients: Paciente[] = [];
    psychologists: Psicologo[] = [];
    loading = false;
    lookupsLoading = true;
    editing = false;
    editingId: number | null = null;
    form: HistoriaRequest = this.emptyForm();

    constructor() {
        afterNextRender(() => {
            this.loadLookups();
        });
    }

    private loadLookups(): void {
        this.lookupsLoading = true;
        forkJoin({
            appointments: this.appointmentService.listAppointments(),
            patients: this.patientService.listPatients(),
            psychologists: this.psychologistService.listPsychologists()
        }).subscribe({
            next: ({ appointments, patients, psychologists }) => {
                this.appointments = appointments;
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

    onPatientChange(pacienteId: number | null): void {
        if (!pacienteId) {
            this.histories = [];
            return;
        }
        this.loading = true;
        this.historyService.getExpedienteCompleto(pacienteId).subscribe({
            next: (expediente) => {
                this.histories = expediente.historialDeSesiones;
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

    patientName(id?: number): string {
        if (!id) return '—';
        const patient = this.patients.find((item) => item.idPa === id);
        return patient ? `${patient.nombres} ${patient.apellidos}` : `Paciente #${id}`;
    }

    psychologistName(id?: number): string {
    if (!id) return '—';
    // 🔥 Cambiado item.id por item.idPsi e igualdad flexible ==
    const psychologist = this.psychologists.find((item) => item.id == id);
    return psychologist ? `${psychologist.nombres} ${psychologist.apellidos}` : `Psicólogo #${id}`;
}


    startCreate(): void { 
        this.editingId = null; 
        this.form = this.emptyForm(); 
        if (this.pacienteSeleccionadoId) {
            this.form.pacienteId = this.pacienteSeleccionadoId;
        }
        this.editing = true; 
    }

    startEdit(item: HistoriaClinica): void {
    this.editingId = item.idHcl;
    this.form = { 
        pacienteId: item.pacienteId, 
        psicologoId: item.psicologoId, 
        citaId: item.citaId, 
        diagnostico: item.diagnostico, 
        tratamiento: item.tratamiento,
        observaciones: item.observaciones 
    };
    this.editing = true;
}


    save(): void {
        const request = this.editingId === null 
            ? this.historyService.createHistory(this.form) 
            : this.historyService.updateHistory(this.editingId, this.form);
            
        request.subscribe({
            next: () => {
                this.editing = false;
                this.changeDetector.markForCheck();
                this.onPatientChange(this.pacienteSeleccionadoId);
            }
        });
    }

    private emptyForm(): HistoriaRequest { 
        return { 
            pacienteId: undefined, 
            psicologoId: undefined, 
            citaId: undefined, 
            diagnostico: '', 
            tratamiento: '', 
            observaciones: '' 
        }; 
    }
}
