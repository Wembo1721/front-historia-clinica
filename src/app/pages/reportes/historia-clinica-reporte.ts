import { afterNextRender, ChangeDetectorRef, Component, inject, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { HttpErrorResponse } from '@angular/common/http';
import { forkJoin } from 'rxjs';
import { ButtonModule } from 'primeng/button';
import { SelectModule } from 'primeng/select';
import { ClinicalFormDocument } from '../../models/clinical-form-document.model';
import { Paciente } from '../../models/paciente.model';
import { ClinicalHistoryPdfField, ClinicalHistoryPdfGroup, ClinicalHistoryPdfSection, ClinicalHistoryPdfService } from '../../services/clinical-history-pdf.service';
import { PatientDocumentsService, PatientDocument } from '../../services/patient-documents.service';
import { PatientService } from '../../services/patient.service';

interface CampoReporte {
    key: string;
    label: string;
    value: string;
    wide?: boolean;
}

interface SeccionFichaReporte {
    title: string;
    fields: CampoReporte[];
}

interface ExpedienteReporte {
    paciente: Paciente;
    fichasClinicas: PatientDocument<ClinicalFormDocument>[];
}

@Component({
    selector: 'app-historia-clinica-reporte',
    standalone: true,
    imports: [CommonModule, FormsModule, ButtonModule, SelectModule],
    templateUrl: './historia-clinica-reporte.html',
    styles: [
        `
            :host {
                display: block;
            }
            .report-page {
                display: grid;
                gap: 1.25rem;
                max-width: 1000px;
                margin: 0 auto;
                color: #292633;
            }
            .report-header {
                overflow: hidden;
                border: 1px solid #e7e3ed;
                border-radius: 1rem;
                background: #fff;
                box-shadow: 0 5px 20px rgb(34 27 49 / 5%);
            }
            .report-heading {
                padding: 1.5rem;
                background: linear-gradient(110deg, #f8f6fc, #fff);
            }
            .report-eyebrow {
                color: #766696;
                font-size: 0.75rem;
                font-weight: 800;
                letter-spacing: 0.12em;
                text-transform: uppercase;
            }
            .report-title {
                margin: 0.25rem 0 0;
                color: #403653;
                font-size: clamp(1.35rem, 3vw, 1.8rem);
                font-weight: 800;
            }
            .report-description {
                margin: 0.5rem 0 0;
                color: #777280;
            }
            .report-toolbar {
                display: flex;
                flex-wrap: wrap;
                align-items: end;
                justify-content: space-between;
                gap: 1rem;
                padding: 1rem 1.5rem;
                border-top: 1px solid #e7e3ed;
            }
            .report-actions {
                display: flex;
                flex-wrap: wrap;
                gap: 0.6rem;
            }
            .report-message,
            .report-ready {
                display: flex;
                align-items: center;
                gap: 0.65rem;
                padding: 1rem 1.25rem;
                border: 1px solid #e7e3ed;
                border-radius: 0.75rem;
                background: #fff;
                color: #625e69;
            }
            .report-error {
                border-color: #f3c7c4;
                background: #fff8f7;
                color: #b42318;
            }
            .report-ready {
                border-color: #bbdfc8;
                background: #f4fbf6;
                color: #28643a;
            }
            .report-message i,
            .report-ready i {
                font-size: 1.2rem;
            }
            .report-viewer {
                overflow: hidden;
                border: 1px solid #e7e3ed;
                border-radius: 0.75rem;
                background: #fff;
                box-shadow: 0 5px 20px rgb(34 27 49 / 5%);
            }
            .report-viewer-header {
                display: flex;
                align-items: center;
                justify-content: space-between;
                padding: 0.85rem 1.25rem;
                border-bottom: 1px solid #e7e3ed;
            }
            .report-viewer-header h2 {
                margin: 0.15rem 0 0;
                color: #403653;
                font-size: 0.95rem;
            }
            .report-pdf-frame {
                display: block;
                width: 100%;
                height: min(75vh, 820px);
                border: 0;
                background: #f1f0f4;
            }
            @media (max-width: 650px) {
                .report-toolbar {
                    align-items: stretch;
                }
                .report-actions {
                    display: grid;
                    grid-template-columns: 1fr;
                }
            }
        `
    ]
})
export class HistoriaClinicaReportePage implements OnDestroy {
    private readonly patientService = inject(PatientService);
    private readonly patientDocumentsService = inject(PatientDocumentsService);
    private readonly clinicalHistoryPdfService = inject(ClinicalHistoryPdfService);
    private readonly changeDetector = inject(ChangeDetectorRef);
    private readonly sanitizer = inject(DomSanitizer);

    patients: Paciente[] = [];
    selectedPatientId: number | null = null;
    report: ExpedienteReporte | null = null;
    loadingPatients = true;
    loadingReport = false;
    errorMessage = '';
    pdfViewerUrl: SafeResourceUrl | null = null;
    private pdfViewerObjectUrl: string | null = null;
    readonly reportTitle = 'Reporte de historia clínica';

    private readonly sections: Array<{ title: string; prefixes: string[]; keys: string[] }> = [
        {
            title: '1) Datos de identificación',
            prefixes: [],
            keys: [
                'elaborationDate',
                'firstAttentionDate',
                'clinicalRecordNumber',
                'establishment',
                'uniqueCode',
                'patientName',
                'birthDatePlace',
                'age',
                'identityNumber',
                'address',
                'schooling',
                'informationSource',
                'maritalStatus',
                'occupation',
                'phone'
            ]
        },
        { title: '2) Datos familiares', prefixes: ['mother', 'father'], keys: ['relevantFamilyData'] },
        { title: '3) Motivo de consulta', prefixes: [], keys: ['consultationReason'] },
        { title: '4) Psicoanálisis personal y familiar · Etapa prenatal', prefixes: ['prenatal'], keys: [] },
        { title: 'Etapa natal', prefixes: ['natal'], keys: [] },
        { title: 'Etapa postnatal', prefixes: ['postnatal'], keys: [] },
        { title: 'Infancia (0–2 años)', prefixes: ['infancy'], keys: [] },
        { title: 'Niñez temprana (3–6 años)', prefixes: ['earlyChildhood'], keys: [] },
        { title: 'Niñez media (7–10 años)', prefixes: ['middleChildhood'], keys: [] },
        { title: 'Adolescencia temprana (11–13 años)', prefixes: ['earlyAdolescence'], keys: [] },
        { title: 'Adolescencia media (14–17 años)', prefixes: ['middleAdolescence'], keys: [] },
        { title: 'Adolescencia tardía (18–22 años)', prefixes: ['lateAdolescence'], keys: [] },
        { title: 'Adultez temprana (23–40 años)', prefixes: ['earlyAdulthood'], keys: [] },
        { title: 'Adultez media (41–65 años)', prefixes: ['middleAdulthood'], keys: [] },
        { title: 'Adultez tardía (65 años en adelante)', prefixes: ['lateAdulthood'], keys: [] },
        {
            title: '5) Examen de funciones',
            prefixes: ['orientation', 'consciousness', 'dominant', 'backwardCounting', 'spelling', 'abstractReasoning', 'sensoryPerception', 'receptiveLanguage', 'expressiveLanguage', 'praxis', 'stereognosis', 'graphesthesia'],
            keys: []
        },
        { title: '6) Trastornos mentales o enfermedades importantes', prefixes: [], keys: ['disorders'] },
        { title: '7) Antecedentes psicológicos o psiquiátricos', prefixes: [], keys: ['psychologicalHistory'] },
        { title: '8) Instrumentos aplicados', prefixes: [], keys: ['appliedInstruments'] },
        { title: '9) Impresión diagnóstica', prefixes: [], keys: ['diagnosticImpression'] },
        { title: '10) Plan de tratamiento', prefixes: [], keys: ['treatmentPlan'] },
        { title: '11) Elaborado por', prefixes: [], keys: ['authorName', 'authorIdentity'] }
    ];

    private readonly labels: Record<string, string> = {
        elaborationDate: 'Fecha de elaboración',
        firstAttentionDate: 'Fecha de primera atención',
        clinicalRecordNumber: 'Número de historia clínica',
        establishment: 'Establecimiento',
        uniqueCode: 'Unicódigo',
        patientName: 'Nombre del paciente',
        birthDatePlace: 'Fecha y lugar de nacimiento',
        age: 'Edad',
        identityNumber: 'Número de cédula',
        address: 'Dirección',
        schooling: 'Escolaridad',
        informationSource: 'Fuente de información',
        maritalStatus: 'Estado civil',
        occupation: 'Ocupación y lugar de trabajo o estudio',
        phone: 'Teléfono',
        motherName: 'Nombre de la madre',
        motherAge: 'Edad de la madre',
        motherAddress: 'Dirección de la madre',
        motherSchooling: 'Escolaridad de la madre',
        motherOccupation: 'Ocupación de la madre',
        motherChildren: 'Número de hijos de la madre',
        motherPregnancies: 'Número de embarazos de la madre',
        motherDiseases: 'Enfermedades de la madre',
        motherWorkplace: 'Lugar de trabajo de la madre',
        motherMaritalStatus: 'Estado civil de la madre',
        fatherName: 'Nombre del padre',
        fatherAge: 'Edad del padre',
        fatherAddress: 'Dirección del padre',
        fatherSchooling: 'Escolaridad del padre',
        fatherOccupation: 'Ocupación del padre',
        fatherChildren: 'Número de hijos del padre',
        fatherDiseases: 'Enfermedades del padre',
        fatherWorkplace: 'Lugar de trabajo del padre',
        fatherMaritalStatus: 'Estado civil del padre',
        fatherPhone: 'Teléfono del padre',
        fatherRelationship: 'Parentesco del padre',
        relevantFamilyData: 'Datos familiares relevantes',
        consultationReason: 'Motivo de consulta',
        diagnosticImpression: 'Impresión diagnóstica',
        treatmentPlan: 'Plan de tratamiento',
        psychologicalHistory: 'Antecedentes psicológicos o psiquiátricos',
        appliedInstruments: 'Instrumentos aplicados',
        disorders: 'Trastornos mentales o enfermedades importantes',
        earlyChildhoodSchoolStart: 'Inicio escolar',
        earlyChildhoodComplications: 'Complicaciones',
        earlyChildhoodSchoolChanges: 'Cambios escolares',
        earlyChildhoodChangeReason: 'Motivo del cambio escolar',
        earlyChildhoodSocialization: 'Socialización',
        earlyChildhoodGroupAttitude: 'Actitud frente al grupo',
        earlyChildhoodSkills: 'Destrezas escolares',
        earlyChildhoodDifficulties: 'Dificultades escolares',
        earlyChildhoodFamily: 'Relación familiar',
        earlyChildhoodDiseases: 'Enfermedades',
        earlyChildhoodPsychology: 'Aspecto psicológico relevante',
        earlyChildhoodImportantData: 'Dato importante',
        prenatalRelationship: 'Relación de pareja durante etapa prenatal',
        prenatalPregnancy: 'Tipo de embarazo',
        prenatalDiseases: 'Enfermedades prenatales',
        natalGestationalAge: 'Edad gestacional',
        natalComplications: 'Complicaciones médicas al nacer',
        natalControls: 'Controles prenatales',
        natalEmotionalState: 'Situación emocional durante el embarazo',
        postnatalWeeks: 'Semanas al nacer',
        postnatalCry: 'Llanto inmediato',
        postnatalBirthType: 'Tipo de parto',
        postnatalFather: 'Acompañamiento del padre',
        postnatalSkinContact: 'Contacto piel a piel',
        postnatalDiseases: 'Enfermedades al nacer',
        infancyFeeding: 'Alimentación en infancia',
        infancyCrawling: 'Gateo',
        infancyCrawlingComplications: 'Complicaciones del gateo',
        infancyWalking: 'Inicio de la marcha',
        infancyWalkingComplications: 'Complicaciones de la marcha',
        infancySitting: 'Sedestación',
        infancySittingComplications: 'Complicaciones de sedestación',
        infancySphincter: 'Control de esfínteres',
        infancySphincterComplications: 'Complicaciones del control de esfínteres',
        infancySpeech: 'Inicio del habla',
        infancySpeechComplications: 'Complicaciones del habla',
        infancyDiseases: 'Enfermedades en infancia',
        infancyCare: 'Cuidado en infancia',
        infancyObservations: 'Observaciones de infancia',
        infancyImportantData: 'Dato importante de infancia',
        orientationTime: 'Orientación en tiempo',
        orientationSpace: 'Orientación en espacio',
        orientationPerson: 'Orientación en persona',
        consciousness: 'Conciencia',
        dominantEar: 'Dominancia de oído',
        dominantHand: 'Dominancia de manos',
        dominantFoot: 'Dominancia de pies',
        orientationObservations: 'Observaciones de orientación',
        backwardCounting: 'Numeración hacia atrás',
        backwardCountingDifficulties: 'Dificultades de numeración',
        spelling: 'Deletreo',
        spellingDifficulties: 'Dificultades de deletreo',
        abstractReasoning: 'Juicio y razonamiento abstracto',
        sensoryPerception: 'Sensopercepción',
        receptiveLanguage: 'Lenguaje receptivo',
        receptiveLanguageDifficulties: 'Dificultades de lenguaje receptivo',
        expressiveLanguage: 'Lenguaje expresivo',
        expressiveLanguageDifficulties: 'Dificultades de lenguaje expresivo',
        praxisTask: 'Tarea de praxis',
        praxisDifficulties: 'Dificultades de praxis',
        stereognosis: 'Estereognosis',
        stereognosisDifficulties: 'Dificultades de estereognosis',
        graphesthesia: 'Grafestesia',
        graphesthesiaDifficulties: 'Dificultades de grafestesia',
        authorName: 'Profesional que elabora',
        authorIdentity: 'Cédula del profesional'
    };

    constructor() {
        afterNextRender(() => {
            this.patientService.listPatients().subscribe({
                next: (patients) => {
                    this.patients = patients;
                    this.loadingPatients = false;
                    this.changeDetector.markForCheck();
                },
                error: (error: unknown) => {
                    this.loadingPatients = false;
                    this.errorMessage = this.getErrorMessage(error, 'No se pudo cargar la lista de pacientes.');
                    this.changeDetector.markForCheck();
                }
            });
        });
    }

    onPatientChange(patientId: number | null): void {
        this.report = null;
        this.clearPdfViewer();
        this.errorMessage = '';
        this.selectedPatientId = patientId;
        if (patientId === null) {
            this.loadingReport = false;
            return;
        }

        this.loadingReport = true;
        forkJoin({
            fichasClinicas: this.patientDocumentsService.listClinicalForms<ClinicalFormDocument>(patientId)
        }).subscribe({
            next: (report) => {
                if (this.selectedPatientId !== patientId) return;
                const patient = this.patients.find((item) => item.idPa === patientId);
                if (!patient) {
                    this.errorMessage = 'No se encontró el paciente seleccionado para preparar el reporte.';
                    this.loadingReport = false;
                    this.changeDetector.markForCheck();
                    return;
                }
                this.report = {
                    paciente: patient,
                    fichasClinicas: report.fichasClinicas
                };
                this.updatePdfViewer();
                this.changeDetector.markForCheck();
            },
            error: (error: unknown) => {
                if (this.selectedPatientId === patientId) {
                    this.errorMessage = this.getErrorMessage(error, 'No se pudo cargar el expediente completo.');
                    this.loadingReport = false;
                    this.changeDetector.markForCheck();
                }
            },
            complete: () => {
                if (this.selectedPatientId === patientId) {
                    this.loadingReport = false;
                    this.changeDetector.markForCheck();
                }
            }
        });
    }

    get selectedPatient(): Paciente | undefined {
        return this.patients.find((patient) => patient.idPa === this.selectedPatientId);
    }

    formSections(form: PatientDocument<ClinicalFormDocument>): SeccionFichaReporte[] {
        const formData = Object.assign({}, form.datos?.formData ?? {}, ...Object.values(form.datos?.psicoanamnesis ?? {}));
        const entries = Object.entries(formData)
            .filter(([, value]) => value !== null && value !== undefined)
            .map(([key, value]) => ({
                key,
                label: this.labels[key] ?? this.humanizeKey(key),
                value: String(value).trim() || 'No registrado',
                wide: this.isWideField(key)
            }));
        const assignedKeys = new Set<string>();
        const sections = this.sections
            .map((section) => {
                const fields = entries
                    .filter(({ key }) => {
                        const belongsByKey = section.keys.includes(key);
                        const belongsByPrefix = section.prefixes.some((prefix) => key.startsWith(prefix));
                        if (belongsByKey || belongsByPrefix) assignedKeys.add(key);
                        return belongsByKey || belongsByPrefix;
                    })
                    .map(({ key, label, value, wide }) => ({ key, label, value, wide }));
                return { title: section.title, fields };
            })
            .filter((section) => section.fields.length > 0);

        const otherFields = entries.filter(({ key }) => !assignedKeys.has(key)).map(({ key, label, value, wide }) => ({ key, label, value, wide }));
        if (otherFields.length) sections.push({ title: 'Otros datos clínicos', fields: otherFields });
        return sections;
    }

    ngOnDestroy(): void {
        this.clearPdfViewer();
    }

    updatePdfViewer(): void {
        if (!this.report) return;
        this.clearPdfViewer();
        this.pdfViewerObjectUrl = URL.createObjectURL(this.createReportHtml());
        this.pdfViewerUrl = this.sanitizer.bypassSecurityTrustResourceUrl(this.pdfViewerObjectUrl);
    }

    clearPdfViewer(): void {
        if (this.pdfViewerObjectUrl) {
            URL.revokeObjectURL(this.pdfViewerObjectUrl);
        }
        this.pdfViewerObjectUrl = null;
        this.pdfViewerUrl = null;
    }

    printReport(): void {
        this.openReportWindow(true);
    }

    openPrintableReport(): void {
        this.openReportWindow(false);
    }

    private openReportWindow(print: boolean): void {
        if (!this.report) return;
        const reportWindow = window.open('', '_blank');
        if (!reportWindow) {
            this.errorMessage = 'El navegador bloqueó la ventana del reporte. Habilita las ventanas emergentes e inténtalo de nuevo.';
            this.changeDetector.markForCheck();
            return;
        }
        const html = this.createReportHtml();
        void html
            .text()
            .then((documentHtml) => {
                reportWindow.document.open();
                reportWindow.document.write(documentHtml);
                reportWindow.document.close();
                if (print) {
                    setTimeout(() => {
                        if (reportWindow.closed) return;
                        reportWindow.focus();
                        reportWindow.print();
                    }, 250);
                }
            })
            .catch(() => {
                reportWindow.close();
                this.errorMessage = 'No se pudo preparar el reporte imprimible. Inténtalo de nuevo.';
                this.changeDetector.markForCheck();
            });
    }

    private createReportHtml(): Blob {
        if (!this.report) {
            throw new Error('No hay una historia clínica cargada para generar el reporte.');
        }
        const duplicatePatientKeys = new Set(['patientName', 'identityNumber', 'address', 'phone']);
        const firstForm = this.report.fichasClinicas[0];
        const firstFormSections = firstForm ? this.formSections(firstForm) : [];
        const firstIdentification = firstFormSections.find(({ title }) => title.includes('Datos de identificación'));
        const firstFormValue = (key: string): string => firstIdentification?.fields.find((field) => field.key === key)?.value ?? '';
        const patientName = `${this.report.paciente.nombres} ${this.report.paciente.apellidos}`.trim() || firstFormValue('patientName');
        const patientId = this.report.paciente.cedula || firstFormValue('identityNumber') || 'No registrada';
        const generalFields: ClinicalHistoryPdfField[] = [
            { label: 'Nombre del paciente', value: patientName },
            { label: 'Cédula', value: patientId },
            {
                label: firstFormValue('birthDatePlace') && firstFormValue('birthDatePlace') !== 'No registrado' ? 'Fecha y lugar de nacimiento' : 'Fecha de nacimiento',
                value: firstFormValue('birthDatePlace') || this.report.paciente.fechaNacimiento || 'No registrada',
                wide: !!firstFormValue('birthDatePlace') && firstFormValue('birthDatePlace') !== 'No registrado'
            },
            { label: 'Teléfono', value: this.report.paciente.telefono || firstFormValue('phone') || 'No registrado' },
            { label: 'Correo', value: this.report.paciente.email || 'No registrado' },
            { label: 'Dirección', value: this.report.paciente.direccion || firstFormValue('address') || 'No registrada', wide: true }
        ];

        if (firstIdentification) {
            generalFields.push(...firstIdentification.fields.filter(({ key }) => !duplicatePatientKeys.has(key) && key !== 'birthDatePlace').map(({ label, value, wide }) => ({ label, value, wide })));
        }

        const sections: ClinicalHistoryPdfSection[] = [
            {
                title: 'Datos Generales y Filiación',
                fields: generalFields
            }
        ];

        if (this.report.paciente.responsable) {
            sections[0].fields.push(
                {
                    label: `Responsable · ${this.report.paciente.parentescoResponsable || 'Parentesco no registrado'}`,
                    value: `${this.report.paciente.responsable.nombres} ${this.report.paciente.responsable.apellidos}`.trim()
                },
                { label: 'Teléfono del responsable', value: this.report.paciente.responsable.telefono || 'No registrado' }
            );
        }

        for (const [index, form] of this.report.fichasClinicas.entries()) {
            const formSections = this.formSections(form);
            const isFirstForm = index === 0;
            const groups: ClinicalHistoryPdfGroup[] = formSections
                .filter((section) => !(isFirstForm && section.title.includes('Datos de identificación')))
                .map((section) => ({
                    title: section.title,
                    fields: section.fields.filter(({ key }) => !duplicatePatientKeys.has(key)).map(({ label, value, wide }) => ({ label, value, wide }))
                }))
                .filter((group) => group.fields.length > 0);
            const familyMembers = form.datos.familyMembers?.filter((member) => [member.nombre, member.edad, member.parentesco, member.convive, member.relacion].some((value) => String(value ?? '').trim() !== '')) ?? [];

            if (familyMembers.length) {
                groups.push({
                    title: 'Familiares convivientes',
                    fields: familyMembers.flatMap((member, memberIndex) => [
                        { label: `Familiar ${memberIndex + 1} · Nombre`, value: String(member.nombre ?? '').trim() || 'No registrado' },
                        { label: `Familiar ${memberIndex + 1} · Edad`, value: String(member.edad ?? '').trim() || 'No registrada' },
                        { label: `Familiar ${memberIndex + 1} · Parentesco`, value: String(member.parentesco ?? '').trim() || 'No registrado' },
                        { label: `Familiar ${memberIndex + 1} · Convive`, value: String(member.convive ?? '').trim() || 'No especificado' },
                        { label: `Familiar ${memberIndex + 1} · Tipo de relación`, value: String(member.relacion ?? '').trim() || 'No especificado' }
                    ])
                });
            }

            if (groups.length === 0) {
                groups.push({
                    title: 'Contenido de la ficha',
                    fields: [{ label: 'Estado', value: 'La ficha no contiene otros campos diligenciados.' }]
                });
            }
            sections.push({
                title: `Ficha ${index + 1} · ${this.formatDate(form.creadoEn) || 'Fecha no registrada'}`,
                fields: [],
                groups
            });
        }

        if (this.report.fichasClinicas.length === 0) {
            sections.push({
                title: 'Historia clínica psicológica',
                fields: [{ label: 'Estado', value: 'No hay fichas clínicas registradas para este paciente.' }]
            });
        }

        const clinicalRecordNumber = firstForm?.datos.formData['clinicalRecordNumber'] || '';
        const establishment = firstForm?.datos.formData['establishment'] || 'Psicoinner NS';
        return this.clinicalHistoryPdfService.generateHtml('REPORTE DE HISTORIA CLÍNICA', patientName, patientId, clinicalRecordNumber, establishment, sections);
    }

    private formatDate(value: string | undefined): string {
        if (!value) return '';
        const date = new Date(value);
        return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat('es-EC', { dateStyle: 'medium', timeStyle: 'short' }).format(date);
    }

    private humanizeKey(key: string): string {
        const stages: Array<[string, string]> = [
            ['earlyChildhood', 'Niñez temprana'],
            ['middleChildhood', 'Niñez media'],
            ['earlyAdolescence', 'Adolescencia temprana'],
            ['middleAdolescence', 'Adolescencia media'],
            ['lateAdolescence', 'Adolescencia tardía'],
            ['earlyAdulthood', 'Adultez temprana'],
            ['middleAdulthood', 'Adultez media'],
            ['lateAdulthood', 'Adultez tardía']
        ];
        const fieldLabels: Record<string, string> = {
            SchoolStart: 'Inicio escolar',
            Complications: 'Complicaciones',
            SchoolChanges: 'Cambios escolares',
            ChangeReason: 'Motivo del cambio',
            Socialization: 'Socialización',
            GroupAttitude: 'Actitud frente al grupo',
            Skills: 'Destrezas escolares o académicas',
            Difficulties: 'Dificultades',
            Family: 'Relación familiar',
            Diseases: 'Enfermedades',
            Psychology: 'Aspecto psicológico relevante',
            ImportantData: 'Dato importante',
            Interests: 'Intereses',
            Partner: 'Pareja',
            AcademicDifficulties: 'Dificultades académicas',
            PhysicalChanges: 'Cambios físicos',
            PsychologicalChanges: 'Cambios psicológicos',
            Education: 'Nivel de estudios',
            Occupation: 'Ocupación laboral'
        };
        const stage = stages.find(([prefix]) => key.startsWith(prefix));
        if (stage) {
            const suffix = key.slice(stage[0].length);
            return `${stage[1]}: ${fieldLabels[suffix] ?? this.splitKeyWords(suffix)}`;
        }

        return key.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/^./, (character) => character.toUpperCase());
    }

    private splitKeyWords(value: string): string {
        return value.replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase();
    }

    private isWideField(key: string): boolean {
        return (
            [
                'consultationReason',
                'relevantFamilyData',
                'psychologicalHistory',
                'appliedInstruments',
                'diagnosticImpression',
                'treatmentPlan',
                'abstractReasoning',
                'sensoryPerception',
                'receptiveLanguage',
                'receptiveLanguageDifficulties',
                'expressiveLanguage',
                'expressiveLanguageDifficulties',
                'praxisTask',
                'praxisDifficulties',
                'stereognosis',
                'stereognosisDifficulties',
                'graphesthesia',
                'graphesthesiaDifficulties'
            ].includes(key) || /(?:Observations|ImportantData|Family|Psychology|Diseases|Difficulties)$/.test(key)
        );
    }

    private getErrorMessage(error: unknown, fallback: string): string {
        if (error instanceof HttpErrorResponse && typeof error.error?.message === 'string') {
            return error.error.message;
        }
        return fallback;
    }
}
