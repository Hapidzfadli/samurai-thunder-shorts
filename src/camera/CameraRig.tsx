/* ================================================================== */
/* CameraRig (Rig): mengunci horizon rata (roll = 0) dan vektor up    */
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
  // ATURAN KAMERA (rules/camera.md): roll selalu 0. Tampak atas memakai "atas layar" = -Z.
  const vertical = Math.abs(cam.look[0] - cam.pos[0]) < 1e-3 && Math.abs(cam.look[2] - cam.pos[2]) < 1e-3;
  camera.up.set(0, vertical ? 0 : 1, vertical ? -1 : 0);
  camera.lookAt(cam.look[0] + shake[0] * 0.5, cam.look[1] + shake[1] * 0.5, cam.look[2]);
  if (camera.fov !== cam.fov) {
    camera.fov = cam.fov;
    camera.updateProjectionMatrix();
  }
  camera.updateMatrixWorld();
  return null;
};
