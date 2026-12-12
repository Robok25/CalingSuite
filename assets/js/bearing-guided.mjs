export function isGuidedBearingLifeEvaluable({radialLoad=0,axialLoad=0,mode='guided',factorMode='manual',manufacturer='',family='',f0=0}={}) {
  if (mode !== 'guided' || axialLoad <= 0) return true;
  return factorMode === 'auto' && manufacturer === 'SKF' && family === 'ball' && Number.isFinite(Number(f0)) && Number(f0) > 0;
}
