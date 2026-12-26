// The website's interactive anatomy model (frontend/src/components/Anatomy.tsx),
// drawn with three.js on an expo-gl surface.
//
// The same models, organ list, materials, lights, pose limits and camera framing
// as the website. Differences, each because of the phone platform:
//  - The models are bundled with Draco removed (assets/models), because Hermes
//    can't run Draco's WebAssembly decoder.
//  - There's no generated studio reflection map (RoomEnvironment/PMREM): it needs
//    render-target features expo-gl doesn't fully support. The direct lights stay.
//  - Touch only: drag sideways to turn, tap an organ to select it. The model
//    springs back to its resting pose when you let go, as it does for touch on the
//    website. There's no mouse hover.
//  - It draws only while it's moving (as the website does), so it uses no power
//    while still.
// If the GL surface or the organ model can't load, the website's AnatomyFallback
// is shown instead.
import { Asset } from 'expo-asset';
import { File } from 'expo-file-system';
import { GLView, type ExpoWebGLRenderingContext } from 'expo-gl';
import { Component, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Linking, PanResponder, Pressable, View, type LayoutChangeEvent } from 'react-native';
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

import { useLanguage } from '@/i18n';
import { radius, TOUCH_TARGET, useTheme } from '@/theme';
import {
  fitCamera,
  measureUpperBody,
  organMaterial,
  restingPose,
  rotationLimits,
  shellMaterial,
  updateSelection,
  updateShellSelection,
} from '@/web/anatomyAppearance';
import { AnatomyFallback } from './AnatomyFallback';
import { Icon } from './Icon';
import { AppText } from './ui';

export const organs = [
  ['Brain', 'Coordinates thought, movement and many body functions.'],
  ['Heart', 'Pumps blood throughout the body.'],
  ['Lungs', 'Exchange oxygen and carbon dioxide during breathing.'],
  ['Liver', 'Processes nutrients and helps remove substances from blood.'],
  ['Stomach', 'Mixes food with acid and enzymes for digestion.'],
  ['Kidneys', 'Filter blood and regulate water and salts.'],
  ['Intestines', 'Absorb nutrients and water and move digestive waste.'],
] as const;

/* eslint-disable @typescript-eslint/no-require-imports -- Metro bundles assets through require() */
const MODELS = {
  organs: require('../../assets/models/anatomy-organs.glb'),
  cerebrum: require('../../assets/models/anatomy-cerebrum.glb'),
  skin: require('../../assets/models/anatomy-skin.glb'),
};
/* eslint-enable @typescript-eslint/no-require-imports */
const CREDIT_URL = 'https://medi-saathi-6vpk.vercel.app/models/ATTRIBUTION.txt';

// GLTFLoader reads the GLB's JSON chunk with TextDecoder. Add a small UTF-8
// decoder if this JavaScript engine doesn't provide one.
if (typeof globalThis.TextDecoder === 'undefined') {
  class Utf8Decoder {
    decode(input?: ArrayBufferView | ArrayBuffer) {
      if (!input) return '';
      const bytes = input instanceof ArrayBuffer ? new Uint8Array(input) : new Uint8Array(input.buffer, input.byteOffset, input.byteLength);
      let out = '';
      for (let i = 0; i < bytes.length; ) {
        const b = bytes[i++];
        let cp = b;
        if (b >= 0xf0) cp = ((b & 7) << 18) | ((bytes[i++] & 63) << 12) | ((bytes[i++] & 63) << 6) | (bytes[i++] & 63);
        else if (b >= 0xe0) cp = ((b & 15) << 12) | ((bytes[i++] & 63) << 6) | (bytes[i++] & 63);
        else if (b >= 0xc0) cp = ((b & 31) << 6) | (bytes[i++] & 63);
        out += String.fromCodePoint(cp);
      }
      return out;
    }
  }
  (globalThis as { TextDecoder?: unknown }).TextDecoder = Utf8Decoder;
}

