import type { LifelinePhrase } from '../types/content';

export const LIFELINE_PHRASES: LifelinePhrase[] = [
  {
    id: 'll-repeat-slowly',
    spanish: '¿Me lo repite más despacio?',
    english: { text: 'Sorry, could you say that again, slowly?', phoneticEs: 'Sóri, cud yúu séi dat aguén, slóuli?' },
    whenToUseEs: 'Cuando no entendiste. Es la frase más útil: úsala sin pena, a los turistas no les molesta.',
  },
  {
    id: 'll-one-moment',
    spanish: 'Un momento, por favor.',
    english: { text: 'One moment, please.', phoneticEs: 'Uán móumant, plíis.' },
    whenToUseEs: 'Para ganar tiempo mientras buscas la frase o revisas algo.',
  },
  {
    id: 'll-let-me-check',
    spanish: 'Déjeme revisar.',
    english: { text: 'Let me check.', phoneticEs: 'Let mi chek.' },
    whenToUseEs: 'Cuando te preguntan algo que debes confirmar: hora, terminal o reservación.',
  },
  {
    id: 'll-english-basic',
    spanish: 'Disculpe, mi inglés no es muy bueno, pero lo intento.',
    english: {
      text: "Sorry, my English is not very good, but I'm trying.",
      phoneticEs: 'Sóri, mái Ínglish iz nat véri gud, bat áim tráing.',
    },
    whenToUseEs: 'Al inicio, si notas que hablan rápido. Casi siempre empiezan a hablar más lento.',
  },
  {
    id: 'll-write-it',
    spanish: '¿Me lo puede escribir o enseñar en su celular?',
    english: {
      text: 'Could you write it down or show me on your phone?',
      phoneticEs: 'Cud yúu ráit it dáun or shóu mi on yor fóun?',
    },
    whenToUseEs: 'Para direcciones, nombres de hotel o números que no entiendes al oído.',
  },
  {
    id: 'll-yes-no-problem',
    spanish: 'Sí, no hay problema.',
    english: { text: 'Yes, no problem.', phoneticEs: 'Yes, nóu práblam.' },
    whenToUseEs: 'Para aceptar una petición sencilla.',
  },
  {
    id: 'll-call-office',
    spanish: 'No estoy seguro, déjeme llamar a la oficina.',
    english: { text: "I'm not sure. Let me call the office.", phoneticEs: 'Áim nat shur. Let mi col di ófis.' },
    whenToUseEs: 'Cuando no sabes la respuesta: cambios de reservación, precios u horarios.',
  },
  {
    id: 'll-what-mean',
    spanish: '¿Qué significa eso?',
    english: { text: 'What does that mean?', phoneticEs: 'Uát das dat míin?' },
    whenToUseEs: 'Cuando escuchas una palabra que no conoces.',
  },
  {
    id: 'll-one-more-time',
    spanish: 'Una vez más, por favor.',
    english: { text: 'One more time, please.', phoneticEs: 'Uán mor táim, plíis.' },
    whenToUseEs: 'Cuando entendiste casi todo y solo necesitas oírlo otra vez.',
  },
  {
    id: 'll-got-it',
    spanish: 'Entendido, gracias.',
    english: { text: 'Got it, thank you.', phoneticEs: 'Gárit, ténk yúu.' },
    whenToUseEs: 'Para confirmar que entendiste lo que te pidieron.',
  },
];
