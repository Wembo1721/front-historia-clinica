import { Psicologo } from './psicologo.model';

export type PsicologoRequest = Omit<Psicologo, 'id'>;
