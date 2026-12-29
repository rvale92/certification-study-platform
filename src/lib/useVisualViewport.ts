import { useEffect, useState } from 'react';

export function useVisualViewport(enabled = true) {
  const [viewport, setViewport] = useState<{ top: number; height: number; bottomInset: number }>();
  useEffect(() => {
    const visual = window.visualViewport;
    if (!enabled || !visual) return;
    const update = () => {
      // Ignore pinch zoom; the unscaled layout should remain navigable.
      if (visual.scale !== 1) { setViewport(undefined); return; }
      setViewport({ top: visual.offsetTop, height: visual.height, bottomInset: Math.max(0, window.innerHeight - visual.height - visual.offsetTop) });
    };
    update();
    visual.addEventListener('resize', update);
    visual.addEventListener('scroll', update);
    window.addEventListener('resize', update);
    return () => {
      visual.removeEventListener('resize', update);
      visual.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, [enabled]);
  return enabled ? viewport : undefined;
}
