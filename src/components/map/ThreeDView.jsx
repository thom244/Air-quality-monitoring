import { useEffect, useRef } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls";
import { aqiColor, gasToAqi } from "@/lib/sensorUtils";

// Convert lat/lon to tile pixel coordinates
function latLonToTile(lat, lon, zoom) {
  const n = Math.pow(2, zoom);
  const x = ((lon + 180) / 360) * n;
  const y =
    ((1 -
      Math.log(
        Math.tan((lat * Math.PI) / 180) + 1 / Math.cos((lat * Math.PI) / 180)
      ) /
        Math.PI) /
      2) *
    n;
  return { x, y };
}

function hexToThreeColor(hex) {
  return new THREE.Color(hex);
}

export default function ThreeDView({ points }) {
  const mountRef = useRef(null);

  useEffect(() => {
    if (!points.length) return;

    const container = mountRef.current;
    const W = container.clientWidth;
    const H = container.clientHeight;

    // --- Scene setup ---
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(W, H);
    renderer.setPixelRatio(window.devicePixelRatio);
    renderer.shadowMap.enabled = true;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#e8e0d8");

    const camera = new THREE.PerspectiveCamera(45, W / H, 0.01, 5000);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 1;
    controls.maxDistance = 600;
    controls.maxPolarAngle = Math.PI / 2.05;

    // --- Lighting ---
    scene.add(new THREE.AmbientLight(0xffffff, 0.7));
    const dirLight = new THREE.DirectionalLight(0xffffff, 1.2);
    dirLight.position.set(50, 100, 50);
    dirLight.castShadow = true;
    scene.add(dirLight);

    // --- Compute bounds ---
    const lats = points.map((p) => p.latitude);
    const lons = points.map((p) => p.longitude);
    const minLat = Math.min(...lats);
    const maxLat = Math.max(...lats);
    const minLon = Math.min(...lons);
    const maxLon = Math.max(...lons);
    const centerLat = (minLat + maxLat) / 2;
    const centerLon = (minLon + maxLon) / 2;

    const ZOOM = 14;
    const TILE_SIZE = 256;

    const centerTile = latLonToTile(centerLat, centerLon, ZOOM);

    // How many tiles to show
    const TILES_HALF = 3;
    const mapSize = (TILES_HALF * 2 + 1) * TILE_SIZE; // in px
    const SCALE = 200 / mapSize; // map spans ~200 world units

    // --- Load map tiles ---
    const tileGroup = new THREE.Group();
    scene.add(tileGroup);

    const tileLoader = new THREE.TextureLoader();
    const centerTileX = Math.floor(centerTile.x);
    const centerTileY = Math.floor(centerTile.y);

    for (let dx = -TILES_HALF; dx <= TILES_HALF; dx++) {
      for (let dy = -TILES_HALF; dy <= TILES_HALF; dy++) {
        const tx = centerTileX + dx;
        const ty = centerTileY + dy;
        const url = `https://tile.openstreetmap.org/${ZOOM}/${tx}/${ty}.png`;

        const worldX = (dx - (centerTile.x - centerTileX) + 0.5) * TILE_SIZE * SCALE;
        const worldZ = (dy - (centerTile.y - centerTileY) + 0.5) * TILE_SIZE * SCALE;

        tileLoader.load(url, (tex) => {
          tex.colorSpace = THREE.SRGBColorSpace;
          const geo = new THREE.PlaneGeometry(TILE_SIZE * SCALE, TILE_SIZE * SCALE);
          const mat = new THREE.MeshBasicMaterial({ map: tex });
          const mesh = new THREE.Mesh(geo, mat);
          mesh.rotation.x = -Math.PI / 2;
          mesh.position.set(worldX, 0, worldZ);
          tileGroup.add(mesh);
        });
      }
    }

    // --- Altitudes ---
    const altitudes = points.map((p) => p.altitude || 0).filter((a) => a > 0);
    const minAlt = altitudes.length ? Math.min(...altitudes) : 0;
    const maxAlt = altitudes.length ? Math.max(...altitudes) : 1;
    const altRange = maxAlt - minAlt || 1;
    const MAX_BAR_HEIGHT = 60;

    // --- Bars ---
    const barGroup = new THREE.Group();
    scene.add(barGroup);

    points.forEach((p) => {
      const pt = latLonToTile(p.latitude, p.longitude, ZOOM);
      const wx = (pt.x - centerTile.x) * TILE_SIZE * SCALE;
      const wz = (pt.y - centerTile.y) * TILE_SIZE * SCALE;

      const alt = p.altitude || 0;
      const normalizedAlt = altitudes.length
        ? (alt - minAlt) / altRange
        : 0.3;
      const barH = Math.max(2, normalizedAlt * MAX_BAR_HEIGHT);

      const aqi = gasToAqi(p.gas);
      const colorHex = aqiColor(aqi);
      const color = hexToThreeColor(colorHex);

      const BAR_W = 1.2;
      const geo = new THREE.BoxGeometry(BAR_W, barH, BAR_W);

      // Slightly darker shade for sides
      const topMat = new THREE.MeshLambertMaterial({ color });
      const sideMat = new THREE.MeshLambertMaterial({
        color: color.clone().multiplyScalar(0.75),
      });

      const materials = [sideMat, sideMat, topMat, topMat, sideMat, sideMat];
      const mesh = new THREE.Mesh(geo, materials);
      mesh.position.set(wx, barH / 2, wz);
      mesh.castShadow = true;
      mesh.receiveShadow = false;
      barGroup.add(mesh);
    });

    // --- Camera initial position ---
    camera.position.set(0, 80, 120);
    camera.lookAt(0, 0, 0);
    controls.target.set(0, 0, 0);
    controls.update();

    // --- Resize handler ---
    const onResize = () => {
      const w = container.clientWidth;
      const h = container.clientHeight;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    window.addEventListener("resize", onResize);

    // --- Render loop ---
    let animId;
    const animate = () => {
      animId = requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", onResize);
      controls.dispose();
      renderer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [points]);

  return (
    <div
      ref={mountRef}
      className="w-full h-full rounded-xl overflow-hidden"
      style={{ cursor: "grab" }}
    />
  );
}