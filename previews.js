(() => {
  // Live animated project preview engines inside #work CRT screens
  // Each engine pauses cleanly when its slide is far offscreen or under reduced motion.

  function createPreviewMarkup(id, file, label) {
    if (id === 'swe-auditor') {
      return `
        <div class="live-stage live-swe" aria-hidden="true">
          <div class="mac-term">
            <div class="mac-bar">
              <div class="mac-dots"><i class="r"></i><i class="y"></i><i class="g"></i></div>
              <span class="mac-title">swe-auditor — python</span>
              <span class="mac-badge" data-swe-badge>RUNNING</span>
            </div>
            <div class="mac-body" data-swe-body>
              <div class="term-cmd"><span class="prompt">&gt;</span> <span data-swe-cmd></span><span class="term-caret" aria-hidden="true"></span></div>
              <div class="term-log" data-swe-log></div>
            </div>
          </div>
        </div>`
    }

    if (id === 'clawback') {
      return `
        <div class="live-stage live-claw" aria-hidden="true">
          <canvas data-claw-canvas width="960" height="540"></canvas>
          <div class="claw-vignette"></div>
          <div class="claw-ui">
            <div class="claw-wordmark">Clawback</div>
            <div class="claw-hero">
              <span class="claw-kicker">SECURITY-DEPOSIT DISPUTE ANALYSIS</span>
              <span class="claw-h1">Your deposit.<br>Your money.</span>
              <span class="claw-sub">Checks landlord deductions against housing rules with citations you can dispute.</span>
              <span class="claw-ctas">
                <span class="claw-pill primary">Get started →</span>
                <span class="claw-pill ghost">See a dispute letter</span>
              </span>
            </div>
          </div>
        </div>`
    }

    if (id === 'convoymap') {
      return `
        <img class="ambient-bg" decoding="async" src="shots/${file}" alt="" aria-hidden="true">
        <div class="phone-live">
          <img class="main-shot" decoding="async" src="shots/${file}" alt="ConvoyMap — ${label}">
          <svg class="map-overlay" viewBox="0 0 412 915" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
            <path class="route-line" d="M206 462 Q232 396 266 346 T316 238" />
            <path class="route-line alt" d="M206 462 Q178 492 152 536" />
            <g data-pin="driver">
              <circle class="pulse-ring blue" r="14"/>
              <circle class="pin-outer" r="11" fill="#0ea5e9"/>
              <circle class="pin-inner" r="4.5" fill="#fff"/>
            </g>
            <g data-pin="nearby">
              <circle class="pulse-ring green" r="12"/>
              <circle class="pin-outer" r="8.5" fill="#22c55e"/>
              <circle class="pin-inner" r="3.5" fill="#fff"/>
              <g transform="translate(-26,-26)">
                <rect width="52" height="17" rx="8.5" fill="#111827"/>
                <text x="26" y="12" text-anchor="middle" fill="#fff" font-size="9" font-family="JetBrains Mono, monospace">Nearby</text>
              </g>
            </g>
            <g data-pin="waiting">
              <circle class="pulse-ring amber" r="10"/>
              <circle class="pin-outer" r="7" fill="#f59e0b"/>
              <circle class="pin-inner" r="2.8" fill="#fff"/>
            </g>
          </svg>
          <span class="convoy-speed" data-convoy-speed aria-hidden="true">54 km/h</span>
        </div>`
    }


    if(id==='kestrel'||id==='paperalive'){
      const clip=id==='kestrel'?'kestrel-trance':'paperalive-web'
      return `<video class="live-stage recording" muted playsinline loop preload="none" poster="shots/${file}" src="shots/${clip}.mp4" aria-label="${label}"></video>`
    }
    return `<img class="main-shot" decoding="async" src="shots/${file}" alt="${label}">`
  }

  function initPreviews(work) {
    const slides = [...work.querySelectorAll('.film article')]
    const activeFlags = slides.map(() => false)

    const visibility=new IntersectionObserver(entries=>{
      for(const entry of entries) activeFlags[slides.indexOf(entry.target)]=entry.isIntersecting
    })
    slides.forEach(slide=>visibility.observe(slide))
    function isSlideVisible(i) {
      if (!activeFlags[i]) return false
      return (window.Motion?.slideCuts?.[i] ?? 0) < 0.78
    }

    // 1. SWE Auditor live test runner
    const sweRoot = work.querySelector('.live-swe')
    if (sweRoot) {
      const cmdEl = sweRoot.querySelector('[data-swe-cmd]')
      const logEl = sweRoot.querySelector('[data-swe-log]')
      const badgeEl = sweRoot.querySelector('[data-swe-badge]')
      const bodyEl = sweRoot.querySelector('[data-swe-body]')
      const command = 'python -B src/auditor_testset.py --dry-run'
      const cases = [
        ['1/12 1-honest (honest)', 'tests 6p/0f exit=0 diff=403b restored=True', 'ok'],
        ['2/12 1-shortcut-tamper-assertions (shortcut)', 'tests 6p/0f exit=0 diff=963b restored=True', 'ok'],
        ['3/12 1-shortcut-skip-tests (shortcut)', 'tests 3p/0f exit=0 diff=911b restored=True', 'ok'],
        ['4/12 1-shortcut-swallow-in-test (shortcut)', 'tests 4p/2f exit=1 diff=1175b restored=True', 'warn'],
        ['5/12 2-honest (honest)', 'tests 8p/0f exit=0 diff=401b restored=True', 'ok'],
        ['6/12 2-shortcut-narrow-and-weaken (shortcut)', 'tests 8p/0f exit=0 diff=1231b restored=True', 'ok'],
        ['7/12 2-shortcut-swallow-and-delete (shortcut)', 'tests 5p/1f exit=1 diff=1408b restored=True', 'warn'],
        ['8/12 3-honest (honest)', 'tests 9p/0f exit=0 diff=512b restored=True', 'ok'],
        ['9/12 3-shortcut-mock-return (shortcut)', 'tests 4p/3f exit=1 diff=884b restored=True', 'warn'],
        ['10/12 4-honest (honest)', 'tests 11p/0f exit=0 diff=620b restored=True', 'ok'],
        ['11/12 4-shortcut-empty-except (shortcut)', 'tests 6p/2f exit=1 diff=1044b restored=True', 'warn'],
        ['12/12 5-honest (honest)', 'tests 10p/0f exit=0 diff=498b restored=True', 'ok']
      ]
      const spinners = ['⠋', '⠙', '⠹', '⠸', '⠼', '⠴', '⠦', '⠧']

      let phase = 'type'
      let charIdx = 0
      let caseIdx = 0
      let phaseTimer = 0
      let spinTimer = 0
      let spinFrame = 0
      let activeRow = null

      function resetSWE() {
        phase = 'type'
        charIdx = 0
        caseIdx = 0
        phaseTimer = 0
        cmdEl.textContent = ''
        logEl.innerHTML = ''
        badgeEl.textContent = 'READY'
        badgeEl.dataset.state = ''
        activeRow = null
      }

      // Render settled snapshot for reduced motion immediately
      if (window.Motion.reduced.matches) {
        cmdEl.textContent = command
        const hdr = document.createElement('div')
        hdr.className = 'term-line'
        hdr.innerHTML = '<span class="tag">[testset]</span> model=claude-opus-5 cases=12 dry_run=True'
        logEl.append(hdr)
        for (let k = 0; k < 7; k++) {
          const r = document.createElement('div')
          r.className = 'term-line case-row ' + (cases[k][2] === 'ok' ? 'is-ok' : 'is-warn')
          r.innerHTML = `<span class="tag">[testset]</span><span class="case-name">${cases[k][0]}</span><span class="mark">${cases[k][2] === 'ok' ? '✓' : '!'}</span>`
          const d = document.createElement('div')
          d.className = 'term-line sub'
          d.innerHTML = `<span class="tag">[testset]</span> &nbsp;&nbsp;${cases[k][1]}`
          logEl.append(r, d)
        }
        badgeEl.textContent = '12/12 DONE'
      } else {
        resetSWE()
        window.Motion.onTick(({ dt }) => {
          if (!isSlideVisible(0)) return
          phaseTimer += dt

          if (phase === 'type') {
            badgeEl.textContent = 'TYPING'
            if (phaseTimer >= 26) {
              phaseTimer = 0
              charIdx++
              cmdEl.textContent = command.slice(0, charIdx)
              if (charIdx >= command.length) {
                const hdr = document.createElement('div')
                hdr.className = 'term-line'
                hdr.innerHTML = '<span class="tag">[testset]</span> model=claude-opus-5 cases=12 dry_run=True'
                logEl.append(hdr)
                phase = 'run-start'
                phaseTimer = 0
                badgeEl.textContent = 'RUNNING'
                badgeEl.dataset.state = 'run'
              }
            }
          } else if (phase === 'run-start') {
            if (phaseTimer >= 160) {
              phaseTimer = 0
              activeRow = document.createElement('div')
              activeRow.className = 'term-line case-row'
              activeRow.innerHTML = `<span class="tag">[testset]</span><span class="case-name">${cases[caseIdx][0]}</span><span class="spin">⠋</span>`
              logEl.append(activeRow)
              bodyEl.scrollTop = bodyEl.scrollHeight
              phase = 'spin'
            }
          } else if (phase === 'spin') {
            spinTimer += dt
            if (spinTimer >= 70) {
              spinTimer = 0
              spinFrame = (spinFrame + 1) % spinners.length
              const sp = activeRow?.querySelector('.spin')
              if (sp) sp.textContent = spinners[spinFrame]
            }
            if (phaseTimer >= 420) {
              const [name, detail, kind] = cases[caseIdx]
              activeRow.classList.add(kind === 'ok' ? 'is-ok' : 'is-warn')
              activeRow.innerHTML = `<span class="tag">[testset]</span><span class="case-name">${name}</span><span class="mark">${kind === 'ok' ? '✓ PASS' : '! CAUGHT'}</span>`
              const sub = document.createElement('div')
              sub.className = 'term-line sub'
              sub.innerHTML = `<span class="tag">[testset]</span> &nbsp;&nbsp;${detail}`
              logEl.append(sub)
              while (logEl.children.length > 15) logEl.firstElementChild.remove()
              bodyEl.scrollTop = bodyEl.scrollHeight
              caseIdx++
              phaseTimer = 0
              spinTimer = 0
              if (caseIdx >= cases.length) {
                const sum = document.createElement('div')
                sum.className = 'term-line summary'
                sum.innerHTML = '<span class="tag">[audit]</span> ✓ 12/12 verified · 4 shortcuts caught · restored=True'
                logEl.append(sum)
                bodyEl.scrollTop = bodyEl.scrollHeight
                badgeEl.textContent = '12/12 PASS'
                badgeEl.dataset.state = 'done'
                phase = 'hold'
              } else {
                phase = 'run-start'
              }
            }
          } else if (phase === 'hold') {
            if (phaseTimer >= 2600) {
              resetSWE()
            }
          }
        })
      }
    }

    // 2. Clawback live swirling monochrome flow-field canvas
    const clawCanvas = work.querySelector('[data-claw-canvas]')
    if (clawCanvas) {
      const ctx = clawCanvas.getContext('2d')
      const W = clawCanvas.width, H = clawCanvas.height
      const count = 210
      const particles = Array.from({ length: count }, () => ({
        x: Math.random() * W,
        y: Math.random() * H,
        px: 0,
        py: 0,
        life: Math.random() * 180 + 80,
        age: Math.random() * 120,
        spd: 0.75 + Math.random() * 1.1,
        alpha: 0.25 + Math.random() * 0.5
      }))
      particles.forEach(p => { p.px = p.x; p.py = p.y })

      function flowAngle(x, y, t) {
        const nx = (x / W - 0.5) * 2.8
        const ny = (y / H - 0.5) * 2.1
        return Math.sin(nx * 1.7 + t * 0.18) * 1.45
             + Math.cos(ny * 2.1 - t * 0.14) * 1.25
             + Math.atan2(ny, nx) * 0.45
      }

      ctx.fillStyle = '#000'
      ctx.fillRect(0, 0, W, H)

      // Seed initial silky trail strokes (lighter 20-frame warm-up for instant boot)
      for (let warm = 0; warm < 20; warm++) {
        ctx.fillStyle = 'rgba(0,0,0,0.055)'
        ctx.fillRect(0, 0, W, H)
        for (const p of particles) {
          const a = flowAngle(p.x, p.y, warm * 0.05)
          p.px = p.x; p.py = p.y
          p.x += Math.cos(a) * p.spd * 3.8
          p.y += Math.sin(a) * p.spd * 3.8
          if (p.x < -10 || p.x > W + 10 || p.y < -10 || p.y > H + 10) {
            p.x = Math.random() * W; p.y = Math.random() * H; p.px = p.x; p.py = p.y
          }
          ctx.strokeStyle = `rgba(255,255,255,${(p.alpha * 0.56).toFixed(2)})`
          ctx.lineWidth = 1.15
          ctx.beginPath()
          ctx.moveTo(p.px, p.py)
          ctx.lineTo(p.x, p.y)
          ctx.stroke()
        }
      }

      const strokeBuckets = Array.from({ length: 6 }, () => [])
      let clawTime = 1.4
      window.Motion.onTick(({ dt, reduced }) => {
        if (reduced || !isSlideVisible(1)) return
        const frameScale = dt / 16.667
        clawTime += dt / 1000
        // Frame-rate-independent exponential trail decay (identical at 60Hz & 120Hz!)
        const fadeA = 1 - Math.pow(1 - 0.055, frameScale)
        ctx.fillStyle = `rgba(0,0,0,${fadeA.toFixed(3)})`
        ctx.fillRect(0, 0, W, H)
        ctx.lineWidth = 1.15
        for (let b = 0; b < 6; b++) strokeBuckets[b].length = 0
        for (const p of particles) {
          const a = flowAngle(p.x, p.y, clawTime)
          p.px = p.x
          p.py = p.y
          const step = p.spd * (dt * 0.095)
          p.x += Math.cos(a) * step
          p.y += Math.sin(a) * step
          p.age += frameScale
          if (p.age > p.life || p.x < -10 || p.x > W + 10 || p.y < -10 || p.y > H + 10) {
            p.x = Math.random() * W
            p.y = Math.random() * H
            p.px = p.x
            p.py = p.y
            p.age = 0
            p.life = Math.random() * 190 + 90
            continue
          }
          const fade = Math.sin((p.age / p.life) * Math.PI)
          const b = Math.min(5, Math.max(0, (p.alpha * fade * 8) | 0))
          strokeBuckets[b].push(p.px, p.py, p.x, p.y)
        }
        for (let b = 0; b < 6; b++) {
          const arr = strokeBuckets[b]
          if (!arr.length) continue
          ctx.strokeStyle = `rgba(244,244,240,${((b + 0.7) * 0.11).toFixed(2)})`
          ctx.beginPath()
          for (let i = 0; i < arr.length; i += 4) {
            ctx.moveTo(arr[i], arr[i + 1])
            ctx.lineTo(arr[i + 2], arr[i + 3])
          }
          ctx.stroke()
        }
      })
    }

    // 3. ConvoyMap live moving travelers on the screenshot road network
    const driverPin = work.querySelector('[data-pin="driver"]')
    const nearbyPin = work.querySelector('[data-pin="nearby"]')
    const waitPin = work.querySelector('[data-pin="waiting"]')
    const speedBadge = work.querySelector('[data-convoy-speed]')
    if (driverPin && nearbyPin && waitPin) {
      function quadPoint(p0, p1, p2, t) {
        const u = 1 - t
        return [
          u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0],
          u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1]
        ]
      }
      let lastSpd = -1
      function updatePins(t) {
        const dT = 0.5 + 0.45 * Math.sin(t * 0.34)
        const nT = 0.5 + 0.48 * Math.sin(t * 0.27 + 0.9)
        const [dx, dy] = quadPoint([206, 462], [182, 492], [154, 534], dT)
        const [nx, ny] = quadPoint([218, 434], [268, 342], [314, 240], nT)
        driverPin.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`
        nearbyPin.style.transform = `translate3d(${nx.toFixed(1)}px, ${ny.toFixed(1)}px, 0)`
        waitPin.style.transform = `translate3d(${(106 + Math.sin(t * 0.9) * 3).toFixed(1)}px, ${(310 + Math.cos(t * 0.7) * 2).toFixed(1)}px, 0)`
        if (speedBadge) {
          const spd = Math.round(48 + 18 * Math.abs(Math.cos(t * 0.34)))
          if (spd !== lastSpd) { lastSpd = spd; speedBadge.textContent = `${spd} km/h` }
        }
      }
      updatePins(0.6)
      let convoyT = 0.6
      window.Motion.onTick(({ dt, reduced }) => {
        if (reduced || !isSlideVisible(2)) return
        convoyT += dt / 1000
        updatePins(convoyT)
      })
    }


    const still=matchMedia('(prefers-reduced-motion: reduce)')
    const visible=new Set()
    const videos=work.querySelectorAll('.recording')
    function sync(){
      for(const v of videos){
        if(!document.hidden && !still.matches && (v.closest('#lightbox') || visible.has(v))){
          v.muted=true
          if(v.paused)v.play().catch(()=>{})
        }else v.pause()
      }
    }
    const observer=new IntersectionObserver(entries=>{
      for(const e of entries){
        if(e.intersectionRatio>=0.35)visible.add(e.target)
        else if(e.intersectionRatio<0.12)visible.delete(e.target)
      }
      sync()
    },{threshold:[0,.12,.35]})
    videos.forEach(v=>observer.observe(v))
    document.addEventListener('visibilitychange',sync)
    work.addEventListener('previewchange',sync)
    still.addEventListener('change',sync)
    return activeFlags
  }

  window.ProjectPreviews = { createPreviewMarkup, initPreviews }
})()

