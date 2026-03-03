"use client";

import React, { useState, useCallback, useMemo, useEffect, useRef } from 'react';
import { useDropzone } from 'react-dropzone';
import { motion, AnimatePresence, Variants } from 'framer-motion';
import JSZip from 'jszip';
import {
  Upload, FileVideo, FileImage, CheckCircle2,
  Zap, ArrowRight, X, Music, Scissors, Archive, MousePointer2, Loader2
} from 'lucide-react';
import { FFmpeg } from '@ffmpeg/ffmpeg';
import { fetchFile, toBlobURL } from '@ffmpeg/util';

const CONVERSIONS = {
  video: [
    { id: 'mp3', label: 'Vers MP3', icon: <Music size={18} />, color: 'bg-purple-500' },
    { id: 'wav', label: 'Vers WAV', icon: <Music size={18} />, color: 'bg-cyan-500' },
  ],
  image: [
    { id: 'webp', label: 'Vers WebP', icon: <FileImage size={18} />, color: 'bg-emerald-500' },
    { id: 'favicon', label: 'Favicon seul', icon: <Scissors size={18} />, color: 'bg-orange-500' },
    { id: 'webpack', label: 'Pack Web (ZIP)', icon: <Archive size={18} />, color: 'bg-blue-600' },
  ]
};

const StarsBackground = () => {
  const [stars, setStars] = useState<{ id: number; x: number; y: number; size: number; duration: number; delay: number }[]>([]);

  useEffect(() => {
    setStars(
      Array.from({ length: 75 }).map((_, i) => ({
        id: i,
        x: Math.random() * 100,
        y: Math.random() * 100,
        size: Math.random() * 2 + 0.5,
        duration: Math.random() * 3 + 2,
        delay: Math.random() * 5,
      }))
    );
  }, []);

  return (
    <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden">
      <motion.div
        animate={{ scale: [1, 1.1, 1], opacity: [0.3, 0.5, 0.3] }}
        transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
        className="absolute top-[-20%] left-[-10%] w-[60%] h-[60%] bg-purple-900/30 blur-[120px] rounded-full"
      />
      <motion.div
        animate={{ scale: [1, 1.2, 1], opacity: [0.3, 0.5, 0.3] }}
        transition={{ duration: 12, repeat: Infinity, ease: "easeInOut", delay: 2 }}
        className="absolute bottom-[-20%] right-[-10%] w-[60%] h-[60%] bg-cyan-900/30 blur-[120px] rounded-full"
      />

      {stars.map((star) => (
        <motion.div
          key={star.id}
          className="absolute bg-white rounded-full shadow-[0_0_8px_rgba(255,255,255,0.8)]"
          style={{
            left: `${star.x}%`,
            top: `${star.y}%`,
            width: star.size,
            height: star.size,
          }}
          initial={{ opacity: Math.random() * 0.5 + 0.1 }}
          animate={{
            opacity: [0.1, 1, 0.1],
            scale: [1, 1.5, 1],
          }}
          transition={{
            duration: star.duration,
            repeat: Infinity,
            delay: star.delay,
            ease: "easeInOut",
          }}
        />
      ))}
    </div>
  );
};

// --- COMPOSANT DE TEXTE ANIMÉ STELLAIRE ---
const StellarHelpText = ({ text }: { text: string }) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 15, filter: "blur(10px)" }}
      animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      transition={{ duration: 1.2, delay: 0.3, ease: "easeOut" }}
      className="max-w-lg mx-auto"
    >
      <p className="text-transparent bg-clip-text bg-gradient-to-r from-purple-400 via-pink-400 to-cyan-400 text-sm md:text-base leading-relaxed font-semibold drop-shadow-[0_0_8px_rgba(232,121,249,0.4)]">
        {text}
      </p>
    </motion.div>
  );
};

