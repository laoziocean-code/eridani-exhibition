import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import type { Track } from '../types/exhibition';

export type SoundscapeMode = 'off' | 'campfire' | 'starship' | 'aurora';

interface AudioContextValue {
  tracks: Track[];
  currentTrack: Track | null;
  isPlaying: boolean;
  isBuffering: boolean;
  audioError: string | null;
  currentTime: number;
  duration: number;
  volume: number;
  levels: number[];
  drawerOpen: boolean;
  setDrawerOpen: (open: boolean) => void;
  soundscape: SoundscapeMode;
  setSoundscape: (mode: SoundscapeMode) => void;
  soundscapeVolume: number;
  setSoundscapeVolume: (v: number) => void;
  playedTrackIds: string[];
  playTrack: (track: Track, seekTo?: number) => void;
  playTrackById: (id: string, seekTo?: number) => void;
  togglePlay: () => void;
  pauseForExternalMedia: () => void;
  nextTrack: () => void;
  prevTrack: () => void;
  seek: (time: number) => void;
  setVolume: (v: number) => void;
}

const AudioCtx = createContext<AudioContextValue | null>(null);

function normalizePathname(src: string): string {
  try {
    return new URL(src, window.location.origin).pathname;
  } catch {
    return src;
  }
}

export const AudioProvider: React.FC<{ tracks: Track[]; children: React.ReactNode }> = ({
  tracks,
  children,
}) => {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number>(0);

  // 环境白噪音混音器 AudioContext（与主曲目完全解耦）
  const scCtxRef = useRef<AudioContext | null>(null);
  const scGainRef = useRef<GainNode | null>(null);

  const [currentTrack, setCurrentTrack] = useState<Track | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolumeState] = useState(0.82);
  const [levels, setLevels] = useState<number[]>([0.2, 0.35, 0.5, 0.3, 0.25]);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [soundscape, setSoundscape] = useState<SoundscapeMode>('off');
  const [soundscapeVolume, setSoundscapeVolumeState] = useState(0.32);
  const [playedTrackIds, setPlayedTrackIds] = useState<string[]>([]);

  const currentTrackRef = useRef<Track | null>(null);
  useEffect(() => {
    currentTrackRef.current = currentTrack;
  }, [currentTrack]);

  // 初始化默认待命曲目（不自动出声）
  useEffect(() => {
    if (!currentTrack && tracks.length > 0) {
      setCurrentTrack(tracks[0]);
    }
  }, [tracks, currentTrack]);

  const ensureAnalyser = useCallback(() => {
    const el = audioRef.current;
    if (!el || analyserRef.current) return;
    try {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AC();
      const src = ctx.createMediaElementSource(el);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 64;
      analyser.smoothingTimeConstant = 0.82;
      src.connect(analyser);
      analyser.connect(ctx.destination);
      audioCtxRef.current = ctx;
      analyserRef.current = analyser;
    } catch {
      // 回退为柔和模拟波形
    }
  }, []);

  useEffect(() => {
    const el = new Audio();
    el.preload = 'metadata';
    el.crossOrigin = 'anonymous';
    el.volume = 0.82;
    audioRef.current = el;

    const onTime = () => setCurrentTime(el.currentTime || 0);
    const onDur = () => setDuration(el.duration || 0);
    const onPlay = () => {
      setIsPlaying(true);
      setAudioError(null);
    };
    const onPause = () => {
      setIsPlaying(false);
      setIsBuffering(false);
    };
    const onWaiting = () => setIsBuffering(true);
    const onPlaying = () => {
      setIsBuffering(false);
      setIsPlaying(true);
      setAudioError(null);
    };
    const onCanPlay = () => setIsBuffering(false);
    const onError = () => {
      setIsBuffering(false);
      const tr = currentTrackRef.current;
      // 若无损 FLAC 加载异常，尝试自动降级到 MP3
      if (tr?.mp3_url && normalizePathname(el.src) !== normalizePathname(tr.mp3_url)) {
        el.src = tr.mp3_url;
        el.load();
        el.play().catch(() => {});
        return;
      }
      setIsPlaying(false);
      setAudioError('音频流暂不可用，请检查本地馆藏文件');
    };

    el.addEventListener('timeupdate', onTime);
    el.addEventListener('loadedmetadata', onDur);
    el.addEventListener('durationchange', onDur);
    el.addEventListener('play', onPlay);
    el.addEventListener('pause', onPause);
    el.addEventListener('waiting', onWaiting);
    el.addEventListener('playing', onPlaying);
    el.addEventListener('canplay', onCanPlay);
    el.addEventListener('error', onError);

    return () => {
      el.pause();
      el.removeEventListener('timeupdate', onTime);
      el.removeEventListener('loadedmetadata', onDur);
      el.removeEventListener('durationchange', onDur);
      el.removeEventListener('play', onPlay);
      el.removeEventListener('pause', onPause);
      el.removeEventListener('waiting', onWaiting);
      el.removeEventListener('playing', onPlaying);
      el.removeEventListener('canplay', onCanPlay);
      el.removeEventListener('error', onError);
      cancelAnimationFrame(rafRef.current);
    };
  }, []);

  // 实时频谱动画
  useEffect(() => {
    if (!isPlaying) {
      setLevels([0.16, 0.22, 0.18, 0.24, 0.16]);
      return;
    }
    const bins = new Uint8Array(32);
    let lastTick = 0;

    const loop = (now: number) => {
      if (now - lastTick > 66) {
        lastTick = now;
        if (analyserRef.current) {
          analyserRef.current.getByteFrequencyData(bins);
          const pick = [2, 5, 9, 14, 20].map((i) => Math.max(0.14, (bins[i] || 0) / 255));
          setLevels(pick);
        } else {
          const t = now * 0.004;
          setLevels([
            0.25 + 0.45 * Math.abs(Math.sin(t)),
            0.3 + 0.55 * Math.abs(Math.sin(t * 1.3 + 0.9)),
            0.35 + 0.55 * Math.abs(Math.sin(t * 0.9 + 1.8)),
            0.28 + 0.48 * Math.abs(Math.sin(t * 1.5 + 2.6)),
            0.22 + 0.4 * Math.abs(Math.sin(t * 1.1 + 3.4)),
          ]);
        }
      }
      rafRef.current = requestAnimationFrame(loop);
    };
    rafRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafRef.current);
  }, [isPlaying]);

  // 深空环境声景程序化合成引擎（篝火 / 飞船舱鸣 / 极光微风）
  useEffect(() => {
    if (scCtxRef.current) {
      scCtxRef.current.close().catch(() => {});
      scCtxRef.current = null;
      scGainRef.current = null;
    }
    if (soundscape === 'off') return;

    try {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AC();
      const master = ctx.createGain();
      master.gain.value = soundscapeVolume * 0.42;
      master.connect(ctx.destination);
      scCtxRef.current = ctx;
      scGainRef.current = master;

      const sr = ctx.sampleRate;
      const sec = 4;
      const buf = ctx.createBuffer(2, sr * sec, sr);

      if (soundscape === 'campfire') {
        // 温暖炉边篝火：低频火苗隆隆声 + 随机木柴轻爆噼啪声
        for (let ch = 0; ch < 2; ch++) {
          const data = buf.getChannelData(ch);
          let brown = 0;
          for (let i = 0; i < data.length; i++) {
            const white = Math.random() * 2 - 1;
            brown = (brown + 0.02 * white) / 1.02;
            const crackle = Math.random() < 0.00045 ? (Math.random() * 2 - 1) * 0.45 : 0;
            data[i] = brown * 1.65 + crackle;
          }
        }
        const src = ctx.createBufferSource();
        src.buffer = buf;
        src.loop = true;
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 1450;
        src.connect(lp);
        lp.connect(master);
        src.start();
      } else if (soundscape === 'starship') {
        // 圣母号深空飞船舱室低频生命维持气流 + 极轻微共振
        for (let ch = 0; ch < 2; ch++) {
          const data = buf.getChannelData(ch);
          let b0 = 0, b1 = 0, b2 = 0;
          for (let i = 0; i < data.length; i++) {
            const w = Math.random() * 2 - 1;
            b0 = 0.997 * b0 + w * 0.029;
            b1 = 0.985 * b1 + w * 0.032;
            b2 = 0.95 * b2 + w * 0.048;
            data[i] = (b0 + b1 + b2) * 0.35;
          }
        }
        const src = ctx.createBufferSource();
        src.buffer = buf;
        src.loop = true;
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 260;
        src.connect(lp);
        lp.connect(master);
        src.start();

        const hum = ctx.createOscillator();
        hum.type = 'sine';
        hum.frequency.value = 55;
        const humGain = ctx.createGain();
        humGain.gain.value = 0.14;
        hum.connect(humGain);
        humGain.connect(master);
        hum.start();
      } else if (soundscape === 'aurora') {
        // 波江座极光谐波：A 大调（220Hz / 277.18Hz / 329.63Hz）极轻空灵微风
        const freqs = [110, 220, 277.18, 329.63];
        freqs.forEach((f, idx) => {
          const osc = ctx.createOscillator();
          osc.type = 'sine';
          osc.frequency.value = f;
          const g = ctx.createGain();
          g.gain.value = idx === 0 ? 0.12 : 0.055;
          const lfo = ctx.createOscillator();
          lfo.frequency.value = 0.08 + idx * 0.035;
          const lfoG = ctx.createGain();
          lfoG.gain.value = 0.025;
          lfo.connect(lfoG);
          lfoG.connect(g.gain);
          osc.connect(g);
          g.connect(master);
          osc.start();
          lfo.start();
        });
      }
    } catch {
      // 忽略静音限制
    }

    return () => {
      scCtxRef.current?.close().catch(() => {});
      scCtxRef.current = null;
      scGainRef.current = null;
    };
  }, [soundscape]);

  useEffect(() => {
    if (scGainRef.current) {
      scGainRef.current.gain.value = soundscapeVolume * 0.42;
    }
  }, [soundscapeVolume]);

  const playTrack = useCallback(
    (track: Track, seekTo?: number) => {
      const el = audioRef.current;
      if (!el) return;
      ensureAnalyser();
      if (audioCtxRef.current?.state === 'suspended') {
        audioCtxRef.current.resume().catch(() => {});
      }

      const targetSrc = track.audio_url || track.mp3_url || track.flac_url || '';
      setCurrentTrack(track);
      setAudioError(null);
      setPlayedTrackIds((prev) => (prev.includes(track.id) ? prev : [...prev, track.id]));

      // 开源演示模式无外置音频文件时，自动触发对应展厅的 Web Audio 实时合成环境声景
      if (!targetSrc) {
        if (!el.paused) el.pause();
        setIsBuffering(false);
        setIsPlaying(false);
        const fallbackMode: SoundscapeMode =
          track.wing_id === 'outer-wilds'
            ? 'campfire'
            : track.wing_id === 'project-hail-mary'
              ? 'starship'
              : 'aurora';
        setSoundscape((prev) => (prev === fallbackMode ? 'off' : fallbackMode));
        return;
      }

      const same =
        currentTrackRef.current?.id === track.id &&
        el.src !== '' &&
        normalizePathname(el.src) === normalizePathname(targetSrc);

      if (!same) {
        setIsBuffering(true);
        el.src = targetSrc;
        el.load();
      }
      if (typeof seekTo === 'number') {
        const applySeek = () => {
          el.currentTime = seekTo;
          setCurrentTime(seekTo);
        };
        if (el.readyState >= 1) applySeek();
        else el.addEventListener('loadedmetadata', applySeek, { once: true });
      }
      el.play().catch(() => {
        setIsBuffering(false);
      });
    },
    [ensureAnalyser]
  );

  const playTrackById = useCallback(
    (id: string, seekTo?: number) => {
      const found = tracks.find((t) => t.id === id);
      if (found) playTrack(found, seekTo);
    },
    [tracks, playTrack]
  );

  const togglePlay = useCallback(() => {
    const el = audioRef.current;
    if (!el) return;
    if (!currentTrackRef.current && tracks.length > 0) {
      playTrack(tracks[0]);
      return;
    }
    if (!el.src && currentTrackRef.current) {
      playTrack(currentTrackRef.current);
      return;
    }
    ensureAnalyser();
    if (audioCtxRef.current?.state === 'suspended') {
      audioCtxRef.current.resume().catch(() => {});
    }
    if (el.paused) {
      setIsBuffering(true);
      el.play().catch(() => setIsBuffering(false));
    } else {
      el.pause();
    }
  }, [tracks, playTrack, ensureAnalyser]);

  const pauseForExternalMedia = useCallback(() => {
    const el = audioRef.current;
    if (el && !el.paused) {
      el.pause();
    }
  }, []);

  const nextTrack = useCallback(() => {
    if (!tracks.length) return;
    const cur = currentTrackRef.current;
    const idx = cur ? tracks.findIndex((t) => t.id === cur.id) : -1;
    const next = tracks[(idx + 1) % tracks.length];
    if (next) playTrack(next);
  }, [tracks, playTrack]);

  const prevTrack = useCallback(() => {
    if (!tracks.length) return;
    const cur = currentTrackRef.current;
    const idx = cur ? tracks.findIndex((t) => t.id === cur.id) : 0;
    const prev = tracks[(idx - 1 + tracks.length) % tracks.length];
    if (prev) playTrack(prev);
  }, [tracks, playTrack]);

  // 自动连播下一曲
  useEffect(() => {
    const el = audioRef.current;
    if (!el) return;
    const onEnded = () => nextTrack();
    el.addEventListener('ended', onEnded);
    return () => el.removeEventListener('ended', onEnded);
  }, [nextTrack]);

  const seek = useCallback((time: number) => {
    const el = audioRef.current;
    if (!el || !Number.isFinite(time)) return;
    el.currentTime = Math.max(0, Math.min(time, el.duration || time));
    setCurrentTime(el.currentTime);
  }, []);

  const setVolume = useCallback((v: number) => {
    const clamped = Math.max(0, Math.min(1, v));
    setVolumeState(clamped);
    if (audioRef.current) audioRef.current.volume = clamped;
  }, []);

  const setSoundscapeVolume = useCallback((v: number) => {
    setSoundscapeVolumeState(Math.max(0, Math.min(1, v)));
  }, []);

  return (
    <AudioCtx.Provider
      value={{
        tracks,
        currentTrack,
        isPlaying,
        isBuffering,
        audioError,
        currentTime,
        duration,
        volume,
        levels,
        drawerOpen,
        setDrawerOpen,
        soundscape,
        setSoundscape,
        soundscapeVolume,
        setSoundscapeVolume,
        playedTrackIds,
        playTrack,
        playTrackById,
        togglePlay,
        pauseForExternalMedia,
        nextTrack,
        prevTrack,
        seek,
        setVolume,
      }}
    >
      {children}
    </AudioCtx.Provider>
  );
};

export function useAudio(): AudioContextValue {
  const ctx = useContext(AudioCtx);
  if (!ctx) throw new Error('useAudio must be used within AudioProvider');
  return ctx;
}
