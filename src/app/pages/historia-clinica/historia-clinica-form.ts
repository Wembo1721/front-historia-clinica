import { afterNextRender, ChangeDetectorRef, Component, DoCheck, HostListener, inject, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { SelectModule } from 'primeng/select';
import { AccordionModule } from 'primeng/accordion';
import { HttpErrorResponse } from '@angular/common/http';
import { Paciente } from '../../models/paciente.model';
import { ClinicalFormDocument, FamilyMember } from '../../models/clinical-form-document.model';
import { PatientService } from '../../services/patient.service';
import { ClinicalFormPersistenceService } from '../../services/clinical-form-persistence.service';
import { PatientDocument } from '../../services/patient-documents.service';
import { MessageService } from 'primeng/api';
import { ToastModule } from 'primeng/toast';

interface FormField {
    key: string;
    label: string;
    type?: 'text' | 'number' | 'date' | 'textarea' | 'select';
    options?: string[];
    wide?: boolean;
}

interface FormBlock {
    key?: string;
    title: string;
    fields: FormField[];
}

@Component({
    selector: 'app-historia-clinica-form',
    standalone: true,
    imports: [CommonModule, FormsModule, ButtonModule, SelectModule, AccordionModule, ToastModule],
    providers: [MessageService],
    templateUrl: './historia-clinica-form.html',
    styles: [
        `
            :host {
                display: block;
            }
            .clinical-sheet {
                width: 100%;
                max-width: 1100px;
                margin: 0 auto;
                overflow: visible;
                border: 1px solid #e1deea;
                border-radius: 1rem;
                background: #fff;
                color: #24232a;
                box-shadow: 0 8px 28px rgb(34 27 49 / 6%);
            }
            .clinical-sticky-bar {
                position: sticky;
                top: 0;
                z-index: 50;
                display: flex;
                flex-wrap: wrap;
                align-items: center;
                justify-content: space-between;
                gap: 0.75rem 1.25rem;
                padding: 0.85rem 1rem;
                border-bottom: 1px solid #e1deea;
                border-radius: 1rem 1rem 0 0;
                background: rgb(255 255 255 / 96%);
                box-shadow: 0 4px 12px rgb(34 27 49 / 7%);
                backdrop-filter: blur(12px);
            }
            .sticky-title {
                margin: 0;
                color: #403653;
                font-size: 1rem;
                font-weight: 800;
            }
            .save-state {
                display: inline-flex;
                align-items: center;
                gap: 0.45rem;
                color: #52606d;
                font-size: 0.8rem;
                font-weight: 600;
            }
            .save-state.dirty {
                color: #a16207;
            }
            .save-state.error {
                color: #b42318;
            }
            .save-state.saved i {
                color: #15803d;
            }
            .save-state.dirty i {
                color: #ca8a04;
            }
            .save-state.saving i {
                color: #2563eb;
                animation: save-spin 1s linear infinite;
            }
            @keyframes save-spin {
                to {
                    transform: rotate(360deg);
                }
            }
            .clinical-toolbar {
                display: flex;
                flex-wrap: wrap;
                align-items: end;
                justify-content: space-between;
                gap: 1rem;
                padding: 1rem;
                background: #fff;
                border-bottom: 1px solid #e1deea;
            }
            .clinical-metadata,
            .clinical-grid {
                display: grid;
                grid-template-columns: repeat(2, minmax(0, 1fr));
            }
            .clinical-cell {
                min-width: 0;
                padding: 0.65rem 0.75rem;
                border-right: 1px solid #d5d2db;
                border-bottom: 1px solid #d5d2db;
            }
            .clinical-cell:nth-child(2n) {
                border-right: 0;
            }
            .clinical-cell.full {
                grid-column: 1 / -1;
                border-right: 0;
            }
            .clinical-label {
                display: block;
                margin-bottom: 0.3rem;
                color: #494550;
                font-size: 0.78rem;
                font-weight: 700;
            }
            .clinical-control {
                width: 100%;
                min-height: 2.4rem;
                padding: 0.45rem 0.55rem;
                border: 1px solid #bcb8c4;
                border-radius: 3px;
                background: #fff;
                color: #24232a;
                font: inherit;
            }
            textarea.clinical-control {
                min-height: 5rem;
                resize: vertical;
            }
            .clinical-section {
                margin: 0;
                padding: 0;
                border: 0;
                border-bottom: 1px solid #e1deea;
            }
            .clinical-section legend {
                width: 100%;
                padding: 0.75rem;
                background: #f5f3fa;
                color: #403653;
                font-size: 0.92rem;
                font-weight: 800;
            }
            .subheading {
                grid-column: 1 / -1;
                padding: 0.65rem 0.75rem;
                background: #fbfaff;
                border-bottom: 1px solid #e1deea;
                font-size: 0.83rem;
                font-weight: 700;
            }
            .family-row {
                padding: 0.85rem;
                border-bottom: 1px solid #d5d2db;
            }
            .family-fields {
                display: grid;
                grid-template-columns: 2fr 0.7fr 1.4fr 1.2fr 1.5fr;
                gap: 0.65rem;
            }
            .stage-tabs {
                display: flex;
                gap: 0.35rem;
                overflow-x: auto;
                padding: 0.85rem;
                border-bottom: 1px solid #e1deea;
                scrollbar-width: thin;
            }
            .stage-tab {
                display: inline-flex;
                flex: 0 0 auto;
                align-items: center;
                gap: 0.45rem;
                padding: 0.55rem 0.7rem;
                border: 1px solid #d5d2db;
                border-radius: 999px;
                background: #fff;
                color: #494550;
                font: inherit;
                font-size: 0.78rem;
                cursor: pointer;
            }
            .stage-tab[aria-selected='true'] {
                border-color: #51416f;
                background: #f5f3fa;
                color: #403653;
                font-weight: 700;
            }
            .stage-dot {
                width: 0.55rem;
                height: 0.55rem;
                flex: 0 0 auto;
                border-radius: 50%;
                background: #cbd5e1;
            }
            .stage-dot.complete {
                background: #16a34a;
            }
            .stage-dot.pending {
                background: #eab308;
            }
            .stage-content {
                padding: 0.75rem;
            }
            .stage-navigation {
                display: flex;
                flex-wrap: wrap;
                justify-content: space-between;
                gap: 0.75rem;
                padding: 1rem;
                border-top: 1px solid #e1deea;
            }
            @media (max-width: 760px) {
                .clinical-metadata,
                .clinical-grid {
                    grid-template-columns: 1fr;
                }
                .clinical-cell,
                .clinical-cell:nth-child(2n) {
                    border-right: 0;
                }
                .clinical-cell.full {
                    grid-column: auto;
                }
                .family-fields {
                    grid-template-columns: repeat(2, minmax(0, 1fr));
                }
                .clinical-toolbar {
                    align-items: stretch;
                }
            }
            @media (max-width: 420px) {
                .clinical-sheet {
                    border-radius: 0.75rem;
                }
                .clinical-sticky-bar {
                    padding: 0.75rem;
                    border-radius: 0.75rem 0.75rem 0 0;
                }
                .clinical-toolbar {
                    padding: 0.75rem;
                }
                .family-fields {
                    grid-template-columns: 1fr;
                }
                .family-row {
                    padding: 0.65rem;
                }
            }
            @media print {
                :host {
                    color: #000;
                }
                .clinical-sheet {
                    max-width: none;
                    border: 0;
                    border-radius: 0;
                    box-shadow: none;
                }
                .no-print {
                    display: none !important;
                }
                .clinical-sticky-bar {
                    position: static;
                    box-shadow: none;
                }
                .clinical-section legend {
                    print-color-adjust: exact;
                    -webkit-print-color-adjust: exact;
                }
                .clinical-control {
                    border: 0;
                    border-bottom: 1px solid #999;
                    border-radius: 0;
                    padding-left: 0;
                }
                textarea.clinical-control {
                    min-height: 2rem;
                }
                .clinical-section {
                    break-inside: avoid;
                }
            }
        `
    ]
})
export class HistoriaClinicaFormPage implements DoCheck, OnDestroy {
    private readonly patientService = inject(PatientService);
    private readonly clinicalFormPersistenceService = inject(ClinicalFormPersistenceService);
    private readonly messageService = inject(MessageService);
    private readonly changeDetector = inject(ChangeDetectorRef);

    patients: Paciente[] = [];
    selectedPatientId: number | null = null;
    lookupLoading = true;
    loadingDocument = false;
    saving = false;
    loadError = '';
    selectedAnamnesisStage = 'Etapa prenatal';
    activePatientId: number | null = null;
    saveStatus: 'saved' | 'dirty' | 'saving' | 'error' = 'saved';
    lastSavedAt: Date | null = null;
    private snapshot = '';
    private observedSnapshot = '';
    private autoSaveTimer: ReturnType<typeof setTimeout> | null = null;
    readonly today = new Date().toISOString().slice(0, 10);
    readonly data: Record<string, string> = {
        elaborationDate: this.today,
        firstAttentionDate: '',
        clinicalRecordNumber: '',
        establishment: 'Psicoinner NS',
        uniqueCode: '84751',
        patientName: '',
        birthDatePlace: '',
        age: '',
        identityNumber: '',
        address: '',
        schooling: '',
        informationSource: '',
        maritalStatus: '',
        occupation: '',
        phone: '',
        relevantFamilyData: '',
        consultationReason: '',
        disorders: '',
        psychologicalHistory: '',
        appliedInstruments: '',
        diagnosticImpression: '',
        treatmentPlan: '',
        authorName: '',
        authorIdentity: ''
    };
    private readonly initialData = { ...this.data };
    familyMembers: FamilyMember[] = [this.emptyFamilyMember(), this.emptyFamilyMember(), this.emptyFamilyMember(), this.emptyFamilyMember(), this.emptyFamilyMember()];
    private clinicalDocumentId: number | null = null;

    readonly motherFields: FormField[] = [
        { key: 'motherName', label: 'Nombre' },
        { key: 'motherAge', label: 'Edad', type: 'number' },
        { key: 'motherAddress', label: 'Dirección' },
        { key: 'motherSchooling', label: 'Escolaridad' },
        { key: 'motherOccupation', label: 'Ocupación' },
        { key: 'motherChildren', label: 'Número de hijos', type: 'number' },
        { key: 'motherPregnancies', label: 'Número de embarazos', type: 'number' },
        { key: 'motherDiseases', label: 'Enfermedades importantes', wide: true },
        { key: 'motherWorkplace', label: 'Lugar de trabajo' },
        { key: 'motherMaritalStatus', label: 'Estado civil' }
    ];
    readonly fatherFields: FormField[] = [
        { key: 'fatherName', label: 'Nombre' },
        { key: 'fatherAge', label: 'Edad', type: 'number' },
        { key: 'fatherAddress', label: 'Dirección' },
        { key: 'fatherSchooling', label: 'Escolaridad' },
        { key: 'fatherOccupation', label: 'Ocupación' },
        { key: 'fatherChildren', label: 'Número de hijos', type: 'number' },
        { key: 'fatherDiseases', label: 'Enfermedades importantes', wide: true },
        { key: 'fatherWorkplace', label: 'Lugar de trabajo' },
        { key: 'fatherMaritalStatus', label: 'Estado civil' },
        { key: 'fatherPhone', label: 'Teléfono' },
        { key: 'fatherRelationship', label: 'Parentesco con el paciente' }
    ];

    readonly blocks: FormBlock[] = [
        {
            title: '1) Datos de identificación',
            fields: [
                { key: 'patientName', label: 'Nombre' },
                { key: 'birthDatePlace', label: 'Fecha y lugar de nacimiento' },
                { key: 'age', label: 'Edad', type: 'number' },
                { key: 'identityNumber', label: 'Número de cédula' },
                { key: 'address', label: 'Dirección' },
                { key: 'schooling', label: 'Escolaridad' },
                { key: 'informationSource', label: 'Fuente de información' },
                { key: 'maritalStatus', label: 'Estado civil' },
                { key: 'occupation', label: 'Ocupación y lugar de trabajo/estudio', wide: true },
                { key: 'phone', label: 'Teléfono' }
            ]
        },
        { title: '3) Motivo de consulta', fields: [{ key: 'consultationReason', label: 'Motivo de consulta', type: 'textarea', wide: true }] },
        {
            key: 'prenatal',
            title: 'Etapa prenatal',
            fields: [
                { key: 'prenatalRelationship', label: 'Tipo de relación de pareja' },
                { key: 'prenatalPregnancy', label: 'Tipo de embarazo' },
                { key: 'prenatalDiseases', label: 'Enfermedades', type: 'textarea', wide: true }
            ]
        },
        {
            key: 'natal',
            title: 'Etapa natal',
            fields: [
                { key: 'natalGestationalAge', label: 'Edad gestacional' },
                { key: 'natalComplications', label: 'Complicaciones médicas' },
                { key: 'natalControls', label: 'Controles' },
                { key: 'natalEmotionalState', label: 'Situación emocional' }
            ]
        },
        {
            key: 'postnatal',
            title: 'Etapa postnatal',
            fields: [
                { key: 'postnatalWeeks', label: 'Semanas al nacer' },
                { key: 'postnatalCry', label: 'Llanto inmediato' },
                { key: 'postnatalBirthType', label: 'Tipo de parto' },
                { key: 'postnatalFather', label: 'Acompañamiento del padre' },
                { key: 'postnatalSkinContact', label: 'Contacto piel a piel' },
                { key: 'postnatalDiseases', label: 'Enfermedades al nacer' }
            ]
        },
        {
            key: 'infancy',
            title: 'Infancia (0-2 años)',
            fields: [
                { key: 'infancyFeeding', label: 'Alimentación' },
                { key: 'infancyCrawling', label: 'Gateo' },
                { key: 'infancyCrawlingComplications', label: 'Complicaciones del gateo' },
                { key: 'infancyWalking', label: 'Inicio de la marcha' },
                { key: 'infancyWalkingComplications', label: 'Complicaciones de la marcha' },
                { key: 'infancySitting', label: 'Sedestación' },
                { key: 'infancySittingComplications', label: 'Complicaciones de sedestación' },
                { key: 'infancySphincter', label: 'Control de esfínteres' },
                { key: 'infancySphincterComplications', label: 'Complicaciones' },
                { key: 'infancySpeech', label: 'Inicio del habla' },
                { key: 'infancySpeechComplications', label: 'Complicaciones' },
                { key: 'infancyDiseases', label: 'Enfermedades' },
                { key: 'infancyCare', label: 'Cuidado' },
                { key: 'infancyObservations', label: 'Observaciones', type: 'textarea', wide: true },
                { key: 'infancyImportantData', label: 'Dato importante', type: 'textarea', wide: true }
            ]
        },
        {
            key: 'earlyChildhood',
            title: 'Niñez temprana (3-6 años)',
            fields: [
                { key: 'earlyChildhoodSchoolStart', label: 'Inicio escolar' },
                { key: 'earlyChildhoodComplications', label: 'Complicaciones' },
                { key: 'earlyChildhoodSchoolChanges', label: 'Cambios escolares' },
                { key: 'earlyChildhoodChangeReason', label: 'Motivo' },
                { key: 'earlyChildhoodSocialization', label: 'Socialización' },
                { key: 'earlyChildhoodGroupAttitude', label: 'Actitud de grupo' },
                { key: 'earlyChildhoodSkills', label: 'Destrezas escolares' },
                { key: 'earlyChildhoodDifficulties', label: 'Dificultades escolares' },
                { key: 'earlyChildhoodFamily', label: 'Relación familiar', type: 'textarea', wide: true },
                { key: 'earlyChildhoodDiseases', label: 'Enfermedades' },
                { key: 'earlyChildhoodPsychology', label: 'Aspecto psicológico relevante', type: 'textarea', wide: true },
                { key: 'earlyChildhoodImportantData', label: 'Dato importante', type: 'textarea', wide: true }
            ]
        },
        {
            key: 'middleChildhood',
            title: 'Niñez media (7-10 años)',
            fields: [
                { key: 'middleChildhoodSocialization', label: 'Socialización' },
                { key: 'middleChildhoodGroupAttitude', label: 'Actitud de grupo' },
                { key: 'middleChildhoodSkills', label: 'Destrezas escolares' },
                { key: 'middleChildhoodDifficulties', label: 'Dificultades escolares' },
                { key: 'middleChildhoodSchoolChanges', label: 'Cambios escolares' },
                { key: 'middleChildhoodChangeReason', label: 'Motivo' },
                { key: 'middleChildhoodFamily', label: 'Relación familiar', type: 'textarea', wide: true },
                { key: 'middleChildhoodDiseases', label: 'Enfermedades' },
                { key: 'middleChildhoodPsychology', label: 'Aspecto psicológico relevante', type: 'textarea', wide: true },
                { key: 'middleChildhoodImportantData', label: 'Dato importante', type: 'textarea', wide: true }
            ]
        },
        {
            key: 'earlyAdolescence',
            title: 'Adolescencia temprana (11-13 años)',
            fields: [
                { key: 'earlyAdolescenceSchoolStart', label: 'Inicio escolar' },
                { key: 'earlyAdolescenceDifficulties', label: 'Dificultades' },
                { key: 'earlyAdolescenceSchoolChanges', label: 'Cambios escolares' },
                { key: 'earlyAdolescenceChangeReason', label: 'Motivos' },
                { key: 'earlyAdolescenceInterests', label: 'Intereses' },
                { key: 'earlyAdolescencePartner', label: 'Pareja' },
                { key: 'earlyAdolescenceSkills', label: 'Destrezas académicas' },
                { key: 'earlyAdolescenceAcademicDifficulties', label: 'Dificultades académicas' },
                { key: 'earlyAdolescencePhysicalChanges', label: 'Cambios físicos' },
                { key: 'earlyAdolescencePsychologicalChanges', label: 'Cambios psicológicos' },
                { key: 'earlyAdolescenceSocialization', label: 'Socialización' },
                { key: 'earlyAdolescenceFamily', label: 'Relación familiar' },
                { key: 'earlyAdolescenceDiseases', label: 'Enfermedades' },
                { key: 'earlyAdolescencePsychology', label: 'Aspecto psicológico relevante', type: 'textarea', wide: true },
                { key: 'earlyAdolescenceImportantData', label: 'Dato importante', type: 'textarea', wide: true }
            ]
        },
        {
            key: 'middleAdolescence',
            title: 'Adolescencia media (14-17 años)',
            fields: [
                { key: 'middleAdolescenceSchoolChanges', label: 'Cambios escolares' },
                { key: 'middleAdolescenceChangeReason', label: 'Motivos' },
                { key: 'middleAdolescenceInterests', label: 'Intereses' },
                { key: 'middleAdolescencePartner', label: 'Pareja' },
                { key: 'middleAdolescenceSkills', label: 'Destrezas académicas' },
                { key: 'middleAdolescenceAcademicDifficulties', label: 'Dificultades académicas' },
                { key: 'middleAdolescencePhysicalChanges', label: 'Cambios físicos' },
                { key: 'middleAdolescencePsychologicalChanges', label: 'Cambios psicológicos' },
                { key: 'middleAdolescenceSocialization', label: 'Socialización' },
                { key: 'middleAdolescenceFamily', label: 'Relación familiar' },
                { key: 'middleAdolescenceDiseases', label: 'Enfermedad' },
                { key: 'middleAdolescencePsychology', label: 'Aspecto psicológico relevante', type: 'textarea', wide: true },
                { key: 'middleAdolescenceImportantData', label: 'Dato importante', type: 'textarea', wide: true }
            ]
        },
        {
            key: 'lateAdolescence',
            title: 'Adolescencia tardía (17-22 años)',
            fields: [
                { key: 'lateAdolescenceInterests', label: 'Intereses' },
                { key: 'lateAdolescenceEducation', label: 'Nivel de estudio' },
                { key: 'lateAdolescencePhysicalChanges', label: 'Cambios físicos' },
                { key: 'lateAdolescenceSocialization', label: 'Socialización' },
                { key: 'lateAdolescencePartner', label: 'Pareja' },
                { key: 'lateAdolescenceDiseases', label: 'Enfermedad' },
                { key: 'lateAdolescencePsychology', label: 'Aspecto psicológico relevante', type: 'textarea', wide: true },
                { key: 'lateAdolescenceImportantData', label: 'Dato importante', type: 'textarea', wide: true }
            ]
        },
        {
            key: 'earlyAdulthood',
            title: 'Adultez temprana (23-40 años)',
            fields: [
                { key: 'earlyAdulthoodInterests', label: 'Intereses' },
                { key: 'earlyAdulthoodOccupation', label: 'Ocupación laboral' },
                { key: 'earlyAdulthoodSocialization', label: 'Socialización' },
                { key: 'earlyAdulthoodPartner', label: 'Pareja' },
                { key: 'earlyAdulthoodFamily', label: 'Relación familiar', wide: true },
                { key: 'earlyAdulthoodDiseases', label: 'Enfermedad' },
                { key: 'earlyAdulthoodPsychology', label: 'Aspecto psicológico relevante', type: 'textarea', wide: true },
                { key: 'earlyAdulthoodImportantData', label: 'Dato importante', type: 'textarea', wide: true }
            ]
        },
        {
            key: 'middleAdulthood',
            title: 'Adultez media (41-65 años)',
            fields: [
                { key: 'middleAdulthoodInterests', label: 'Intereses' },
                { key: 'middleAdulthoodOccupation', label: 'Ocupación laboral' },
                { key: 'middleAdulthoodSocialization', label: 'Socialización' },
                { key: 'middleAdulthoodPartner', label: 'Pareja' },
                { key: 'middleAdulthoodFamily', label: 'Relación familiar', wide: true },
                { key: 'middleAdulthoodDiseases', label: 'Enfermedad' },
                { key: 'middleAdulthoodPsychology', label: 'Aspecto psicológico relevante', type: 'textarea', wide: true },
                { key: 'middleAdulthoodImportantData', label: 'Dato importante', type: 'textarea', wide: true }
            ]
        },
        {
            key: 'lateAdulthood',
            title: 'Adultez tardía (65 años en adelante)',
            fields: [
                { key: 'lateAdulthoodInterests', label: 'Intereses' },
                { key: 'lateAdulthoodOccupation', label: 'Ocupación laboral' },
                { key: 'lateAdulthoodSocialization', label: 'Socialización' },
                { key: 'lateAdulthoodPartner', label: 'Pareja' },
                { key: 'lateAdulthoodFamily', label: 'Relación familiar', wide: true },
                { key: 'lateAdulthoodDiseases', label: 'Enfermedad' },
                { key: 'lateAdulthoodPsychology', label: 'Aspecto psicológico relevante', type: 'textarea', wide: true },
                { key: 'lateAdulthoodImportantData', label: 'Dato importante', type: 'textarea', wide: true }
            ]
        },
        {
            title: '5) Examen de funciones: memoria y orientación',
            fields: [
                { key: 'orientationTime', label: 'Ubicación en tiempo', type: 'select', options: ['Sí', 'No'] },
                { key: 'orientationSpace', label: 'Ubicación en espacio', type: 'select', options: ['Sí', 'No'] },
                { key: 'orientationPerson', label: 'Ubicación en persona', type: 'select', options: ['Sí', 'No'] },
                { key: 'consciousness', label: 'Conciencia' },
                { key: 'dominantEar', label: 'Dominancia de oído' },
                { key: 'dominantHand', label: 'Dominancia de manos' },
                { key: 'dominantFoot', label: 'Dominancia de pies' },
                { key: 'orientationObservations', label: 'Alguna observación', type: 'textarea', wide: true }
            ]
        },
        {
            title: 'Atención y memoria de trabajo',
            fields: [
                { key: 'backwardCounting', label: 'Numeración hacia atrás (acorde a su edad)' },
                { key: 'backwardCountingDifficulties', label: 'Dificultades' },
                { key: 'spelling', label: 'Deletrear una palabra (acorde a su edad)' },
                { key: 'spellingDifficulties', label: 'Dificultades' }
            ]
        },
        { title: 'Juicio y razonamiento abstracto', fields: [{ key: 'abstractReasoning', label: 'Observaciones', type: 'textarea', wide: true }] },
        { title: 'Sensopercepción', fields: [{ key: 'sensoryPerception', label: 'Observaciones', type: 'textarea', wide: true }] },
        {
            title: 'Lenguaje receptivo',
            fields: [
                { key: 'receptiveLanguage', label: 'Ejecución de órdenes verbales y escritas', type: 'textarea' },
                { key: 'receptiveLanguageDifficulties', label: 'Dificultades', type: 'textarea' }
            ]
        },
        {
            title: 'Lenguaje expresivo',
            fields: [
                { key: 'expressiveLanguage', label: 'Dificultad en torno al habla', type: 'textarea' },
                { key: 'expressiveLanguageDifficulties', label: 'Dificultades', type: 'textarea' }
            ]
        },
        {
            title: 'Praxis',
            fields: [
                { key: 'praxisTask', label: 'Tarea motora de cara y extremidades', type: 'textarea' },
                { key: 'praxisDifficulties', label: 'Dificultades', type: 'textarea' }
            ]
        },
        {
            title: 'Gnosia',
            fields: [
                { key: 'stereognosis', label: 'Estereognosis: identificar un objeto con ojos cerrados', type: 'textarea', wide: true },
                { key: 'stereognosisDifficulties', label: 'Dificultades', type: 'textarea' },
                { key: 'graphesthesia', label: 'Grafestesia: reconocimiento de signos sobre la piel', type: 'textarea', wide: true },
                { key: 'graphesthesiaDifficulties', label: 'Dificultades', type: 'textarea' }
            ]
        },
        { title: '6) Trastornos mentales o enfermedades importantes', fields: [{ key: 'disorders', label: 'Detalle', type: 'textarea', wide: true }] },
        { title: '7) Antecedentes psicológicos o psiquiátricos', fields: [{ key: 'psychologicalHistory', label: 'Detalle', type: 'textarea', wide: true }] },
        { title: '8) Instrumentos aplicados', fields: [{ key: 'appliedInstruments', label: 'Instrumentos y resultados', type: 'textarea', wide: true }] },
        { title: '9) Impresión diagnóstica', fields: [{ key: 'diagnosticImpression', label: 'Impresión diagnóstica', type: 'textarea', wide: true }] },
        { title: '10) Plan de tratamiento', fields: [{ key: 'treatmentPlan', label: 'Plan de tratamiento', type: 'textarea', wide: true }] },
        {
            title: 'Profesional que elabora',
            fields: [
                { key: 'authorName', label: 'Nombre del profesional' },
                { key: 'authorIdentity', label: 'Número de cédula' }
            ]
        }
    ];

    get anamnesisStages(): FormBlock[] {
        const firstStageIndex = this.blocks.findIndex((block) => block.title === 'Etapa prenatal');
        const examinationIndex = this.blocks.findIndex((block) => block.title === '5) Examen de funciones: memoria y orientación');
        return this.blocks.slice(firstStageIndex, examinationIndex);
    }

    get selectedAnamnesisBlock(): FormBlock | undefined {
        return this.anamnesisStages.find((stage) => stage.title === this.selectedAnamnesisStage);
    }

    get selectedAnamnesisIndex(): number {
        return this.anamnesisStages.findIndex((stage) => stage.title === this.selectedAnamnesisStage);
    }

    get psicoanamnesis(): Record<string, Record<string, string>> {
        return Object.fromEntries(this.anamnesisStages.map((stage) => [stage.key ?? this.stageKey(stage.title), Object.fromEntries(stage.fields.map((field) => [field.key, this.data[field.key] ?? '']))]));
    }

    get saveStatusText(): string {
        if (this.saving || this.saveStatus === 'saving') return 'Guardando...';
        if (this.saveStatus === 'error') return 'No se pudo guardar';
        if (this.isDirty) return 'Cambios sin guardar';
        return this.lastSavedAt ? `Guardado a las ${new Intl.DateTimeFormat('es-EC', { hour: 'numeric', minute: '2-digit' }).format(this.lastSavedAt)}` : 'Sin cambios pendientes';
    }

    get saveStatusIcon(): string {
        if (this.saving || this.saveStatus === 'saving') return 'bi bi-arrow-repeat';
        if (this.saveStatus === 'error') return 'bi bi-exclamation-circle';
        if (this.isDirty) return 'bi bi-circle-fill';
        return 'bi bi-check-circle-fill';
    }

    get isDirty(): boolean {
        return !!this.snapshot && this.currentSnapshot() !== this.snapshot;
    }

    get hasClinicalDocument(): boolean {
        return this.clinicalDocumentId !== null;
    }

    isStageDirty(stage: FormBlock): boolean {
        if (!this.isDirty) return false;
        const saved = this.snapshot ? (JSON.parse(this.snapshot) as { data: Record<string, string> }) : null;
        return stage.fields.some((field) => (saved?.data[field.key] ?? '') !== (this.data[field.key] ?? ''));
    }

    isStageComplete(stage: FormBlock): boolean {
        return stage.fields.some((field) => (this.data[field.key] ?? '').trim() !== '');
    }

    get consultationBlock(): FormBlock | undefined {
        return this.blocks.find((block) => block.title === '3) Motivo de consulta');
    }

    get examinationBlocks(): FormBlock[] {
        const firstExaminationIndex = this.blocks.findIndex((block) => block.title === '5) Examen de funciones: memoria y orientación');
        const disordersIndex = this.blocks.findIndex((block) => block.title === '6) Trastornos mentales o enfermedades importantes');
        return this.blocks.slice(firstExaminationIndex, disordersIndex);
    }

    get followUpBlocks(): FormBlock[] {
        const disordersIndex = this.blocks.findIndex((block) => block.title === '6) Trastornos mentales o enfermedades importantes');
        return this.blocks.slice(disordersIndex);
    }

    constructor() {
        afterNextRender(() => {
            this.patientService.listPatients().subscribe({
                next: (patients) => {
                    this.patients = patients;
                    this.lookupLoading = false;
                },
                error: () => (this.lookupLoading = false)
            });
        });
    }

    ngDoCheck(): void {
        if (this.loadingDocument || this.activePatientId === null) return;
        const currentSnapshot = this.currentSnapshot();
        if (currentSnapshot === this.observedSnapshot) return;
        this.observedSnapshot = currentSnapshot;
        if (currentSnapshot === this.snapshot) {
            this.saveStatus = 'saved';
            return;
        }
        this.saveStatus = 'dirty';
        this.scheduleAutoSave();
    }

    ngOnDestroy(): void {
        this.clearAutoSaveTimer();
    }

    canDeactivate(): boolean {
        if (!this.isDirty && !this.saving) return true;
        const leave = window.confirm('Hay cambios sin guardar. ¿Deseas salir de la historia clínica?');
        if (leave) this.clearAutoSaveTimer();
        return leave;
    }

    @HostListener('window:beforeunload', ['$event'])
    confirmPageExit(event: BeforeUnloadEvent): void {
        if (!this.isDirty || this.saving) return;
        event.preventDefault();
        event.returnValue = '';
    }

    onPatientChange(patientId: number | null): void {
        if (this.saving) {
            this.selectedPatientId = this.activePatientId;
            return;
        }
        if (this.activePatientId !== null && patientId !== this.activePatientId && this.isDirty) {
            const shouldSave = window.confirm('Hay cambios sin guardar. ¿Deseas guardarlos antes de cambiar de paciente?');
            if (!shouldSave) {
                this.selectedPatientId = this.activePatientId;
                return;
            }
            this.saveClinicalForm(false, false, () => this.loadPatient(patientId));
            return;
        }
        this.loadPatient(patientId);
    }

    private loadPatient(patientId: number | null): void {
        this.clearAutoSaveTimer();
        this.activePatientId = patientId;
        this.selectedPatientId = patientId;
        this.clinicalDocumentId = null;
        this.loadError = '';
        this.resetForm();
        if (patientId === null) {
            this.loadingDocument = false;
            this.snapshot = '';
            this.observedSnapshot = '';
            this.saveStatus = 'saved';
            this.lastSavedAt = null;
            return;
        }

        const patient = this.patients.find((item) => item.idPa === patientId);
        if (!patient) {
            this.loadError = 'No se encontró el paciente seleccionado.';
            this.loadingDocument = false;
            return;
        }

        this.populatePatientData(patient);
        this.populateResponsibleData(patient);
        this.loadingDocument = true;
        this.clinicalFormPersistenceService.getLatestClinicalForm(patientId).subscribe({
            next: (document) => {
                if (this.selectedPatientId !== patientId) return;
                if (document) this.loadClinicalDocument(document);
                this.populateResponsibleData(patient);
                this.snapshot = this.currentSnapshot();
                this.observedSnapshot = this.snapshot;
                this.saveStatus = 'saved';
                const savedAt = document ? new Date(document.actualizadoEn) : null;
                this.lastSavedAt = savedAt && !Number.isNaN(savedAt.getTime()) ? savedAt : null;
                this.changeDetector.markForCheck();
            },
            error: (error: unknown) => {
                if (this.selectedPatientId === patientId) {
                    this.loadError = this.errorMessage(error, 'No se pudo cargar la historia clínica guardada.');
                    this.loadingDocument = false;
                    this.saveStatus = 'error';
                    this.changeDetector.markForCheck();
                }
            },
            complete: () => {
                if (this.selectedPatientId === patientId) this.loadingDocument = false;
            }
        });
    }

    saveClinicalForm(automatic = false, continueAfterSave = false, afterSave?: () => void): void {
        const patientId = this.activePatientId;
        if (patientId === null || this.saving || this.loadingDocument || this.loadError) return;
        this.clearAutoSaveTimer();

        const datos: ClinicalFormDocument = {
            formData: { ...this.data },
            familyMembers: this.familyMembers.map((member) => ({ ...member })),
            psicoanamnesis: this.psicoanamnesis
        };
        const savedSnapshot = this.currentSnapshot();
        const documentId = this.clinicalDocumentId;
        const isEditing = documentId !== null;

        this.saving = true;
        this.saveStatus = 'saving';
        this.clinicalFormPersistenceService.saveClinicalForm(patientId, documentId, datos).subscribe({
            next: (document) => {
                if (this.activePatientId !== patientId) return;
                this.clinicalDocumentId = document.id;
                this.snapshot = savedSnapshot;
                this.observedSnapshot = savedSnapshot;
                this.lastSavedAt = new Date();
                this.saveStatus = this.currentSnapshot() === savedSnapshot ? 'saved' : 'dirty';
                if (!automatic) {
                    this.messageService.add({
                        severity: 'success',
                        summary: isEditing ? 'Historia clínica actualizada' : 'Historia clínica guardada',
                        detail: isEditing ? 'Los cambios se guardaron correctamente.' : 'La historia clínica se creó correctamente.'
                    });
                }
                this.changeDetector.markForCheck();
            },
            error: (error: unknown) => {
                this.saving = false;
                this.saveStatus = 'error';
                if (this.activePatientId === patientId) {
                    if (this.selectedPatientId !== patientId) this.selectedPatientId = patientId;
                    this.messageService.add({
                        severity: 'error',
                        summary: 'No se pudo guardar',
                        detail: this.errorMessage(error, 'No se pudo guardar la historia clínica.')
                    });
                }
                this.changeDetector.markForCheck();
            },
            complete: () => {
                this.saving = false;
                if (this.activePatientId !== patientId) return;
                if (continueAfterSave && this.currentSnapshot() === savedSnapshot) {
                    this.moveAnamnesisStage(1);
                }
                afterSave?.();
                if (this.isDirty) this.scheduleAutoSave();
                this.changeDetector.markForCheck();
            }
        });
    }

    selectAnamnesisStage(title: string): void {
        this.selectedAnamnesisStage = title;
    }

    moveAnamnesisStage(direction: -1 | 1): void {
        const nextIndex = this.selectedAnamnesisIndex + direction;
        const nextStage = this.anamnesisStages[nextIndex];
        if (nextStage) this.selectedAnamnesisStage = nextStage.title;
    }

    saveAndContinue(): void {
        if (this.selectedAnamnesisIndex >= this.anamnesisStages.length - 1) {
            this.saveClinicalForm();
            return;
        }
        if (this.isDirty) this.saveClinicalForm(false, true);
        else this.moveAnamnesisStage(1);
    }

    addFamilyMember(): void {
        this.familyMembers = [...this.familyMembers, this.emptyFamilyMember()];
    }

    removeFamilyMember(index: number): void {
        if (this.familyMembers.length > 1) {
            this.familyMembers = this.familyMembers.filter((_, memberIndex) => memberIndex !== index);
        }
    }

    private calculateAge(birthDate: string): string {
        if (!birthDate) return '';
        const birth = new Date(birthDate);
        if (Number.isNaN(birth.getTime())) return '';
        const now = new Date();
        let age = now.getFullYear() - birth.getFullYear();
        const hasHadBirthday = now.getMonth() > birth.getMonth() || (now.getMonth() === birth.getMonth() && now.getDate() >= birth.getDate());
        if (!hasHadBirthday) age--;
        return String(age);
    }

    private emptyFamilyMember(): FamilyMember {
        return { nombre: '', edad: '', parentesco: '', convive: '', relacion: '' };
    }

    private populatePatientData(patient: Paciente): void {
        this.data['patientName'] = `${patient.nombres} ${patient.apellidos}`;
        this.data['identityNumber'] = patient.cedula || '';
        this.data['address'] = patient.direccion || '';
        this.data['phone'] = patient.telefono || '';
        this.data['birthDatePlace'] = patient.fechaNacimiento || '';
        this.data['age'] = this.calculateAge(patient.fechaNacimiento);
    }

    private populateResponsibleData(patient: Paciente): void {
        const relationship = patient.parentescoResponsable?.trim() || '';
        const normalizedRelationship = relationship
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .toLowerCase();
        if (!/\b(padre|papa|progenitor)\b/.test(normalizedRelationship) || !patient.responsable) return;

        const responsible = patient.responsable;
        this.data['fatherName'] = `${responsible.nombres} ${responsible.apellidos}`.trim();
        this.data['fatherAge'] = this.calculateAge(responsible.fechaNacimiento);
        this.data['fatherAddress'] = responsible.direccion || '';
        this.data['fatherPhone'] = responsible.telefono || '';
        this.data['fatherRelationship'] = relationship;
    }

    private resetForm(): void {
        for (const key of Object.keys(this.data)) delete this.data[key];
        Object.assign(this.data, this.initialData);
        this.familyMembers = Array.from({ length: 5 }, () => this.emptyFamilyMember());
    }

    private loadClinicalDocument(document: PatientDocument<ClinicalFormDocument>): void {
        this.clinicalDocumentId = document.id;
        for (const key of Object.keys(this.data)) delete this.data[key];
        Object.assign(this.data, document.datos.formData ?? {});
        if (document.datos.psicoanamnesis) {
            for (const stage of Object.values(document.datos.psicoanamnesis)) {
                Object.assign(this.data, stage);
            }
        }
        this.familyMembers = document.datos.familyMembers ?? [this.emptyFamilyMember()];
    }

    private currentSnapshot(): string {
        return JSON.stringify({
            data: this.data,
            familyMembers: this.familyMembers
        });
    }

    private scheduleAutoSave(): void {
        this.clearAutoSaveTimer();
        if (this.activePatientId === null || this.loadingDocument || this.loadError) return;
        this.autoSaveTimer = setTimeout(() => {
            this.autoSaveTimer = null;
            if (this.isDirty && !this.saving) this.saveClinicalForm(true);
            this.changeDetector.markForCheck();
        }, 2000);
    }

    private clearAutoSaveTimer(): void {
        if (this.autoSaveTimer !== null) {
            clearTimeout(this.autoSaveTimer);
            this.autoSaveTimer = null;
        }
    }

    private stageKey(title: string): string {
        return title
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-|-$/g, '');
    }

    private errorMessage(error: unknown, fallback: string): string {
        if (error instanceof HttpErrorResponse && typeof error.error?.message === 'string') {
            return error.error.message;
        }
        return fallback;
    }
}
