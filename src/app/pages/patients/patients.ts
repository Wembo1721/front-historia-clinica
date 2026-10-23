import { ChangeDetectorRef, Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { TableModule } from 'primeng/table';
import { DialogModule } from 'primeng/dialog';
import { FloatLabelModule } from 'primeng/floatlabel';
import { DatePickerModule } from 'primeng/datepicker';
import { FluidModule } from 'primeng/fluid';
import { TooltipModule } from 'primeng/tooltip';
import { TagModule } from 'primeng/tag';
import { SpeedDial } from 'primeng/speeddial'; // 👈 Importación correcta para PrimeNG 18+
import { MenuItem } from 'primeng/api'; // Interfaz de tipado
import { UppercaseDirective } from '@/app/shared/directives/uppercase';
import { Paciente } from '@/app/models/paciente.model';
import { PacienteRequest } from '@/app/models/paciente-request.model';
import { PatientService } from '@/app/services/patient.service';

@Component({
    selector: 'app-patients',
    standalone: true,
    imports: [
        CommonModule,
        FormsModule,
        ButtonModule,
        InputTextModule,
        TableModule,
        DialogModule,
        FloatLabelModule,
        DatePickerModule,
        FluidModule,
        UppercaseDirective,
        TooltipModule,
        TagModule,
    ],
    templateUrl: './patients.html'
})
export class Patients implements OnInit {
    private readonly patientService = inject(PatientService);
    private readonly changeDetector = inject(ChangeDetectorRef);

    patients: Paciente[] = [];
    loading = true;
    showForm = false;

    selectedPatientId: number | null = null;

    form: PacienteRequest = {
        cedula: '',
        nombres: '',
        apellidos: '',
        fechaNacimiento: '',
        telefono: '',
        email: '',
        direccion: '',
        estado: 'ACTIVO',
        fechaCreacion: new Date().toISOString()
    };

    cedulaSearch = '';
    lastNameSearch = '';

    ngOnInit(): void {
        this.load(false);
    }

    openCreate(): void {
        this.selectedPatientId = null;
        this.form = {
            cedula: '',
            nombres: '',
            apellidos: '',
            fechaNacimiento: '',
            telefono: '',
            email: '',
            direccion: '',
            estado: 'ACTIVO',
            fechaCreacion: new Date().toISOString()
        };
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

    save(): void {
        if (this.selectedPatientId) {
            this.patientService.updatePatient(this.selectedPatientId, this.form).subscribe({
                next: () => {
                    this.showForm = false;
                    this.selectedPatientId = null;
                    this.changeDetector.markForCheck();
                    this.load();
                }
            });
        } else {
            this.patientService.createPatient(this.form).subscribe({
                next: () => {
                    this.showForm = false;
                    this.changeDetector.markForCheck();
                    this.load();
                }
            });
        }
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

    editPatient(patient: Paciente): void {
    this.selectedPatientId = patient.idPa;
    const { idPa, ...patientData } = patient;
    if (patientData.fechaNacimiento) {
        const dateParts = patientData.fechaNacimiento.split('-');
        if (dateParts.length === 3) {
            this.form.fechaNacimiento = new Date(
                Number(dateParts[0]), 
                Number(dateParts[1]) - 1, 
                Number(dateParts[2])
            ) as any; 
        } else {
            this.form.fechaNacimiento = new Date(patientData.fechaNacimiento) as any;
        }
    }
    this.form = {
        ...patientData,
        fechaNacimiento: this.form.fechaNacimiento 
    };
    this.showForm = true;
    this.changeDetector.markForCheck();
}

}
