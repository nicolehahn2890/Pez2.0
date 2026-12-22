import { describe, expect, it } from 'vitest';
import type { LoadMode } from '../plan/types';
import { progressStatus, repZone } from './compare';
import { cmpWeight, parseWeight } from './weight';

const p = (weight: string, ...reps: (number | null)[]) => ({ weight, reps });

describe('parseWeight', () => {
  it('Spanne zaehlt als Mittelwert, Komma wird Punkt', () => {
    expect(parseWeight('105-107')).toBe(106);
    expect(parseWeight('40\u201345')).toBe(42.5);
    expect(parseWeight('27,5')).toBe(27.5);
    expect(parseWeight(' 25 ')).toBe(25);
    expect(parseWeight('0')).toBe(0);
  });
  it('leer oder unlesbar ist unbekannt', () => {
    expect(parseWeight('')).toBeNull();
    expect(parseWeight('abc')).toBeNull();
  });
});

describe('cmpWeight', () => {
  it('vergleicht die Mitte der Spannen', () => {
    expect(cmpWeight('106', '105-107')).toBe(0);
    expect(cmpWeight('45', '42-45')).toBe(1);
    expect(cmpWeight('42-45', '40-45')).toBe(1);
    expect(cmpWeight('40-45', '45')).toBe(-1);
    expect(cmpWeight('40-45', '44')).toBe(-1);
  });
  it('leeres Feld ist nie ein Abstieg', () => {
    expect(cmpWeight('', '100')).toBe(0);
    expect(cmpWeight('100', '')).toBe(0);
    expect(cmpWeight('', '10', 'body')).toBe(0);
  });
  it('assistiert: weniger Gegengewicht ist mehr, ohne Hilfe ist Bestleistung', () => {
    expect(cmpWeight('20', '25', 'assisted')).toBe(1);
    expect(cmpWeight('30', '25', 'assisted')).toBe(-1);
    expect(cmpWeight('0', '5', 'assisted')).toBe(1);
  });
  it('Koerpergewicht: Zusatzgewicht gegen ohne', () => {
    expect(cmpWeight('5', '', 'body')).toBe(1);
    expect(cmpWeight('0', '5', 'body')).toBe(-1);
    expect(cmpWeight('0', '', 'body')).toBe(0);
  });
});

describe('progressStatus', () => {
  it.each([
    ['mehr Gewicht', p('105', 8), p('100', 8), 'normal', 'w'],
    ['weniger Gewicht trotz mehr Wdh.', p('95', 12), p('100', 8), 'normal', 'd'],
    ['gleich, Reihenfolge egal', p('100', 8, 7), p('100', 7, 8), 'normal', 's'],
    ['mehr Wdh. im Schnitt', p('100', 9, 8), p('100', 8, 8), 'normal', 'r'],
    ['Spanne heruntergesetzt', p('40-45', 8), p('45', 8), 'normal', 'd'],
    ['Spanne angezogen', p('42-45', 8), p('40-45', 8), 'normal', 'w'],
    ['Mitte der Spanne gleich, mehr Wdh.', p('106', 9), p('105-107', 8), 'normal', 'r'],
    ['Komma', p('27,5', 8), p('27', 8), 'normal', 'w'],
    ['weniger Hilfe', p('20', 8), p('25', 8), 'assisted', 'w'],
    ['mehr Hilfe', p('30', 8), p('25', 8), 'assisted', 'd'],
    ['Klimmzug ohne Zusatz, mehr Wdh.', p('', 9), p('', 8), 'body', 'r'],
    ['Klimmzug mit Zusatz', p('5', 6), p('', 10), 'body', 'w'],
    ['leeres Gewicht kein Abstieg', p('', 8), p('100', 8), 'normal', 's'],
    ['zusaetzlicher Satz verfaelscht nichts', p('100', 8, 8, 8), p('100', 8, 8), 'normal', 's'],
    ['halb ausgefuellt zaehlt nur gefuellte Saetze', p('100', 9, null), p('100', 8, 8), 'normal', 'r'],
  ] as const)('%s', (_name, cur, prev, load, expected) => {
    expect(progressStatus(cur, prev, load as LoadMode)).toBe(expected);
  });

  it('ohne Wiederholungen auf einer Seite kein Status', () => {
    expect(progressStatus(p('100'), p('100', 8))).toBeNull();
    expect(progressStatus(p('100', 8), p('100'))).toBeNull();
    expect(progressStatus(p('100', 0), p('100', 8))).toBeNull();
  });
});

describe('repZone', () => {
  it('Obergrenze erreicht, im Bereich, darunter', () => {
    expect([repZone(12, '8-12'), repZone(13, '8-12'), repZone(8, '8-12'), repZone(7, '8-12'), repZone(null, '8-12')]).toEqual(['top', 'top', 'in', 'below', null]);
  });
});
