export function useAudio() {
  const soundOn = useState('soundOn', () => false)
  const ready = useState('soundReady', () => false)

  let ctx: AudioContext | null = null
  let master: GainNode | null = null
  let drone: { osc: OscillatorNode; gain: GainNode }[] = []
  let lfo: OscillatorNode | null = null
  let lfoGain: GainNode | null = null

  function build() {
    if (ctx) return
    const AC = window.AudioContext || (window as any).webkitAudioContext
    if (!AC) return
    ctx = new AC()

    master = ctx.createGain()
    master.gain.value = 0

    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = 520
    filter.Q.value = 0.6

    master.connect(filter)
    filter.connect(ctx.destination)

    const freqs = [55, 82.41, 110.0]
    drone = freqs.map((f, i) => {
      const osc = ctx!.createOscillator()
      osc.type = i === 2 ? 'triangle' : 'sine'
      osc.frequency.value = f
      osc.detune.value = i === 1 ? 7 : i === 2 ? -5 : 0

      const gain = ctx!.createGain()
      gain.gain.value = i === 2 ? 0.05 : 0.16

      osc.connect(gain)
      gain.connect(master!)
      osc.start()
      return { osc, gain }
    })

    lfo = ctx.createOscillator()
    lfo.frequency.value = 0.07
    lfoGain = ctx.createGain()
    lfoGain.gain.value = 120
    lfo.connect(lfoGain)
    lfoGain.connect(filter.frequency)
    lfo.start()

    ready.value = true
  }

  async function toggle() {
    if (!ctx) build()
    if (!ctx || !master) return

    if (ctx.state === 'suspended') await ctx.resume()

    const next = !soundOn.value
    const now = ctx.currentTime
    master.gain.cancelScheduledValues(now)
    master.gain.setValueAtTime(master.gain.value, now)
    master.gain.linearRampToValueAtTime(next ? 0.12 : 0, now + (next ? 1.6 : 0.6))
    soundOn.value = next
  }

  return { soundOn, ready, toggle }
}
