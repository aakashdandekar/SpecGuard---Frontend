import { useEffect, useRef } from 'react';
import { mountChatOrbScene } from '../../three/chatOrbScene.js';

export default function ChatOrbCanvas({ mode = 'idle' }) {
  const hostRef = useRef(null);
  const sceneRef = useRef(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return undefined;
    const scene = mountChatOrbScene(host);
    sceneRef.current = scene;
    return () => {
      sceneRef.current = null;
      scene.destroy();
    };
  }, []);

  useEffect(() => {
    sceneRef.current?.setState?.(mode);
  }, [mode]);

  return <div ref={hostRef} className="three-canvas-host" />;
}
