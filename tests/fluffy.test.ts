import { describe, expect, it } from 'vitest';
import { prepare } from '../src/core/frame.ts';
import { SHAPES } from '../src/bot/shapes.ts';
import { buildMesh, rootsIn, ROOT_PASSES } from '../src/core/dom/fluffy/mesh.ts';
import { DYE_RAMP_SIZE, dyeRamp } from '../src/core/dom/fluffy/dye.ts';
import { fluffyDetail } from '../src/core/dom/fluffy/renderer.ts';

const vol = prepare(SHAPES[0].definition, 6).vol;
const mesh = buildMesh(vol);

describe('reference-style fluffy surface', () => {
  it('builds a closed surface with unit normals and deterministic area-scattered roots', () => {
    const vertices = mesh.vertices.length / 6;
    expect(vertices).toBeGreaterThan(100);
    expect(mesh.indices.length % 3).toBe(0);
    expect(mesh.indices.every((index) => index < vertices)).toBe(true);
    for (let i = 0; i < vertices; i += 37) {
      const offset = i * 6 + 3;
      expect(Math.hypot(mesh.vertices[offset], mesh.vertices[offset + 1], mesh.vertices[offset + 2])).toBeCloseTo(1, 3);
    }
    const roots = mesh.roots.length / 8;
    expect(roots).toBeGreaterThan(1000);
    expect(buildMesh(vol).roots).toEqual(mesh.roots);
    expect(rootsIn(roots, ROOT_PASSES)).toBe(roots);
  });

  it('scales shell and strand detail down without changing the coat model', () => {
    const full = fluffyDetail(8);
    const small = fluffyDetail(0.5);
    expect(full.shells).toBe(5);
    expect(full.strandPasses).toBe(ROOT_PASSES);
    expect(small.shells).toBeLessThan(full.shells);
    expect(small.strandPasses).toBeLessThan(full.strandPasses);
    expect(small.cell).toBeGreaterThanOrEqual(full.cell);
  });

  it('dyes recesses and lit tips from the same hue with a cached ramp', () => {
    const ramp = dyeRamp([255, 106, 26]);
    expect(ramp.length).toBe(DYE_RAMP_SIZE * 4);
    expect(dyeRamp([255, 106, 26])).toBe(ramp);
    expect(new Set(ramp.filter((_, index) => index % 4 !== 3)).size).toBeGreaterThan(32);
    expect(ramp.every((value) => value >= 0 && value <= 255)).toBe(true);
  });
});
