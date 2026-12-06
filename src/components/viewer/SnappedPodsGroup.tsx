"use client";

import React, { Suspense, useMemo } from "react";
import * as THREE from "three";
import { useGLTF } from "@react-three/drei";
import type { UtilityPod } from "@/types/project";

export interface SnappedPodInstance {
  pod: UtilityPod;
  position: [number, number, number];
  rotationYRad: number;
  scaleFactor: number;
}

function SnappedPodMesh({ instance }: { instance: SnappedPodInstance }) {
  const { scene } = useGLTF(instance.pod.glbUrl);
  const cloned = useMemo(() => {
    const copy = scene.clone(true);
    copy.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(copy);
    const center = new THREE.Vector3();
    box.getCenter(center);
    if (Number.isFinite(center.x) && Number.isFinite(box.min.y)) {
      copy.position.set(-center.x, -box.min.y, -center.z);
    }
    copy.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
      }
    });
    return copy;
  }, [scene]);

  return (
    <group
      name={`snapped_pod_${instance.pod.pod_id}`}
      position={instance.position}
      rotation={[0, instance.rotationYRad, 0]}
      scale={[instance.scaleFactor, instance.scaleFactor, instance.scaleFactor]}
    >
      <primitive object={cloned} />
    </group>
  );
}

/**
 * Renders enabled off-grid Utility Pods positioned live beside the shelter
 * using verified snap_anchors[slug] or deterministic site-setback coordinates.
 */
export function SnappedPodsGroup({
  pods,
  shelterSlug,
  shelterBounds,
  shelterWidthFt,
}: {
  pods: UtilityPod[];
  shelterSlug: string;
  shelterBounds: { width: number; height: number; depth: number };
  shelterWidthFt: number;
}) {
  // Determine scene unit scale relative to feet (1.0 for feet-based models, ~0.3048 for metric GLBs)
  const unitsPerFoot =
    shelterWidthFt > 0 ? shelterBounds.width / shelterWidthFt : 0.3048;
  // Pod GLBs are modeled in meters (0.3048m per ft)
  const podScale = Math.max(0.25, unitsPerFoot / 0.3048);

  const instances: SnappedPodInstance[] = pods.map((pod, idx) => {
    const anchors = pod.snap_anchors?.[shelterSlug];
    if (anchors && anchors.length > 0) {
      const a = anchors[0];
      return {
        pod,
        position: [
          a.world_xyz_ft[0] * unitsPerFoot,
          Math.max(0, a.world_xyz_ft[1] * unitsPerFoot),
          a.world_xyz_ft[2] * unitsPerFoot,
        ],
        rotationYRad: (a.rot_y_deg * Math.PI) / 180,
        scaleFactor: podScale,
      };
    }

    // Fallback deterministic setback beside the shelter perimeter
    const fallbackOffsetsFt: Record<string, [number, number, number]> = {
      "solar-battery-shed-4x8": [-(shelterWidthFt * 0.5 + 8.0), 0, -1.5],
      "wet-vent-plumbing-wall-5x7": [shelterWidthFt * 0.5 + 6.5, 0, -2.0],
      "rainwater-cistern-pad-2500gal": [-(shelterWidthFt * 0.5 + 10.0), 0, -12.0],
    };
    const [fx, fy, fz] = fallbackOffsetsFt[pod.pod_id] || [
      -(shelterWidthFt * 0.5 + 8.0 + idx * 7.0),
      0,
      0,
    ];
    return {
      pod,
      position: [fx * unitsPerFoot, fy * unitsPerFoot, fz * unitsPerFoot],
      rotationYRad: 0,
      scaleFactor: podScale,
    };
  });

  return (
    <Suspense fallback={null}>
      {instances.map((inst) => (
        <SnappedPodMesh key={inst.pod.pod_id} instance={inst} />
      ))}
    </Suspense>
  );
}
