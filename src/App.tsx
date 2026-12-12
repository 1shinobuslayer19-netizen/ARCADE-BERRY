import { useEffect, useRef, useState } from 'react';
import { ChapterMapModal } from './components/ChapterMapModal';
import { GameCanvas } from './components/GameCanvas';
import { RomanticFinale } from './components/RomanticFinale';
import { TitleScreen } from './components/TitleScreen';
import { sound } from './game/audio';
import {
  hasAllHeartPieces,
  isLevelUnlocked,
  normalizeHeartPieces,
  SaveProgress,
  ScreenState,
} from './game/types';

const LEGACY_STORAGE_KEYS = ['sendas_del_corazon_save_v1'];

function createInitialProgress(): SaveProgress {
  return {
    heartPieces: [],
    bestScore: 0,
    omamoriTotal: 0,
    completedIntro: false,
    acceptedProposal: false,
  };
}

function purgeLegacyStorage(): void {
  for (const key of LEGACY_STORAGE_KEYS) {
    try {
      window.localStorage.removeItem(key);
    } catch {
      // Ignore storage access errors
    }
    try {
      window.sessionStorage.removeItem(key);
    } catch {
      // Ignore storage access errors
    }
  }
}

export default function App() {
  const [screen, setScreen] = useState<ScreenState>('TITLE');
  const [activeLevelId, setActiveLevelId] = useState<number>(1);
  const [showChapters, setShowChapters] = useState(false);
  const [muted, setMuted] = useState(false);
  const [save, setSave] = useState<SaveProgress>(() => createInitialProgress());
  const heartPiecesRef = useRef<number[]>([]);

  useEffect(() => {
    purgeLegacyStorage();
  }, []);

  const handleToggleMute = () => {
    const nextMuted = sound.toggleMute();
    setMuted(nextMuted);
  };

  const handleStartLevel = (levelId: number) => {
    if (!isLevelUnlocked(levelId, heartPiecesRef.current)) {
      return;
    }
    setShowChapters(false);
    setActiveLevelId(levelId);
    setSave((prev) => ({ ...prev, completedIntro: true }));
    if (!muted) sound.startMusic(false);
    setScreen('PLAYING');
  };

  const handleLevelComplete = (levelId: number, score: number, omamori: number) => {
    const nextPieces = normalizeHeartPieces([...heartPiecesRef.current, levelId]);
    heartPiecesRef.current = nextPieces;
    setSave((prev) => ({
      ...prev,
      completedIntro: true,
      heartPieces: normalizeHeartPieces([...prev.heartPieces, levelId]),
      bestScore: Math.max(prev.bestScore, score),
      omamoriTotal: Math.max(prev.omamoriTotal, omamori),
    }));
  };

  const handleProposalAccepted = () => {
    setSave((prev) => ({ ...prev, acceptedProposal: true }));
  };

  const handleReturnTitle = () => {
    sound.stopMusic();
    setScreen('TITLE');
  };

  const allHeartPiecesCollected = hasAllHeartPieces(save.heartPieces);

  return (
    <main className="min-h-screen w-full bg-[#1b1614] text-[#f5efe6]">
      {screen === 'PLAYING' ? (
        <GameCanvas
          levelId={activeLevelId}
          collectedPieces={save.heartPieces}
          muted={muted}
          onToggleMute={handleToggleMute}
          onLevelComplete={handleLevelComplete}
          onProposalAccepted={handleProposalAccepted}
          onSelectLevel={handleStartLevel}
          onReturnTitle={handleReturnTitle}
          onOpenChapterMap={() => setShowChapters(true)}
        />
      ) : screen === 'LEVEL_COMPLETE' && allHeartPiecesCollected ? (
        <div className="fixed inset-0 z-40 bg-[#120d16]">
          <RomanticFinale
            score={save.bestScore}
            muted={muted}
            onProposalAccepted={handleProposalAccepted}
            onOpenChapterMap={() => setShowChapters(true)}
            onReturnTitle={handleReturnTitle}
          />
        </div>
      ) : (
        <TitleScreen
          mode={screen === 'INTRO' ? 'INTRO' : 'TITLE'}
          collectedPieces={save.heartPieces}
          muted={muted}
          onToggleMute={handleToggleMute}
          onStartIntro={() => {
            if (!muted) sound.startMusic(false);
            setScreen('INTRO');
          }}
          onOpenChapterMap={() => setShowChapters(true)}
          onStartLevel1={() => handleStartLevel(1)}
          onOpenFinale={
            allHeartPiecesCollected ? () => setScreen('LEVEL_COMPLETE') : undefined
          }
        />
      )}

      {showChapters && (
        <ChapterMapModal
          collectedPieces={save.heartPieces}
          onPlayLevel={(levelId) => handleStartLevel(levelId)}
          onClose={() => setShowChapters(false)}
        />
      )}
    </main>
  );
}
