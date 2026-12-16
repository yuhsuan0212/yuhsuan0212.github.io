// A visual analogy for parallel unmasking. No model runs in the browser.
(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  // Match mark.svg without loading an external image into the canvas on file://.
  const shape = new Path2D('M44 14C40 5 33 1 24 1C9 1 1 12 1 30S9 59 24 59C34 59 41 54 45 44L34 39C32 45 29 48 24 48C17 48 14 41 14 30S17 12 24 12C29 12 32 15 34 20Z M43 2H57L67 24L77 2H91L73 37V58H61V37Z M94 2H106V24H122V2H134V58H122V36H106V58H94Z')
  document.querySelectorAll('.diffusion').forEach(setup)

  function setup(container) {
    const canvas = document.createElement('canvas')
    canvas.width = 1440
    canvas.height = 1080
    canvas.style.cssText = 'display:block;width:100%'
    canvas.setAttribute('aria-hidden','true')
    container.append(canvas)
    const ctx = canvas.getContext('2d')
    ctx.scale(2,2)
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = 'bold 11px Consolas, monospace'
    const heading = container.parentElement.querySelector('h1')
    const name = heading?.firstChild
    const letters = name?.textContent || 'Yu-Hsuan Chi'
    const points = []
    let seed = 212
    const random = () => (seed = seed * 16807 % 2147483647) / 2147483647
    const symbols = '01<>*+_?#{}'
    for (let y = -22; y <= 22; y++) {
      for (let x = -30; x <= 30; x++) {
        const inside = ctx.isPointInPath(shape, 2*(67.5+2.5*x), 2*(30+2.5*y))
        const density = Math.max(0,1-(x/31)**4-(y/23)**4)
        if (!inside && random() > density*.64) continue
        const jitter = inside ? 0 : 8
        points.push({
          x:360+x*11.5+jitter*(random()-.5),
          y:270+y*11.5+jitter*(random()-.5),
          inside, strength:inside ? .76+random()*.24 : density*(.12+.5*random()),
          size:inside ? 8.5+random()*2 : 1+random()*5,
          step:Math.floor(random()*10), kind:random(), code:Math.floor(random()*symbols.length)
        })
      }
    }
    function draw(step) {
      ctx.globalAlpha = 1
      ctx.fillStyle = getComputedStyle(document.body).backgroundColor
      ctx.fillRect(0,0,720,540)
      for (const p of points) {
        const masked = step <= p.step
        ctx.globalAlpha = masked ? .55 : p.strength
        ctx.fillStyle = masked ? '#ce602f' : '#f2511d'
        if (masked || p.kind < (p.inside ? .12 : .48)) {
          const symbol = masked ? symbols[(p.code+step)%symbols.length] : letters[p.code]
          ctx.fillText(symbol,p.x,p.y)
        } else {
          const s = p.size
          ctx.fillRect(p.x-s/2,p.y-s/2,s,s)
        }
      }
    }

    let timer
    const covers = []
    function finish() {
      clearTimeout(timer)
      covers.forEach(block => block.remove())
      covers.length = 0
      draw(10)
    }
    function play() {
      finish()
      if (reduced.matches) return
      // Measure the existing text so its kerning and selection remain intact.
      if (name) {
        const range = new Range()
        const box = heading.getBoundingClientRect()
        const order = [0,6,3,1,8,4,9,5,0,2,7,3]
        for (let i=0;i<letters.length;i++) {
          if (letters[i] === ' ') continue
          range.setStart(name,i)
          range.setEnd(name,i+1)
          const rect = range.getBoundingClientRect()
          const block = document.createElement('span')
          block.setAttribute('aria-hidden','true')
          block.style.cssText = 'position:absolute;top:8%;height:84%;background:var(--paper);pointer-events:none'
          block.style.left = rect.left-box.left-1+'px'
          block.style.width = rect.width+2+'px'
          block.style.backgroundImage = 'linear-gradient(#f2511d,#f2511d)'
          block.style.backgroundRepeat = 'no-repeat'
          block.style.backgroundPosition = 'center'
          block.style.backgroundSize = '85% 76%'
          block.dataset.step = order[i]
          heading.append(block)
          covers.push(block)
        }
      }
      let step = 0
      function advance() {
        if (step === 10) return finish()
        draw(step)
        for (const block of covers) if (+block.dataset.step < step) block.remove()
        step++
        timer = setTimeout(advance,110)
      }
      advance()
    }
    if (heading) heading.style.position = 'relative'
    const replay = document.createElement('button')
    replay.type = 'button'
    replay.textContent = '↻  Replay unmasking'
    replay.style.cssText = 'display:block;margin:-3% auto 0;padding:8px;border:0;background:none;font:13px Consolas,monospace;width:auto;height:auto;white-space:pre'
    replay.onclick = play
    container.append(replay)
    function preference() {
      replay.hidden = reduced.matches
      replay.style.display = reduced.matches ? 'none' : 'block'
      if (reduced.matches) finish()
    }
    preference()
    reduced.addEventListener('change',preference)
    window.addEventListener('beforeprint',finish)
    window.addEventListener('resize',finish)
    new IntersectionObserver(entries => {
      if (entries[0].isIntersecting) play()
      else finish()
    }).observe(container)
  }
})()


