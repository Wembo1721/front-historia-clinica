import { Cita } from './cita.model';

export type CitaRequest = Omit<Cita, 'idCit'>;
