import { Heart, Lock, Play, Sparkles, Swords, X } from 'lucide-react';
import { CAMPAIGN_LEVELS } from '../game/levels';
import { hasAllHeartPieces, isLevelUnlocked, normalizeHeartPieces, REQUIRED_HEART_PIECES } from '../game/types';
import { HeartProgress } from './HeartProgress';

interface ChapterMapModalProps {
  collectedPieces: number[];
  onPlayLevel: (levelId: number) => void;
  onClose: () => void;
}

export function ChapterMapModal({
  collectedPieces,
  onPlayLevel,
  onClose,
}: ChapterMapModalProps) {
  const safePieces = normalizeHeartPieces(collectedPieces);
  const allCollected = hasAllHeartPieces(safePieces);
  const missingLevels = REQUIRED_HEART_PIECES.filter((id) => !safePieces.includes(id));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs">
      <div className="pixel-frame w-full max-w-4xl max-h-[90vh] overflow-y-auto p-6 md:p-8 text-[#f5efe6]">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#5b463a] pb-4">
          <div className="flex items-center gap-4">
            <HeartProgress collectedPieces={safePieces} size="md" />
            <div>
              <h2 className="font-pixel text-2xl md:text-3xl font-bold text-[#ffe8cc]">
                Mapa de la Aventura · 4 Niveles
              </h2>
              <p className="text-sm text-[#cbbba8]">
                Acompaña a Berry para reunir cada pieza del corazón y acercar la estrella mágica.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="pixel-btn bg-[#3d2f29] px-3 py-2 text-sm text-[#f5efe6] hover:bg-[#4e3c35] flex items-center gap-1.5 cursor-pointer"
          >
            <X className="h-4 w-4" />
            Cerrar
          </button>
        </div>

        <div
          className={`mt-4 border-2 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs font-pixel ${
            allCollected
              ? 'border-[#ff99ac] bg-[#2f1a24] text-[#ffd7e3]'
              : 'border-[#5b463a] bg-[#211916] text-[#cbbba8]'
          }`}
        >
          <span className="flex items-center gap-2">
            {allCollected ? (
              <Heart className="h-4 w-4 fill-current text-[#ff99ac]" />
            ) : (
              <Lock className="h-4 w-4 text-[#f5ce5b]" />
            )}
            {allCollected
              ? '¡Las 4 piezas del corazón están completas! El Secreto Final de Sugi está desbloqueado.'
              : `Secreto Final Bloqueado: te ${
                  missingLevels.length === 1 ? 'falta la pieza del Nivel' : 'faltan las piezas de los Niveles'
                } ${missingLevels.join(', ')}.`}
          </span>
          <span className="text-[#ffe073] tabular-nums">{safePieces.length}/4 piezas</span>
        </div>

        <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-4">
          {CAMPAIGN_LEVELS.map((lvl) => {
            const isDone = safePieces.includes(lvl.id);
            const unlocked = isLevelUnlocked(lvl.id, safePieces);
            return (
              <div
                key={lvl.id}
                className={`border-2 p-4 flex flex-col justify-between transition-colors ${
                  unlocked
                    ? 'border-[#8c6b5a] bg-[#2c211d] hover:border-[#d98c72]'
                    : 'border-[#4a3a33] bg-[#211916]/90 opacity-80'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-pixel text-xs tracking-wide text-[#e8b89b]">
                      Nivel {lvl.id} · {lvl.themeLabel}
                    </span>
                    <span
                      className={`font-pixel text-xs flex items-center gap-1 ${
                        isDone
                          ? 'text-[#9cf0a4]'
                          : unlocked
                          ? 'text-[#f5ce5b]'
                          : 'text-[#a38e80]'
                      }`}
                    >
                      {!unlocked && <Lock className="h-3 w-3" />}
                      {isDone
                        ? 'Pieza recuperada'
                        : unlocked
                        ? lvl.difficultyLabel
                        : `Requiere Nivel ${lvl.id - 1}`}
                    </span>
                  </div>

                  <h3 className="mt-1 font-pixel text-xl font-bold text-[#fff4e6]">
                    {lvl.title}
                  </h3>
                  <p className="text-xs font-medium text-[#f2a6b5]">
                    Recompensa: {lvl.heartPieceName}
                  </p>
                  <p className="mt-1 text-xs text-[#ffd166] flex items-center gap-1.5">
                    <Swords className="h-3.5 w-3.5" />
                    Jefe: {lvl.bossName}
                  </p>
                  <p className="mt-2 text-xs text-[#e6d8c8]">
                    <span className="text-[#9cf0a4] font-pixel">Misión:</span>{' '}
                    {lvl.missionCollectibles.map((c) => c.name).join(' · ')}
                  </p>
                  <p className="mt-2 text-sm leading-relaxed text-[#d4c4b2]">
                    {lvl.description}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-[#4a3a33] flex items-center justify-between">
                  <span className="font-pixel text-xs text-[#b8a593] flex items-center gap-1.5">
                    {unlocked ? (
                      <Sparkles className="h-3.5 w-3.5 text-[#e85d75]" />
                    ) : (
                      <Lock className="h-3.5 w-3.5 text-[#9e8c7e]" />
                    )}
                    Pieza {lvl.id} de 4
                  </span>

                  {unlocked ? (
                    <button
                      type="button"
                      onClick={() => onPlayLevel(lvl.id)}
                      className="pixel-btn bg-[#c93c4d] hover:bg-[#dc4c5e] px-4 py-1.5 text-sm text-white flex items-center gap-1.5 cursor-pointer"
                    >
                      <Play className="h-4 w-4 fill-current" />
                      {isDone ? `Rejugar Nivel ${lvl.id}` : `Jugar Nivel ${lvl.id}`}
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled
                      aria-disabled="true"
                      className="pixel-btn bg-[#2c221e] px-4 py-1.5 text-sm text-[#9e8c7e] flex items-center gap-1.5 cursor-not-allowed opacity-75"
                    >
                      <Lock className="h-3.5 w-3.5" />
                      Bloqueado
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
