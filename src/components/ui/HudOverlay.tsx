import { ChevronLeft, ChevronRight, RefreshCw, Volume2, VolumeX } from 'lucide-react';
import {
  BlockData,
  DevicePreset,
  FlowMode,
  SeatData,
  SkyboxSeat,
  StandId,
  StandSummary,
} from '../../types/stadium';
import { STAND_LABELS } from '../../data/stadiumLayout';

interface HudOverlayProps {
  mode: FlowMode;
  preset: DevicePreset;
  soundOn: boolean;
  onToggleSound: () => void;
  onRefresh: () => void;
  onBack: () => void;
  onGoAerial: () => void;
  onGoStand: (stand: StandId) => void;
  onGoBlock: (block: BlockData) => void;
  onKeepSeat: () => void;
  onUpgradeSkybox: () => void;
  onConfirmTicket: () => void;
  onChooseAnotherSeat: () => void;
  hoveredStand: StandId | null;
  selectedStand: StandId | null;
  hoveredBlock: BlockData | null;
  selectedBlock: BlockData | null;
  hoveredSeat: SeatData | null;
  selectedSeat: SeatData | null;
  standSummaries: Record<StandId, StandSummary>;
  skybox: SkyboxSeat;
  seatPreviewUrl: string | null;
  confirmedIsSkybox: boolean;
}

function DeterministicQr({ seedText }: { seedText: string }) {
  const size = 9;
  const cells: boolean[] = [];
  let hash = 2166136261;
  for (let i = 0; i < seedText.length; i++) {
    hash ^= seedText.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const isCorner =
        (r < 3 && c < 3) || (r < 3 && c >= size - 3) || (r >= size - 3 && c < 3);
      if (isCorner) {
        const edge =
          r === 0 || r === 2 || r === size - 1 || r === size - 3 ||
          c === 0 || c === 2 || c === size - 1 || c === size - 3;
        cells.push(edge || (r === 1 && c === 1) || (r === 1 && c === size - 2) || (r === size - 2 && c === 1));
      } else {
        hash = (hash * 1664525 + 1013904223) >>> 0;
        cells.push((hash & 1) === 1);
      }
    }
  }

  return (
    <div className="qr-grid" aria-label="Ticket QR code">
      {cells.map((filled, idx) => (
        <span key={idx} className={filled ? 'qr-cell filled' : 'qr-cell'} />
      ))}
    </div>
  );
}

