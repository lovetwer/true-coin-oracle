import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import gsap from 'gsap';
import {
  makeCoinTextures,
  makeTableTexture,
  makeMandalaTexture,
  makeEnvironmentTexture,
  makeSoftTexture,
  makeContactTexture,
  makeSmokeTexture,
} from './textures.js';

const TAU = Math.PI * 2;
const COIN_R = 0.7;
const COIN_T = 0.09;
const FACE_R = COIN_R - 0.012;
const HOLE = FACE_R * 0.1867;
const REST_Y = COIN_T / 2 + 0.003;

const rand = (min, max) => min + Math.random() * (max - min);
const clamp = (v, min, max) => Math.max(min, Math.min(max, v));

function makeFaceGeometry() {
  const shape = new THREE.Shape();
  shape.absarc(0, 0, FACE_R, 0, TAU, false);

  const hole = new THREE.Path();
  hole.moveTo(-HOLE, -HOLE);
  hole.lineTo(HOLE, -HOLE);
  hole.lineTo(HOLE, HOLE);
  hole.lineTo(-HOLE, HOLE);
  hole.closePath();
  shape.holes.push(hole);

  const geo = new THREE.ShapeGeometry(shape, 110);
  const position = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let i = 0; i < position.count; i += 1) {
    uv.setXY(i, position.getX(i) / (2 * FACE_R) + 0.5, position.getY(i) / (2 * FACE_R) + 0.5);
  }
  uv.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

function makeEdgeGeometry() {
  const half = COIN_T / 2;
  const lip = 0.012;
  const points = [
    new THREE.Vector2(FACE_R, -half),
    new THREE.Vector2(FACE_R + 0.004, -half + lip * 0.35),
    new THREE.Vector2(FACE_R + 0.012, -half + lip),
    new THREE.Vector2(FACE_R + 0.012, half - lip),
    new THREE.Vector2(FACE_R + 0.004, half - lip * 0.35),
    new THREE.Vector2(FACE_R, half),
  ];
  return new THREE.LatheGeometry(points, 128);
}

export class CoinWorld {
  constructor(canvas) {
    this.canvas = canvas;
    this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.onImpact = null;
    this.onCastStart = null;
    this.casting = false;
    this.push = 0;
    this.shake = 0;
    this.time = 0;
    this.pointer = { x: 0, y: 0, tx: 0, ty: 0 };
    this.lookSmooth = new THREE.Vector3(0, 0.1, 0);
    this.clock = new THREE.Clock();
    this.coins = [];
    this.rings = [];
    this.sparks = [];
    this.sparkCursor = 0;
    this.ringCursor = 0;
    this.frame = null;
    this.disposables = [];

    this.initRenderer();
    this.initScene();
    this.initLights();
    this.initWorld();
    this.initCoins();
    this.initParticles();
    this.initPost();
    this.resize();

    this.camera.position.set(0.9, this.base.y * 1.5, this.baseDist * 1.42);
    this.camera.lookAt(0, 0, 0);

    this.onResize = () => this.resize();
    this.onPointer = (event) => {
      if (event.pointerType && event.pointerType !== 'mouse') return;
      this.pointer.tx = (event.clientX / window.innerWidth) * 2 - 1;
      this.pointer.ty = (event.clientY / window.innerHeight) * 2 - 1;
    };
    this.onVisibility = () => {
      if (!document.hidden) this.clock.getDelta();
    };

    window.addEventListener('resize', this.onResize, { passive: true });
    window.addEventListener('pointermove', this.onPointer, { passive: true });
    document.addEventListener('visibilitychange', this.onVisibility);

    this.animate = this.animate.bind(this);
    this.frame = requestAnimationFrame(this.animate);
    this.introDrop();
  }

  initRenderer() {
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    this.renderer.setClearColor(0x060504, 1);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.04;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
  }

