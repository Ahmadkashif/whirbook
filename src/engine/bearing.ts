/** Sizes of one rolling bearing, as the maker prints them. */
export type Bearing = { rollers: number; rollerMm: number; pitchMm: number; angleDeg: number };
export type Part = "outer" | "inner" | "roller" | "cage";
export const parts: Part[] = ["outer", "inner", "roller", "cage"];

/** What is wrong with these sizes, in words, or nothing. */
export function impossible(b: Bearing): string | undefined {
  if (!Number.isInteger(b.rollers) || b.rollers < 4 || b.rollers > 80) return "The number of balls or rollers must be a whole number from 4 to 80.";
  if (!(b.rollerMm > 0) || !(b.pitchMm > 0)) return "Sizes must be more than zero.";
  if (!(b.angleDeg >= 0) || b.angleDeg > 60) return "The contact angle must be from 0 to 60 degrees.";
  if (b.rollerMm >= b.pitchMm / 2) return "The balls or rollers are too large for that pitch diameter. Check that you typed diameters, both in millimetres.";
  if (b.rollerMm >= b.pitchMm * Math.sin(Math.PI / b.rollers)) return `${b.rollers} balls or rollers of ${b.rollerMm} mm don't fit on a circle of ${b.pitchMm} mm.`;
  if (b.rollers * b.rollerMm < 0.35 * Math.PI * b.pitchMm) return "That leaves most of the bearing empty. Check the count and the pitch diameter. The pitch diameter is halfway between the bore and the outside diameter.";
  return undefined;
}

/**
 * How often each part passes a damaged spot, per turn of the shaft, when the inner ring turns.
 * A damaged roller is hit by both rings, so it is counted twice per spin.
 */
export function orders(b: Bearing): Record<Part, number> {
  const r = (b.rollerMm / b.pitchMm) * Math.cos((b.angleDeg * Math.PI) / 180);
  return {
    outer: (b.rollers / 2) * (1 - r),
    inner: (b.rollers / 2) * (1 + r),
    roller: (b.pitchMm / b.rollerMm) * (1 - r * r),
    cage: (1 - r) / 2,
  };
}
