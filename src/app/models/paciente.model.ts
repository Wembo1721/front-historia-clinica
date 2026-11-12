import { Responsable } from './responsable.model';

export interface Paciente {
    idPa: number;
    cedula: string;
    nombres: string;
    apellidos: string;
    fechaNacimiento: string;
    codigoPais: string;
    telefono: string;
    email: string;
    direccion: string;
    estado: string;
    fechaCreacion: string;
    responsable?: Responsable | null;
    parentescoResponsable?: string | null;
}
