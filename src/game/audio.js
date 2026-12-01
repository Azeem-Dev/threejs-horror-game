// Procedural horror audio. No external sound files. Web Audio synthesis.
export class HorrorAudio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.ambientGain = null;
    this.ambientNodes = [];
    this.musicInterval = null;
    this.threatened = false;
    this.muted = false;
    this.started = false;
  }

  async start() {
    if (this.started) return;
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    this.ctx = new AudioContext();
    if (this.ctx.state === "suspended") await this.ctx.resume();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.72;
    this.master.connect(this.ctx.destination);
    this.startAmbient();
    this.startHorrorMusic();
    this.started = true;
  }

  resume() {
    if (this.ctx && this.ctx.state === "suspended") this.ctx.resume();
  }

  stop() {
    if (this.musicInterval) clearInterval(this.musicInterval);
    this.musicInterval = null;
    for (const n of this.ambientNodes) {
      try { n.stop(); } catch {}
    }
    this.ambientNodes = [];
    if (this.ctx) this.ctx.close();
    this.ctx = null;
    this.master = null;
    this.started = false;
  }

  setMuted(muted) {
    this.muted = !!muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.72;
  }

  noiseBuffer(duration = 0.5) {
    const ctx = this.ctx;
    const len = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    return buffer;
  }

  startAmbient() {
    const ctx = this.ctx;
    this.ambientGain = ctx.createGain();
    this.ambientGain.gain.value = 0.055;
    this.ambientGain.connect(this.master);

    const drone1 = ctx.createOscillator();
    drone1.type = "sine";
    drone1.frequency.value = 47.5;
    const drone2 = ctx.createOscillator();
    drone2.type = "sine";
    drone2.frequency.value = 53.2;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 180;
    drone1.connect(filter);
    drone2.connect(filter);
    filter.connect(this.ambientGain);
    drone1.start();
    drone2.start();
    this.ambientNodes.push(drone1, drone2);

    // Slow filtered noise air.
    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer(4);
    noise.loop = true;
    const noiseGain = ctx.createGain();
    noiseGain.gain.value = 0.025;
    const noiseFilter = ctx.createBiquadFilter();
    noiseFilter.type = "lowpass";
    noiseFilter.frequency.value = 350;
    noise.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(this.master);
    noise.start();
    this.ambientNodes.push(noise);
  }

  startHorrorMusic() {
    if (!this.ctx || !this.master || this.musicInterval) return;
    const motif = [146.83, 155.56, 110, 103.83];
    let step = 0;
    const schedule = () => {
      if (!this.ctx || !this.master) return;
      if (step % 4 === 0) {
        const note = motif[Math.floor(step / 4) % motif.length];
        this.playTone(note, 3.35, 0.043, "triangle", note * 0.993, 0.48);
        this.playTone(note * 1.414, 2.85, 0.023, "sine", note * 1.41, 0.78);
        this.playTone(note * 0.5, 3.55, 0.055, "sine", note * 0.498, 0.68);
      }
      if (this.threatened) {
        this.playTone(71, 0.29, 0.1, "sine", 36, 0.021);
        this.playTone(step % 2 ? 220 : 207.65, 0.52, 0.036, "triangle", 193, 0.06);
      }
      step++;
    };
    schedule();
    this.musicInterval = setInterval(schedule, 850);
  }

  setThreat(threatened) {
    this.threatened = threatened;
  }

  playHorrorSting(volume = 0.5) {
    this.playNoise(0.22, 0.25 * volume, 2200, "highpass");
    this.playTone(990, 0.12, 0.12 * volume, "square", 120);
    this.playTone(130, 0.45, 0.16 * volume, "sawtooth", 45);
  }

  playWhisper(volume = 0.25) {
    this.playNoise(0.45, 0.08 * volume, 1400, "bandpass");
    this.playTone(520, 0.35, 0.025 * volume, "sine", 260);
  }

  playRattle(volume = 0.4) {
    this.playNoise(0.14, 0.12 * volume, 900, "highpass");
    this.playTone(180, 0.08, 0.03 * volume, "square", 90);
  }

  playHeartbeat(volume = 0.25) {
    this.playTone(62, 0.12, 0.08 * volume, "sine", 45);
    this.playTone(55, 0.14, 0.05 * volume, "sine", 38);
  }

  playSpider(volume = 0.2) {
    this.playNoise(0.12, 0.06 * volume, 2600, "highpass");
    this.playTone(1200, 0.06, 0.018 * volume, "square", 500);
  }

  playNoise(duration = 0.12, volume = 0.25, freq = 1000, type = "lowpass") {
    if (!this.ctx || !this.master) return;
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer(duration);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = freq;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start();
    src.stop(ctx.currentTime + duration + 0.02);
  }

  playTone(freq = 440, duration = 0.15, volume = 0.15, type = "sine", endFreq = null, attack = 0) {
    if (!this.ctx || !this.master) return;
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, ctx.currentTime + duration);
    gain.gain.setValueAtTime(attack ? 0.0001 : volume, ctx.currentTime);
    if (attack) gain.gain.exponentialRampToValueAtTime(volume, ctx.currentTime + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start();
    osc.stop(ctx.currentTime + duration + 0.02);
  }

  playFootstep(volume = 0.5) {
    this.playNoise(0.09, 0.12 * volume, 220, "lowpass");
    this.playTone(75, 0.05, 0.025 * volume, "sine", 45);
  }

  playClick() {
    this.playNoise(0.035, 0.12, 1800, "highpass");
    this.playTone(900, 0.035, 0.035, "square", 500);
  }

  playScream(volume = 0.5) {
    this.playNoise(0.35, 0.22 * volume, 1200, "bandpass");
    this.playTone(720, 0.28, 0.16 * volume, "sawtooth", 180);
    this.playTone(1180, 0.22, 0.10 * volume, "square", 240);
  }

  playMonster(volume = 0.3) {
    this.playNoise(0.45, 0.14 * volume, 260, "lowpass");
    this.playTone(92, 0.45, 0.09 * volume, "sawtooth", 48);
  }

  playJumpscare(volume = 0.5) {
    this.playNoise(0.18, 0.35 * volume, 2400, "highpass");
    this.playScream(volume);
    this.playTone(180, 0.32, 0.18 * volume, "square", 60);
  }

  playDoor() {
    this.playNoise(0.18, 0.18, 500, "lowpass");
    this.playTone(110, 0.18, 0.04, "triangle", 70);
  }
}
