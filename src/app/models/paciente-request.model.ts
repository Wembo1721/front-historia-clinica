import { Paciente } from './paciente.model';

export type PacienteRequest = Omit<Paciente, 'idPa'>;