async function loadModel(loader: GLTFLoader, module: number) {
  const asset = Asset.fromModule(module);
  await asset.downloadAsync();
  if (!asset.localUri) throw new Error('Model file unavailable');
  const buffer = await new File(asset.localUri).arrayBuffer();
  return loader.parseAsync(buffer, '');
}

function replaceMaterial(mesh: T.Mesh, material: T.Material) {
  (Array.isArray(mesh.material) ? mesh.material : [mesh.material]).forEach((m) => m.dispose());
  mesh.material = material;
}

function disposeTree(root: T.Object3D) {
  const geometries = new Set<T.BufferGeometry>();
  const materials = new Set<T.Material>();
  root.traverse((object) => {
    if (object instanceof T.Mesh) {
      geometries.add(object.geometry);
      (Array.isArray(object.material) ? object.material : [object.material]).forEach((m) => materials.add(m));
    }
  });
  geometries.forEach((g) => g.dispose());
  materials.forEach((m) => m.dispose());
}

interface Scene {
  wake: () => void;
  rest: () => void;
  pick: (x: number, y: number) => number | null;
  drag: (dx: number, dy: number) => void;
  resize: (width: number, height: number) => void;
  dispose: () => void;
}

class SceneHost {
  scene: Scene | null = null;
  attach(scene: Scene) {
    this.scene = scene;
  }
}

/** Drag sideways to turn; tap to pick an organ; vertical moves are left to the page scroll. */
function createResponder(host: SceneHost, onPick: (organ: number) => void) {
  const g = { moved: false, startX: 0, startY: 0, lastDx: 0, lastDy: 0 };
  return PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onPanResponderTerminationRequest: () => !g.moved,
    onPanResponderGrant: (e) => {
      Object.assign(g, { moved: false, startX: e.nativeEvent.locationX, startY: e.nativeEvent.locationY, lastDx: 0, lastDy: 0 });
    },
    onPanResponderMove: (_e, d) => {
      if (!g.moved && Math.hypot(d.dx, d.dy) > 5) {
        if (Math.abs(d.dy) > Math.abs(d.dx)) return;
        g.moved = true;
      }
      if (!g.moved) return;
      host.scene?.drag(d.dx - g.lastDx, d.dy - g.lastDy);
      g.lastDx = d.dx;
      g.lastDy = d.dy;
    },
    onPanResponderRelease: () => {
      if (!g.moved) {
        const organ = host.scene?.pick(g.startX, g.startY);
        if (organ != null) onPick(organ);
      }
      host.scene?.rest();
    },
    onPanResponderTerminate: () => host.scene?.rest(),
  });
}

