import { describe, expect, it } from 'vitest';
import { STAGES, STAGE_MAP } from './stages';
import { CURATED_PHRASES } from './phrases';
import { LIFELINE_PHRASES } from './lifelines';

describe('content integrity', () => {
  it('ensures unique IDs across curated phrases and lifelines', () => {
    const ids = [...CURATED_PHRASES.map((p) => p.id), ...LIFELINE_PHRASES.map((l) => l.id)];
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('validates every curated phrase has formal, native, phoneticEs, valid stage, and >=1 reply', () => {
    for (const card of CURATED_PHRASES) {
      expect(STAGE_MAP[card.stage]).toBeDefined();
      expect(STAGE_MAP[card.stage].tripType).toBe(card.tripType);
      expect(card.situationEs.trim().length).toBeGreaterThan(0);
      expect(card.spanish.trim().length).toBeGreaterThan(0);
      expect(card.formal.text.trim().length).toBeGreaterThan(0);
      expect(card.formal.phoneticEs.trim().length).toBeGreaterThan(0);
      expect(card.native.text.trim().length).toBeGreaterThan(0);
      expect(card.native.phoneticEs.trim().length).toBeGreaterThan(0);
      expect(card.passengerReplies.length).toBeGreaterThanOrEqual(2);
      expect(card.passengerReplies.length).toBeLessThanOrEqual(4);
    }
  });

  it('validates every passenger reply has text and phoneticEs for all variants', () => {
    for (const card of CURATED_PHRASES) {
      for (const r of card.passengerReplies) {
        for (const variant of [r.formal, r.native, r.driverFollowUpFormal, r.driverFollowUpNative]) {
          expect(variant.text.trim().length, `${r.id} text`).toBeGreaterThan(0);
          expect(variant.phoneticEs.trim().length, `${r.id} phoneticEs`).toBeGreaterThan(0);
        }
        expect(r.intentEs.trim().length).toBeGreaterThan(0);
        expect(r.driverFollowUpEs.trim().length).toBeGreaterThan(0);
      }
    }
  });

  it('ensures unique IDs across passenger replies', () => {
    const ids = CURATED_PHRASES.flatMap((p) => p.passengerReplies.map((r) => r.id));
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('has an initial catalog of at least 24 cards', () => {
    expect(CURATED_PHRASES.length).toBeGreaterThanOrEqual(24);
  });

  it('follows the spelling rules in every phoneticEs (-cher, -bol, c before a/o/u)', () => {
    const all = [
      ...CURATED_PHRASES.flatMap((c) => [
        c.formal,
        c.native,
        ...c.passengerReplies.flatMap((r) => [r.formal, r.native, r.driverFollowUpFormal, r.driverFollowUpNative]),
      ]),
      ...LIFELINE_PHRASES.map((l) => l.english),
    ].map((v) => v.phoneticEs);
    const broken = all.filter((p) => /chur\b|bal\b|k[aouáóú]/i.test(p));
    expect(broken).toEqual([]);
  });

  it('covers every defined stage with at least one curated card', () => {
    for (const stage of STAGES) {
      const count = CURATED_PHRASES.filter((p) => p.stage === stage.id).length;
      expect(count, `missing card for stage ${stage.id}`).toBeGreaterThanOrEqual(1);
    }
  });

  it('validates 8-12 lifeline phrases with English text and phoneticEs', () => {
    expect(LIFELINE_PHRASES.length).toBeGreaterThanOrEqual(8);
    expect(LIFELINE_PHRASES.length).toBeLessThanOrEqual(12);
    for (const item of LIFELINE_PHRASES) {
      expect(item.english.text.trim().length).toBeGreaterThan(0);
      expect(item.english.phoneticEs.trim().length).toBeGreaterThan(0);
      expect(item.whenToUseEs.trim().length).toBeGreaterThan(0);
    }
  });
});
