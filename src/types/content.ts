export interface EnglishVariant {
  text: string;
  phoneticEs: string;
}

export type TripType = 'arrival' | 'departure' | 'emergency' | 'numbers';

export type StageId =
  | 'arrival.greeting'
  | 'arrival.luggage'
  | 'arrival.comfort'
  | 'arrival.highway_chat'
  | 'arrival.local_tips'
  | 'arrival.hotel_dropoff'
  | 'departure.pickup'
  | 'departure.flight_terminal'
  | 'departure.vacation_chat'
  | 'departure.airport_drive'
  | 'departure.dropoff_farewell'
  | 'emergency.traffic'
  | 'emergency.stops'
  | 'emergency.flight_terminal'
  | 'emergency.lost_items'
  | 'emergency.health_comfort'
  | 'emergency.missing_passenger'
  | 'numbers.time_distance'
  | 'numbers.prices_payments'
  | 'numbers.terminals_flights'
  | 'numbers.schedules';

export interface StageDefinition {
  id: StageId;
  tripType: TripType;
  labelEs: string;
  order: number;
}

export interface PassengerReply {
  id: string;
  intentEs: string;
  formal: EnglishVariant;
  native: EnglishVariant;
  driverFollowUpEs: string;
  driverFollowUpFormal: EnglishVariant;
  driverFollowUpNative: EnglishVariant;
}

export interface PhraseCard {
  id: string;
  tripType: TripType;
  stage: StageId;
  situationEs: string;
  spanish: string;
  keywords: string[];
  formal: EnglishVariant;
  native: EnglishVariant;
  culturalTipEs: string;
  passengerReplies: PassengerReply[];
}

export interface LifelinePhrase {
  id: string;
  spanish: string;
  english: EnglishVariant;
  whenToUseEs: string;
}

export interface CustomPhrase {
  id: string;
  source: 'custom' | 'ai';
  spanish: string;
  situationEs?: string;
  formal: EnglishVariant;
  native?: EnglishVariant;
  notesEs?: string;
  passengerReplies?: PassengerReply[];
  createdAt: string;
}

export interface SearchResult {
  kind: 'card' | 'lifeline' | 'custom';
  id: string;
  score: number;
}

export interface RoleplayOption {
  id: string;
  register: 'formal' | 'native';
  spanish: string;
  english: EnglishVariant;
  feedbackEs: string;
  nextNodeId: string;
}

export interface RoleplayNode {
  id: string;
  passengerFormal: EnglishVariant;
  passengerNative: EnglishVariant;
  passengerSpanish: string;
  speakerHintEs?: string;
  isEnding?: boolean;
  options: RoleplayOption[];
}

export interface RoleplayScenario {
  id: string;
  titleEs: string;
  tripType: 'arrival' | 'departure' | 'emergency';
  summaryEs: string;
  startNodeId: string;
  nodes: Record<string, RoleplayNode>;
}

export interface NativeEarDrill {
  id: string;
  category: 'reduction' | 'numbers';
  pattern: string;
  formalChunk: string;
  nativeChunk: string;
  phoneticEs: string;
  explanationEs: string;
  exampleFormal: EnglishVariant;
  exampleNative: EnglishVariant;
  exampleSpanish: string;
  quizOptionsEs: string[];
  correctQuizIndex: number;
}
