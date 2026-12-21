import * as THREE from 'three'

/**
 * Measures `target` (a descendant of `scene`, or the scene itself) in the
 * scene's own space, ignoring wherever the scene is currently mounted.
 */
export function measureLocal(scene: THREE.Object3D, target: THREE.Object3D = scene) {
  const parent = scene.parent
  const savedPosition = scene.position.clone()
  if (parent) parent.remove(scene)
  scene.position.set(0, 0, 0)
  scene.updateMatrixWorld(true)
  const box = new THREE.Box3().setFromObject(target)
  scene.position.copy(savedPosition)
  if (parent) parent.add(scene)
  scene.updateMatrixWorld(true)
  return {
    center: box.getCenter(new THREE.Vector3()),
    size: box.getSize(new THREE.Vector3()),
  }
}
