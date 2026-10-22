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

@Component({
    selector: 'app-psychologists',
    standalone: true,
    imports: [CommonModule, FormsModule, ButtonModule, InputTextModule, TableModule, DialogModule, FluidModule, FloatLabelModule, UppercaseDirective],
    templateUrl: './psychologists.html'
})
export class Psychologists {
    private readonly psychologistService = inject(PsychologistService);
    private readonly changeDetector = inject(ChangeDetectorRef);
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
        const request = this.editingId === null
            ? this.psychologistService.createPsychologist(this.form)
            : this.psychologistService.updatePsychologist(this.editingId, this.form);

        request.subscribe({
            next: () => {
                this.showForm = false;
                this.editingId = null;
                this.form = { nombres: '', apellidos: '', especialidad: '', telefono: '', email: '' };
                this.load();
            }
        });
    }

    delete(id: number): void {
        this.psychologistService.deletePsychologist(id).subscribe({ 
            next: () => { this.load(); } 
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
            email: '' };
        this.showForm = true;
    }
}
