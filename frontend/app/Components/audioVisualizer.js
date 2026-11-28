'use client'
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { colors } from '../theme';
import { CanvasVisualizer, CANVAS_STYLES } from './canvasVisualizer';

// every visualizer style in switching order: the three.js bars below, then the 2D canvas halo
export const VISUALIZER_MODES = ['bars', ...CANVAS_STYLES];

const BAR_COUNT = 64;
// tallest a bar can get, as a fraction of the visualizer's height
const MAX_HEIGHT = 0.7;

// a flat row of bars viewed head-on through an orthographic camera, drawn as
// a single instanced mesh so the GPU only takes one draw call regardless of
// bar count. Sized off the current viewport (in world units) so it fills the
// canvas exactly no matter how big the container is; each bar's height is
// updated from the analyser's frequency data every frame
const Bars = ({ analyser }) => {
    const meshRef = useRef(null);
    const { viewport } = useThree();
    const dataArray = useMemo(() => new Uint8Array(analyser.frequencyBinCount), [analyser]);
    const dummy = useMemo(() => new THREE.Object3D(), []);

    useFrame(() => {
        const mesh = meshRef.current;
        if (!mesh) return;

        analyser.getByteFrequencyData(dataArray);
        const step = Math.floor(dataArray.length / BAR_COUNT);

        const slotWidth = viewport.width / BAR_COUNT;
        const barWidth = slotWidth * 0.7;
        const startX = -viewport.width / 2 + slotWidth / 2;
        // bars grow up from the bottom edge
        const baseY = -viewport.height / 2;

        for (let i = 0; i < BAR_COUNT; i++) {
            const value = dataArray[i * step] / 255;
            const barHeight = viewport.height * (0.01 + value * MAX_HEIGHT);

            dummy.position.set(startX + i * slotWidth, baseY + barHeight / 2, 0);
            dummy.scale.set(barWidth, barHeight, 1);
            dummy.updateMatrix();
            mesh.setMatrixAt(i, dummy.matrix);
        }

        mesh.instanceMatrix.needsUpdate = true;
    });

    return (
        <instancedMesh ref={meshRef} args={[null, null, BAR_COUNT]}>
            <boxGeometry args={[1, 1, 1]} />
            {/* toneMapped off so the bars come out as the exact accent red instead of a tone-mapped one */}
            <meshBasicMaterial color={colors.red} toneMapped={false} />
        </instancedMesh>
    );
};

// background visualizer driven by a Web Audio AnalyserNode (player.analyser), renders nothing until one exists
// it fills its parent (which needs position: relative), sits behind the content and ignores the mouse
// mode: one of VISUALIZER_MODES
export const AudioVisualizer = ({ analyser, mode = 'bars', style }) => {
    if (!analyser) return null;

    return (
        <div
            aria-hidden="true"
            style={{ position: 'absolute', inset: 0, zIndex: 0, pointerEvents: 'none', opacity: 0.25, ...style }}
        >
            {CANVAS_STYLES.includes(mode) ? (
                <CanvasVisualizer analyser={analyser} style={mode} />
            ) : (
            /* the canvas is see-through, so the page's tan background shows between the bars */
            <Canvas
                orthographic
                camera={{ position: [0, 0, 10] }}
                onCreated={({ gl }) => {
                    // a lost context (GPU driver reset, resource pressure) would
                    // otherwise surface as a silent/broken canvas; prevent default
                    // so the browser can restore it instead of discarding it
                    gl.domElement.addEventListener('webglcontextlost', (e) => {
                        e.preventDefault();
                        console.warn('Visualizer WebGL context lost; attempting to restore.');
                    });
                }}
            >
                <Bars analyser={analyser} />
            </Canvas>
            )}
        </div>
    );
};
