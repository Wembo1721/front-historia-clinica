import { Component, inject, OnInit, ChangeDetectorRef } from '@angular/core'; // Añadidos OnInit y ChangeDetectorRef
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
    // Si usas changeDetection: ChangeDetectionStrategy.OnPush, descomenta si aplica.
})
export class Availability implements OnInit { // 1. Implementar OnInit
    private readonly availabilityService = inject(AvailabilityService);
    private readonly psychologistService = inject(PsychologistService);
    private readonly changeDetector = inject(ChangeDetectorRef); // Inyectamos detector de cambios si es necesario

    psychologists: Psicologo[] = [];
    selectedPsychologist: Psicologo | null = null;
    availability: Disponibilidad[] = [];
    loading = false;
    showForm = false;
    startTime = '08:00';
    endTime = '17:00';
    form: DisponibilidadRequest = { psicologoId: 0, diaSemana: 1, horaInicio: '08:00:00', horaFin: '17:00:00' };
    days = [1, 2, 3, 4, 5, 6, 7].map((value) => ({ value, label: this.dayName(value) }));

    // 2. El constructor queda limpio
    constructor() { }

    // 3. La carga se ejecuta en el ciclo de vida correcto
    ngOnInit(): void {
        this.loadPsychologists();
    }

    loadPsychologists(): void {
        this.psychologistService.listPsychologists().subscribe({
            next: (items) => {
                this.psychologists = items;
                // Le avisamos a Angular que pinte los psicólogos de manera segura
                this.changeDetector.markForCheck();
            },
            error: (err) => console.error("Error cargando psicólogos", err)
        });
    }

    load(): void {
        if (!this.selectedPsychologist) { this.availability = []; return; }
        this.loading = true;
        this.availabilityService.listAvailability(this.selectedPsychologist.id).subscribe({
            next: (items) => {
                this.availability = items;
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

    timeName(time: any): string {
        if (!time) return '00:00';

        // Si el backend lo devuelve como String directo ("08:00:00")
        if (typeof time === 'string') {
            return time.substring(0, 5); // Extrae únicamente "08:00"
        }

        // Si viene como objeto estructurado por alguna otra consulta
        if (time.hour !== undefined && time.minute !== undefined) {
            const hours = String(time.hour).padStart(2, '0');
            const minutes = String(time.minute).padStart(2, '0');
            return `${hours}:${minutes}`;
        }

        return '00:00';
    }

    create(): void {
        if (!this.selectedPsychologist) return;

        // Construimos el Payload usando strings en formato "HH:mm:ss"
        const requestPayload: DisponibilidadRequest = {
            psicologoId: this.selectedPsychologist.id,
            diaSemana: Number(this.form.diaSemana),
            horaInicio: `${this.startTime}:00`, // De "08:00" pasa a "08:00:00"
            horaFin: `${this.endTime}:00`       // De "17:00" pasa a "17:00:00"
        };

        this.availabilityService.createAvailability(this.selectedPsychologist.id, requestPayload).subscribe({
            next: () => {
                setTimeout(() => {
                    this.showForm = false;
                    this.load(); // Recarga la tabla de inmediato
                    this.changeDetector.markForCheck();
                }, 0);
            },
            error: (err) => {
                console.error("Error al guardar la disponibilidad:", err);
            }
        });
    }


    private buildBackendTime(timeString: string) {
        if (!timeString) return { hour: 0, minute: 0, second: 0, nano: 0 };
        const [hours, minutes] = timeString.split(':').map(Number);
        return { hour: hours || 0, minute: minutes || 0, second: 0, nano: 0 };
    }

    openCreate(): void { this.showForm = true; }
    remove(item: Disponibilidad): void { if (this.selectedPsychologist) this.availabilityService.deleteAvailability(this.selectedPsychologist.id, item.idDps).subscribe(() => this.load()); }
    dayName(day: number): string { return ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'][day - 1] ?? `Día ${day}`; }
    private parseTime(value: string): { hour: number; minute: number } { const [hour, minute] = value.split(':').map(Number); return { hour, minute }; }
}
