import { afterNextRender, ChangeDetectorRef, Component, inject } from '@angular/core';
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
import { Responsable } from '../../models/responsable.model';
import { UppercaseDirective } from '@/app/shared/directives/uppercase';
import { MessageService } from 'primeng/api';
import { ToastModule } from 'primeng/toast';

type ResponsableForm = Omit<Responsable, 'fechaNacimiento'> & {
    fechaNacimiento: Date | string;
};

type PacienteForm = Omit<PacienteRequest, 'fechaNacimiento' | 'responsable' | 'parentescoResponsable'> & {
    fechaNacimiento: Date | string;
    responsable: ResponsableForm;
    parentescoResponsable: string;
};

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
        SelectModule,
        ToastModule
    ],
    providers: [MessageService],
    templateUrl: './patients.html'
})
export class Patients {
    private readonly patientService = inject(PatientService);
    private readonly changeDetector = inject(ChangeDetectorRef);
    private readonly messageService = inject(MessageService);

    patients: Paciente[] = [];
    loading = false;
    showForm = false;
    selectedPatientId: number | null = null;

    // 🔥 Inicialización limpia y robusta por defecto
    form: PacienteForm = this.emptyForm();

    cedulaSearch = '';
    lastNameSearch = '';

    paisesOpciones = [
        { label: 'Ecuador (+593)', value: 'ECUADOR' },
        { label: 'Colombia (+57)', value: 'COLOMBIA' },
        { label: 'Perú (+51)', value: 'PERU' },
        { label: 'Argentina (+54)', value: 'ARGENTINA' },
        { label: 'México (+52)', value: 'MEXICO' }
    ];

    constructor() {
        afterNextRender(() => this.load());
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
        const request: PacienteRequest = {
            ...this.form,
            fechaNacimiento: this.toLocalDate(this.form.fechaNacimiento),
            parentescoResponsable: this.isMinor ? this.form.parentescoResponsable.trim() : null,
            responsable: this.isMinor ? {
                ...this.form.responsable,
                fechaNacimiento: this.toLocalDate(this.form.responsable.fechaNacimiento)
            } : null
        };

        const patientId = this.selectedPatientId;
        const isEditing = patientId !== null;
        if (patientId !== null) {
            this.patientService.updatePatient(patientId, request).subscribe({
                next: () => {
                    this.messageService.add({
                        severity: 'success',
                        summary: 'Paciente actualizado',
                        detail: 'Los cambios se guardaron correctamente.'
                    });
                    this.showForm = false;
                    this.selectedPatientId = null;
                    this.changeDetector.markForCheck();
                    this.load();
                },
                error: () => this.messageService.add({
                    severity: 'error',
                    summary: 'No se pudo actualizar',
                    detail: 'No se pudieron guardar los cambios del paciente.'
                })
            });
        } else {
            this.patientService.createPatient(request).subscribe({
                next: () => {
                    this.messageService.add({
                        severity: 'success',
                        summary: 'Paciente creado',
                        detail: 'El paciente se registró correctamente.'
                    });
                    this.showForm = false;
                    this.changeDetector.markForCheck();
                    this.load();
                },
                error: () => this.messageService.add({
                    severity: 'error',
                    summary: 'No se pudo registrar',
                    detail: 'No se pudo crear el paciente.'
                })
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
        const statusMessages = {
            'en-tratamiento': { summary: 'Tratamiento iniciado', detail: 'El paciente pasó a estado en tratamiento.' },
            alta: { summary: 'Paciente dado de alta', detail: 'El estado del paciente se actualizó correctamente.' },
            activar: { summary: 'Paciente reactivado', detail: 'El expediente del paciente fue reactivado.' }
        } as const;
        this.patientService.changePatientStatus(patient.idPa, action).subscribe({
            next: () => {
                this.messageService.add({ severity: 'success', ...statusMessages[action] });
                this.load();
            },
            error: () => this.messageService.add({
                severity: 'error',
                summary: 'No se pudo cambiar el estado',
                detail: 'Intenta nuevamente. El estado del paciente no fue actualizado.'
            })
        });
    }

    get isMinor(): boolean {
        const birthDate = this.parseLocalDate(this.form.fechaNacimiento);
        if (!birthDate) {
            return false;
        }

        const today = new Date();
        let age = today.getFullYear() - birthDate.getFullYear();
        if (today.getMonth() < birthDate.getMonth() || (today.getMonth() === birthDate.getMonth() && today.getDate() < birthDate.getDate())) {
            age--;
        }

        return age < 18;
    }

    get canSave(): boolean {
        const fechaNacimiento = this.parseLocalDate(this.form.fechaNacimiento);
        const hoy = new Date();
        hoy.setHours(0, 0, 0, 0);
        if (!fechaNacimiento || fechaNacimiento > hoy) {
            return false;
        }

        if (!this.isMinor) {
            return true;
        }

        const responsable = this.form.responsable;
        const fechaNacimientoResponsable = this.parseLocalDate(responsable.fechaNacimiento);
        return !!(
            responsable.cedula.trim() &&
            responsable.nombres.trim() &&
            responsable.apellidos.trim() &&
            this.form.parentescoResponsable.trim() &&
            responsable.telefono.trim() &&
            fechaNacimientoResponsable &&
            fechaNacimientoResponsable <= hoy &&
            responsable.email.trim()
        );
    }

    editPatient(patient: Paciente): void {
        this.selectedPatientId = patient.idPa;

        this.form = {
            cedula: patient.cedula || '',
            nombres: patient.nombres || '',
            apellidos: patient.apellidos || '',
            fechaNacimiento: this.toDate(patient.fechaNacimiento),
            telefono: patient.telefono || '',
            email: patient.email || '',
            direccion: patient.direccion || '',
            estado: patient.estado || 'ACTIVO',
            fechaCreacion: patient.fechaCreacion || new Date().toISOString(),
            codigoPais: patient.codigoPais || 'ECUADOR',
            parentescoResponsable: patient.parentescoResponsable || '',
            responsable: patient.responsable ? {
                ...patient.responsable,
                fechaNacimiento: this.toDate(patient.responsable.fechaNacimiento)
            } : this.emptyResponsable()
        };

        this.showForm = true;
        this.changeDetector.markForCheck();
    }

    private emptyForm(): PacienteForm {
        return {
            cedula: '',
            nombres: '',
            apellidos: '',
            fechaNacimiento: '',
            codigoPais: 'ECUADOR',
            telefono: '',
            email: '',
            direccion: '',
            estado: 'ACTIVO',
            fechaCreacion: new Date().toISOString(),
            parentescoResponsable: '',
            responsable: this.emptyResponsable()
        };
    }

    private emptyResponsable(): ResponsableForm {
        return {
            cedula: '',
            nombres: '',
            apellidos: '',
            fechaNacimiento: '',
            codigoPais: 'ECUADOR',
            telefono: '',
            email: '',
            direccion: ''
        };
    }

    private toDate(value: string): Date | '' {
        const date = this.parseLocalDate(value);
        return date ?? '';
    }

    private toLocalDate(value: Date | string): string {
        const date = this.parseLocalDate(value);
        if (!date) {
            return '';
        }

        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    }

    private parseLocalDate(value: Date | string): Date | null {
        if (value instanceof Date) {
            return Number.isNaN(value.getTime()) ? null : new Date(value.getFullYear(), value.getMonth(), value.getDate());
        }
        if (!value) {
            return null;
        }

        const [year, month, day] = value.split('-').map(Number);
        if (!year || !month || !day) {
            return null;
        }

        const date = new Date(year, month - 1, day);
        return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day ? date : null;
    }
}
