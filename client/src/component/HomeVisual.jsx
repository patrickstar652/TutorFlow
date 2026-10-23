import { useEffect, useRef } from "react";
import { useReducedMotion } from "framer-motion";

function HomeVisual({ paused }) {
  const hostRef = useRef(null);
  const controllerRef = useRef(null);
  const pausedRef = useRef(paused);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    pausedRef.current = paused;
    controllerRef.current?.sync();
  }, [paused]);

  useEffect(() => {
    const host = hostRef.current;
    const desktop = window.matchMedia("(min-width: 768px)");
    let cancelled = false;
    let disposeScene;

    const loadScene = async () => {
      if (cancelled || reduceMotion || !desktop.matches || disposeScene) return;
      // Decorative WebGL is split from the initial bundle and omitted on phones
      // and for people who prefer reduced motion. SVG remains as the fallback.
      const THREE = await import("../graphics/homeThree");
      if (cancelled || !desktop.matches || disposeScene) return;

      let renderer;
      try {
        renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: "low-power" });
      } catch {
        return;
      }
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
      renderer.setClearColor(0x000000, 0);
      host.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 40);
      camera.position.z = 8.4;
      const sculpture = new THREE.Group();
      sculpture.rotation.z = -0.28;
      scene.add(sculpture);

      const coreGeometry = new THREE.IcosahedronGeometry(1.65, 1);
      const edgeGeometry = new THREE.EdgesGeometry(coreGeometry);
      const edgeMaterial = new THREE.LineBasicMaterial({ color: 0x4d829a, transparent: true, opacity: 0.42 });
      const core = new THREE.LineSegments(edgeGeometry, edgeMaterial);
      sculpture.add(core);

      const pointsMaterial = new THREE.PointsMaterial({ color: 0x38bdf8, size: 0.045, transparent: true, opacity: 0.8 });
      sculpture.add(new THREE.Points(coreGeometry, pointsMaterial));

      const orbitGeometry = new THREE.BufferGeometry().setFromPoints(
        Array.from({ length: 128 }, (_, index) => {
          const angle = index / 128 * Math.PI * 2;
          return new THREE.Vector3(Math.cos(angle) * 2.25, Math.sin(angle) * 2.25, 0);
        })
      );
      const orbitMaterials = [0x38bdf8, 0xdc2626, 0xe3b532].map((color) => (
        new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.36 })
      ));
      const markerGeometry = new THREE.SphereGeometry(0.055, 8, 8);
      const markerMaterials = orbitMaterials.map(({ color }) => new THREE.MeshBasicMaterial({ color }));
      const markers = orbitMaterials.map((material, index) => {
        const orbit = new THREE.Group();
        orbit.rotation.set(0.55 + index * 0.65, index * 0.8, index * 0.45);
        orbit.add(new THREE.LineLoop(orbitGeometry, material));
        const marker = new THREE.Mesh(markerGeometry, markerMaterials[index]);
        marker.position.set(Math.cos(index * 2.1) * 2.25, Math.sin(index * 2.1) * 2.25, 0);
        orbit.add(marker);
        sculpture.add(orbit);
        return marker;
      });

      let frame = 0;
      let lastTime = 0;
      let elapsed = 0;
      let inView = false;
      let contextLost = false;
      const pointer = { x: 0, y: 0 };
      const canAnimate = () => inView && !document.hidden && !pausedRef.current && desktop.matches && !contextLost;

      const render = (time) => {
        frame = 0;
        if (!canAnimate()) return;
        // Cap to 30fps; elapsed time only advances while the scene is visible.
        if (!lastTime || time - lastTime >= 1000 / 30) {
          elapsed += lastTime ? Math.min((time - lastTime) / 1000, 0.08) : 0;
          lastTime = time;
          sculpture.rotation.y += (pointer.x * 0.12 + elapsed * 0.06 - sculpture.rotation.y) * 0.035;
          sculpture.rotation.x += (pointer.y * 0.08 + Math.sin(elapsed * 0.18) * 0.12 - sculpture.rotation.x) * 0.035;
          core.rotation.y = elapsed * 0.035;
          markers.forEach((marker, index) => {
            const angle = elapsed * (0.12 + index * 0.035) + index * 2.1;
            marker.position.set(Math.cos(angle) * 2.25, Math.sin(angle) * 2.25, 0);
          });
          renderer.render(scene, camera);
        }
        frame = requestAnimationFrame(render);
      };

      const sync = () => {
        if (canAnimate() && !frame) {
          lastTime = 0;
          frame = requestAnimationFrame(render);
        } else if (!canAnimate() && frame) {
          cancelAnimationFrame(frame);
          frame = 0;
          lastTime = 0;
        }
      };
      controllerRef.current = { sync };

      const resize = () => {
        const { width, height } = host.getBoundingClientRect();
        if (!width || !height || contextLost) return;
        renderer.setSize(width, height);
        camera.aspect = width / height;
        camera.updateProjectionMatrix();
        renderer.render(scene, camera);
      };
      const onPointerMove = (event) => {
        pointer.x = event.clientX / window.innerWidth - 0.5;
        pointer.y = event.clientY / window.innerHeight - 0.5;
      };
      const onContextLost = (event) => {
        event.preventDefault();
        contextLost = true;
        host.classList.remove("is-ready");
        sync();
      };
      const onContextRestored = () => {
        contextLost = false;
        resize();
        host.classList.add("is-ready");
        sync();
      };
      const observer = new IntersectionObserver(([entry]) => {
        inView = entry.isIntersecting;
        sync();
      });
      const resizeObserver = new ResizeObserver(resize);
      observer.observe(host);
      resizeObserver.observe(host);
      window.addEventListener("pointermove", onPointerMove, { passive: true });
      document.addEventListener("visibilitychange", sync);
      desktop.addEventListener("change", sync);
      renderer.domElement.addEventListener("webglcontextlost", onContextLost);
      renderer.domElement.addEventListener("webglcontextrestored", onContextRestored);
      resize();
      host.classList.add("is-ready");

      disposeScene = () => {
        cancelAnimationFrame(frame);
        observer.disconnect();
        resizeObserver.disconnect();
        window.removeEventListener("pointermove", onPointerMove);
        document.removeEventListener("visibilitychange", sync);
        desktop.removeEventListener("change", sync);
        renderer.domElement.removeEventListener("webglcontextlost", onContextLost);
        renderer.domElement.removeEventListener("webglcontextrestored", onContextRestored);
        coreGeometry.dispose();
        edgeGeometry.dispose();
        orbitGeometry.dispose();
        markerGeometry.dispose();
        [edgeMaterial, pointsMaterial, ...orbitMaterials, ...markerMaterials].forEach((material) => material.dispose());
        renderer.dispose();
        renderer.domElement.remove();
        host.classList.remove("is-ready");
        controllerRef.current = null;
      };
    };
    // A failed optional chunk must never prevent the homepage from rendering.
    const load = () => { loadScene().catch(() => {}); };
    load();
    desktop.addEventListener("change", load);
    return () => {
      cancelled = true;
      desktop.removeEventListener("change", load);
      disposeScene?.();
    };
  }, [reduceMotion]);

  return (
    <div className="tm-home-visual" ref={hostRef} aria-hidden="true">
      <svg className="tm-home-visual-fallback" viewBox="0 0 600 600" fill="none">
        <circle cx="300" cy="300" r="178" stroke="#38bdf8" strokeWidth="1" />
        <ellipse cx="300" cy="300" rx="240" ry="106" stroke="#dc2626" transform="rotate(-32 300 300)" />
        <ellipse cx="300" cy="300" rx="240" ry="106" stroke="#e3b532" transform="rotate(48 300 300)" />
        <path d="M300 122 131 245 196 444H404L469 245ZM300 122V338L196 444M131 245 300 338 469 245M300 338 404 444" stroke="#4d829a" />
      </svg>
    </div>
  );
}

export default HomeVisual;
