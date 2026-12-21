import * as THREE from 'three'

/** Normalised world-space direction the sunlight comes FROM (written each frame by <Sun/>). */
export const sunDir = new THREE.Vector3(1, 0.5, 1).normalize()
