import { afterNextRender, ChangeDetectorRef, Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { TableModule } from 'primeng/table';
import { DialogModule } from 'primeng/dialog';
import { PsychologistService } from '../../services/psychologist.service';
import { Psicologo } from '../../models/psicologo.model';
import { PsicologoRequest } from '../../models/psicologo-request.model';
import { FluidModule } from 'primeng/fluid';
import { FloatLabelModule } from 'primeng/floatlabel';
import { UppercaseDirective } from '@/app/shared/directives/uppercase';
import { TooltipModule } from 'primeng/tooltip';
import { ConfirmationService, MessageService } from 'primeng/api';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { ToastModule } from 'primeng/toast';

@Component({
    selector: 'app-psychologists',
    standalone: true,
    imports: [CommonModule,
        FormsModule,
        ButtonModule,
        InputTextModule,
        TableModule,
        DialogModule,
        FluidModule,
        FloatLabelModule,
        UppercaseDirective,
        TooltipModule,
        ConfirmDialogModule,
        ToastModule
    ],
    providers: [ConfirmationService, MessageService],
    templateUrl: './psychologists.html'
})
export class Psychologists {
    private readonly psychologistService = inject(PsychologistService);
    private readonly changeDetector = inject(ChangeDetectorRef);
    private confirmationService = inject(ConfirmationService);
    private messageService = inject(MessageService);
    psychologists: Psicologo[] = [];
    loading = true;
    showForm = false;
    editingId: number | null = null;
    form: PsicologoRequest = {
        nombres: '',
        apellidos: '',
        especialidad: '',
        telefono: '',
        email: ''
    };

    constructor() {
        afterNextRender(() => this.load());
    }

    load(): void {
        this.loading = true;
        this.psychologistService.listPsychologists().subscribe({
            next: (items) => {
                this.psychologists = items;
                this.loading = false;
                this.changeDetector.markForCheck();
            },
            error: () => {
                this.loading = false;
                this.changeDetector.markForCheck();
            }
        });
    }

    save(): void {
        const editingId = this.editingId;
        const isEditing = editingId !== null;
        const request = editingId === null
            ? this.psychologistService.createPsychologist(this.form)
            : this.psychologistService.updatePsychologist(editingId, this.form);

        request.subscribe({
            next: () => {
                this.messageService.add({
                    severity: 'success',
                    summary: isEditing ? 'Psicólogo actualizado' : 'Psicólogo creado',
                    detail: isEditing
                        ? 'Los cambios se guardaron correctamente.'
                        : 'El psicólogo se registró correctamente.'
                });
                this.showForm = false;
                this.editingId = null;
                this.form = { nombres: '', apellidos: '', especialidad: '', telefono: '', email: '' };
                this.load();
            },
            error: () => {
                this.messageService.add({
                    severity: 'error',
                    summary: 'No se pudo guardar',
                    detail: isEditing
                        ? 'No se pudieron guardar los cambios del psicólogo.'
                        : 'No se pudo registrar el psicólogo.'
                });
            }
        });
    }


    openEdit(psychologist: Psicologo): void {
        this.editingId = psychologist.id;
        this.form = { ...psychologist };
        this.showForm = true;
    }

    openCreate(): void {
        this.editingId = null;
        this.form = {
            nombres: '',
            apellidos: '',
            especialidad: '',
            telefono: '',
            email: ''
        };
        this.showForm = true;
    }

    // 1. El método de confirmación solo se encarga de la UI/UX
    confirmDelete(id: number): void {
        this.confirmationService.confirm({
            header: 'Confirmar eliminación',
            message: '¿Está seguro de que desea eliminar este psicólogo? Esta acción no se puede deshacer.',
            icon: 'bi bi-exclamation-triangle text-danger',
            rejectLabel: 'Cancelar',
            acceptLabel: 'Eliminar',
            acceptButtonProps: { severity: 'danger' },
            rejectButtonProps: { severity: 'secondary', outlined: true },
            accept: () => {
                this.delete(id); // Ejecuta la acción si el usuario acepta
            }
        });
    }

    // 2. El método delete se encarga estrictamente del flujo de datos y notificaciones
    delete(id: number): void {
        this.psychologistService.deletePsychologist(id).subscribe({
            next: () => {
                // Se ejecuta solo si el backend responde con éxito
                this.messageService.add({
                    severity: 'success',
                    summary: 'Eliminado',
                    detail: 'Psicólogo eliminado correctamente'
                });
                this.load(); // Recarga la tabla de inmediato
            },
            error: (err) => {
                // Maneja el error si el servidor falla o si el registro está amarrado a otra tabla
                this.messageService.add({
                    severity: 'error',
                    summary: 'Error al eliminar',
                    detail: 'No se pudo eliminar el registro. Inténtelo más tarde.'
                });
            }
        });
    }

}