export default function Anatomy({ height = 520 }: { height?: number }) {
  const { tone } = useTheme();
  const { t } = useLanguage();
  // Holds the three.js scene once the GL surface exists. Created once; the touch
  // handler and effects call through it.
  const [host] = useState(() => new SceneHost());
  const selection = useRef(1);
  const size = useRef({ width: 0, height });
  const [selected, setSelected] = useState(1);
  const [failed, setFailed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [available, setAvailable] = useState<number[]>([]);
  const [shellMissing, setShellMissing] = useState(false);
  const [brainMissing, setBrainMissing] = useState(false);
  useEffect(() => {
    selection.current = selected;
    host.scene?.wake();
  }, [host, selected]);
  useEffect(() => () => host.scene?.dispose(), [host]);

  async function onContextCreate(gl: ExpoWebGLRenderingContext) {
    let renderer: T.WebGLRenderer;
    try {
      const canvas = {
        width: gl.drawingBufferWidth,
        height: gl.drawingBufferHeight,
        style: {},
        addEventListener: () => {},
        removeEventListener: () => {},
        clientHeight: gl.drawingBufferHeight,
        getContext: () => gl,
      } as unknown as HTMLCanvasElement;
      renderer = new T.WebGLRenderer({ canvas, context: gl as unknown as WebGL2RenderingContext, alpha: true, powerPreference: 'low-power' });
      renderer.setPixelRatio(1);
      renderer.setSize(gl.drawingBufferWidth, gl.drawingBufferHeight, false);
      renderer.setClearColor(0x000000, 0);
      renderer.outputColorSpace = T.SRGBColorSpace;
      renderer.toneMapping = T.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.05;
    } catch {
      setFailed(true);
      setLoading(false);
      return;
    }

    const three = new T.Scene();
    const body = new T.Group();
    const content = new T.Group();
    const camera = new T.PerspectiveCamera(34, 1, 0.1, 60);
    const meshes: T.Mesh[] = [];
    const shells: T.Mesh[] = [];
    const brainParts: T.Mesh[] = [];
    const cortex: T.Mesh[] = [];
    body.add(content);
    three.add(body);
    body.rotation.set(restingPose.pitch, restingPose.yaw, 0);
    three.add(new T.HemisphereLight('#b9cbdc', '#283043', 0.55));
    const key = new T.DirectionalLight('#fff1e7', 2.6);
    key.position.set(-3, 4, 6);
    const rim = new T.DirectionalLight('#64d5ed', 1.7);
    rim.position.set(3, 2, -4);
    const fill = new T.DirectionalLight('#b3c9dd', 0.65);
    fill.position.set(4, 0, 4);
    three.add(key, rim, fill);

    let disposed = false;
    let x = restingPose.pitch;
    let y = restingPose.yaw;
    let frame = 0;
    let framingBounds: T.Box3 | null = null;
    let reduceMotion = false;
    AccessibilityInfo.isReduceMotionEnabled().then((v) => (reduceMotion = v)).catch(() => {});
    const raycaster = new T.Raycaster();
    const pointer = new T.Vector2();

    function draw() {
      frame = 0;
      if (disposed) return;
      const damping = reduceMotion ? 1 : 0.12;
      body.rotation.x += (x - body.rotation.x) * damping;
      body.rotation.y += (y - body.rotation.y) * damping;
      const { width, height: h } = size.current;
      if (framingBounds && width && h) fitCamera(camera, width, h, framingBounds, { pitch: body.rotation.x, yaw: body.rotation.y });
      updateSelection(meshes, selection.current, -1);
      updateShellSelection(shells, selection.current, -1);
      renderer.render(three, camera);
      gl.endFrameEXP();
      if (Math.abs(x - body.rotation.x) + Math.abs(y - body.rotation.y) > 0.001) wake();
    }
    function wake() {
      if (!frame && !disposed) frame = requestAnimationFrame(draw);
    }

    host.attach({
      wake,
      rest() {
        x = restingPose.pitch;
        y = restingPose.yaw;
        wake();
      },
      drag(dx, dy) {
        y = T.MathUtils.clamp(y + dx * 0.008, ...rotationLimits.yaw);
        x = T.MathUtils.clamp(x + dy * 0.004, ...rotationLimits.pitch);
        wake();
      },
      pick(px, py) {
        const { width, height: h } = size.current;
        if (!width || !h) return null;
        pointer.set((px / width) * 2 - 1, -(py / h) * 2 + 1);
        three.updateMatrixWorld(true);
        camera.updateMatrixWorld(true);
        raycaster.setFromCamera(pointer, camera);
        const hit = raycaster.intersectObjects(meshes, false)[0];
        return hit ? (hit.object.userData.organ as number) : null;
      },
      resize(width, h) {
        if (framingBounds) fitCamera(camera, width, h, framingBounds, { pitch: body.rotation.x, yaw: body.rotation.y });
        wake();
      },
      dispose() {
        disposed = true;
        if (frame) cancelAnimationFrame(frame);
        disposeTree(body);
        renderer.dispose();
      },
    });

    const loader = new GLTFLoader();
    const organLoad = loadModel(loader, MODELS.organs).then((gltf) => {
      if (disposed) return disposeTree(gltf.scene);
      gltf.scene.traverse((object) => {
        if (!(object instanceof T.Mesh)) return;
        const id = organs.findIndex(([name]) => object.name.startsWith(name.toLowerCase() + '__FMA'));
        if (id < 0) {
          object.visible = false;
          return;
        }
        object.userData.organ = id;
        replaceMaterial(object, organMaterial(id));
        // As on the website: the supplied cerebellum and brainstem are shown as
        // Brain only once the matching cerebral cortex has also loaded.
        if (id === 0) {
          object.visible = false;
          brainParts.push(object);
        } else meshes.push(object);
      });
      if (!meshes.length) {
        disposeTree(gltf.scene);
        throw new Error('No supported organ geometry');
      }
      content.add(gltf.scene);
    });
    const brainLoad = loadModel(loader, MODELS.cerebrum)
      .then((gltf) => {
        if (disposed) return disposeTree(gltf.scene);
        gltf.scene.traverse((object) => {
          if (!(object instanceof T.Mesh)) return;
          if (object.name !== 'brain__FMA61830') {
            object.visible = false;
            return;
          }
          replaceMaterial(object, organMaterial(0));
          object.userData.organ = 0;
          object.visible = false;
          cortex.push(object);
        });
        if (!cortex.length) {
          disposeTree(gltf.scene);
          throw new Error('Verified cerebral cortex missing');
        }
        content.add(gltf.scene);
      })
      .catch(() => !disposed && setBrainMissing(true));
    const shellLoad = loadModel(loader, MODELS.skin)
      .then((gltf) => {
        if (disposed) return disposeTree(gltf.scene);
        gltf.scene.traverse((object) => {
          if (!(object instanceof T.Mesh)) return;
          if (object.name !== 'skin__FMA7163') {
            object.visible = false;
            return;
          }
          replaceMaterial(object, shellMaterial());
          object.renderOrder = 0;
          object.visible = true;
          shells.push(object);
        });
        if (!shells.length) {
          disposeTree(gltf.scene);
          throw new Error('Matching skin mesh missing');
        }
        content.add(gltf.scene);
      })
      .catch(() => !disposed && setShellMissing(true));

    const [organsResult] = await Promise.allSettled([organLoad, shellLoad, brainLoad]);
    if (disposed) return;
    if (organsResult.status === 'rejected') {
      setFailed(true);
      setAvailable([]);
    } else {
      if (cortex.length) {
        for (const part of [...cortex, ...brainParts]) {
          part.visible = true;
          meshes.push(part);
        }
      }
      setAvailable([...new Set(meshes.map((m) => m.userData.organ as number))]);
    }
    const sourceBounds = measureUpperBody(content, meshes, shells);
    if (sourceBounds) {
      content.position.copy(sourceBounds.getCenter(new T.Vector3())).negate();
      framingBounds = sourceBounds.clone().translate(content.position);
    }
    setLoading(false);
    wake();
  }

  const [responder] = useState(() => createResponder(host, setSelected));

  function onLayout(e: LayoutChangeEvent) {
    const { width, height: h } = e.nativeEvent.layout;
    size.current = { width, height: h };
    host.scene?.resize(width, h);
  }

  const chip = { borderColor: tone('-56779380'), backgroundColor: tone('-0d2036b8') };
  const chipActive = { borderColor: tone('-ff8291'), backgroundColor: tone('-ff596721') };

  return (
    <View style={{ gap: 18 }} accessibilityState={{ busy: loading }}>
      <View style={{ height, position: 'relative' }}>
        {!failed && (
          <View
            style={{ flex: 1 }}
            onLayout={onLayout}
            accessible
            accessibilityRole="image"
            accessibilityLabel={t('Anatomical organ model')}
            accessibilityHint={t('Drag sideways to turn the model. Tap an organ to select it.')}
            {...responder.panHandlers}>
            <GLView style={{ flex: 1, opacity: loading ? 0 : 1 }} onContextCreate={(gl) => void onContextCreate(gl)} />
          </View>
        )}
        {(failed || loading) && (
          <View style={{ position: 'absolute', inset: 0 }} pointerEvents="none">
            <AnatomyFallback loading={!failed} height={height} />
          </View>
        )}
      </View>

      {!loading && !failed && (
        <View
          accessibilityLiveRegion="polite"
          style={{
            padding: 24,
            borderRadius: 20,
            borderWidth: 1,
            borderColor: tone('-419ed65c'),
            backgroundColor: tone('-0d2036cf'),
          }}>
          <AppText variant="eyebrow" color={tone('-a9cbe3')}>
            {t('Explore your anatomy')}
          </AppText>
          <AppText variant="title" style={{ fontSize: 30, lineHeight: 39, marginVertical: 12 }} color={tone('-ff939f')}>
            {t(organs[selected][0])}
          </AppText>
          <AppText color={tone('-d8e6f3')}>{t(organs[selected][1])}</AppText>
        </View>
      )}
      {!loading && shellMissing && !failed && (
        <AppText variant="caption" style={{ textAlign: 'center' }} color={tone('-c4d7e5')}>
          {t('Body outline unavailable. Showing original organs.')}
        </AppText>
      )}
      {!loading && brainMissing && !failed && (
        <AppText variant="caption" style={{ textAlign: 'center' }} color={tone('-c4d7e5')}>
          {t('Brain unavailable. Other organs remain available.')}
        </AppText>
      )}

      <View style={{ borderTopWidth: 1, borderTopColor: tone('-6fa8c42e'), paddingTop: 20, gap: 16 }} accessibilityLabel={t('Anatomy controls')}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8 }} accessibilityLabel={t('Select an organ')}>
          {!loading &&
            !failed &&
            organs.map(([name], i) =>
              available.includes(i) ? (
                <Pressable
                  key={name}
                  onPress={() => setSelected(i)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: selected === i }}
                  style={[
                    { minHeight: TOUCH_TARGET, paddingHorizontal: 14, borderRadius: radius.md, borderWidth: 1, justifyContent: 'center' },
                    selected === i ? chipActive : chip,
                  ]}>
                  <AppText color={selected === i ? tone('-ffb1ba') : tone('-d2e2ef')}>{t(name)}</AppText>
                </Pressable>
              ) : null,
            )}
        </View>
        <View style={{ alignItems: 'center', gap: 12 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 9 }}>
            <Icon name="hand" size={19} color={tone('-82bddb')} />
            <AppText variant="caption" color={tone('-c0d2e2')}>
              {t('Drag sideways to turn the model. Tap an organ to select it.')}
            </AppText>
          </View>
          <Pressable
            onPress={() => host.scene?.rest()}
            accessibilityRole="button"
            style={[{ minHeight: TOUCH_TARGET, paddingHorizontal: 14, borderRadius: radius.md, borderWidth: 1, flexDirection: 'row', alignItems: 'center', gap: 8 }, chip, { backgroundColor: 'transparent' }]}>
            <Icon name="rotate-ccw" size={17} color={tone('-d2e2ef')} />
            <AppText variant="caption" color={tone('-d2e2ef')}>
              {t('Reset view')}
            </AppText>
          </Pressable>
        </View>
      </View>

      <View style={{ alignItems: 'center', gap: 6 }}>
        <Pressable onPress={() => void Linking.openURL(CREDIT_URL)} accessibilityRole="link" style={{ minHeight: TOUCH_TARGET, justifyContent: 'center' }}>
          <AppText variant="micro" style={{ textDecorationLine: 'underline' }} color={tone('-a2c2d9')}>
            {t('BodyParts3D / DBCLS / CC BY-SA 2.1 JP')}
          </AppText>
        </Pressable>
        <AppText variant="caption" color={tone('-b9cedf')}>
          {t('Educational model — not a diagnosis.')}
        </AppText>
      </View>
    </View>
  );
}

/** The model, falling back to the website's static outline if it crashes while rendering. */
export class AnatomyExplorer extends Component<{ height?: number }, { crashed: boolean }> {
  state = { crashed: false };
  static getDerivedStateFromError() {
    return { crashed: true };
  }
  render() {
    return this.state.crashed ? <AnatomyFallback height={this.props.height} /> : <Anatomy height={this.props.height} />;
  }
}
