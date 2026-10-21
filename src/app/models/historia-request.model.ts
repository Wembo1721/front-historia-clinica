import { HistoriaClinica } from './historia-clinica.model';

export type HistoriaRequest = Omit<HistoriaClinica, 'idHcl'>;
