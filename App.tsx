import React, { useState, useEffect } from 'react';
import { GameCanvas } from './components/GameCanvas';
import { generateLevel } from './services/geminiService';
import { DEFAULT_LEVELS } from './constants';
import { GameState, LevelData } from './types';

export default function App() {
  const [gameState, setGameState] = useState<GameState>(GameState.MENU);
  const [currentLevel, setCurrentLevel] = useState<LevelData>(DEFAULT_LEVELS[0]);
  const [levelIndex, setLevelIndex] = useState(0);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isPaused, setIsPaused] = useState(false);

  const startGame = () => {
    setGameState(GameState.PLAYING);
    setIsPaused(false);
  };

  const handleDeath = () => {
    setGameState(GameState.GAME_OVER);
  };

  const handleWin = () => {
    setGameState(GameState.VICTORY);
  };

  const retryLevel = () => {
    setGameState(GameState.PLAYING);
    setIsPaused(false);
  };

  const goToMenu = () => {
    setGameState(GameState.MENU);
    setIsPaused(false);
  };

  const nextLevel = () => {
    const nextIdx = levelIndex + 1;
    if (nextIdx < DEFAULT_LEVELS.length) {
      setLevelIndex(nextIdx);
      setCurrentLevel(DEFAULT_LEVELS[nextIdx]);
      setGameState(GameState.PLAYING);
    } else {
      // Generated levels if we ran out of defaults
      handleGenerateLevel();
    }
    setIsPaused(false);
  };

  const handleGenerateLevel = async () => {
    setIsGenerating(true);
    setGameState(GameState.GENERATING);
    setIsPaused(false);
    
    const newLevel = await generateLevel();
    setIsGenerating(false);
    
    if (newLevel) {
      setCurrentLevel(newLevel);
      setGameState(GameState.PLAYING);
    } else {
      // Fallback if generation fails
      setGameState(GameState.MENU);
      alert("Errore nella generazione del livello. Riprova.");
    }
  };

  const togglePause = () => {
    setIsPaused(!isPaused);
  };

  const shareGame = (platform: 'x' | 'facebook' | 'whatsapp' | 'instagram') => {
    const text = "Prova Thronic! Un platform hardcore al neon generato dall'AI.";
    const url = window.location.href;
    let shareUrl = "";

    switch (platform) {
      case 'x':
        shareUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`;
        break;
      case 'facebook':
        shareUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`;
        break;
      case 'whatsapp':
        shareUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(text + " " + url)}`;
        break;
      case 'instagram':
        // Instagram doesn't support direct web sharing parameters
        navigator.clipboard.writeText(text + " " + url).then(() => {
            alert("Link copiato! Puoi incollarlo su Instagram.");
        }).catch(() => {});
        shareUrl = "https://www.instagram.com";
        break;
    }
    window.open(shareUrl, '_blank');
  };

  // Touch control helpers
  const triggerKey = (key: string, type: 'keydown' | 'keyup') => {
    window.dispatchEvent(new KeyboardEvent(type, { key }));
  };

  const handleControl = (key: string, active: boolean, e: React.PointerEvent | React.TouchEvent) => {
    e.preventDefault();
    triggerKey(key, active ? 'keydown' : 'keyup');
  };

  return (
    <div className="relative w-full h-full overflow-hidden select-none touch-none">
      <GameCanvas 
        level={currentLevel} 
        gameState={gameState}
        isPaused={isPaused}
        onDeath={handleDeath}
        onWin={handleWin}
      />

      {/* Touch Controls Overlay - Only visible when playing */}
      {gameState === GameState.PLAYING && !isPaused && (
        <>
          {/* Left Controls */}
          <div className="absolute bottom-8 left-8 flex gap-4 pointer-events-auto z-50">
            <button 
              className="w-20 h-20 bg-slate-800/50 rounded-full border-2 border-sky-500/50 flex items-center justify-center active:bg-sky-500/30 active:scale-95 transition-all backdrop-blur-sm neon-border"
              onPointerDown={(e) => handleControl('ArrowLeft', true, e)}
              onPointerUp={(e) => handleControl('ArrowLeft', false, e)}
              onPointerLeave={(e) => handleControl('ArrowLeft', false, e)}
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </button>
            <button 
              className="w-20 h-20 bg-slate-800/50 rounded-full border-2 border-sky-500/50 flex items-center justify-center active:bg-sky-500/30 active:scale-95 transition-all backdrop-blur-sm neon-border"
              onPointerDown={(e) => handleControl('ArrowRight', true, e)}
              onPointerUp={(e) => handleControl('ArrowRight', false, e)}
              onPointerLeave={(e) => handleControl('ArrowRight', false, e)}
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </button>
          </div>

          {/* Right Controls - JUMP */}
          <div className="absolute bottom-8 right-8 pointer-events-auto z-50">
             <button 
              className="w-24 h-24 bg-slate-800/50 rounded-full border-2 border-lime-500/50 flex flex-col items-center justify-center active:bg-lime-500/30 active:scale-95 transition-all backdrop-blur-sm neon-border"
              onPointerDown={(e) => handleControl(' ', true, e)}
              onPointerUp={(e) => handleControl(' ', false, e)}
              onPointerLeave={(e) => handleControl(' ', false, e)}
            >
               <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-white mb-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 10l7-7m0 0l7 7m-7-7v18" />
              </svg>
              <span className="text-xs font-bold text-lime-400">JUMP</span>
            </button>
          </div>
        </>
      )}

      {/* UI Overlay Layer */}
      <div className="absolute inset-0 pointer-events-none flex flex-col items-center justify-center">
        
        {/* HUD Header */}
        <div className="absolute top-0 left-0 w-full h-20 flex justify-start items-center p-4 z-40 gap-4">
           {/* Exit/Menu Button (Visible during gameplay, moved to Left) */}
           {gameState === GameState.PLAYING && (
             <>
               <button 
                 onClick={goToMenu}
                 className="pointer-events-auto px-4 py-2 bg-slate-900/80 border border-red-500/50 text-red-400 font-bold text-sm rounded hover:bg-red-900/50 hover:text-red-200 transition-all neon-border"
               >
                 MENU
               </button>
               <button 
                 onClick={togglePause}
                 className="pointer-events-auto w-10 h-10 flex items-center justify-center bg-slate-900/80 border border-red-500/50 text-red-400 rounded hover:bg-red-900/50 hover:text-red-200 transition-all neon-border"
               >
                 {isPaused ? (
                   <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                     <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clipRule="evenodd" />
                   </svg>
                 ) : (
                   <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                     <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zM7 8a1 1 0 012 0v4a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v4a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" />
                   </svg>
                 )}
               </button>
             </>
           )}

           {gameState !== GameState.MENU && (
             <div className="text-sky-400 font-bold text-xl neon-text">
               {currentLevel.name}
             </div>
           )}
        </div>

        {/* Main Menu - Full Screen Overlay */}
        {gameState === GameState.MENU && (
          <div className="pointer-events-auto absolute inset-0 z-50 flex flex-col items-center justify-center bg-slate-950/70 backdrop-blur-sm">
            
            {/* Title */}
            <div className="mb-12 text-center transform hover:scale-105 transition-transform duration-700">
              <h1 className="text-7xl md:text-9xl font-black text-transparent bg-clip-text bg-gradient-to-b from-white via-sky-300 to-sky-600 neon-text filter drop-shadow-[0_0_15px_rgba(14,165,233,0.5)]">
                THRONIC
              </h1>
              <p className="text-sky-400 font-rajdhani tracking-[0.5em] text-lg mt-2 uppercase opacity-80">
                Cyberpunk Precision Platformer
              </p>
            </div>

            {/* Menu Buttons */}
            <div className="space-y-6 flex flex-col w-full max-w-md px-6">
              <button 
                onClick={startGame}
                className="group relative w-full py-4 bg-slate-900/50 border border-sky-500 text-sky-400 font-bold text-xl rounded overflow-hidden transition-all hover:bg-sky-500 hover:text-slate-900 hover:shadow-[0_0_20px_rgba(14,165,233,0.6)] neon-border"
              >
                <span className="relative z-10">GIOCA LIVELLO</span>
                <div className="absolute inset-0 h-full w-full bg-sky-400/20 transform scale-x-0 group-hover:scale-x-100 transition-transform origin-left duration-300"></div>
              </button>

              <button 
                onClick={handleGenerateLevel}
                className="group relative w-full py-4 bg-slate-900/50 border border-purple-500 text-purple-400 font-bold text-xl rounded overflow-hidden transition-all hover:bg-purple-500 hover:text-slate-900 hover:shadow-[0_0_20px_rgba(168,85,247,0.6)] neon-border"
              >
                <span className="relative z-10">GENERA LIVELLO AI</span>
                <div className="absolute inset-0 h-full w-full bg-purple-400/20 transform scale-x-0 group-hover:scale-x-100 transition-transform origin-left duration-300"></div>
              </button>
            </div>

            {/* Controls Hint */}
            <p className="mt-8 text-slate-400 text-sm font-orbitron opacity-60">
              WASD / FRECCE PER MUOVERSI • SPAZIO PER SALTARE
            </p>

            {/* Social Sharing */}
            <div className="mt-12 flex gap-6">
              <button onClick={() => shareGame('x')} className="group p-3 rounded-full bg-slate-900 border border-slate-700 hover:border-white hover:bg-slate-800 transition-all hover:shadow-[0_0_15px_rgba(255,255,255,0.3)]" title="Condividi su X">
                <svg className="w-6 h-6 text-slate-400 group-hover:text-white transition-colors" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"></path>
                </svg>
              </button>
              <button onClick={() => shareGame('facebook')} className="group p-3 rounded-full bg-slate-900 border border-slate-700 hover:border-blue-500 hover:bg-slate-800 transition-all hover:shadow-[0_0_15px_rgba(59,130,246,0.3)]" title="Condividi su Facebook">
                <svg className="w-6 h-6 text-slate-400 group-hover:text-blue-500 transition-colors" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path fillRule="evenodd" d="M22 12c0-5.523-4.477-10-10-10S2 6.477 2 12c0 4.991 3.657 9.128 8.438 9.878v-6.987h-2.54V12h2.54V9.797c0-2.506 1.492-3.89 3.777-3.89 1.094 0 2.238.195 2.238.195v2.46h-1.26c-1.243 0-1.63.771-1.63 1.562V12h2.773l-.443 2.89h-2.33v6.988C18.343 21.128 22 16.991 22 12z" clipRule="evenodd"></path>
                </svg>
              </button>
              <button onClick={() => shareGame('whatsapp')} className="group p-3 rounded-full bg-slate-900 border border-slate-700 hover:border-green-500 hover:bg-slate-800 transition-all hover:shadow-[0_0_15px_rgba(34,197,94,0.3)]" title="Condividi su WhatsApp">
                <svg className="w-6 h-6 text-slate-400 group-hover:text-green-500 transition-colors" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path fillRule="evenodd" d="M12 2C6.48 2 2 6.48 2 12C2 17.52 6.48 22 12 22C17.52 22 22 17.52 22 12C22 6.48 17.52 2 12 2ZM16.9 15.5C16.7 16 15.8 16.4 15.4 16.5C15 16.6 14.5 16.6 14.3 16.6C14 16.6 12.2 16 10.1 13.9C7.9 11.8 7.4 10.1 7.4 9.7C7.4 9.5 7.4 9 7.5 8.6C7.6 8.2 8 7.8 8.2 7.6C8.4 7.4 8.6 7.4 8.8 7.4C9 7.4 9.2 7.4 9.3 7.4C9.5 7.4 9.7 7.5 9.8 7.8C9.9 8.1 10.3 9.1 10.3 9.2C10.4 9.3 10.4 9.4 10.3 9.6C10.2 9.7 10.1 9.8 10 9.9C9.9 10 9.8 10.2 9.9 10.4C10 10.6 10.4 11.3 11 11.8C11.8 12.5 12.4 12.7 12.6 12.8C12.9 12.9 13.1 12.9 13.2 12.7C13.4 12.5 13.7 12.1 13.9 11.8C14.1 11.6 14.3 11.6 14.5 11.7C14.7 11.8 16 12.4 16.3 12.5C16.6 12.6 16.8 12.7 16.9 12.8C17 13 17 13.6 16.9 15.5Z" clipRule="evenodd"></path>
                </svg>
              </button>
              <button onClick={() => shareGame('instagram')} className="group p-3 rounded-full bg-slate-900 border border-slate-700 hover:border-pink-500 hover:bg-slate-800 transition-all hover:shadow-[0_0_15px_rgba(236,72,153,0.3)]" title="Condividi su Instagram">
                <svg className="w-6 h-6 text-slate-400 group-hover:text-pink-500 transition-colors" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path fillRule="evenodd" d="M12.315 2c2.43 0 2.784.013 3.808.06 1.064.049 1.791.218 2.427.465a4.902 4.902 0 011.772 1.153 4.902 4.902 0 011.153 1.772c.247.636.416 1.363.465 2.427.048 1.067.06 1.407.06 4.123v.08c0 2.643-.012 2.987-.06 4.043-.049 1.064-.218 1.791-.465 2.427a4.902 4.902 0 01-1.153 1.772 4.902 4.902 0 01-1.772 1.153c-.636.247-1.363.416-2.427.465-1.067.048-1.407.06-4.123.06h-.08c-2.643 0-2.987-.012-4.043-.06-1.064-.049-1.791-.218-2.427-.465a4.902 4.902 0 01-1.772-1.153 4.902 4.902 0 01-1.153-1.772c-.247-.636-.416-1.363-.465-2.427-.047-1.024-.06-1.379-.06-3.808v-.63c0-2.43.013-2.784.06-3.808.049-1.064.218-1.791.465-2.427a4.902 4.902 0 011.153-1.772A4.902 4.902 0 015.451 2.53c.636-.247 1.363-.416 2.427-.465C8.901 2.013 9.256 2 11.685 2h.63zm-.081 1.802h-.468c-2.456 0-2.784.011-3.807.058-.975.045-1.504.207-1.857.344-.467.182-.8.398-1.15.748-.35.35-.566.683-.748 1.15-.137.353-.3.882-.344 1.857-.047 1.023-.058 1.351-.058 3.807v.468c0 2.456.011 2.784.058 3.807.045.975.207 1.504.344 1.857.182.466.399.8.748 1.15.35.35.683.566 1.15.748.353.137.882.3 1.857.344 1.054.048 1.37.058 4.041.058h.08c2.597 0 2.917-.01 3.96-.058.976-.045 1.505-.207 1.858-.344.466-.182.8-.398 1.15-.748.35-.35.566-.683.748-1.15.137-.353.3-.882.344-1.857.048-1.055.058-1.37.058-4.041v-.08c0-2.597-.01-2.917-.058-3.96-.045-.976-.207-1.505-.344-1.858a3.097 3.097 0 00-.748-1.15 3.098 3.098 0 00-1.15-.748c-.353-.137-.882-.3-1.857-.344-1.023-.047-1.351-.058-3.807-.058zM12 6.865a5.135 5.135 0 110 10.27 5.135 5.135 0 010-10.27zm0 1.802a3.333 3.333 0 100 6.666 3.333 3.333 0 000-6.666zm5.338-3.205a1.2 1.2 0 110 2.4 1.2 1.2 0 010-2.4z" clipRule="evenodd"></path>
                </svg>
              </button>
            </div>

            {/* Developer Credits */}
            <div className="absolute bottom-6 text-slate-500 font-rajdhani text-xs uppercase tracking-[0.3em] select-text">
              Developed by <span className="text-sky-500 font-bold">iDàn</span>
            </div>

          </div>
        )}

        {/* Game Over */}
        {gameState === GameState.GAME_OVER && (
          <div className="pointer-events-auto text-center animate-bounce-in z-50">
            <h2 className="text-6xl font-black text-red-500 mb-4 neon-text" style={{textShadow: '0 0 30px red'}}>
              CRITICAL FAILURE
            </h2>
            <div className="flex gap-4 justify-center">
               <button 
                onClick={retryLevel}
                className="px-8 py-3 bg-white text-red-600 font-bold rounded text-xl hover:bg-gray-200 transition-colors neon-border"
              >
                RIAVVIA
              </button>
              <button 
                onClick={goToMenu}
                className="px-8 py-3 bg-slate-800 text-white font-bold rounded text-xl hover:bg-slate-700 transition-colors neon-border border border-slate-500"
              >
                MENU
              </button>
            </div>
          </div>
        )}

        {/* Victory */}
        {gameState === GameState.VICTORY && (
          <div className="pointer-events-auto text-center z-50">
            <h2 className="text-6xl font-black text-lime-400 mb-4 neon-text">
              PROTOCOL COMPLETE
            </h2>
            <div className="flex gap-4 justify-center">
              <button 
                onClick={nextLevel}
                className="px-8 py-3 bg-lime-500 text-slate-900 font-bold rounded text-xl hover:bg-lime-400 transition-colors neon-border"
              >
                PROSSIMO LIVELLO
              </button>
               <button 
                onClick={goToMenu}
                className="px-8 py-3 bg-slate-800 text-white font-bold rounded text-xl hover:bg-slate-700 transition-colors neon-border border border-slate-500"
              >
                MENU
              </button>
            </div>
          </div>
        )}

        {/* Generating */}
        {gameState === GameState.GENERATING && (
          <div className="pointer-events-auto bg-slate-900/80 p-6 rounded border border-purple-500 z-50">
            <div className="animate-pulse text-purple-400 text-2xl font-bold neon-text">
              GENERAZIONE GEOMETRIA...
            </div>
          </div>
        )}
      </div>
    </div>
  );
}