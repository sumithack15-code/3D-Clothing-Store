import * as THREE from 'three';

export interface ProceduralTextureSet {
  weaveBumpMap: THREE.CanvasTexture;
  weaveRoughnessMap: THREE.CanvasTexture;
  stoneBumpMap: THREE.CanvasTexture;
  contactShadowMap: THREE.CanvasTexture;
  dispose: () => void;
}

/**
 * Generates high-craft, zero-dependency procedural textures for cashmere twill fabric,
 * honed limestone pedestal surfaces, and a soft radial contact shadow.
 */
export function createProceduralTextures(maxAnisotropy = 4): ProceduralTextureSet {
  const aniso = Math.max(1, Math.min(8, maxAnisotropy));

  // 1. Twill cashmere-wool weave bump map (linear data map)
  const weaveSize = 256;
  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = weaveSize;
  bumpCanvas.height = weaveSize;
  const bCtx = bumpCanvas.getContext('2d');

  if (bCtx) {
    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, weaveSize, weaveSize);

    // Diagonal 2/2 twill ribs
    for (let y = 0; y < weaveSize; y += 4) {
      for (let x = 0; x < weaveSize; x += 4) {
        const phase = ((x + y) / 4) % 4;
        const microNoise = ((Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1) * 14;
        const lum = Math.round((phase < 2 ? 152 : 108) + microNoise);
        bCtx.fillStyle = `rgb(${lum},${lum},${lum})`;
        bCtx.fillRect(x, y, 4, 3);

        // Subtle cross-warp groove
        const crossLum = Math.round((phase < 2 ? 120 : 140) - microNoise * 0.5);
        bCtx.fillStyle = `rgb(${crossLum},${crossLum},${crossLum})`;
        bCtx.fillRect(x, y + 3, 3, 1);
      }
    }

    // Soft brushed fiber streaks
    bCtx.strokeStyle = 'rgba(210,210,210,0.08)';
    bCtx.lineWidth = 1;
    for (let i = 0; i < 180; i++) {
      const px = (i * 47) % weaveSize;
      const py = (i * 83) % weaveSize;
      bCtx.beginPath();
      bCtx.moveTo(px, py);
      bCtx.lineTo(px + 10, py + 10);
      bCtx.stroke();
    }
  }

  const weaveBumpMap = new THREE.CanvasTexture(bumpCanvas);
  weaveBumpMap.wrapS = THREE.RepeatWrapping;
  weaveBumpMap.wrapT = THREE.RepeatWrapping;
  weaveBumpMap.repeat.set(7, 9);
  weaveBumpMap.anisotropy = aniso;

  // 2. Roughness map derived from twill weave (keeps wool velvety-matte ~0.78–0.92)
  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = weaveSize;
  roughCanvas.height = weaveSize;
  const rCtx = roughCanvas.getContext('2d');

  if (rCtx) {
    rCtx.fillStyle = '#dcdcdc';
    rCtx.fillRect(0, 0, weaveSize, weaveSize);
    for (let y = 0; y < weaveSize; y += 8) {
      for (let x = 0; x < weaveSize; x += 8) {
        const v = 206 + (((x * 3 + y * 5) % 34));
        rCtx.fillStyle = `rgb(${v},${v},${v})`;
        rCtx.fillRect(x, y, 8, 8);
      }
    }
  }

  const weaveRoughnessMap = new THREE.CanvasTexture(roughCanvas);
  weaveRoughnessMap.wrapS = THREE.RepeatWrapping;
  weaveRoughnessMap.wrapT = THREE.RepeatWrapping;
  weaveRoughnessMap.repeat.set(7, 9);
  weaveRoughnessMap.anisotropy = aniso;

  // 3. Honed travertine limestone bump map for plinth
  const stoneCanvas = document.createElement('canvas');
  stoneCanvas.width = 256;
  stoneCanvas.height = 256;
  const sCtx = stoneCanvas.getContext('2d');

  if (sCtx) {
    sCtx.fillStyle = '#909090';
    sCtx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y++) {
      const band = Math.sin(y * 0.08) * 14 + Math.cos(y * 0.23) * 8;
      const base = Math.round(146 + band);
      sCtx.fillStyle = `rgb(${base},${base},${base})`;
      sCtx.fillRect(0, y, 256, 1);
    }
    for (let i = 0; i < 420; i++) {
      const px = (i * 73) % 256;
      const py = (i * 139) % 256;
      const w = 3 + (i % 9);
      sCtx.fillStyle = i % 2 === 0 ? 'rgba(95,95,95,0.28)' : 'rgba(205,205,205,0.22)';
      sCtx.fillRect(px, py, w, 1.5);
    }
  }

  const stoneBumpMap = new THREE.CanvasTexture(stoneCanvas);
  stoneBumpMap.wrapS = THREE.RepeatWrapping;
  stoneBumpMap.wrapT = THREE.RepeatWrapping;
  stoneBumpMap.repeat.set(2, 2);
  stoneBumpMap.anisotropy = aniso;

  // 4. Soft radial contact shadow gradient
  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = 256;
  shadowCanvas.height = 256;
  const shCtx = shadowCanvas.getContext('2d');

  if (shCtx) {
    const grad = shCtx.createRadialGradient(128, 128, 12, 128, 128, 124);
    grad.addColorStop(0, 'rgba(28, 25, 20, 0.46)');
    grad.addColorStop(0.45, 'rgba(28, 25, 20, 0.22)');
    grad.addColorStop(0.75, 'rgba(28, 25, 20, 0.06)');
    grad.addColorStop(1, 'rgba(28, 25, 20, 0.0)');
    shCtx.fillStyle = grad;
    shCtx.fillRect(0, 0, 256, 256);
  }

  const contactShadowMap = new THREE.CanvasTexture(shadowCanvas);
  contactShadowMap.colorSpace = THREE.SRGBColorSpace;

  return {
    weaveBumpMap,
    weaveRoughnessMap,
    stoneBumpMap,
    contactShadowMap,
    dispose: () => {
      weaveBumpMap.dispose();
      weaveRoughnessMap.dispose();
      stoneBumpMap.dispose();
      contactShadowMap.dispose();
    },
  };
}
