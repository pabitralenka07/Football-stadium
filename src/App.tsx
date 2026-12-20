import { useCallback, useEffect, useMemo, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import { getStadiumData } from './data/stadiumLayout';
import { BlockData, DevicePreset, FlowMode, SeatData, StandId } from './types/stadium';
import { detectDevicePreset } from './utils/device';
import { stadiumAudio } from './utils/stadiumAudio';
import { StadiumWorld } from './components/scene/StadiumWorld';
import { StadiumStructure } from './components/scene/StadiumStructure';
import { StadiumSeats } from './components/scene/StadiumSeats';
import { LiveScreens } from './components/scene/LiveScreens';
import { AERIAL_POSE, CameraRig } from './components/scene/CameraRig';
import { SeatViewSnapshot } from './components/scene/SeatViewSnapshot';
import { HudOverlay } from './components/ui/HudOverlay';
import { Preloader } from './components/ui/Preloader';

export function App() {
  const stadiumData = useMemo(() => getStadiumData(), []);
  const [preset, setPreset] = useState<DevicePreset>(() => detectDevicePreset());

  const [sessionKey, setSessionKey] = useState(0);
  const [sceneReady, setSceneReady] = useState(false);
  const [showPreloader, setShowPreloader] = useState(true);

  const [mode, setMode] = useState<FlowMode>('AERIAL');
  const [hoveredStand, setHoveredStand] = useState<StandId | null>(null);
  const [selectedStand, setSelectedStand] = useState<StandId | null>(null);
  const [hoveredBlock, setHoveredBlock] = useState<BlockData | null>(null);
  const [selectedBlock, setSelectedBlock] = useState<BlockData | null>(null);
  const [hoveredSeat, setHoveredSeat] = useState<SeatData | null>(null);
  const [selectedSeat, setSelectedSeat] = useState<SeatData | null>(null);
  const [seatPreviewUrl, setSeatPreviewUrl] = useState<string | null>(null);
  const [confirmedSeatIds, setConfirmedSeatIds] = useState<Set<string>>(() => new Set());
  const [confirmedIsSkybox, setConfirmedIsSkybox] = useState(false);
  const [soundOn, setSoundOn] = useState(false);

  // Re-detect device preset on viewport resize
  useEffect(() => {
    const onResize = () => setPreset(detectDevicePreset());
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const handleGoAerial = useCallback(() => {
    setMode('AERIAL');
    setHoveredStand(null);
    setSelectedStand(null);
    setHoveredBlock(null);
    setSelectedBlock(null);
    setHoveredSeat(null);
    setSelectedSeat(null);
    setSeatPreviewUrl(null);
    setConfirmedIsSkybox(false);
  }, []);

  const handleGoStand = useCallback((stand: StandId) => {
    setMode('STAND');
    setHoveredStand(null);
    setSelectedStand(stand);
    setHoveredBlock(null);
    setSelectedBlock(null);
    setHoveredSeat(null);
    setSelectedSeat(null);
    setSeatPreviewUrl(null);
    setConfirmedIsSkybox(false);
  }, []);

  const handleGoBlock = useCallback((block: BlockData) => {
    setMode('BLOCK');
    setSelectedStand(block.stand);
    setHoveredBlock(null);
    setSelectedBlock(block);
    setHoveredSeat(null);
    setSelectedSeat(null);
    setSeatPreviewUrl(null);
    setConfirmedIsSkybox(false);
  }, []);

  const handleSelectSeat = useCallback((seat: SeatData) => {
    setMode('SEAT');
    setSelectedSeat(seat);
    setHoveredSeat(null);
    setSeatPreviewUrl(null);
    setConfirmedIsSkybox(false);
  }, []);

  const handleBack = useCallback(() => {
    if (mode === 'CONFIRM') {
      handleGoAerial();
    } else if (mode === 'SKYBOX') {
      setMode('SEAT');
    } else if (mode === 'VIEW') {
      setMode('SEAT');
    } else if (mode === 'SEAT') {
      setMode('BLOCK');
      setSelectedSeat(null);
      setSeatPreviewUrl(null);
    } else if (mode === 'BLOCK') {
      setMode('STAND');
      setSelectedBlock(null);
      setHoveredSeat(null);
    } else if (mode === 'STAND') {
      handleGoAerial();
    }
  }, [mode, handleGoAerial]);

  // Esc key navigates back
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleBack();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleBack]);

  const handleToggleSound = useCallback(() => {
    setSoundOn((prev) => {
      const next = !prev;
      stadiumAudio.setEnabled(next);
      return next;
    });
  }, []);

  const handleRefresh = useCallback(() => {
    stadiumAudio.setEnabled(false);
    setSoundOn(false);
    setShowPreloader(true);
    setSceneReady(false);
    handleGoAerial();
    setSessionKey((k) => k + 1);
  }, [handleGoAerial]);

  const handleSceneReady = useCallback(() => {
    setSceneReady(true);
  }, []);

  const handleConfirmTicket = useCallback(() => {
    if (mode === 'SKYBOX') {
      setConfirmedIsSkybox(true);
    } else if (selectedSeat) {
      setConfirmedIsSkybox(false);
      setConfirmedSeatIds((prev) => {
        const next = new Set(prev);
        next.add(selectedSeat.id);
        return next;
      });
    }
    setMode('CONFIRM');
  }, [mode, selectedSeat]);

  const handleChooseAnotherSeat = useCallback(() => {
    if (selectedBlock) {
      setMode('BLOCK');
      setSelectedSeat(null);
      setSeatPreviewUrl(null);
      setConfirmedIsSkybox(false);
    } else {
      handleGoAerial();
    }
  }, [selectedBlock, handleGoAerial]);

  return (
    <div className="app-shell">
      <Canvas
        key={sessionKey}
        shadows="percentage"
        frameloop="demand"
        dpr={preset.dpr}
        camera={{
          position: AERIAL_POSE.position,
          fov: 44,
          near: 0.4,
          far: 900,
        }}
        gl={{
          antialias: preset.antialias,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.08,
        }}
        onCreated={({ gl }) => {
          gl.domElement.addEventListener(
            'webglcontextlost',
            (e) => {
              e.preventDefault();
            },
            false,
          );
        }}
      >
        <StadiumWorld preset={preset} />
        <StadiumStructure />
        <LiveScreens preset={preset} isActive={!showPreloader} />
        <StadiumSeats
          blocks={stadiumData.blocks}
          mode={mode}
          preset={preset}
          hoveredStand={hoveredStand}
          selectedStand={selectedStand}
          hoveredBlockId={hoveredBlock?.id ?? null}
          selectedBlockId={selectedBlock?.id ?? null}
          hoveredSeat={hoveredSeat}
          selectedSeat={selectedSeat}
          confirmedSeatIds={confirmedSeatIds}
          onHoverStand={setHoveredStand}
          onSelectStand={handleGoStand}
          onHoverBlock={setHoveredBlock}
          onSelectBlock={handleGoBlock}
          onHoverSeat={setHoveredSeat}
          onSelectSeat={handleSelectSeat}
        />
        <CameraRig
          mode={mode}
          selectedStand={selectedStand}
          selectedBlock={selectedBlock}
          selectedSeat={selectedSeat}
          standSummaries={stadiumData.standSummaries}
          skybox={stadiumData.skybox}
          onSceneReady={handleSceneReady}
        />
        <SeatViewSnapshot
          seat={mode === 'SEAT' ? selectedSeat : null}
          onSnapshotReady={setSeatPreviewUrl}
        />
      </Canvas>

      <HudOverlay
        mode={mode}
        preset={preset}
        soundOn={soundOn}
        onToggleSound={handleToggleSound}
        onRefresh={handleRefresh}
        onBack={handleBack}
        onGoAerial={handleGoAerial}
        onGoStand={handleGoStand}
        onGoBlock={handleGoBlock}
        onKeepSeat={() => setMode('VIEW')}
        onUpgradeSkybox={() => setMode('SKYBOX')}
        onConfirmTicket={handleConfirmTicket}
        onChooseAnotherSeat={handleChooseAnotherSeat}
        hoveredStand={hoveredStand}
        selectedStand={selectedStand}
        hoveredBlock={hoveredBlock}
        selectedBlock={selectedBlock}
        hoveredSeat={hoveredSeat}
        selectedSeat={selectedSeat}
        standSummaries={stadiumData.standSummaries}
        skybox={stadiumData.skybox}
        seatPreviewUrl={seatPreviewUrl}
        confirmedIsSkybox={confirmedIsSkybox}
      />

      {showPreloader && (
        <Preloader ready={sceneReady} onFinished={() => setShowPreloader(false)} />
      )}
    </div>
  );
}

export default App;
