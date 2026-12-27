(() => {
  const canvas = document.querySelector('#bits')
  const stage = document.querySelector('.stage')
  if (!canvas || !stage) return

  const motionData = Array.from({ length: 180 * 150 }, () => [Math.random(), Math.random(), Math.random()])

  function portrait(canvas, amount) {
    const ctx = canvas.getContext('2d')
    const step = 8
    const pixels = []
    const silhouette = new Path2D()
    const columns = 120
    const margin = (canvas.width / step - columns) / 2
    for (let y = 0; y < canvas.height / step; y++) {
      const row = tones.subarray(y * columns, (y + 1) * columns)
      const left = row.findIndex(value => value < 183)
      const right = row.findLastIndex(value => value < 183)
      if (left < 0) continue

      const spread = Math.max(0, Math.min(1, (y - 110) / 24))
      const jaw = amount * Math.max(0, Math.cos(Math.min(1, Math.abs(y - 92) / 15) * Math.PI / 2)) ** 2
      const scale = 1 + spread * 0.7 + jaw
      const center = (left + right) / 2
      const innerLeft = jaw > 0.00001 ? center : 34
      const innerRight = jaw > 0.00001 ? center : 85
      const start = Math.round(left - Math.max(0, innerLeft - left) * (scale - 1))
      const end = Math.round(right + Math.max(0, right - innerRight) * (scale - 1))
      silhouette.rect((start + margin) * step, y * step, (end - start + 1) * step, step)

      for (let x = start; x <= end; x++) {
        const anchor = Math.max(innerLeft, Math.min(innerRight, x))
        const source = Math.round(anchor + (x - anchor) / scale)
        const dx = x < 62 ? x - 49.5 : x - 74.5
        const dy = x < 62 ? y - 61 : y - 62
        // Feather the shadows behind the lenses while retaining the frames and pupils.
        const tone = Math.min(1, row[source] / 195)
        const falloff = Math.exp(-((dx / 9) ** 2 + (dy / 5.5) ** 2))
        const baseLight = tone + .85 * falloff * tone * (1 - tone)
        // Enhance the original eye detail with a soft transition into the cheeks.
        const focus = Math.exp(-((dx / 5.6) ** 2 + ((dy - .4) / 2.2) ** 2))
        const contrast = 1.15 * focus * (tone - .38) * (1 - baseLight)
        const light = Math.max(0, baseLight + contrast)
        const edge = Math.max(0, 1 - Math.min(x - start, end - x) / 5)
        const fade = Math.max(0, Math.min(1, (149 - y) / 17, (83 - Math.abs(x - 59.5)) / 30))
        const [density, phase, speed] = motionData[y * 180 + x + margin]
        if (density > Math.sqrt(fade)) continue

        const px = (x + margin) * step + 4
        const py = y * step + 4
        const distFromCenter = Math.hypot((px - 720) / 560, (py - 560) / 560)
        const angle = phase * Math.PI * 2
        pixels.push({
          x: px,
          y: py,
          light,
          shimmer: 1 - .48 * focus,
          fade,
          drift: 1.25 + edge * 16 + (1 - fade) * 20,
          phase: angle,
          speed: (1 + speed * 2),
          // Precomputed entrance scatter vector (coalesces from static into portrait)
          inX: Math.cos(angle) * (140 + speed * 280),
          inY: Math.sin(angle) * (110 + density * 220) - 90,
          inDelay: Math.min(0.45, distFromCenter * 0.28 + density * 0.14),
          delta: 0
        })
      }
    }
    return { ctx, pixels, silhouette }
  }

  const { ctx, pixels, silhouette } = portrait(canvas, 0.15)
  const title = stage.querySelector('h1')
  const outline = title.cloneNode(true)
  outline.className = 'outline'
  outline.setAttribute('aria-hidden', 'true')
  canvas.after(outline)
  const lower = stage.querySelector('.lower')
  const clock = document.querySelector('#mast time')

  function tickClock() {
    if (!clock || document.hidden) return
    clock.textContent = new Date().toISOString().slice(11, 19) + ' UTC'
  }
  tickClock()
  setInterval(tickClock, 1000)

  const pointer = { x: -1000, y: -1000 }
  const look = { x: 0, y: 0 }
  const pulses = []
  let overSilhouette = false
  let pointerDirty = false
  let lastProgressWritten = -1
  let reducedDrawn = false
  let stageH = stage.offsetHeight || 900
  let canvasBox = canvas.getBoundingClientRect()
  const heroRO = new ResizeObserver(() => {
    stageH = stage.offsetHeight || 900
    canvasBox = canvas.getBoundingClientRect()
    reducedDrawn = false
  })
  heroRO.observe(stage)
  window.addEventListener('resize', () => {
    stageH = stage.offsetHeight || 900
    canvasBox = canvas.getBoundingClientRect()
    reducedDrawn = false
  }, { passive: true })

  function playPulseChime() {
    const ctx = window.SiteAudio?.getContext()
    if (!ctx || window.SiteAudio.isMuted() || document.hidden) return
    if (!window.SiteAudio.ensure(false) || ctx.state !== 'running') return
    try {
      const t = ctx.currentTime
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(190, t)
      osc.frequency.exponentialRampToValueAtTime(52, t + 0.28)
      gain.gain.setValueAtTime(0.0001, t)
      gain.gain.linearRampToValueAtTime(0.09, t + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.34)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(t)
      osc.stop(t + 0.36)
    } catch {}
  }

  canvas.onpointerenter = () => { canvasBox = canvas.getBoundingClientRect() }
  canvas.onpointermove = event => {
    if (!canvasBox.width) canvasBox = canvas.getBoundingClientRect()
    pointer.x = (event.clientX - canvasBox.left) * canvas.width / canvasBox.width
    pointer.y = (event.clientY - canvasBox.top) * canvas.height / canvasBox.height
    pointerDirty = true
  }
  canvas.onpointerdown = event => {
    canvasBox = canvas.getBoundingClientRect()
    pointer.x = (event.clientX - canvasBox.left) * canvas.width / canvasBox.width
    pointer.y = (event.clientY - canvasBox.top) * canvas.height / canvasBox.height
    pointerDirty = true
    if (ctx.isPointInPath(silhouette, pointer.x, pointer.y)) {
      pulses.push({ x: pointer.x, y: pointer.y, r: 0, age: 0 })
      if (pulses.length > 4) pulses.shift()
      playPulseChime()
      window.Mascot?.wave(900)
    }
  }
  canvas.onpointerleave = canvas.onpointercancel = () => {
    pointer.x = -1000
    pointer.y = -1000
    pointerDirty = true
  }
  canvas.onpointerup = event => {
    if (event.pointerType === 'touch') { pointer.x = -1000; pointerDirty = true }
  }

  // Robot visor overlay sampled directly at portrait pitch
  const machine = new Image()
  const armor = `
<path fill="url(#steel)" d="M0 0 Q-159 -8 -207 113 L-224 258 -206 426 -147 568 -58 652 0 663Z"/>
<path fill="#0c1014" d="M-194 141L-242 213 -231 370 -185 448 -177 232Z"/>
<path fill="url(#edge)" d="M-205 209L-225 245 -216 356 -199 380Z"/>
<path fill="url(#edge)" d="M0 15Q-150 15 -182 142L-134 212 -34 260 0 223Z"/>
<path fill="url(#steel)" d="M-4 37Q-95 29 -146 127L-111 188 -38 233 -5 206Z"/>
<path fill="#0c1115" d="M0 250H-135Q-194 250 -190 302Q-186 350 -134 350H0Z"/>
<path fill="url(#edge)" d="M-186 266Q-161 224 -31 245L0 258Q-143 240 -186 266Z"/>
<path fill="none" stroke="#efece1" stroke-linecap="round" stroke-width="17" d="M-141 312Q-108 270 -75 312"/>
<path stroke="#d2ff00" stroke-width="3.5" d="M-181 380l12 34 37 29M-36 517l10 -45M-22 520l9 -54"/>
<circle cx="-162" cy="362" r="8" fill="#15191b"/>
`
  machine.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="520" height="700" viewBox="-260 -18 520 700"><defs>
<linearGradient id="steel" x2="1" y2=".35"><stop stop-color="#242830"/><stop offset=".21" stop-color="#acb5b9"/><stop offset=".32" stop-color="#424750"/><stop offset=".72" stop-color="#10161f"/><stop offset="1" stop-color="#9ba3a6"/></linearGradient>
<linearGradient id="edge" x2=".4" y2="1"><stop stop-color="#f4f2e7"/><stop offset=".5" stop-color="#515760"/><stop offset="1" stop-color="#11151d"/></linearGradient></defs>
<g stroke="#07090b" stroke-width="3">${armor}<g transform="scale(-1 1)">${armor}</g></g></svg>`)

  const lens = { x: 720, y: 520, amount: 0 }
  machine.decode().then(() => {
    const grid = document.createElement('canvas')
    grid.width = 180
    grid.height = 150
    const sample = grid.getContext('2d')
    sample.imageSmoothingQuality = 'high'
    sample.drawImage(machine, 59, 18.75, 65, 92.5)
    const data = sample.getImageData(0, 0, 180, 150).data
    for (const bit of pixels) {
      const i = 4 * (Math.floor(bit.y / 8) * 180 + Math.floor(bit.x / 8))
      const r = data[i], g = data[i + 1], b = data[i + 2]
      const brightness = Math.min(1, (r * 0.25 + g * 0.6 + b * 0.15) / 167)
      bit.delta = (brightness - bit.light) * data[i + 3] / 255
      bit.accent = Math.max(0, Math.min(1, (g - b) / 120)) * (data[i + 3] / 255)
    }
  }).catch(() => console.warn('Robot unavailable, keeping portrait.'))

  // Particle assembly entrance synchronized with intro exit
  const buckets = Array.from({ length: 10 }, () => [])
  let machineReady = false
  machine.decode().then(() => { machineReady = true; reducedDrawn = false }).catch(() => {})
  let enterStart = document.body.classList.contains('entered') ? performance.now() - 2000 : null
  window.addEventListener('portfolio:entered', () => {
    enterStart = performance.now()
  })

  function expoOut(t) {
    return t >= 1 ? 1 : 1 - Math.pow(2, -10 * t)
  }

  let hoverTime = 0
  let introEl = document.getElementById('intro')
  let cssEntCleared = false

  function draw({ now, dt, smoothY, reduced }) {
    if (introEl && !introEl.isConnected) introEl = null
    if (introEl && (introEl.zoom || 0) <= 0.36) return
    smoothY = Math.max(0, smoothY - (introEl?.distance || 0))
    if (smoothY > stageH * 0.85) {
      if (overSilhouette) {
        overSilhouette = false
        window.Motion?.setCursorLabel(canvas, '')
      }
      return
    }

    if (enterStart === null && document.body.classList.contains('entered')) {
      enterStart = now
    }
    const elapsedEnter = reduced ? 5 : Math.max(0, ((introEl?.zoom ?? 1) - 0.36) * 2.8)
    const progress = reduced ? 0 : Math.min(1, Math.max(0, smoothY / (stageH * 0.78)))

    // Early out under reduced motion after first clean draw (redraw only on resize or visor decode)
    if (reduced && reducedDrawn && !pointerDirty && lens.amount < 0.01) return

    // Release CSS entrance keyframe the instant user starts scrolling so opacity never snaps!
    if (!cssEntCleared && progress > 0.008) {
      cssEntCleared = true
      stage.classList.add('is-scrolling')
    }

    // Dirty-check hero title & lower transforms (rotate(-2.5deg) INSIDE transform — zero diagonal drift!)
    if (Math.abs(progress - lastProgressWritten) > 0.0002) {
      lastProgressWritten = progress
      const solidScale = 1 + progress * 0.32
      const solidY = -30 * progress
      title.style.transform = `translate3d(-50%, ${solidY.toFixed(2)}%, 0) rotate(-2.5deg) scale(${solidScale.toFixed(4)})`
      title.style.opacity = Math.max(0, 1 - progress * 1.48).toFixed(3)

      const outScale = 1 + progress * 0.42
      const outY = -20 * progress
      const outX = -50 + progress * 1.6
      outline.style.transform = `translate3d(${outX.toFixed(2)}%, ${outY.toFixed(2)}%, 0) rotate(-2.5deg) scale(${outScale.toFixed(4)})`
      outline.style.opacity = Math.max(0, 1 - progress * 1.35).toFixed(3)

      const lowerOpacity = Math.max(0, 1 - progress * 3.6)
      lower.style.opacity = lowerOpacity.toFixed(3)
      lower.style.transform = `translate3d(0, ${(progress * 26).toFixed(1)}px, 0)`
      lower.style.pointerEvents = lowerOpacity > 0.25 ? '' : 'none'
    }

    // Cache hit-test until pointer moves or scroll crosses threshold
    if (pointerDirty || Math.abs(progress - lastProgressWritten) > 0.01) {
      pointerDirty = false
      const over = pointer.x >= 0 && ctx.isPointInPath(silhouette, pointer.x, pointer.y) && progress < 0.35
      if (over !== overSilhouette) {
        overSilhouette = over
        window.Motion?.setCursorLabel(canvas, over ? 'INSPECT' : '')
      }
    }

    const over = overSilhouette
    if (over) {
      const follow = reduced || lens.amount < 0.01 ? 1 : 1 - Math.exp(-dt * 0.024)
      lens.x += (pointer.x - lens.x) * follow
      lens.y += (pointer.y - lens.y) * follow
    }
    lens.amount += ((over ? 1 : 0) - lens.amount) * (reduced ? 1 : 1 - Math.exp(-dt * 0.012))
    hoverTime = over && !reduced ? hoverTime + dt : 0

    // Occasional playful visor wink while inspecting the robot face
    const wink = Math.max(0, 1 - Math.abs((hoverTime % 3200) - 900) / 210)
    const radius = 166 * (0.68 + 0.32 * lens.amount)

    ctx.clearRect(0, 0, canvas.width, canvas.height)
    const stageAlpha = Math.max(0, 1 - progress * 1.45)

    // Solid silhouette matte behind particles
    const baseEnter = Math.min(1, Math.max(0, elapsedEnter / 0.85))
    ctx.globalAlpha = stageAlpha * baseEnter
    ctx.fillStyle = '#050505'
    ctx.fill(silhouette)

    const timeSec = reduced ? 0 : now * 0.001
    const scatterScroll = progress * progress

    // Advance click EMP ripple pulses
    for (let i = pulses.length - 1; i >= 0; i--) {
      pulses[i].age += dt / 1000
      pulses[i].r = pulses[i].age * 920
      if (pulses[i].age > 0.95) pulses.splice(i, 1)
    }

    // Subtle alive breathing + gentle gaze follow toward cursor
    const targetLookX = pointer.x >= 0 ? Math.max(-1, Math.min(1, (pointer.x - 720) / 540)) : Math.sin(timeSec * 0.45) * 0.14
    const targetLookY = pointer.x >= 0 ? Math.max(-1, Math.min(1, (pointer.y - 520) / 480)) : Math.cos(timeSec * 0.35) * 0.08
    const lookFollow = reduced ? 0 : 1 - Math.exp(-dt * 0.006)
    look.x += (targetLookX - look.x) * lookFollow
    look.y += (targetLookY - look.y) * lookFollow
    const breathe = reduced ? 0 : Math.sin(timeSec * 1.45) * 0.012
    const scanY = 230 + ((timeSec * 190) % 560)
    const visorBlink = !reduced && (hoverTime % 4100) > 3940

    // Reset 10 quantized alpha buckets (drops ~10,000 globalAlpha state switches -> 10!)
    for (let b = 0; b < 10; b++) buckets[b].length = 0
    const limeSparks = []
    const hasPulses = pulses.length > 0 && !reduced
    const oneMinusProgCubed = 1 - progress * progress * progress

    for (let i = 0, n = pixels.length; i < n; i++) {
      const bit = pixels[i]
      let assemble = 1
      if (!reduced && elapsedEnter < 1.55) {
        const localT = Math.max(0, Math.min(1, (elapsedEnter - bit.inDelay) / 0.92))
        assemble = expoOut(localT)
      }
      const invA = 1 - assemble

      const phase = timeSec * bit.speed + bit.phase
      const pulse = Math.sin(phase) * bit.shimmer
      const dx = bit.x - lens.x
      const dy = bit.y - lens.y
      let mix = 0, push = 0
      let pulsePushX = 0, pulsePushY = 0, pulseLime = false

      if (lens.amount > 0.002 && Math.abs(dx) < radius && Math.abs(dy) < radius) {
        const distance = Math.hypot(dx, dy) / radius
        const t = Math.min(1, Math.max(0, (1 - distance) / 0.56))
        mix = lens.amount * t * t * (3 - 2 * t)
        if (!reduced) push = 0.16 * mix * (1 - mix)
      }

      if (hasPulses) {
        for (let k = 0; k < pulses.length; k++) {
          const pl = pulses[k]
          const pdx = bit.x - pl.x
          const pdy = bit.y - pl.y
          const d2 = pdx * pdx + pdy * pdy
          const rMin = pl.r - 62, rMax = pl.r + 62
          if (d2 > rMax * rMax || (rMin > 0 && d2 < rMin * rMin)) continue
          const dist = Math.sqrt(d2)
          const band = 1 - Math.abs(dist - pl.r) / 62
          const strength = band * (1 - pl.age / 0.95)
          const inv = dist > 0.1 ? 1 / dist : 0
          pulsePushX += pdx * inv * strength * 42
          pulsePushY += pdy * inv * strength * 42
          if (strength > 0.42) pulseLime = true
        }
      }

      let light = bit.light + mix * bit.delta
      if (mix && (wink || visorBlink)) {
        const ex = Math.abs(bit.x - 732) - 108
        const ey = bit.y - 472
        if (Math.abs(ex) < 44 && Math.abs(ey) < 22) {
          const closed = Math.abs(ey - 6) < 6 ? 0.98 : 0.09
          const bAmt = Math.max(wink, visorBlink ? 0.92 : 0)
          light += mix * bAmt * (closed - bit.light - bit.delta)
        }
      }

      const scanHit = mix > 0.28 && !reduced && Math.abs(bit.y - scanY) < 12
      if (scanHit) light = Math.min(1, light + 0.35 * mix)

      const shoulderLift = Math.max(0, (bit.y - 680) / 480)
      const headWeight = Math.max(0, Math.min(1, 1 - (bit.y - 360) / 620))
      const breathY = -breathe * 520 * (0.28 + shoulderLift * 0.72)
      const parallaxX = look.x * (7 + headWeight * 9) * (1 - progress)
      const parallaxY = look.y * (3 + headWeight * 5) * (1 - progress)

      const scatter = scatterScroll * (250 + bit.speed * 195)
      const size = Math.round(3 + 3.8 * light + pulse * 0.85)
      const alpha = oneMinusProgCubed * bit.fade * Math.min(1, 0.14 + light * 0.82 + pulse * 0.08) * (0.2 + 0.8 * assemble)
      if (alpha < 0.04 || size <= 0) continue

      const drawX = Math.round(bit.x + dx * push + pulsePushX + parallaxX + (bit.drift + scatter) * pulse + bit.inX * invA - size / 2)
      const drawY = Math.round(bit.y + dy * push + pulsePushY + parallaxY + breathY + (bit.drift + scatter) * Math.cos(phase) - scatter * 0.42 + bit.inY * invA - size / 2)

      if ((mix > 0.2 && bit.accent > 0.35) || pulseLime || (scanHit && bit.light > 0.18 && Math.abs(bit.y - scanY) < 5)) {
        limeSparks.push(drawX, drawY, size)
      } else {
        const b = Math.min(9, (alpha * 10) | 0)
        buckets[b].push(drawX, drawY, size)
      }
    }

    ctx.fillStyle = '#eeeae2'
    for (let b = 0; b < 10; b++) {
      const arr = buckets[b]
      if (!arr.length) continue
      ctx.globalAlpha = (b + 0.65) * 0.1
      for (let i = 0; i < arr.length; i += 3) {
        ctx.fillRect(arr[i], arr[i + 1], arr[i + 2], arr[i + 2])
      }
    }

    if (limeSparks.length) {
      ctx.fillStyle = '#d2ff00'
      ctx.globalAlpha = Math.max(0.2, stageAlpha * 0.92)
      for (let i = 0; i < limeSparks.length; i += 3) {
        ctx.fillRect(limeSparks[i], limeSparks[i + 1], limeSparks[i + 2], limeSparks[i + 2])
      }
    }

    if (reduced && machineReady) reducedDrawn = true

    // Subtle precision telemetry reticle around robot visor lens
    if (lens.amount > 0.03 && !reduced) {
      const r = radius * 0.92
      ctx.save()
      ctx.translate(lens.x, lens.y)
      ctx.globalAlpha = stageAlpha * lens.amount * 0.58

      // Subtle chromatic arc accent
      ctx.strokeStyle = 'rgba(210, 255, 0, 0.6)'
      ctx.lineWidth = 1.5
      ctx.setLineDash([12, 10])
      ctx.rotate(timeSec * 0.35)
      ctx.beginPath()
      ctx.arc(0, 0, r, 0, Math.PI * 2)
      ctx.stroke()

      ctx.setLineDash([])
      ctx.rotate(-timeSec * 0.7)
      ctx.strokeStyle = 'rgba(244, 243, 236, 0.45)'
      for (let k = 0; k < 4; k++) {
        const a = (k * Math.PI) / 2
        ctx.beginPath()
        ctx.moveTo(Math.cos(a) * (r - 10), Math.sin(a) * (r - 10))
        ctx.lineTo(Math.cos(a) * (r + 12), Math.sin(a) * (r + 12))
        ctx.stroke()
      }
      ctx.restore()
    }

    ctx.globalAlpha = 1
  }

  window.Motion.onTick(draw)
})()
