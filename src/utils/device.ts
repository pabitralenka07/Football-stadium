import { DevicePreset } from '../types/stadium';

export function detectDevicePreset(): DevicePreset {
  const params = new URLSearchParams(window.location.search);
  const forceMobile = params.has('mobile');
  const forceDesktop = params.has('desktop');
  const forceHQ = params.has('hq');

  const ua = navigator.userAgent || '';
  const isIPhoneOrIPad = /iPhone|iPad|iPod/i.test(ua);
  const isAndroid = /Android/i.test(ua);
  const narrowViewport = window.innerWidth <= 820;
  const coarsePointer = window.matchMedia?.('(pointer: coarse)').matches ?? false;

  const isMobile = forceMobile
    ? true
    : forceDesktop
      ? false
      : isIPhoneOrIPad || isAndroid || (narrowViewport && coarsePointer) || narrowViewport;

  // Per spec: never mark iPhones low-end (they hide deviceMemory); only weak Androids
  const deviceMemory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
  const cores = navigator.hardwareConcurrency || 8;
  const isLowEnd =
    !isIPhoneOrIPad &&
    isAndroid &&
    ((typeof deviceMemory === 'number' && deviceMemory <= 3) || cores <= 4);

  const isHQ = forceHQ && !isMobile;

  if (isMobile) {
    return {
      isMobile: true,
      isLowEnd,
      isHQ: false,
      dpr: isLowEnd ? 1.5 : Math.min(window.devicePixelRatio || 2, 2),
      minDpr: 1.5,
      shadowMapSize: isLowEnd ? 1024 : 2048,
      antialias: !isLowEnd,
      maxLiveScreens: isLowEnd ? 2 : 3,
      glassBlur: false,
    };
  }

  return {
    isMobile: false,
    isLowEnd: false,
    isHQ,
    dpr: isHQ ? Math.min(window.devicePixelRatio || 2, 2) : Math.min(window.devicePixelRatio || 1.5, 1.5),
    minDpr: 1,
    shadowMapSize: isHQ ? 4096 : 2048,
    antialias: true,
    maxLiveScreens: isHQ ? 14 : 6,
    glassBlur: true,
  };
}
