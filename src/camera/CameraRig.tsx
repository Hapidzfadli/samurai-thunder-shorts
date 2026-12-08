/* ================================================================== */
/* CameraRig (Rig): horizon rata bawaan (roll = 0), miring terkendali */
/* otomatis (0, 0, -1) untuk shot tampak atas tegak lurus.            */
/* ================================================================== */
import React from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import type { Vec3 } from "../engine/types";
import type { Cam } from "./types";

export const Rig: React.FC<{ cam: Cam; shake?: Vec3 }> = ({ cam, shake = [0, 0, 0] }) => {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  camera.position.set(cam.pos[0] + shake[0], cam.pos[1] + shake[1], cam.pos[2]);
  // ATURAN KAMERA (rules/camera.md §1, gaya-sinematik.md): bawaan roll 0; miring ±8–15° hanya saat kamera terbang. Tampak atas memakai "atas layar" = -Z.
  const vertical = Math.abs(cam.look[0] - cam.pos[0]) < 1e-3 && Math.abs(cam.look[2] - cam.pos[2]) < 1e-3;
  // roll opsional (derajat, dijepit ±20°): bawaan 0; banking saat kamera terbang/orbit
  const rr = (Math.max(-20, Math.min(20, cam.roll || 0)) * Math.PI) / 180;
  if (vertical) camera.up.set(0, 0, -1);
  else camera.up.set(Math.sin(rr), Math.cos(rr), 0);
  camera.lookAt(cam.look[0] + shake[0] * 0.5, cam.look[1] + shake[1] * 0.5, cam.look[2]);
  if (camera.fov !== cam.fov) {
    camera.fov = cam.fov;
    camera.updateProjectionMatrix();
  }
  camera.updateMatrixWorld();
  return null;
};
