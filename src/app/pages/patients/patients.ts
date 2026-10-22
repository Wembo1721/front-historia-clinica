import { ChangeDetectorRef, Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { TableModule } from 'primeng/table';
import { DialogModule } from 'primeng/dialog';
import { FloatLabelModule } from 'primeng/floatlabel';
import { PatientService } from '../../services/patient.service';
import { Paciente } from '../../models/paciente.model';
import { PacienteRequest } from '../../models/paciente-request.model';
import { DatePickerModule } from 'primeng/datepicker';
import { FluidModule } from 'primeng/fluid';
import { UppercaseDirective } from '@/app/shared/directives/uppercase';

@Component({
    selector: 'app-patients',
    standalone: true,
    imports: [CommonModule, FormsModule, ButtonModule, InputTextModule, TableModule, DialogModule, FloatLabelModule, DatePickerModule, FluidModule, UppercaseDirective],
    templateUrl: './patients.html'
})
export class Patients implements OnInit {
    private readonly patientService = inject(PatientService);
    private readonly changeDetector = inject(ChangeDetectorRef);
    patients: Paciente[] = [];
    loading = true;
    showForm = false;
    form: PacienteRequest = { cedula: '', nombres: '', apellidos: '', fechaNacimiento: '', telefono: '', email: '', direccion: '', estado: 'ACTIVO', fechaCreacion: new Date().toISOString() };
    cedulaSearch = '';
    lastNameSearch = '';

    ngOnInit(): void {
        this.load(false);
    }
    openCreate(): void {
        this.form = { cedula: '', nombres: '', apellidos: '', fechaNacimiento: '', telefono: '', email: '', direccion: '', estado: 'ACTIVO', fechaCreacion: new Date().toISOString() };
        this.showForm = true;
    }
    load(showLoading = true): void {
        if (showLoading) {
            this.loading = true;
        }
        this.patientService.listPatients().subscribe({
            next: (items) => {
                this.patients = items;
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
    create(): void {
        this.patientService.createPatient(this.form).subscribe({
            next: () => {
                this.showForm = false;
                this.changeDetector.markForCheck();
                this.load();
            }
        });
    }
    searchById(): void {
        if (!this.cedulaSearch.trim()) return;
        this.loading = true;
        this.patientService.findPatientByIdNumber(this.cedulaSearch.trim()).subscribe({
            next: (patient) => {
                this.patients = [patient];
                this.changeDetector.markForCheck();
            },
            error: () => {
                this.patients = [];
                this.loading = false;
                this.changeDetector.markForCheck();
            },
            complete: () => {
                this.loading = false;
                this.changeDetector.markForCheck();
            }
        });
    }
    searchByLastName(): void {
        if (!this.lastNameSearch.trim()) return;
        this.loading = true;
        this.patientService.searchPatientsByLastName(this.lastNameSearch.trim()).subscribe({
            next: (patients) => {
                this.patients = patients;
                this.changeDetector.markForCheck();
            },
            error: () => {
                this.patients = [];
                this.loading = false;
                this.changeDetector.markForCheck();
            },
            complete: () => {
                this.loading = false;
                this.changeDetector.markForCheck();
            }
        });
    }
    changeStatus(patient: Paciente, action: 'en-tratamiento' | 'alta' | 'activar'): void {
        this.patientService.changePatientStatus(patient.idPa, action).subscribe(() => this.load());
    }
}
