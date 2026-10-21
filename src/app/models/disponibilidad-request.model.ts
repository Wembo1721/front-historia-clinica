export interface DisponibilidadRequest {
    psicologoId: number;
    diaSemana: number;
    horaInicio: { hour: number; minute: number };
    horaFin: { hour: number; minute: number };
}
