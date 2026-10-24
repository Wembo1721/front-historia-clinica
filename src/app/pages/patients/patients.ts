import { ChangeDetectorRef, Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { TableModule } from 'primeng/table';
import { DialogModule } from 'primeng/dialog';
import { FloatLabelModule } from 'primeng/floatlabel';
import { DatePickerModule } from 'primeng/datepicker';
import { FluidModule } from 'primeng/fluid';
import { TooltipModule } from 'primeng/tooltip';
import { TagModule } from 'primeng/tag';
import { SelectModule } from 'primeng/select'; // Asegúrate de importar SelectModule de PrimeNG
import { PatientService } from '../../services/patient.service';
import { Paciente } from '../../models/paciente.model';
import { PacienteRequest } from '../../models/paciente-request.model';
import { UppercaseDirective } from '@/app/shared/directives/uppercase';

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
        SelectModule // 🔥 Agregado para soportar p-select en el HTML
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

    // 🔥 Inicialización limpia y robusta por defecto
    form: PacienteRequest = this.emptyForm();

    cedulaSearch = '';
    lastNameSearch = '';

    paisesOpciones = [
        { label: 'Ecuador (+593)', value: 'ECUADOR' },
        { label: 'Colombia (+57)', value: 'COLOMBIA' },
        { label: 'Perú (+51)', value: 'PERU' },
        { label: 'Argentina (+54)', value: 'ARGENTINA' },
        { label: 'México (+52)', value: 'MEXICO' }
    ];

    ngOnInit(): void {
        this.load(false);
    }

    // 🔥 CORREGIDO: Ahora usa la función centralizada para garantizar que codigoPais siempre tenga valor
    openCreate(): void {
        this.selectedPatientId = null;
        this.form = this.emptyForm();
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

    // 🔥 CORREGIDO: Mapeo seguro que inyecta 'ECUADOR' como fallback si el paciente no tiene país en la BD
    editPatient(patient: Paciente): void {
        this.selectedPatientId = patient.idPa;
        const { idPa, ...patientData } = patient;
        
        let fechaFormateada: any = '';

        if (patientData.fechaNacimiento) {
            const dateParts = patientData.fechaNacimiento.split('-');
            if (dateParts.length === 3) {
                fechaFormateada = new Date(
                    Number(dateParts[0]),
                    Number(dateParts[1]) - 1,
                    Number(dateParts[2])
                );
            } else {
                fechaFormateada = new Date(patientData.fechaNacimiento);
            }
        }

        this.form = {
            cedula: patientData.cedula || '',
            nombres: patientData.nombres || '',
            apellidos: patientData.apellidos || '',
            fechaNacimiento: fechaFormateada,
            telefono: patientData.telefono || '',
            email: patientData.email || '',
            direccion: patientData.direccion || '',
            estado: patientData.estado || 'ACTIVO',
            fechaCreacion: patientData.fechaCreacion || new Date().toISOString(),
            codigoPais: (patient as any).codigoPais || 'ECUADOR' // 🔥 Fallback de seguridad para registros antiguos
        };
        
        this.showForm = true;
        this.changeDetector.markForCheck();
    }

    // 🔥 Método utilitario centralizado para resetear el formulario limpiamente
    private emptyForm(): PacienteRequest {
        return {
            cedula: '',
            nombres: '',
            apellidos: '',
            fechaNacimiento: '',
            codigoPais: 'ECUADOR', // 🔥 Inicializado por defecto
            telefono: '',
            email: '',
            direccion: '',
            estado: 'ACTIVO',
            fechaCreacion: new Date().toISOString()
        };
    }
}
