/* Kotak ber-bevel (sudut membulat halus) untuk properti prosedural: pengganti <Box> agar tidak terlihat primitif kaku. */
import React from "react";
import { G } from "./toon";
import { P } from "./primitives";
import type { Vec3 } from "./types";

/** rr = tingkat pembulatan 0..1 (bawaan 0,12 → bevel halus); sama API dengan <Box> */
export const RBox: React.FC<{ s: Vec3; c?: string; m?: import("three").Material; o?: number | false; p?: Vec3; r?: Vec3; rr?: number; cast?: boolean }> = ({ s, c, m, o, p, r, rr = 0.12, cast }) => (
  <P g={G.rbox(s[0], s[1], s[2], rr)} c={c} m={m} o={o} position={p} rotation={r} cast={cast} />
);
