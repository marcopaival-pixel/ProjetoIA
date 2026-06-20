import * as faceapi from 'face-api.js';

let modelsLoaded = false;

export const loadModels = async (modelsUrl = '/models') => {
  if (modelsLoaded) return;
  try {
    // Tenta carregar localmente, em caso de erro, avisa no console
    await Promise.all([
      faceapi.nets.tinyFaceDetector.loadFromUri(modelsUrl),
      faceapi.nets.faceLandmark68Net.loadFromUri(modelsUrl),
      faceapi.nets.faceRecognitionNet.loadFromUri(modelsUrl),
    ]);
    modelsLoaded = true;
    console.log("Modelos de biometria facial carregados.");
  } catch (error) {
    console.error("Erro ao carregar modelos face-api:", error);
    throw error;
  }
};

export const getFaceDescriptor = async (
  videoElement: HTMLVideoElement
): Promise<Float32Array | null> => {
  if (!modelsLoaded) await loadModels();

  const detection = await faceapi
    .detectSingleFace(videoElement, new faceapi.TinyFaceDetectorOptions())
    .withFaceLandmarks()
    .withFaceDescriptor();

  if (!detection) return null;

  return detection.descriptor;
};

export const matchFace = (
  descriptor: Float32Array,
  knownDescriptors: { userId: string; descriptor: Float32Array }[],
  threshold = 0.6
): { userId: string; distance: number } | null => {
  if (knownDescriptors.length === 0) return null;

  const labeledDescriptors = knownDescriptors.map(
    (kd) => new faceapi.LabeledFaceDescriptors(kd.userId, [kd.descriptor])
  );

  const faceMatcher = new faceapi.FaceMatcher(labeledDescriptors, threshold);
  const bestMatch = faceMatcher.findBestMatch(descriptor);

  if (bestMatch.label === 'unknown') {
    return null;
  }

  return {
    userId: bestMatch.label,
    distance: bestMatch.distance,
  };
};
