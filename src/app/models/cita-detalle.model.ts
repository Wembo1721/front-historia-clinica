import { Cita } from './cita.model';
import { Paciente } from './paciente.model';
import { Psicologo } from './psicologo.model';

export interface CitaDetalle extends Cita {
    id: number;
    fecha: string;
    paciente: Paciente;
    psicologo: Psicologo;
}