export default function NovaShift() {
  const [file, setFile] = useState<File | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const ffmpegRef = useRef<FFmpeg | null>(null);
  const [isFFmpegLoaded, setIsFFmpegLoaded] = useState(false);

  useEffect(() => {
    const loadFFmpeg = async () => {
      const ffmpeg = new FFmpeg();
      ffmpegRef.current = ffmpeg;

      // Load ffmpeg-core.js and ffmpeg-core.wasm
      const baseURL = 'https://unpkg.com/@ffmpeg/core@0.12.6/dist/umd';

      ffmpeg.on('progress', ({ progress }) => {
        setProgress(Math.round(progress * 100));
      });

      try {
        await ffmpeg.load({
          coreURL: await toBlobURL(`${baseURL}/ffmpeg-core.js`, 'text/javascript'),
          wasmURL: await toBlobURL(`${baseURL}/ffmpeg-core.wasm`, 'application/wasm'),
        });
        setIsFFmpegLoaded(true);
      } catch (err) {
        console.error('Failed to load FFmpeg', err);
      }
    };

    loadFFmpeg();
  }, []);

  const onDrop = useCallback((acceptedFiles: File[]) => {
    if (acceptedFiles.length > 0) setFile(acceptedFiles[0]);
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    multiple: false,
    accept: { 'video/*': ['.mp4', '.mov'], 'image/*': ['.png', '.jpg', '.jpeg', '.webp'] }
  });

  const fileCategory = useMemo(() => {
    if (!file) return null;
    return file.type.startsWith('video/') ? 'video' : 'image';
  }, [file]);

  // --- MOTEUR VIDÉO (FFMPEG.WASM) ---
  const handleVideoConversion = async (targetFormat: string) => {
    if (!file || !isFFmpegLoaded || !ffmpegRef.current) return;

    setIsProcessing(true);
    setProgress(0);
    const ffmpeg = ffmpegRef.current;

    try {
      // Write file to FFmpeg's virtual file system
      await ffmpeg.writeFile(file.name, await fetchFile(file));

      const outputFileName = `nova-${file.name.split('.')[0]}.${targetFormat}`;

      // Execute FFmpeg command
      await ffmpeg.exec(['-i', file.name, outputFileName]);

      // Read the output file
      const data = await ffmpeg.readFile(outputFileName);

      // Create download link - `data` returns a Uint8Array, we need to carefully pass it to Blob avoiding SharedArrayBuffer strict type issues
      const blobData = new Uint8Array(data as any);
      const blob = new Blob([blobData.buffer], {
        type: targetFormat === 'mp3' ? 'audio/mp3' : 'audio/wav'
      });
      const url = URL.createObjectURL(blob);

      const link = document.createElement('a');
      link.download = outputFileName;
      link.href = url;
      link.click();

      // Cleanup
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Conversion failed', error);
      alert('Une erreur est survenue lors de la conversion.');
    } finally {
      setIsProcessing(false);
      setProgress(0);
    }
  };

  // --- MOTEUR IMAGE & ZIP (FONCTIONNEL CLIENT-SIDE) ---
  const handleImageAction = async (id: string) => {
    if (!file) return;
    setIsProcessing(true);

    const img = new Image();
    const reader = new FileReader();

    reader.onload = (e) => {
      img.onload = async () => {
        if (id === 'webpack') {
          const zip = new JSZip();
          const canvas = document.createElement('canvas');
          const ctx = canvas.getContext('2d');

          // Formats du pack web
          const sizes = [
            { n: 'favicon-32x32.png', s: 32 },
            { n: 'apple-icon-180x180.png', s: 180 },
            { n: 'android-icon-512x512.png', s: 512 }
          ];

          for (const item of sizes) {
            canvas.width = item.s;
            canvas.height = item.s;
            ctx?.clearRect(0, 0, canvas.width, canvas.height);
            ctx?.drawImage(img, 0, 0, item.s, item.s);
            const blob = await new Promise<Blob | null>(r => canvas.toBlob(r, 'image/png'));
            if (blob) zip.file(item.n, blob);
          }

          const content = await zip.generateAsync({ type: "blob" });
          const link = document.createElement('a');
          link.href = URL.createObjectURL(content);
          link.download = `nova-pack-${Date.now()}.zip`;
          link.click();
        } else {
          // Conversion simple
          const canvas = document.createElement('canvas');
          const ctx = canvas.getContext('2d');
          canvas.width = id === 'favicon' ? 32 : img.width;
          canvas.height = id === 'favicon' ? 32 : img.height;
          ctx?.drawImage(img, 0, 0, canvas.width, canvas.height);

          const link = document.createElement('a');
          link.download = `nova-${file.name.split('.')[0]}.${id === 'favicon' ? 'ico' : id}`;
          link.href = canvas.toDataURL(id === 'webp' ? 'image/webp' : 'image/png');
          link.click();
        }
        setIsProcessing(false);
      };
      img.src = e.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="min-h-screen bg-[#020617] text-slate-200 overflow-x-hidden">
      {/* Background Stellaire */}
      <StarsBackground />

      <nav className="relative z-10 flex justify-between items-center p-6 lg:px-12">
        <div className="flex items-center gap-2 cursor-pointer" onClick={() => setFile(null)}>
          <div className="p-2 bg-gradient-to-br from-cyan-400 to-purple-600 rounded-lg shadow-lg">
            <Zap size={20} className="text-white fill-white" />
          </div>
          <span className="text-xl font-black tracking-tighter uppercase italic text-white">NovaShift</span>
        </div>
      </nav>

      <main className="relative z-10 flex flex-col items-center justify-center px-4 py-12 md:py-24">
        {/* TITRE ET EXPLICATION ANIMÉE */}
        <div className="text-center mb-16 space-y-4">
          <motion.h1
            initial={{ opacity: 0, scale: 0.9, filter: "blur(10px)" }}
            animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
            transition={{ duration: 1.2, ease: "easeOut" }}
            className="text-5xl md:text-7xl font-black mb-4 tracking-tighter text-transparent bg-clip-text bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 drop-shadow-[0_0_20px_rgba(168,85,247,0.6)]"
          >
            NOVASHIFT
          </motion.h1>

          <StellarHelpText
            text="Bienvenue dans la forge stellaire. Pour commencer, glissez-déposez votre fichier (vidéo ou image) dans la zone centrale. Sélectionnez ensuite votre format de sortie désiré. La transmutation s'opère instantanément dans votre navigateur, sans quitter votre appareil."
          />
        </div>

        <div className="w-full max-w-xl">
          <div {...getRootProps()} className="outline-none">
            <motion.div
              whileHover={!file ? { scale: 1.005 } : {}}
              className={`relative rounded-[2.5rem] p-8 md:p-16 transition-all duration-700 backdrop-blur-3xl bg-white/5 border-2 border-dashed
                ${isDragActive ? 'border-cyan-400 bg-white/10' : 'border-white/10'}
                ${file ? 'border-solid border-white/20' : ''}`}
            >
              <input {...getInputProps()} />
              <AnimatePresence mode="wait">
                {!file ? (
                  <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="text-center py-10">
                    <div className="w-24 h-24 bg-white/5 rounded-full flex items-center justify-center mx-auto mb-6 border border-white/10">
                      <Upload className="text-cyan-400 animate-pulse" size={32} />
                    </div>
                    <p className="text-2xl font-bold text-white mb-2">Point d'amarrage</p>
                    <p className="text-slate-500 text-xs tracking-[0.3em] uppercase">Déposez votre fichier ici</p>
                  </motion.div>
                ) : (
                  <motion.div key="selected" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="w-full">
                    {/* Header Fichier */}
                    <div className="flex items-center justify-between bg-white/5 p-4 rounded-3xl border border-white/10 mb-8">
                      <div className="flex items-center gap-4 min-w-0">
                        <div className="p-3 bg-white/5 rounded-2xl">
                          {fileCategory === 'video' ? <FileVideo className="text-purple-400" /> : <FileImage className="text-cyan-400" />}
                        </div>
                        <div className="flex flex-col min-w-0">
                          <span className="text-sm font-medium text-white truncate max-w-[150px] sm:max-w-xs">{file.name}</span>
                          <span className="text-[10px] text-slate-500 uppercase">{(file.size / (1024 * 1024)).toFixed(2)} MB</span>
                        </div>
                      </div>
                      <button onClick={(e) => { e.stopPropagation(); setFile(null); }} className="p-2 hover:bg-white/10 rounded-full text-slate-500 hover:text-red-400 transition-colors">
                        <X size={20} />
                      </button>
                    </div>

                    {/* Actions de Conversion */}
                    <div className="space-y-4">
                      <div className="flex items-center gap-2">
                        <p className="text-[10px] uppercase tracking-[0.2em] text-cyan-500 font-bold ml-1">Mutations Disponibles</p>
                        <div className="h-[1px] flex-1 bg-gradient-to-r from-cyan-500/30 to-transparent" />
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {fileCategory && CONVERSIONS[fileCategory].map((opt) => (
                          <button
                            key={opt.id}
                            disabled={isProcessing}
                            onClick={(e) => { e.stopPropagation(); fileCategory === 'video' ? handleVideoConversion(opt.id) : handleImageAction(opt.id); }}
                            className="flex items-center justify-between p-5 rounded-2xl border border-white/5 bg-white/5 hover:bg-white/10 transition-all active:scale-[0.97] disabled:opacity-50"
                          >
                            <div className="flex items-center gap-3 text-white">
                              <div className={`p-2.5 rounded-xl ${opt.color} bg-opacity-20`}>
                                {isProcessing ? (
                                  <div className="flex items-center gap-2">
                                    <Loader2 className="animate-spin text-white" size={18} />
                                    <span className="text-white text-xs font-bold">{progress > 0 ? `${progress}%` : 'Traitement...'}</span>
                                  </div>
                                ) : (
                                  opt.icon
                                )}
                              </div>
                              <span className="font-extrabold text-sm tracking-wide">{opt.label}</span>
                            </div>
                            <ArrowRight size={18} className="text-slate-700 group-hover:text-white transition-colors" />
                          </button>
                        ))}
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          </div>
        </div>
      </main>
    </div>
  );
}