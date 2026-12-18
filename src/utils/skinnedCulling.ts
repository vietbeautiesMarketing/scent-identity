import * as THREE from 'three';

/**
 * Re-enables frustum culling on a (possibly skinned) character mesh.
 *
 * Skinned meshes were rendered with `frustumCulled = false` because their bind-pose
 * bounds don't follow animation, so every mascot (~70–90k triangles each) was drawn even
 * when off-screen. A generously padded local-space sphere keeps animated limbs inside the
 * bounds, so nothing visible ever pops, while off-screen characters are skipped.
 */
export function enablePaddedFrustumCulling(mesh: THREE.Mesh, padding = 1.6): void {
  const geometry = mesh.geometry;
  // Geometry is shared between clones, so keep the unpadded sphere aside and always pad
  // from it; otherwise every remount would grow the bounds again.
  let base = geometry.userData.unpaddedBoundingSphere as THREE.Sphere | undefined;
  if (!base) {
    if (!geometry.boundingSphere) geometry.computeBoundingSphere();
    base = geometry.boundingSphere?.clone();
    if (base) geometry.userData.unpaddedBoundingSphere = base;
  }
  if (!base || !Number.isFinite(base.radius) || base.radius <= 0) {
    mesh.frustumCulled = false;
    return;
  }
  const padded = base.clone();
  padded.radius *= padding;
  if ((mesh as THREE.SkinnedMesh).isSkinnedMesh) {
    (mesh as THREE.SkinnedMesh).boundingSphere = padded;
  } else {
    geometry.boundingSphere = padded;
  }
  mesh.frustumCulled = true;
}
