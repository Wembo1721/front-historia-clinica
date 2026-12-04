import { Injectable, inject } from '@angular/core';
import { Observable, of, switchMap } from 'rxjs';
import { ClinicalFormDocument } from '../models/clinical-form-document.model';
import { PatientDocument, PatientDocumentsService } from './patient-documents.service';

@Injectable({ providedIn: 'root' })
export class ClinicalFormPersistenceService {
    private readonly patientDocumentsService = inject(PatientDocumentsService);

    getLatestClinicalForm(patientId: number): Observable<PatientDocument<ClinicalFormDocument> | null> {
        return this.patientDocumentsService.listClinicalFormSummaries(patientId).pipe(
            switchMap((documents) => documents.length
                ? this.patientDocumentsService.getClinicalForm<ClinicalFormDocument>(documents[0].id)
                : of(null))
        );
    }

    saveClinicalForm(
        patientId: number,
        documentId: number | null,
        datos: ClinicalFormDocument
    ): Observable<PatientDocument<ClinicalFormDocument>> {
        return documentId === null
            ? this.patientDocumentsService.createClinicalForm({
                pacienteId: patientId,
                psicologoId: null,
                datos
            })
            : this.patientDocumentsService.updateClinicalForm(documentId, datos);
    }
}
