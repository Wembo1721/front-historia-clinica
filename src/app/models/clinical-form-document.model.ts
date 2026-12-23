export interface FamilyMember {
    nombre: string;
    edad: string;
    parentesco: string;
    convive: string;
    relacion: string;
}

export interface ClinicalFormDocument {
    formData: Record<string, string>;
    familyMembers: FamilyMember[];
    psicoanamnesis?: Record<string, Record<string, string>>;
}
