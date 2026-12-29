import { useEffect, useRef } from 'react';
import { mountHeroScene } from '../../three/heroScene.js';

export default function HeroCanvas({
  className = 'three-canvas-host',
  variant = 'home',
  mode = 'idle',
  scrollContainerRef = null
}) {
  const hostRef = useRef(null);
  const sceneRef = useRef(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return undefined;
    const scene = mountHeroScene(host, {
      variant,
      scrollContainer: scrollContainerRef?.current || null
    });
    sceneRef.current = scene;
    return () => {
      sceneRef.current = null;
      scene.destroy();
    };
  }, [variant, scrollContainerRef]);

  useEffect(() => {
    sceneRef.current?.setState?.(mode);
  }, [mode]);

  return <div ref={hostRef} className={className} aria-hidden="true" />;
}
