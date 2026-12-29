import { describe, expect, it } from 'vitest';
import { faceFor, faces, moods } from './faces';

describe('faceFor', () => {
  it('waehlt die Gruppe nach dem Anteil gesteigerter Übungen', () => {
    expect(moods.plain).toContain(faceFor(0, 0, 0));
    expect(moods.all).toContain(faceFor(7, 7, 0));
    expect(moods.most).toContain(faceFor(4, 7, 0));
    expect(moods.some).toContain(faceFor(3, 7, 0));
    expect(moods.none).toContain(faceFor(0, 7, 0));
  });

  it('wechselt mit dem Startwert ab und bleibt für denselben Tag gleich', () => {
    expect(faceFor(7, 7, 1131)).toBe(faceFor(7, 7, 1131));
    expect(new Set([0, 1, 2, 3].map((seed) => faceFor(7, 7, seed))).size).toBe(moods.all.length);
  });

  it('kennt zu jedem Gesicht ein Bild', () => {
    for (const face of Object.values(moods).flat()) expect(faces[face]).toBeTruthy();
  });
});
