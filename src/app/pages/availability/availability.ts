import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { SelectModule } from 'primeng/select';
import { AppointmentService } from '../../services/appointment.service';
import { PsychologistService } from '../../services/psychologist.service';
import { Cita } from '../../models/cita.model';
import { Psicologo } from '../../models/psicologo.model';

interface CalendarDay {
    key: string;
    number: number;
    currentMonth: boolean;
    selected: boolean;
    appointmentCount: number;
}

@Component({
    selector: 'app-availability',
    standalone: true,
    imports: [CommonModule, FormsModule, ButtonModule, SelectModule],
    templateUrl: './availability.html'
})
export class Availability implements OnInit {
    private readonly appointmentService = inject(AppointmentService);
    private readonly psychologistService = inject(PsychologistService);
    private readonly changeDetector = inject(ChangeDetectorRef);

    psychologists: Psicologo[] = [];
    selectedPsychologistId: number | null = null;
    appointments: Cita[] = [];
    loadingPsychologists = true;
    loadingAppointments = true;
    psychologistsError = '';
    appointmentsError = '';
    visibleMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
    selectedDateKey = this.dateKey(new Date());
    readonly weekDays = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

    ngOnInit(): void {
        this.loadPsychologists();
        this.loadAppointments();
    }

    get calendarWeeks(): CalendarDay[][] {
        const firstOfMonth = new Date(this.visibleMonth.getFullYear(), this.visibleMonth.getMonth(), 1);
        const calendarStart = new Date(firstOfMonth);
        calendarStart.setDate(firstOfMonth.getDate() - ((firstOfMonth.getDay() + 6) % 7));

        return Array.from({ length: 6 }, (_, weekIndex) =>
            Array.from({ length: 7 }, (_, dayIndex) => {
                const date = new Date(calendarStart);
                date.setDate(calendarStart.getDate() + weekIndex * 7 + dayIndex);
                const key = this.dateKey(date);
                return {
                    key,
                    number: date.getDate(),
                    currentMonth: date.getMonth() === this.visibleMonth.getMonth(),
                    selected: key === this.selectedDateKey,
                    appointmentCount: this.appointmentsForDate(key).length
                };
            })
        );
    }

    get selectedDate(): Date {
        const [year, month, day] = this.selectedDateKey.split('-').map(Number);
        return new Date(year, month - 1, day);
    }

    get selectedDateAppointments(): Cita[] {
        return this.appointmentsForDate(this.selectedDateKey);
    }

    get appointmentCountThisMonth(): number {
        const monthPrefix = `${this.visibleMonth.getFullYear()}-${String(this.visibleMonth.getMonth() + 1).padStart(2, '0')}`;
        return this.appointments.filter((item) =>
            item.psicologoId === this.selectedPsychologistId &&
            this.isActive(item) &&
            item.fechaCita.startsWith(monthPrefix)
        ).length;
    }

    get bookedDaysThisMonth(): number {
        const dates = new Set(
            this.appointments
                .filter((item) =>
                    item.psicologoId === this.selectedPsychologistId &&
                    this.isActive(item) &&
                    item.fechaCita.startsWith(`${this.visibleMonth.getFullYear()}-${String(this.visibleMonth.getMonth() + 1).padStart(2, '0')}`)
                )
                .map((item) => item.fechaCita.slice(0, 10))
        );
        return dates.size;
    }

    changeMonth(offset: number): void {
        this.visibleMonth = new Date(this.visibleMonth.getFullYear(), this.visibleMonth.getMonth() + offset, 1);
        this.selectedDateKey = this.dateKey(this.visibleMonth);
    }

    selectDate(day: CalendarDay): void {
        this.selectedDateKey = day.key;
        const [year, month] = day.key.split('-').map(Number);
        this.visibleMonth = new Date(year, month - 1, 1);
    }

    loadPsychologists(): void {
        this.psychologistService.listPsychologists().subscribe({
            next: (items) => {
                this.psychologists = items;
                if (items.length > 0 && this.selectedPsychologistId === null) {
                    this.selectedPsychologistId = items[0].id;
                }
                this.changeDetector.markForCheck();
            },
            error: () => {
                this.psychologistsError = 'No se pudieron cargar los psicólogos. Intenta nuevamente.';
                this.loadingPsychologists = false;
                this.changeDetector.markForCheck();
            },
            complete: () => {
                this.loadingPsychologists = false;
                this.changeDetector.markForCheck();
            }
        });
    }

    loadAppointments(): void {
        this.appointmentService.listAppointments().subscribe({
            next: (items) => {
                this.appointments = items;
                this.changeDetector.markForCheck();
            },
            error: () => {
                this.appointmentsError = 'No se pudieron cargar las citas reservadas.';
                this.loadingAppointments = false;
                this.changeDetector.markForCheck();
            },
            complete: () => {
                this.loadingAppointments = false;
                this.changeDetector.markForCheck();
            }
        });
    }

    monthName(date: Date): string {
        return new Intl.DateTimeFormat('es', { month: 'long', year: 'numeric' }).format(date);
    }

    formatDate(date: Date): string {
        return new Intl.DateTimeFormat('es', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(date);
    }

    appointmentTime(appointment: Cita): string {
        return appointment.fechaCita.slice(11, 16);
    }

    private appointmentsForDate(dateKey: string): Cita[] {
        return this.appointments
            .filter((item) =>
                item.psicologoId === this.selectedPsychologistId &&
                this.isActive(item) &&
                item.fechaCita.startsWith(dateKey)
            )
            .sort((left, right) => left.fechaCita.localeCompare(right.fechaCita));
    }

    private isActive(appointment: Cita): boolean {
        return appointment.estado?.toUpperCase() !== 'CANCELADA';
    }

    private dateKey(date: Date): string {
        return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
    }
}
