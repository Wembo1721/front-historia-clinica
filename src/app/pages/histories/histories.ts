import { afterNextRender, ChangeDetectorRef, Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { InputNumberModule } from 'primeng/inputnumber';
import { TextareaModule } from 'primeng/textarea';
import { TableModule } from 'primeng/table';
import { DialogModule } from 'primeng/dialog';
import { HistoryService } from '../../services/history.service';
import { HistoriaClinica } from '../../models/historia-clinica.model';
import { HistoriaRequest } from '../../models/historia-request.model';

@Component({
    selector: 'app-histories',
    standalone: true,
    imports: [CommonModule, FormsModule, ButtonModule, InputNumberModule, TextareaModule, TableModule, DialogModule],
    templateUrl: './histories.html'
})
export class Histories {
    private readonly historyService = inject(HistoryService);
    private readonly changeDetector = inject(ChangeDetectorRef);
    histories: HistoriaClinica[] = [];
    loading = true;
    editing = false;
    editingId: number | null = null;
    form: HistoriaRequest = this.emptyForm();

    constructor() {
        afterNextRender(() => this.load());
    }

    load(): void {
        this.loading = true;
        this.historyService.listHistories().subscribe({
            next: (items) => {
                this.histories = items;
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
    startCreate(): void { this.editingId = null; this.form = this.emptyForm(); this.editing = true; }
    startEdit(item: HistoriaClinica): void {
        this.editingId = item.idHcl;
        this.form = { pacienteId: item.pacienteId ?? 0, psicologoId: item.psicologoId ?? 0, citaId: item.citaId, diagnostico: item.diagnostico, tratamiento: item.tratamiento, observaciones: item.observaciones };
        this.editing = true;
    }
    save(): void {
        const request = this.editingId === null ? this.historyService.createHistory(this.form) : this.historyService.updateHistory(this.editingId, this.form);
        request.subscribe({
            next: () => {
                this.editing = false;
                this.changeDetector.markForCheck();
                this.load();
            }
        });
    }
    private emptyForm(): HistoriaRequest { return { pacienteId: 0, psicologoId: 0, citaId: undefined, diagnostico: '', tratamiento: '', observaciones: '' }; }
}
