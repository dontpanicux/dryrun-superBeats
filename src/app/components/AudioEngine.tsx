import { useEffect, useRef, useCallback } from 'react';

interface AudioEngineProps {
  isPlaying: boolean;
  tempo: number;
  pattern: boolean[][];
  tracks: string[];
  onStepChange?: (step: number) => void;
}

// Pre-allocated noise buffer sizes (in seconds)
const SNARE_DURATION = 0.5;
const HI_HAT_OPEN_DURATION = 0.3;
const HI_HAT_CLOSED_DURATION = 0.1;
const CLAP_DURATION = 0.1;

// Drum sound generator with lazy AudioContext and pre-allocated buffers
class DrumSynth {
  private audioContext: AudioContext | null = null;
  private snareBuffer: AudioBuffer | null = null;
  private hiHatOpenBuffer: AudioBuffer | null = null;
  private hiHatClosedBuffer: AudioBuffer | null = null;
  private clapBuffer: AudioBuffer | null = null;

  private getContext(): AudioContext {
    if (!this.audioContext) {
      this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      this.allocateBuffers();
      // Resume in case browser suspended context (autoplay policy)
      this.audioContext.resume().catch(() => {});
    }
    return this.audioContext;
  }

  private allocateBuffers() {
    if (!this.audioContext) return;
    const sr = this.audioContext.sampleRate;

    this.snareBuffer = this.createNoiseBuffer(sr * SNARE_DURATION, sr);
    this.hiHatOpenBuffer = this.createNoiseBuffer(sr * HI_HAT_OPEN_DURATION, sr);
    this.hiHatClosedBuffer = this.createNoiseBuffer(sr * HI_HAT_CLOSED_DURATION, sr);
    this.clapBuffer = this.createNoiseBuffer(sr * CLAP_DURATION, sr);
  }

  private createNoiseBuffer(size: number, sampleRate: number): AudioBuffer {
    const buffer = this.audioContext!.createBuffer(1, size, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < size; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  playKick() {
    const ctx = this.getContext();
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.frequency.setValueAtTime(150, now);
    osc.frequency.exponentialRampToValueAtTime(0.01, now + 0.5);

    gain.gain.setValueAtTime(1, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.5);

    osc.start(now);
    osc.stop(now + 0.5);
  }

  playSnare() {
    const ctx = this.getContext();
    const now = ctx.currentTime;
    if (!this.snareBuffer) return;

    const noise = ctx.createBufferSource();
    const noiseFilter = ctx.createBiquadFilter();
    const noiseEnvelope = ctx.createGain();

    noise.buffer = this.snareBuffer;
    noise.connect(noiseFilter);
    noiseFilter.connect(noiseEnvelope);
    noiseEnvelope.connect(ctx.destination);

    noiseFilter.type = 'highpass';
    noiseFilter.frequency.value = 1000;

    noiseEnvelope.gain.setValueAtTime(1, now);
    noiseEnvelope.gain.exponentialRampToValueAtTime(0.01, now + 0.2);

    noise.start(now);
    noise.stop(now + 0.2);
  }

  playHiHat(open: boolean = false) {
    const ctx = this.getContext();
    const now = ctx.currentTime;
    const buffer = open ? this.hiHatOpenBuffer : this.hiHatClosedBuffer;
    if (!buffer) return;

    const noise = ctx.createBufferSource();
    const noiseFilter = ctx.createBiquadFilter();
    const noiseEnvelope = ctx.createGain();

    noise.buffer = buffer;
    noise.connect(noiseFilter);
    noiseFilter.connect(noiseEnvelope);
    noiseEnvelope.connect(ctx.destination);

    noiseFilter.type = 'highpass';
    noiseFilter.frequency.value = open ? 7000 : 10000;

    const duration = open ? 0.3 : 0.05;
    noiseEnvelope.gain.setValueAtTime(0.3, now);
    noiseEnvelope.gain.exponentialRampToValueAtTime(0.01, now + duration);

    noise.start(now);
    noise.stop(now + duration);
  }

  playClap() {
    const ctx = this.getContext();
    const now = ctx.currentTime;
    if (!this.clapBuffer) return;

    const noise = ctx.createBufferSource();
    const noiseFilter = ctx.createBiquadFilter();
    const noiseEnvelope = ctx.createGain();

    noise.buffer = this.clapBuffer;
    noise.connect(noiseFilter);
    noiseFilter.connect(noiseEnvelope);
    noiseEnvelope.connect(ctx.destination);

    noiseFilter.type = 'bandpass';
    noiseFilter.frequency.value = 2000;

    noiseEnvelope.gain.setValueAtTime(0.5, now);
    noiseEnvelope.gain.exponentialRampToValueAtTime(0.01, now + 0.1);

    noise.start(now);
    noise.stop(now + 0.1);
  }

  playSound(soundName: string) {
    switch (soundName.toLowerCase()) {
      case 'kick':
        this.playKick();
        break;
      case 'snare':
        this.playSnare();
        break;
      case 'open hi-hat':
        this.playHiHat(true);
        break;
      case 'closed hi-hat':
        this.playHiHat(false);
        break;
      case 'clap':
        this.playClap();
        break;
    }
  }
}

export function AudioEngine({ isPlaying, tempo, pattern, tracks, onStepChange }: AudioEngineProps) {
  const synthRef = useRef<DrumSynth | null>(null);
  const currentStepRef = useRef<number>(0);
  const onStepChangeRef = useRef(onStepChange);
  onStepChangeRef.current = onStepChange;

  // Lazy-init: create DrumSynth only when first needed (on first play)
  const getSynth = useCallback(() => {
    if (!synthRef.current) {
      synthRef.current = new DrumSynth();
    }
    return synthRef.current;
  }, []);

  useEffect(() => {
    if (!isPlaying) {
      currentStepRef.current = 0;
      onStepChangeRef.current?.(-1); // -1 = no playhead when stopped
      return;
    }

    const synth = getSynth();
    const interval = (60 / tempo) * 1000 / 4; // 16th note timing

    onStepChangeRef.current?.(0); // Show playhead at step 0 immediately

    const timer = setInterval(() => {
      const step = currentStepRef.current;

      // Play sounds for active cells in this step
      tracks.forEach((track, trackIndex) => {
        if (pattern[trackIndex]?.[step]) {
          synth.playSound(track);
        }
      });

      currentStepRef.current = (step + 1) % (pattern[0]?.length ?? 16);
      onStepChangeRef.current?.(currentStepRef.current);
    }, interval);

    return () => clearInterval(timer);
  }, [isPlaying, tempo, pattern, tracks, getSynth]);

  return null;
}
