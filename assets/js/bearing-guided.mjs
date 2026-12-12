export function isGuidedBearingLifeEvaluable({radialLoad=0,axialLoad=0,mode='guided',factorMode='manual',manufacturer='',family='',f0=0,factorSource=''}={}) {
  if (axialLoad <= 0) return true;
  if (factorMode === 'auto' && manufacturer === 'SKF' && family === 'ball' && Number.isFinite(Number(f0)) && Number(f0) > 0) return true;
  return mode === 'advanced' && factorMode === 'manual' && String(factorSource).trim().length > 0;
}
