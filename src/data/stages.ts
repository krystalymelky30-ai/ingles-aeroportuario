import type { StageDefinition, StageId, TripType } from '../types/content';

export const TRIP_TYPES: { id: TripType; labelEs: string }[] = [
  { id: 'arrival', labelEs: 'Llegada' },
  { id: 'departure', labelEs: 'Salida' },
  { id: 'emergency', labelEs: 'Imprevistos' },
  { id: 'numbers', labelEs: 'Números y dinero' },
];

export const STAGES: StageDefinition[] = [
  { id: 'arrival.greeting', tripType: 'arrival', labelEs: 'Recibimiento y confirmación', order: 1 },
  { id: 'arrival.luggage', tripType: 'arrival', labelEs: 'Equipaje y abordar', order: 2 },
  { id: 'arrival.comfort', tripType: 'arrival', labelEs: 'Comodidad (A/C, agua, Wi-Fi)', order: 3 },
  { id: 'arrival.highway_chat', tripType: 'arrival', labelEs: 'Plática Cancún–Tulum', order: 4 },
  { id: 'arrival.local_tips', tripType: 'arrival', labelEs: 'Tips locales', order: 5 },
  { id: 'arrival.hotel_dropoff', tripType: 'arrival', labelEs: 'Llegada al hotel', order: 6 },

  { id: 'departure.pickup', tripType: 'departure', labelEs: 'Recogida en hotel', order: 1 },
  { id: 'departure.flight_terminal', tripType: 'departure', labelEs: 'Confirmar vuelo y terminal', order: 2 },
  { id: 'departure.vacation_chat', tripType: 'departure', labelEs: 'Charla sobre sus vacaciones', order: 3 },
  { id: 'departure.airport_drive', tripType: 'departure', labelEs: 'Camino al aeropuerto', order: 4 },
  { id: 'departure.dropoff_farewell', tripType: 'departure', labelEs: 'Terminal y despedida', order: 5 },

  { id: 'emergency.traffic', tripType: 'emergency', labelEs: 'Tráfico y retrasos', order: 1 },
  { id: 'emergency.stops', tripType: 'emergency', labelEs: 'Paradas (baño, OXXO, cajero)', order: 2 },
  { id: 'emergency.flight_terminal', tripType: 'emergency', labelEs: 'Vuelo y terminal', order: 3 },
  { id: 'emergency.lost_items', tripType: 'emergency', labelEs: 'Objetos olvidados', order: 4 },
  { id: 'emergency.health_comfort', tripType: 'emergency', labelEs: 'Salud y comodidad', order: 5 },
  { id: 'emergency.missing_passenger', tripType: 'emergency', labelEs: 'Pasajero no localizado', order: 6 },

  { id: 'numbers.time_distance', tripType: 'numbers', labelEs: 'Tiempo y distancia', order: 1 },
  { id: 'numbers.prices_payments', tripType: 'numbers', labelEs: 'Precios y pagos', order: 2 },
  { id: 'numbers.terminals_flights', tripType: 'numbers', labelEs: 'Terminales y vuelos', order: 3 },
  { id: 'numbers.schedules', tripType: 'numbers', labelEs: 'Horas y horarios', order: 4 },
];

export const STAGE_MAP: Record<StageId, StageDefinition> = Object.fromEntries(
  STAGES.map((stage) => [stage.id, stage]),
) as Record<StageId, StageDefinition>;

export function getStagesByTripType(tripType: TripType): StageDefinition[] {
  return STAGES.filter((stage) => stage.tripType === tripType).sort((a, b) => a.order - b.order);
}
