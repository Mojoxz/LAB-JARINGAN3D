let cachedProfile = null;

// Detect touch/mobile or low-core devices once so GPU/VRAM budgets adapt automatically.
export function getPerfProfile() {
  if (cachedProfile) return cachedProfile;

  const coarse = typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
  const narrow = typeof window !== 'undefined' && window.innerWidth <= 900;
  const uaMobile = typeof navigator !== 'undefined' && /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || '');
  const lowCores = typeof navigator !== 'undefined' && typeof navigator.hardwareConcurrency === 'number' && navigator.hardwareConcurrency <= 4;
  const isMobile = Boolean(coarse || narrow || uaMobile || lowCores);

  cachedProfile = {
    isMobile,
    maxDpr: isMobile ? 1.25 : 1.75,
    useBloom: !isMobile,
    texScale: isMobile ? 0.5 : 1,
    anisotropy: isMobile ? 2 : 4,
    shadowMapSize: isMobile ? 512 : 1024,
    useSoftShadows: !isMobile,
    useMultiPointLights: !isMobile,
    cableSegScale: isMobile ? 0.45 : 0.85,
    cableRadial: isMobile ? 5 : 7,
    ambientPacketsPerLink: isMobile ? 1 : 2
  };

  return cachedProfile;
}
