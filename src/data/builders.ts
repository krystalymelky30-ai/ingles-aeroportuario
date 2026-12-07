import type { EnglishVariant, PassengerReply } from '../types/content';

/** Atajo para escribir una frase en inglés con su pronunciación. */
export const v = (text: string, phoneticEs: string): EnglishVariant => ({ text, phoneticEs });

/** Atajo para escribir una posible respuesta del pasajero y lo que contesta el chofer. */
export function reply(
  id: string,
  intentEs: string,
  formal: EnglishVariant,
  native: EnglishVariant,
  driverFollowUpEs: string,
  driverFollowUpFormal: EnglishVariant,
  driverFollowUpNative: EnglishVariant,
): PassengerReply {
  return { id, intentEs, formal, native, driverFollowUpEs, driverFollowUpFormal, driverFollowUpNative };
}