  initScene() {
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0x060504, 0.034);
    this.camera = new THREE.PerspectiveCamera(36, 1, 0.1, 60);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const envSource = makeEnvironmentTexture();
    const envTarget = pmrem.fromEquirectangular(envSource);
    this.scene.environment = envTarget.texture;
    this.scene.environmentIntensity = 1.15;
    this.disposables.push(envSource, envTarget.texture);
    pmrem.dispose();
  }

  initLights() {
    this.hemi = new THREE.HemisphereLight(0x544635, 0x040302, 0.38);
    this.scene.add(this.hemi);

    this.key = new THREE.SpotLight(0xfff2df, 640, 32, 0.5, 0.94, 2);
    this.key.position.set(-4.8, 8.8, 5.0);
    this.key.target.position.set(0, 0, 0.15);
    this.key.castShadow = true;
    this.key.shadow.mapSize.set(2048, 2048);
    this.key.shadow.camera.near = 1;
    this.key.shadow.camera.far = 28;
    this.key.shadow.bias = -0.0004;
    this.key.shadow.normalBias = 0.02;
    this.key.shadow.radius = 4;
    this.scene.add(this.key, this.key.target);
    this.keyIntensity = this.key.intensity;

    this.rim = new THREE.DirectionalLight(0xa9c9d9, 1.55);
    this.rim.position.set(5.2, 4.0, -4.8);
    this.scene.add(this.rim);

    this.backLight = new THREE.PointLight(0xff9a5a, 16, 18, 2);
    this.backLight.position.set(2.7, 2.6, -4.4);
    this.scene.add(this.backLight);

    this.fill = new THREE.PointLight(0xffc28c, 12, 16, 2);
    this.fill.position.set(-3.5, 1.6, 4.0);
    this.scene.add(this.fill);
  }

  initWorld() {
    this.coinTex = makeCoinTextures();
    const tableTex = makeTableTexture();
    const mandalaTex = makeMandalaTexture(1536);
    this.softTex = makeSoftTexture();
    const contactTex = makeContactTexture();
    const smokeTex = makeSmokeTexture();
    this.disposables.push(
      ...Object.values(this.coinTex),
      tableTex,
      mandalaTex,
      this.softTex,
      contactTex,
      smokeTex,
    );

    // Altar table: dark lacquered walnut, worn around the rim.
    const tableMat = new THREE.MeshPhysicalMaterial({
      map: tableTex,
      color: 0xffffff,
      roughness: 0.55,
      metalness: 0.03,
      clearcoat: 0.18,
      clearcoatRoughness: 0.52,
      envMapIntensity: 0.3,
      dithering: true,
    });
    const top = new THREE.Mesh(new THREE.CylinderGeometry(4.35, 4.42, 0.26, 128), tableMat);
    top.position.y = -0.13;
    top.receiveShadow = true;
    this.scene.add(top);

    const rim = new THREE.Mesh(
      new THREE.TorusGeometry(4.4, 0.026, 14, 180),
      new THREE.MeshStandardMaterial({
        color: 0x725b3a,
        metalness: 1,
        roughness: 0.42,
        envMapIntensity: 0.9,
        dithering: true,
      }),
    );
    rim.rotation.x = Math.PI / 2;
    rim.position.y = -0.01;
    this.scene.add(rim);

    const inlay = new THREE.Mesh(
      new THREE.RingGeometry(4.02, 4.045, 180),
      new THREE.MeshStandardMaterial({
        color: 0x9a7a4c,
        metalness: 0.7,
        roughness: 0.42,
        transparent: true,
        opacity: 0.46,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    );
    inlay.rotation.x = -Math.PI / 2;
    inlay.position.y = 0.003;
    this.scene.add(inlay);

    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(1.05, 1.55, 1.5, 64),
      new THREE.MeshStandardMaterial({ color: 0x0b0906, roughness: 0.78, metalness: 0.18 }),
    );
    base.position.y = -1.0;
    this.scene.add(base);

    // Brass inlay, not a glowing decal: it catches the key light.
    this.mandala = new THREE.Mesh(
      new THREE.CircleGeometry(3.82, 96),
      new THREE.MeshStandardMaterial({
        map: mandalaTex,
        color: 0xb08c58,
        transparent: true,
        opacity: 0.55,
        metalness: 0.62,
        roughness: 0.44,
        envMapIntensity: 0.95,
        depthWrite: false,
        side: THREE.DoubleSide,
        dithering: true,
      }),
    );
    this.mandala.rotation.x = -Math.PI / 2;
    this.mandala.position.y = 0.012;
    this.mandala.renderOrder = 1;
    this.scene.add(this.mandala);
    this.mandalaTarget = 0.5;

    // Atmosphere sprites.
    const mist = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: smokeTex,
        color: 0xd4b993,
        transparent: true,
        opacity: 0.12,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    mist.scale.set(10, 7, 1);
    mist.position.set(0, 1.3, -2.8);
    this.scene.add(mist);
    this.mist = mist;

    const warmHalo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: this.softTex,
        color: 0xb28b5e,
        transparent: true,
        opacity: 0.15,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    warmHalo.scale.set(8.5, 8.5, 1);
    warmHalo.position.set(-3.1, 3.7, -6.2);
    this.scene.add(warmHalo);

    const coolHalo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: this.softTex,
        color: 0x5b7e88,
        transparent: true,
        opacity: 0.09,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    coolHalo.scale.set(6.5, 6.5, 1);
    coolHalo.position.set(4.3, 2.8, -6.4);
    this.scene.add(coolHalo);

    this.contactTex = contactTex;
    this.faceGeo = makeFaceGeometry();
    this.edgeGeo = makeEdgeGeometry();
    this.wallGeos = [
      new THREE.BoxGeometry(0.014, COIN_T + 0.012, HOLE * 2),
      new THREE.BoxGeometry(HOLE * 2, COIN_T + 0.012, 0.014),
    ];
    this.disposables.push(this.faceGeo, this.edgeGeo, ...this.wallGeos);
  }

  initCoins() {
    const tints = [0xfff7e8, 0xf3e8d6, 0xe9dac2];
    const layouts = [
      { x: -1.08, z: 0.46, yaw: 0.55, back: false },
      { x: 1.02, z: 0.54, yaw: -0.9, back: true },
      { x: 0.02, z: -0.84, yaw: 2.35, back: false },
    ];

    layouts.forEach((layout, index) => {
      const frontMat = new THREE.MeshStandardMaterial({
        map: this.coinTex.front,
        normalMap: this.coinTex.normalFront,
        normalScale: new THREE.Vector2(1, 1),
        roughnessMap: this.coinTex.roughFront,
        roughness: 1,
        metalnessMap: this.coinTex.metalFront,
        metalness: 1,
        aoMap: this.coinTex.aoFront,
        aoMapIntensity: 0.85,
        envMapIntensity: 1.35,
        color: tints[index],
        dithering: true,
      });
      const backMat = new THREE.MeshStandardMaterial({
        map: this.coinTex.back,
        normalMap: this.coinTex.normalBack,
        normalScale: new THREE.Vector2(1, 1),
        roughnessMap: this.coinTex.roughBack,
        roughness: 1,
        metalnessMap: this.coinTex.metalBack,
        metalness: 1,
        aoMap: this.coinTex.aoBack,
        aoMapIntensity: 0.85,
        envMapIntensity: 1.35,
        color: tints[index],
        dithering: true,
      });
      const edgeMat = new THREE.MeshStandardMaterial({
        color: 0x84673f,
        metalness: 1,
        roughness: 0.29,
        envMapIntensity: 1.4,
        dithering: true,
      });
      const holeMat = new THREE.MeshStandardMaterial({
        color: 0x715632,
        metalness: 1,
        roughness: 0.42,
        envMapIntensity: 1.15,
        dithering: true,
      });
      this.disposables.push(frontMat, backMat, edgeMat, holeMat);

      const group = new THREE.Group();
      const body = new THREE.Group();
      group.add(body);

      const front = new THREE.Mesh(this.faceGeo, frontMat);
      front.rotation.x = -Math.PI / 2;
      front.position.y = COIN_T / 2;
      front.castShadow = true;
      body.add(front);

      const back = new THREE.Mesh(this.faceGeo, backMat);
      back.rotation.x = Math.PI / 2;
      back.position.y = -COIN_T / 2;
      back.castShadow = true;
      body.add(back);

      const edge = new THREE.Mesh(this.edgeGeo, edgeMat);
      edge.castShadow = true;
      edge.receiveShadow = true;
      body.add(edge);

      const holeWallX = new THREE.Mesh(this.wallGeos[0], holeMat);
      holeWallX.position.x = HOLE + 0.007;
      holeWallX.castShadow = true;
      body.add(holeWallX);
      const holeWallX2 = new THREE.Mesh(this.wallGeos[0], holeMat);
      holeWallX2.position.x = -HOLE - 0.007;
      holeWallX2.castShadow = true;
      body.add(holeWallX2);
      const holeWallZ = new THREE.Mesh(this.wallGeos[1], holeMat);
      holeWallZ.position.z = HOLE + 0.007;
      holeWallZ.castShadow = true;
      body.add(holeWallZ);
      const holeWallZ2 = new THREE.Mesh(this.wallGeos[1], holeMat);
      holeWallZ2.position.z = -HOLE - 0.007;
      holeWallZ2.castShadow = true;
      body.add(holeWallZ2);

      group.position.set(layout.x, REST_Y, layout.z);
      group.rotation.set(layout.back ? Math.PI : 0, layout.yaw, 0);
      this.scene.add(group);

      const shadowMat = new THREE.MeshBasicMaterial({
        map: this.contactTex,
        color: 0x000000,
        transparent: true,
        opacity: 0.58,
        depthWrite: false,
      });
      const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.7), shadowMat);
      shadow.rotation.x = -Math.PI / 2;
      shadow.position.set(layout.x, 0.006, layout.z);
      shadow.renderOrder = 2;
      this.scene.add(shadow);

      this.coins.push({
        group,
        body,
        shadow,
        home: { ...layout },
        restY: REST_Y,
      });
    });
  }

  initParticles() {
    const makeMotes = (count, size, opacity, radius) => {
      const positions = new Float32Array(count * 3);
      for (let i = 0; i < count; i += 1) {
        const angle = Math.random() * TAU;
        const dist = Math.sqrt(Math.random()) * radius;
        positions[i * 3] = Math.cos(angle) * dist;
        positions[i * 3 + 1] = rand(0.12, 3.9);
        positions[i * 3 + 2] = Math.sin(angle) * dist;
      }
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      const material = new THREE.PointsMaterial({
        map: this.softTex,
        color: 0xe7c795,
        size,
        transparent: true,
        opacity,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        sizeAttenuation: true,
      });
      const points = new THREE.Points(geometry, material);
      points.frustumCulled = false;
      this.scene.add(points);
      this.disposables.push(geometry, material);
      return points;
    };

    this.motes = makeMotes(210, 0.028, 0.5, 4.4);
    this.motesFine = makeMotes(90, 0.012, 0.4, 3.6);

    for (let i = 0; i < 4; i += 1) {
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.55, 0.62, 72),
        new THREE.MeshBasicMaterial({
          color: 0xf0d09a,
          transparent: true,
          opacity: 0,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          side: THREE.DoubleSide,
        }),
      );
      ring.rotation.x = -Math.PI / 2;
      ring.visible = false;
      ring.renderOrder = 3;
      this.scene.add(ring);
      this.disposables.push(ring.geometry, ring.material);
      this.rings.push(ring);
    }

    for (let i = 0; i < 18; i += 1) {
      const material = new THREE.SpriteMaterial({
        map: this.softTex,
        color: 0xf4d29a,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const sprite = new THREE.Sprite(material);
      sprite.visible = false;
      this.scene.add(sprite);
      this.sparks.push(sprite);
      this.disposables.push(material);
    }
  }

  initPost() {
    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.19, 0.6, 1.08);
    this.composer.addPass(this.bloom);
    this.composer.addPass(new OutputPass());
  }

  resize() {
    const w = window.innerWidth || 1440;
    const h = window.innerHeight || 900;
    const mobile = w <= 960;
    this.isMobile = mobile;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.75);

    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(w, h);
    this.composer.setPixelRatio(dpr);
    this.composer.setSize(w, h);

    const aspect = w / h;
    this.camera.aspect = aspect;

    let dist;
    let camY;
    let lookY;
    if (mobile) {
      dist = 11.5 * Math.max(1, 390 / Math.max(w, 1));
      camY = 5.0;
      lookY = -0.3;
      if (h < 620) {
        dist += 0.4;
        lookY = -0.05;
      }
    } else {
      dist = 8.2 + Math.max(0, 1.45 - aspect) * 2.2;
      camY = 4.3;
      lookY = 0.16;
      if (w <= 1180) dist += 1.05;
      if (h < 700) dist += 0.35;
    }

    this.baseDist = dist;
    this.base = { dist, y: camY, lookY, fov: mobile ? 38 : 36 };
    this.parallax = mobile ? 0.12 : 0.32;
    this.camera.fov = this.base.fov;
    this.camera.updateProjectionMatrix();
  }

  introDrop() {
    if (this.reducedMotion) return;
    this.coins.forEach((coin, index) => {
      const g = coin.group;
      const targetX = coin.home.back ? Math.PI : 0;
      const targetY = g.rotation.y;
      const startX = targetX + TAU * 2;
      const startY = targetY + TAU * 0.8;
      g.position.y = 2.35 + index * 0.3;
      g.rotation.set(startX, startY, 0.35);

      const tl = gsap.timeline({ delay: 0.5 + index * 0.13 });
      tl.to(g.rotation, { x: targetX, y: targetY, z: 0, duration: 1.0, ease: 'power2.out' }, 0)
        .to(g.position, { y: REST_Y, duration: 0.6, ease: 'power2.in' }, 0)
        .to(g.position, { y: REST_Y + 0.07, duration: 0.1, ease: 'power2.out' }, 0.6)
        .to(g.position, { y: REST_Y, duration: 0.3, ease: 'bounce.out' }, 0.7)
        .call(() => {
          g.rotation.x = targetX;
          g.rotation.z = 0;
          g.position.y = REST_Y;
        });
    });
  }

  makeSlots() {
    const base = Math.random() * TAU;
    return [0, 1, 2].map((index) => {
      const angle = base + (index / 3) * TAU + rand(-0.2, 0.2);
      const radius = rand(0.92, 1.14);
      return {
        x: Math.cos(angle) * radius,
        z: Math.sin(angle) * radius * 0.9 + 0.04,
      };
    });
  }

  toss(backs) {
    if (this.casting) return Promise.resolve(false);
    this.casting = true;
    this.onCastStart?.();
    const slots = this.makeSlots();
    const runs = this.coins.map((coin, index) => this.tossCoin(coin, index, slots[index], Boolean(backs[index])));
    return Promise.all(runs).then(() => {
      this.casting = false;
      return true;
    });
  }

  tossCoin(coin, index, slot, back) {
    const g = coin.group;
    gsap.killTweensOf([g.position, g.rotation]);

    return new Promise((resolve) => {
      const speed = this.reducedMotion ? 0.6 : 1;
      const d = (value) => value * speed;
      const currentX = g.rotation.x;
      const targetX = TAU * (Math.ceil(currentX / TAU) + 3 + Math.floor(Math.random() * 2)) + (back ? Math.PI : 0);
      const targetY = g.rotation.y + TAU * (1 + Math.random() * 1.4);
      const lift = rand(1.25, 1.8);

      const tl = gsap.timeline({
        delay: index * 0.085,
        onComplete: () => {
          g.position.set(slot.x, REST_Y, slot.z);
          g.rotation.x = back ? Math.PI : 0;
          g.rotation.z = 0;
          coin.home.x = slot.x;
          coin.home.z = slot.z;
          coin.home.back = back;
          resolve();
        },
      });

      tl.to(g.position, { y: lift, duration: d(0.42), ease: 'power2.out' }, 0)
        .to(g.position, { x: slot.x, z: slot.z, duration: d(0.92), ease: 'power2.inOut' }, d(0.08))
        .to(g.rotation, { x: targetX, y: targetY, z: 0, duration: d(0.84), ease: 'power2.out' }, 0)
        .to(g.position, { y: REST_Y, duration: d(0.5), ease: 'power2.in' }, d(0.44))
        .to(g.position, { y: REST_Y + 0.075, duration: d(0.1), ease: 'power2.out' }, d(1.0))
        .to(g.position, { y: REST_Y, duration: d(0.24), ease: 'bounce.out' }, d(1.1))
        .to(g.rotation, { z: 0.045, duration: d(0.08), ease: 'power1.inOut' }, d(0.99))
        .to(g.rotation, { z: 0, duration: d(0.3), ease: 'power2.out' }, d(1.07))
        .call(() => this.land(coin, index, back), null, d(0.985));
    });
  }

  land(coin, index, back) {
    const { x, z } = coin.group.position;
    this.spawnRing(x, z, 1, 2.6, 1.15);
    this.spawnSparks(x, z, 7);
    if (!this.reducedMotion) this.shake = Math.min(this.shake + 0.042, 0.07);
    this.onImpact?.(index, back);
  }

  spawnRing(x, z, strength = 1, maxScale = 2.6, duration = 1.2) {
    const ring = this.rings[this.ringCursor % this.rings.length];
    this.ringCursor += 1;
    gsap.killTweensOf([ring.scale, ring.material]);
    ring.visible = true;
    ring.position.set(x, 0.018, z);
    ring.scale.setScalar(0.22);
    ring.material.opacity = 0.5 * strength;
    gsap.to(ring.scale, {
      x: maxScale,
      y: maxScale,
      z: maxScale,
      duration,
      ease: 'power2.out',
    });
    gsap.to(ring.material, {
      opacity: 0,
      duration: duration * 0.85,
      ease: 'power1.out',
      onComplete: () => {
        ring.visible = false;
      },
    });
  }

  spawnSparks(x, z, count = 6) {
    for (let i = 0; i < count; i += 1) {
      const sprite = this.sparks[this.sparkCursor % this.sparks.length];
      this.sparkCursor += 1;
      gsap.killTweensOf([sprite.position, sprite.scale, sprite.material]);
      sprite.visible = true;
      sprite.position.set(x + rand(-0.12, 0.12), 0.07, z + rand(-0.12, 0.12));
      const size = rand(0.03, 0.07);
      sprite.scale.set(size, size, 1);
      sprite.material.opacity = rand(0.4, 0.7);

      const angle = rand(0, TAU);
      const distance = rand(0.24, 0.72);
      const rise = rand(0.22, 0.8);
      gsap.to(sprite.position, {
        x: sprite.position.x + Math.cos(angle) * distance,
        y: rise,
        z: sprite.position.z + Math.sin(angle) * distance,
        duration: rand(0.5, 0.95),
        ease: 'power2.out',
      });
      gsap.to(sprite.scale, {
        x: size * 0.25,
        y: size * 0.25,
        duration: rand(0.5, 0.9),
        ease: 'power2.in',
      });
      gsap.to(sprite.material, {
        opacity: 0,
        duration: rand(0.45, 0.9),
        ease: 'power1.in',
        onComplete: () => {
          sprite.visible = false;
        },
      });
    }
  }

  finish() {
    this.mandalaTarget = 0.46;
    gsap.to(this, { push: 0.065, duration: 1.8, ease: 'power2.inOut' });
    gsap.to(this.bloom, { strength: 0.6, duration: 1.6, ease: 'power2.inOut' });
    this.spawnRing(0, 0.02, 0.9, 6.4, 2.3);
  }

  reset() {
    this.casting = false;
    this.mandalaTarget = 0.3;
    gsap.to(this, { push: 0, duration: 1.1, ease: 'power2.inOut' });
    gsap.to(this.bloom, { strength: 0.46, duration: 1.1, ease: 'power2.inOut' });
    this.spawnRing(0, 0.02, 0.5, 3.6, 1.5);

    const homes = [
      { x: -1.08, z: 0.46, back: false },
      { x: 1.02, z: 0.54, back: true },
      { x: 0.02, z: -0.84, back: false },
    ];

    this.coins.forEach((coin, index) => {
      const home = homes[index];
      const g = coin.group;
      gsap.killTweensOf([g.position, g.rotation]);
      gsap.to(g.position, {
        x: home.x,
        z: home.z,
        y: REST_Y,
        duration: 1.05,
        ease: 'power3.inOut',
      });
      gsap.to(g.rotation, {
        x: home.back ? Math.PI : 0,
        y: rand(0, TAU),
        z: 0,
        duration: 1.15,
        ease: 'power3.inOut',
        onComplete: () => {
          g.rotation.x = home.back ? Math.PI : 0;
          g.rotation.z = 0;
          g.position.y = REST_Y;
        },
      });
      coin.home.x = home.x;
      coin.home.z = home.z;
      coin.home.back = home.back;
    });
  }

  animate() {
    this.frame = requestAnimationFrame(this.animate);
    const dt = Math.min(this.clock.getDelta(), 0.05);
    this.time += dt;
    const t = this.time;

    this.pointer.x += (this.pointer.tx - this.pointer.x) * Math.min(1, dt * 3.2);
    this.pointer.y += (this.pointer.ty - this.pointer.y) * Math.min(1, dt * 3.2);

    if (!this._desired) this._desired = new THREE.Vector3();
    if (!this._look) this._look = new THREE.Vector3();

    const parallax = this.parallax || 0.3;
    const dist = this.baseDist * (1 - this.push);
    this._desired.set(
      this.pointer.x * parallax + Math.sin(t * 0.16) * 0.03,
      this.base.y - this.pointer.y * parallax * 0.45 + Math.sin(t * 0.21) * 0.035,
      dist,
    );

    if (this.shake > 0.0005) {
      this._desired.x += (Math.random() - 0.5) * this.shake;
      this._desired.y += (Math.random() - 0.5) * this.shake;
      this.shake *= Math.exp(-dt * 7);
    }

    this.camera.position.lerp(this._desired, 1 - Math.exp(-dt * 2.4));
    this._look.set(this.pointer.x * 0.08, this.base.lookY, 0);
    this.lookSmooth.lerp(this._look, 1 - Math.exp(-dt * 2.1));
    this.camera.lookAt(this.lookSmooth);

    this.key.intensity = this.keyIntensity * (1 + Math.sin(t * 0.85) * 0.022 + Math.sin(t * 2.7) * 0.01);
    this.backLight.intensity = 22 * (1 + Math.sin(t * 1.3 + 1.2) * 0.05);

    if (this.mandala) {
      this.mandala.material.opacity += (this.mandalaTarget - this.mandala.material.opacity) * Math.min(1, dt * 2);
    }

    if (this.motes) {
      this.motes.rotation.y = t * 0.01;
      this.motesFine.rotation.y = -t * 0.014;
      this.motes.position.y = Math.sin(t * 0.25) * 0.04;
      this.motesFine.position.y = Math.cos(t * 0.2) * 0.05;
    }

    if (this.mist) {
      this.mist.material.opacity = 0.2 + Math.sin(t * 0.3) * 0.03;
    }

    for (const coin of this.coins) {
      const height = Math.max(0, coin.group.position.y - REST_Y);
      const scale = 1 + height * 0.42;
      coin.shadow.position.set(coin.group.position.x, 0.006, coin.group.position.z);
      coin.shadow.scale.setScalar(scale);
      coin.shadow.material.opacity = 0.5 * clamp(1 - height / 2.1, 0.08, 1);
    }

    this.composer.render();
  }

  dispose() {
    cancelAnimationFrame(this.frame);
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('pointermove', this.onPointer);
    document.removeEventListener('visibilitychange', this.onVisibility);
    for (const item of this.disposables) {
      if (item && typeof item.dispose === 'function') item.dispose();
    }
    this.scene.traverse((obj) => {
      if (obj.isMesh) {
        obj.geometry?.dispose?.();
        const materials = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const material of materials) {
          material?.dispose?.();
          if (material?.map) material.map.dispose?.();
          if (material?.normalMap) material.normalMap.dispose?.();
          if (material?.bumpMap) material.bumpMap.dispose?.();
          if (material?.roughnessMap) material.roughnessMap.dispose?.();
          if (material?.metalnessMap) material.metalnessMap.dispose?.();
          if (material?.aoMap) material.aoMap.dispose?.();
        }
      }
    });
    this.composer.dispose?.();
    this.renderer.dispose();
  }

}
