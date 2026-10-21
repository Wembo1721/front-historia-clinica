export interface HistoriaClinica {
    idHcl: number;
    diagnostico: string;
    tratamiento: string;
    observaciones: string;
    pacienteId?: number;
    psicologoId?: number;
    citaId?: number;
}
