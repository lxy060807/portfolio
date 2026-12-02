import { useLanguage } from "./language";
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";

export default function Scene({
  study = false,
  expanded = false,
}: {
  study?: boolean;
  expanded?: boolean;
}) {
  const { t } = useLanguage();
  const host = useRef<HTMLDivElement>(null);
  const expansion = useRef(expanded);
  expansion.current = expanded;
  const [fallback, setFallback] = useState(false);
  useEffect(() => {
    const el = host.current!;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: "low-power",
      });
    } catch {
      setFallback(true);
      return;
    }
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    renderer.setPixelRatio(
      Math.min(devicePixelRatio, innerWidth < 768 ? 1.25 : 1.75),
    );
    renderer.setClearColor(0, 0);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    el.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
    camera.position.set(0, 0, 10.5);
    scene.add(new THREE.AmbientLight("#d7d8df", 2.1));
    const key = new THREE.DirectionalLight("#ffffff", 6);
    key.position.set(-3, 5, 4);
    scene.add(key);
    const rim = new THREE.DirectionalLight("#ffffff", 4);
    rim.position.set(4, -1, 1);
    scene.add(rim);
    const fill = new THREE.DirectionalLight("#e46a45", 0.6);
    fill.position.set(-4, -2, -2);
    scene.add(fill);
    // Procedural studio environment: large white panels reflected in polished metal.
    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color("#777873");
    for (const [x, y, z, w, h] of [
      [0, 4, 0, 8, 4],
      [-4, 0, 1, 2, 9],
      [4, 1, 2, 2, 7],
      [0, -4, 0, 6, 1],
    ]) {
      const panel = new THREE.Mesh(
        new THREE.PlaneGeometry(w, h),
        new THREE.MeshBasicMaterial({
          color: "#ffffff",
          side: THREE.DoubleSide,
        }),
      );
      panel.position.set(x, y, z);
      panel.lookAt(0, 0, 0);
      envScene.add(panel);
    }
    const pmrem = new THREE.PMREMGenerator(renderer);
    const environment = pmrem.fromScene(envScene);
    scene.environment = environment.texture;
    const group = new THREE.Group();
    scene.add(group);
    const geometry = new THREE.TorusKnotGeometry(
      1.35,
      0.39,
      innerWidth < 768 ? 128 : 224,
      32,
      2,
      3,
    );
    const material = new THREE.MeshStandardMaterial({
      color: study ? "#a8aaa0" : "#34392f",
      metalness: study ? 0.85 : 0.55,
      roughness: study ? 0.32 : 0.38,
    });
    const sculpture = new THREE.Mesh(geometry, material);
    if (!study) group.add(sculpture);
    const ringGeometry = new THREE.TorusGeometry(1, 0.085, 16, 80);
    const accentMaterial = new THREE.MeshStandardMaterial({
      color: "#e46a45",
      metalness: 0.65,
      roughness: 0.3,
    });
    const rings = Array.from({ length: 13 }, (_, i) => {
      const mesh = new THREE.Mesh(
        ringGeometry,
        i === 6 ? accentMaterial : material,
      );
      if (study) group.add(mesh);
      return mesh;
    });
    group.rotation.set(0.1, 0.2, -0.35);
    let px = 0,
      py = 0,
      scroll = 0,
      frame = 0,
      active = true;
    let amount = 0,
      lastTime = 0;
    const pointer = (e: PointerEvent) => {
      if (e.pointerType !== "touch") {
        px = e.clientX / innerWidth - 0.5;
        py = e.clientY / innerHeight - 0.5;
      }
    };
    const onScroll = () => {
      if (study) {
        const section = el.closest(".form-story")!;
        const bounds = section.getBoundingClientRect();
        scroll = THREE.MathUtils.clamp(
          -bounds.top / Math.max(1, bounds.height - innerHeight),
          0,
          1,
        );
      } else scroll = Math.min(window.scrollY / innerHeight, 1.8);
    };
    const resize = () => {
      const r = el.getBoundingClientRect();
      renderer.setSize(r.width, r.height);
      camera.aspect = r.width / r.height;
      camera.updateProjectionMatrix();
    };
    const ro = new ResizeObserver(resize);
    ro.observe(el);
    const io = new IntersectionObserver(([entry]) => {
      active = entry.isIntersecting;
    });
    io.observe(el);
    const render = (time: number) => {
      frame = requestAnimationFrame(render);
      if (!active || document.hidden) return;
      if (innerWidth < 768 && time - lastTime < 30) return;
      lastTime = time;
      const t = reduced.matches ? 0 : time * 0.00017;
      if (study) {
        const target = expansion.current
          ? 1
          : THREE.MathUtils.smoothstep(scroll, 0.1, 0.62);
        amount += (target - amount) * (reduced.matches ? 1 : 0.055);
        const assemble = THREE.MathUtils.smoothstep(scroll, 0.68, 1);
        rings.forEach((mesh, i) => {
          const n = (i - 6) / 6,
            angle = (i / 13) * Math.PI * 2;
          const radius = 1.1 + Math.cos(n * 1.35) * 0.4;
          mesh.scale.setScalar(radius * (1 - assemble * amount * 0.36));
          mesh.position.set(
            Math.cos(angle) * amount * 1.6 * (1 - assemble),
            n * 1.5 * (1 - amount) + Math.sin(angle) * amount * 1.7,
            Math.sin(angle * 2) * amount * 0.8 * (1 - assemble),
          );
          mesh.rotation.set(
            (Math.PI / 2) * (1 - amount) +
              amount * Math.sin(angle + t) * 0.5 * (1 - assemble),
            amount * Math.cos(angle) * 0.7 * (1 - assemble),
            angle * amount * assemble,
          );
        });
        group.rotation.set(
          0.25 + py * 0.2,
          t * 0.24 + px * 0.4 + scroll * 0.5,
          -0.2 + scroll * 0.45,
        );
        group.scale.setScalar(innerWidth < 768 ? 0.9 : 1.08);
        renderer.render(scene, camera);
        return;
      }
      group.rotation.x +=
        (0.18 +
          (reduced.matches ? 0 : py * 0.28) +
          scroll * 0.3 -
          group.rotation.x) *
        0.04;
      group.rotation.y = t + (reduced.matches ? 0 : px * 0.35);
      group.rotation.z = -0.35 + scroll * 0.38;
      group.position.y = reduced.matches
        ? 0
        : Math.sin(t * 2) * 0.13 - scroll * 0.38;
      group.scale.setScalar(1 - scroll * 0.1);
      renderer.render(scene, camera);
    };
    frame = requestAnimationFrame(render);
    onScroll();
    window.addEventListener("pointermove", pointer, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener("pointermove", pointer);
      window.removeEventListener("scroll", onScroll);
      geometry.dispose();
      material.dispose();
      ringGeometry.dispose();
      accentMaterial.dispose();
      environment.dispose();
      pmrem.dispose();
      envScene.traverse((o) => {
        if (o instanceof THREE.Mesh) {
          o.geometry.dispose();
          o.material.dispose();
        }
      });
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [study]);
  return (
    <div
      className="sculpture"
      ref={host}
      role="img"
      aria-label={
        study
          ? t("Thirteen metal rings deconstructing and recomposing with scroll", "十三个金属圆环随页面滚动拆解并重新组合")
          : t("Slowly rotating polished metal trefoil sculpture, responding to pointer and scroll", "随指针和滚动缓慢转动的抛光金属三叶雕塑")
      }
    >
      {fallback && <div className="fallback-ring" />}
    </div>
  );
}
