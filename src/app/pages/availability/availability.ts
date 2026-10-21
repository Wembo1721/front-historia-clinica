import { afterNextRender, Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { InputNumberModule } from 'primeng/inputnumber';
import { SelectModule } from 'primeng/select';
import { TableModule } from 'primeng/table';
import { DialogModule } from 'primeng/dialog';
import { AvailabilityService } from '../../services/availability.service';
import { PsychologistService } from '../../services/psychologist.service';
import { Disponibilidad } from '../../models/disponibilidad.model';
import { DisponibilidadRequest } from '../../models/disponibilidad-request.model';
import { Psicologo } from '../../models/psicologo.model';

@Component({
    selector: 'app-availability',
    standalone: true,
    imports: [CommonModule, FormsModule, ButtonModule, InputNumberModule, SelectModule, TableModule, DialogModule],
    templateUrl: './availability.html'
})
export class Availability {
    private readonly availabilityService = inject(AvailabilityService);
    private readonly psychologistService = inject(PsychologistService);
    psychologists: Psicologo[] = [];
    selectedPsychologist: Psicologo | null = null;
    availability: Disponibilidad[] = [];
    loading = false;
    showForm = false;
    startTime = '08:00';
    endTime = '17:00';
    form: DisponibilidadRequest = { psicologoId: 0, diaSemana: 1, horaInicio: { hour: 8, minute: 0 }, horaFin: { hour: 17, minute: 0 } };
    days = [1, 2, 3, 4, 5, 6, 7].map((value) => ({ value, label: this.dayName(value) }));

    constructor() {
        afterNextRender(() => this.psychologistService.listPsychologists().subscribe((items) => this.psychologists = items));
    }
    load(): void {
        if (!this.selectedPsychologist) { this.availability = []; return; }
        this.loading = true;
        this.availabilityService.listAvailability(this.selectedPsychologist.id).subscribe({ next: (items) => this.availability = items, error: () => this.loading = false, complete: () => this.loading = false });
    }
    create(): void {
        if (!this.selectedPsychologist) return;
        this.form.psicologoId = this.selectedPsychologist.id;
        this.form.horaInicio = this.parseTime(this.startTime);
        this.form.horaFin = this.parseTime(this.endTime);
        this.availabilityService.createAvailability(this.selectedPsychologist.id, this.form).subscribe(() => {
            this.showForm = false;
            this.load();
        });
    }
    openCreate(): void { this.showForm = true; }
    remove(item: Disponibilidad): void { if (this.selectedPsychologist) this.availabilityService.deleteAvailability(this.selectedPsychologist.id, item.idDps).subscribe(() => this.load()); }
    dayName(day: number): string { return ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'][day - 1] ?? `Día ${day}`; }
    timeName(time: { hour: number; minute: number }): string { return `${String(time.hour).padStart(2, '0')}:${String(time.minute).padStart(2, '0')}`; }
    private parseTime(value: string): { hour: number; minute: number } { const [hour, minute] = value.split(':').map(Number); return { hour, minute }; }
}