export function HudOverlay({
  mode,
  preset,
  soundOn,
  onToggleSound,
  onRefresh,
  onBack,
  onGoAerial,
  onGoStand,
  onGoBlock,
  onKeepSeat,
  onUpgradeSkybox,
  onConfirmTicket,
  onChooseAnotherSeat,
  hoveredStand,
  selectedStand,
  hoveredBlock,
  selectedBlock,
  hoveredSeat,
  selectedSeat,
  standSummaries,
  skybox,
  seatPreviewUrl,
  confirmedIsSkybox,
}: HudOverlayProps) {
  const glassClass = preset.glassBlur ? 'hud-glass' : 'hud-solid';

  const formatInr = (amount: number) => amount.toLocaleString('en-IN');
  const upgradeDelta = selectedSeat ? Math.max(0, skybox.price - selectedSeat.price) : 10000;

  const getBottomHint = () => {
    if (preset.isMobile) {
      if (mode === 'AERIAL') return 'Tap a stand to see availability · Tap again to fly in';
      if (mode === 'STAND') return 'Tap a block for prices · Tap again to zoom in';
      if (mode === 'BLOCK') return 'Tap a seat to preview · Tap again to pick · Blue = taken';
      if (mode === 'SEAT') return 'Upgrade to a skybox, or keep your seat to see the view';
      if (mode === 'VIEW' || mode === 'SKYBOX') return 'Drag to look around · Pinch to zoom';
      return '';
    }
    if (mode === 'AERIAL') return 'Hover a stand to see availability · Click to fly in · Drag to orbit';
    if (mode === 'STAND') return 'Hover a block to see prices · Click to zoom in · Scroll to zoom';
    if (mode === 'BLOCK') return 'Pick your seat · Blue seats are taken · Click another block to move';
    if (mode === 'SEAT') return 'Upgrade to a skybox, or keep your seat to see the view';
    if (mode === 'VIEW' || mode === 'SKYBOX') return 'Drag to look around · Scroll to zoom';
    return '';
  };

  return (
    <div className="hud-root">
      {/* Top Bar */}
      <header className="hud-top">
        <div className="hud-top-left">
          <div className={`brand-pill ${glassClass}`}>
            <div className="brand-crest" aria-hidden="true">
              <svg viewBox="0 0 32 32" className="brand-crest-svg">
                <circle cx="16" cy="16" r="14" fill="#ffffff" stroke="#b91c1c" strokeWidth="2.5" />
                <polygon points="16,9 22,13 20,21 12,21 10,13" fill="#0f172a" />
              </svg>
            </div>
            <div className="brand-text">
              <div className="brand-name">Matchday Arena</div>
              {!preset.isMobile && (
                <div className="brand-sub">
                  AMS United vs Maas City FC · Matchday 12 · Sat 23 May · 20:00
                </div>
              )}
            </div>
          </div>

          {/* Back + Breadcrumbs */}
          <nav className="breadcrumb-row" aria-label="Stadium navigation">
            {mode !== 'AERIAL' && mode !== 'CONFIRM' && (
              <button
                type="button"
                className={`back-btn ${glassClass}`}
                onClick={onBack}
                aria-label="Go back"
              >
                <ChevronLeft size={18} />
              </button>
            )}
            <div className={`breadcrumb-pill ${glassClass}`}>
              <button
                type="button"
                className={`crumb-btn ${mode === 'AERIAL' ? 'active' : ''}`}
                onClick={onGoAerial}
              >
                Stadium
              </button>
              {selectedStand && (
                <>
                  <ChevronRight size={13} className="crumb-sep" />
                  <button
                    type="button"
                    className={`crumb-btn ${mode === 'STAND' ? 'active' : ''}`}
                    onClick={() => onGoStand(selectedStand)}
                  >
                    {STAND_LABELS[selectedStand]}
                  </button>
                </>
              )}
              {selectedBlock && (mode === 'BLOCK' || mode === 'SEAT' || mode === 'VIEW') && (
                <>
                  <ChevronRight size={13} className="crumb-sep" />
                  <button
                    type="button"
                    className={`crumb-btn ${mode === 'BLOCK' ? 'active' : ''}`}
                    onClick={() => onGoBlock(selectedBlock)}
                  >
                    Block {selectedBlock.blockNumber}
                  </button>
                </>
              )}
              {selectedSeat && (mode === 'SEAT' || mode === 'VIEW') && (
                <>
                  <ChevronRight size={13} className="crumb-sep" />
                  <span className="crumb-btn active">
                    Row {selectedSeat.row} · Seat {selectedSeat.seatNumber}
                  </span>
                </>
              )}
              {mode === 'SKYBOX' && (
                <>
                  <ChevronRight size={13} className="crumb-sep" />
                  <span className="crumb-btn active">{skybox.label}</span>
                </>
              )}
            </div>
          </nav>
        </div>

        <div className="hud-top-right">
          <div className={`live-pill ${glassClass}`}>
            <span className="live-dot" />
            <span className="live-count">14 live screens</span>
            {!preset.isMobile && <span className="live-tag">Football shorts</span>}
          </div>

          <div className="hud-actions-stack">
            <button
              type="button"
              className={`sound-btn ${glassClass}`}
              onClick={onToggleSound}
              aria-label={soundOn ? 'Mute sound' : 'Turn sound on'}
            >
              {soundOn ? <Volume2 size={16} /> : <VolumeX size={16} />}
              {!preset.isMobile && <span>{soundOn ? 'Sound on' : 'Sound off'}</span>}
            </button>

            <button
              type="button"
              className={`refresh-btn ${glassClass}`}
              onClick={onRefresh}
              aria-label="Restart experience"
              title="Restart from preloader"
            >
              <RefreshCw size={15} />
              {!preset.isMobile && <span>Refresh</span>}
            </button>
          </div>
        </div>
      </header>

      {/* Hover / Tap Floating Preview Chips */}
      {mode === 'AERIAL' && hoveredStand && (
        <div className="floating-center-chip">
          <div className={`info-chip ${glassClass}`}>
            <div>
              <div className="chip-kicker">STADIUM STAND</div>
              <div className="chip-title">{standSummaries[hoveredStand].label}</div>
              <div className="chip-avail">
                <span className="avail-dot" />
                {standSummaries[hoveredStand].freeCount.toLocaleString()} left
              </div>
            </div>
            <div className="chip-price-col">
              <span className="chip-currency">FROM INR</span>
              <span className="chip-price">₹{formatInr(standSummaries[hoveredStand].minPrice)}</span>
            </div>
            {preset.isMobile && (
              <button
                type="button"
                className="chip-tap-go"
                onClick={() => onGoStand(hoveredStand)}
              >
                Fly in
              </button>
            )}
          </div>
        </div>
      )}

      {mode === 'STAND' && hoveredBlock && (
        <div className="floating-center-chip">
          <div className={`info-chip ${glassClass}`}>
            <div>
              <div className="chip-kicker">
                {STAND_LABELS[hoveredBlock.stand].toUpperCase()} ·{' '}
                {hoveredBlock.tier === 'lower' ? 'LOWER TIER' : 'UPPER TIER'}
              </div>
              <div className="chip-title">Block {hoveredBlock.blockNumber}</div>
              <div className="chip-avail">
                <span className="avail-dot" />
                {hoveredBlock.freeCount} left
              </div>
            </div>
            <div className="chip-price-col">
              <span className="chip-currency">INR</span>
              <span className="chip-price">₹{formatInr(hoveredBlock.price)}</span>
            </div>
            {preset.isMobile && (
              <button
                type="button"
                className="chip-tap-go"
                onClick={() => onGoBlock(hoveredBlock)}
              >
                Zoom in
              </button>
            )}
          </div>
        </div>
      )}

      {mode === 'BLOCK' && hoveredSeat && (
        <div className="floating-seat-chip">
          <div className={`seat-mini-chip ${glassClass}`}>
            {hoveredSeat.taken ? (
              <span>
                Row {hoveredSeat.row} · Seat {hoveredSeat.seatNumber} · <strong>Taken</strong>
              </span>
            ) : (
              <span>
                Row {hoveredSeat.row} · Seat {hoveredSeat.seatNumber} ·{' '}
                <strong>₹{formatInr(hoveredSeat.price)}</strong>
              </span>
            )}
          </div>
        </div>
      )}

      {/* SEAT Mode Ticket Card */}
      {mode === 'SEAT' && selectedSeat && (
        <div className="ticket-dock">
          <div className="ticket-card">
            <div className="ticket-preview-box">
              {seatPreviewUrl ? (
                <img src={seatPreviewUrl} alt="View from selected seat" className="ticket-preview-img" />
              ) : (
                <div className="ticket-preview-placeholder">Rendering view…</div>
              )}
              <div className="ticket-view-badge">
                <span className="orange-dot" />
                Your view
              </div>
            </div>

            <div className="ticket-main">
              <div className="ticket-kicker">
                {STAND_LABELS[selectedSeat.stand].toUpperCase()} ·{' '}
                {selectedSeat.tier === 'lower' ? 'LOWER TIER' : 'UPPER TIER'}
              </div>
              <div className="ticket-block-title">Block {selectedSeat.blockNumber}</div>

              <div className="ticket-meta-grid">
                <div>
                  <div className="meta-label">ROW</div>
                  <div className="meta-value">{selectedSeat.row}</div>
                </div>
                <div>
                  <div className="meta-label">SEAT</div>
                  <div className="meta-value">{selectedSeat.seatNumber}</div>
                </div>
                <div>
                  <div className="meta-label">GATE</div>
                  <div className="meta-value">{selectedSeat.gate}</div>
                </div>
              </div>

              <div className="ticket-cta-col">
                <button type="button" className="btn-upgrade" onClick={onUpgradeSkybox}>
                  Upgrade · +₹{formatInr(upgradeDelta)}
                </button>
                <button type="button" className="btn-keep-seat" onClick={onKeepSeat}>
                  Keep my seat
                </button>
              </div>
            </div>

            {!preset.isMobile && (
              <div className="ticket-stub">
                <div className="stub-currency">INR</div>
                <div className="stub-barcode" aria-hidden="true" />
                <div className="stub-price">₹{formatInr(selectedSeat.price)}</div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* VIEW & SKYBOX Top Pill + Bottom Action Buttons */}
      {(mode === 'VIEW' || mode === 'SKYBOX') && (
        <>
          <div className="view-header-pill-wrap">
            <div className={`info-chip compact ${glassClass}`}>
              <div>
                <div className="chip-kicker">
                  {mode === 'SKYBOX'
                    ? `${skybox.label.toUpperCase()} · ${skybox.rowLabel.toUpperCase()} · SEAT ${skybox.seatNumber}`
                    : selectedSeat
                      ? `FROM BLOCK ${selectedSeat.blockNumber} · ROW ${selectedSeat.row} · SEAT ${selectedSeat.seatNumber}`
                      : ''}
                </div>
                <div className="chip-title">
                  {mode === 'SKYBOX' ? 'Hospitality Skybox' : 'Your view'}
                </div>
                <div className="chip-avail">
                  <span className="avail-dot" />
                  {mode === 'SKYBOX'
                    ? 'Private lounge · Leather armchairs'
                    : selectedSeat
                      ? `${STAND_LABELS[selectedSeat.stand]} · ${selectedSeat.tier === 'lower' ? 'Lower tier' : 'Upper tier'}`
                      : ''}
                </div>
              </div>
              <div className="chip-price-col">
                <span className="chip-currency">INR</span>
                <span className="chip-price">
                  ₹{formatInr(mode === 'SKYBOX' ? skybox.price : selectedSeat?.price ?? 0)}
                </span>
              </div>
            </div>
          </div>

          <div className="view-actions-bar">
            <button type="button" className="btn-confirm" onClick={onConfirmTicket}>
              Confirm ticket
            </button>
            <button type="button" className="btn-secondary" onClick={onChooseAnotherSeat}>
              Choose another seat
            </button>
          </div>
        </>
      )}

      {/* CONFIRM Mode Digital QR Ticket */}
      {mode === 'CONFIRM' && (
        <div className="confirm-backdrop">
          <div className="confirm-card">
            <div className="confirm-badge">Ticket Confirmed</div>
            <h2 className="confirm-title">Matchday Arena</h2>
            <p className="confirm-fixture">
              AMS United vs Maas City FC · Matchday 12 · Sat 23 May · 20:00
            </p>

            <div className="confirm-details">
              <div className="confirm-row">
                <span>Location</span>
                <strong>
                  {confirmedIsSkybox
                    ? `${skybox.label} · ${skybox.rowLabel}`
                    : selectedSeat
                      ? `${STAND_LABELS[selectedSeat.stand]} · Block ${selectedSeat.blockNumber}`
                      : ''}
                </strong>
              </div>
              <div className="confirm-row">
                <span>Seat</span>
                <strong>
                  {confirmedIsSkybox
                    ? `Seat ${skybox.seatNumber}`
                    : selectedSeat
                      ? `Row ${selectedSeat.row} · Seat ${selectedSeat.seatNumber}`
                      : ''}
                </strong>
              </div>
              <div className="confirm-row">
                <span>Gate</span>
                <strong>
                  {confirmedIsSkybox ? skybox.gate : selectedSeat?.gate}
                </strong>
              </div>
              <div className="confirm-row">
                <span>Total paid</span>
                <strong className="confirm-price">
                  ₹{formatInr(confirmedIsSkybox ? skybox.price : selectedSeat?.price ?? 0)}
                </strong>
              </div>
            </div>

            <div className="confirm-qr-wrap">
              <DeterministicQr
                seedText={
                  confirmedIsSkybox
                    ? skybox.id
                    : selectedSeat?.id ?? 'matchday-arena'
                }
              />
              <span className="confirm-qr-note">Scan at stadium turnstile</span>
            </div>

            <button type="button" className="btn-confirm full" onClick={onGoAerial}>
              Back to stadium
            </button>
          </div>
        </div>
      )}

      {/* Bottom Hint Pill */}
      {mode !== 'CONFIRM' && (
        <div className="hud-bottom-hint">
          <div className="hint-pill">{getBottomHint()}</div>
        </div>
      )}

      {!preset.isMobile && (
        <div className="hud-attribution">
          Procedural 3D Arena · React Three Fiber + Three.js
        </div>
      )}
    </div>
  );
}
