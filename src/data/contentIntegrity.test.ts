import { describe, expect, it } from 'vitest';
import { STAGES, STAGE_MAP } from './stages';
import { CURATED_PHRASES } from './phrases';
import { LIFELINE_PHRASES } from './lifelines';
import { ROLEPLAY_SCENARIOS } from './roleplays';
import { NATIVE_EAR_DRILLS } from './nativeEar';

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

  it('has the full catalog of 45+ cards across the 4 modes', () => {
    expect(CURATED_PHRASES.length).toBeGreaterThanOrEqual(45);
    const count = (t: string) => CURATED_PHRASES.filter((c) => c.tripType === t).length;
    expect(count('arrival')).toBeGreaterThanOrEqual(16);
    expect(count('departure')).toBeGreaterThanOrEqual(12);
    expect(count('emergency')).toBeGreaterThanOrEqual(11);
    expect(count('numbers')).toBeGreaterThanOrEqual(9);
  });

  it('follows the spelling rules in every phoneticEs (-cher, -bol, c before a/o/u)', () => {
    const all = [
      ...CURATED_PHRASES.flatMap((c) => [
        c.formal,
        c.native,
        ...c.passengerReplies.flatMap((r) => [r.formal, r.native, r.driverFollowUpFormal, r.driverFollowUpNative]),
      ]),
      ...LIFELINE_PHRASES.map((l) => l.english),
      ...ROLEPLAY_SCENARIOS.flatMap((sc) =>
        Object.values(sc.nodes).flatMap((n) => [n.passengerFormal, n.passengerNative, ...n.options.map((o) => o.english)]),
      ),
      ...NATIVE_EAR_DRILLS.flatMap((d) => [d.exampleFormal, d.exampleNative, { text: d.nativeChunk, phoneticEs: d.phoneticEs }]),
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

  it('has 5 roleplay scenarios with valid, reachable branching', () => {
    expect(ROLEPLAY_SCENARIOS).toHaveLength(5);
    expect(new Set(ROLEPLAY_SCENARIOS.map((s) => s.id)).size).toBe(5);
    for (const scenario of ROLEPLAY_SCENARIOS) {
      expect(scenario.nodes[scenario.startNodeId], `${scenario.id} start`).toBeDefined();
      for (const [key, n] of Object.entries(scenario.nodes)) {
        expect(n.id).toBe(key);
        for (const variant of [n.passengerFormal, n.passengerNative]) {
          expect(variant.text.trim()).not.toBe('');
          expect(variant.phoneticEs.trim()).not.toBe('');
        }
        if (n.isEnding) {
          expect(n.options).toEqual([]);
        } else {
          expect(n.options.length, `${scenario.id}/${n.id} options`).toBeGreaterThanOrEqual(2);
          expect(n.options.some((o) => o.register === 'formal')).toBe(true);
          expect(n.options.some((o) => o.register === 'native')).toBe(true);
        }
        for (const o of n.options) {
          expect(scenario.nodes[o.nextNodeId], `${scenario.id}/${n.id}/${o.id} → ${o.nextNodeId}`).toBeDefined();
          expect(o.english.phoneticEs.trim()).not.toBe('');
          expect(o.feedbackEs.trim()).not.toBe('');
        }
      }
      // BFS: desde el inicio se llega a un final.
      const seen = new Set<string>([scenario.startNodeId]);
      const queue = [scenario.startNodeId];
      let reachesEnding = false;
      while (queue.length) {
        const current = scenario.nodes[queue.shift()!];
        if (current.isEnding) reachesEnding = true;
        for (const o of current.options) {
          if (!seen.has(o.nextNodeId)) {
            seen.add(o.nextNodeId);
            queue.push(o.nextNodeId);
          }
        }
      }
      expect(reachesEnding, `${scenario.id} reaches an ending`).toBe(true);
      expect(seen.size, `${scenario.id} has no unreachable nodes`).toBe(Object.keys(scenario.nodes).length);
    }
  });

  it('has 15+ Native Ear drills with valid quizzes', () => {
    expect(NATIVE_EAR_DRILLS.length).toBeGreaterThanOrEqual(15);
    expect(new Set(NATIVE_EAR_DRILLS.map((d) => d.id)).size).toBe(NATIVE_EAR_DRILLS.length);
    expect(NATIVE_EAR_DRILLS.some((d) => d.category === 'numbers')).toBe(true);
    for (const d of NATIVE_EAR_DRILLS) {
      expect(d.phoneticEs.trim(), d.id).not.toBe('');
      expect(d.exampleFormal.phoneticEs.trim(), d.id).not.toBe('');
      expect(d.exampleNative.phoneticEs.trim(), d.id).not.toBe('');
      expect(d.quizOptionsEs.length, d.id).toBeGreaterThanOrEqual(2);
      expect(d.correctQuizIndex, d.id).toBeGreaterThanOrEqual(0);
      expect(d.correctQuizIndex, d.id).toBeLessThan(d.quizOptionsEs.length);
    }
  });
});
