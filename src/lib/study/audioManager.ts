import { RADIO_STATIONS, type RadioStation } from "@/content/audio";

export interface AudioState {
  playing: boolean;
  stationIndex: number;
  station: RadioStation;
}

type AudioListener = (state: AudioState) => void;

class StudyAudioManager {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private playing = false;
  private stationIndex = 0;
  private listeners = new Set<AudioListener>();
  private cleanupStationNodes: (() => void) | null = null;

  public getState(): AudioState {
    return {
      playing: this.playing,
      stationIndex: this.stationIndex,
      station: RADIO_STATIONS[this.stationIndex] ?? RADIO_STATIONS[0],
    };
  }

  public subscribe(listener: AudioListener): () => void {
    this.listeners.add(listener);
    listener(this.getState());
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit(): void {
    const snapshot = this.getState();
    for (const listener of this.listeners) {
      listener(snapshot);
    }
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === "undefined") return null;
    if (!this.ctx) {
      const AudioCtor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtor) return null;
      this.ctx = new AudioCtor();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.0;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === "suspended") {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private startStationSynth(): void {
    if (this.cleanupStationNodes) {
      this.cleanupStationNodes();
      this.cleanupStationNodes = null;
    }
    const ctx = this.ensureContext();
    const master = this.masterGain;
    if (!ctx || !master) return;

    const station = RADIO_STATIONS[this.stationIndex] ?? RADIO_STATIONS[0];
    const stopCallbacks: (() => void)[] = [];

    if (station.id === "lofi") {
      // FM 88.5 · Warm Rhodes-style ambient chord pad + soft vinyl hiss
      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 620;
      filter.connect(master);

      const freqs = [220, 261.63, 329.63, 392.0]; // Am7
      const oscs: OscillatorNode[] = [];
      for (const f of freqs) {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.value = f;
        g.gain.value = 0.08;
        osc.connect(g);
        g.connect(filter);
        osc.start();
        oscs.push(osc);
      }

      // Gentle chord sway
      const timer = window.setInterval(() => {
        if (!this.ctx || !this.playing) return;
        const alt = [196, 246.94, 293.66, 349.23]; // G6/F
        const base = [220, 261.63, 329.63, 392.0];
        const useAlt = Math.floor(Date.now() / 4000) % 2 === 1;
        const target = useAlt ? alt : base;
        oscs.forEach((osc, idx) => {
          osc.frequency.setTargetAtTime(
            target[idx],
            this.ctx!.currentTime,
            0.35,
          );
        });
      }, 2000);

      stopCallbacks.push(() => {
        window.clearInterval(timer);
        oscs.forEach((osc) => {
          try {
            osc.stop();
            osc.disconnect();
          } catch {
            // ignore
          }
        });
        filter.disconnect();
      });
    } else if (station.id === "night-beats") {
      // FM 94.3 · Deep warm bass drone + subtle rhythmic pulse
      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 480;
      filter.connect(master);

      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const pulseGain = ctx.createGain();
      osc1.type = "sine";
      osc1.frequency.value = 110;
      osc2.type = "triangle";
      osc2.frequency.value = 164.81;
      pulseGain.gain.value = 0.14;

      osc1.connect(pulseGain);
      osc2.connect(pulseGain);
      pulseGain.connect(filter);
      osc1.start();
      osc2.start();

      const timer = window.setInterval(() => {
        if (!this.ctx || !this.playing) return;
        const now = this.ctx.currentTime;
        pulseGain.gain.cancelScheduledValues(now);
        pulseGain.gain.setValueAtTime(0.18, now);
        pulseGain.gain.exponentialRampToValueAtTime(0.07, now + 0.45);
      }, 650);

      stopCallbacks.push(() => {
        window.clearInterval(timer);
        try {
          osc1.stop();
          osc2.stop();
          osc1.disconnect();
          osc2.disconnect();
        } catch {
          // ignore
        }
        pulseGain.disconnect();
        filter.disconnect();
      });
    } else {
      // AM 1080 · Stadium Rain & night terrace ambience (filtered pink-ish noise)
      const bufferSize = ctx.sampleRate * 2;
      const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const output = noiseBuffer.getChannelData(0);
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.95 * b2 + white * 0.048;
        output[i] = (b0 + b1 + b2 + white * 0.015) * 0.35;
      }
      const noise = ctx.createBufferSource();
      noise.buffer = noiseBuffer;
      noise.loop = true;

      const bandpass = ctx.createBiquadFilter();
      bandpass.type = "bandpass";
      bandpass.frequency.value = 720;
      bandpass.Q.value = 0.7;

      const gain = ctx.createGain();
      gain.gain.value = 0.32;

      noise.connect(bandpass);
      bandpass.connect(gain);
      gain.connect(master);
      noise.start();

      stopCallbacks.push(() => {
        try {
          noise.stop();
          noise.disconnect();
        } catch {
          // ignore
        }
        bandpass.disconnect();
        gain.disconnect();
      });
    }

    this.cleanupStationNodes = () => {
      for (const fn of stopCallbacks) fn();
    };
  }

  public setPlaying(nextPlaying: boolean): void {
    if (this.playing === nextPlaying) return;
    this.playing = nextPlaying;
    const ctx = nextPlaying ? this.ensureContext() : this.ctx;
    if (nextPlaying && ctx && this.masterGain) {
      this.startStationSynth();
      this.masterGain.gain.setTargetAtTime(0.18, ctx.currentTime, 0.08);
    } else if (!nextPlaying && ctx && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(0.0, ctx.currentTime, 0.06);
      if (this.cleanupStationNodes) {
        this.cleanupStationNodes();
        this.cleanupStationNodes = null;
      }
    }
    this.emit();
  }

  public toggle(): void {
    this.setPlaying(!this.playing);
  }

  public cycleStation(): void {
    const nextIdx = (this.stationIndex + 1) % RADIO_STATIONS.length;
    this.selectStation(nextIdx, true);
  }

  public selectStation(index: number, autoStart = true): void {
    const normalized =
      ((index % RADIO_STATIONS.length) + RADIO_STATIONS.length) %
      RADIO_STATIONS.length;
    this.stationIndex = normalized;
    if (autoStart && !this.playing) {
      this.playing = true;
    }
    if (this.playing) {
      const ctx = this.ensureContext();
      if (ctx && this.masterGain) {
        this.startStationSynth();
        this.masterGain.gain.setTargetAtTime(0.18, ctx.currentTime, 0.08);
      }
    }
    this.emit();
  }

  public dispose(): void {
    if (this.cleanupStationNodes) {
      this.cleanupStationNodes();
      this.cleanupStationNodes = null;
    }
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
      this.masterGain = null;
    }
    this.playing = false;
  }
}

export const studyAudioManager = new StudyAudioManager();
