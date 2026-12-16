const slides = [...document.querySelectorAll('section')]
const main = document.querySelector('main')
const picker = document.querySelector('select')
const prev = document.querySelector('#prev')
const next = document.querySelector('#next')
const full = document.querySelector('#full')
const gallery = document.querySelector('#gallery')
const thumbs = document.querySelector('#thumbnails')
const grid = document.querySelector('#grid')
const failure = document.querySelector('#failure')
document.querySelector('#open-failure').onclick = () => failure.showModal()
failure.onclick = event => {
  if (event.target === failure) failure.close()
}
const number = n => String(n).padStart(2, '0')
let index = 0
const overview = document.querySelector('#overview')
const overviewIndex = slides.indexOf(overview)
const projectLinks = [...overview.querySelectorAll('a')]
const projectStarts = slides.filter(slide => slide.classList.contains('project-start'))
const returnLink = document.createElement('a')
returnLink.className = 'project-return'
returnLink.textContent = 'Projects'
returnLink.href = '#' + (overviewIndex + 1)
returnLink.setAttribute('aria-label','Back to project overview')
document.querySelector('header .brand').after(returnLink)
projectLinks.forEach((link, i) => {
  link.href = '#' + (slides.indexOf(projectStarts[i]) + 1)
})
// Give the PDF renderer internal destinations without changing live slide URLs.
window.addEventListener('beforeprint', () => {
  projectStarts.forEach(slide => { slide.id = String(slides.indexOf(slide) + 1) })
  document.querySelectorAll('main img').forEach(image => { image.loading = 'eager' })
})
window.addEventListener('afterprint', () => {
  projectStarts.forEach(slide => slide.removeAttribute('id'))
})

slides.forEach((slide, i) => {
  const project = slide.classList.contains('project-start')
  const label = project ? slide.querySelector('small').textContent + ' · ' : ''
  picker.add(new Option(number(i+1) + '  ' + label + slide.dataset.title, i))
})
function show(n) {
  index = Math.min(slides.length-1, Math.max(0, n))
  slides.forEach((slide, i) => { slide.hidden = index !== i })
  returnLink.hidden = index <= overviewIndex || slides[index].classList.contains('cover')
  picker.selectedIndex = index
  prev.disabled = index === 0
  next.disabled = index === slides.length-1
  document.querySelector('output').value = number(index+1) + ' / ' + number(slides.length)
  document.querySelector('footer').style.setProperty('--progress', (index+1)/slides.length*100 + '%')
  document.title = slides[index].dataset.title + ' — Yu-Hsuan Chi'
  main.scrollTop = 0
  history.replaceState(null, '', '#' + (index+1))
}
picker.onchange = () => {
  show(picker.selectedIndex)
  picker.blur()
}
prev.onclick = () => show(index-1)
next.onclick = () => show(index+1)
grid.onclick = () => {
  if (!thumbs.children.length) {
    slides.forEach((slide, i) => {
      const button = document.createElement('button')
      const image = new Image()
      image.src = 'assets/images/thumbnails/' + number(i+1) + '.webp'
      image.alt = ''
      button.append(image, number(i+1) + '  ' + slide.dataset.title)
      button.onclick = () => {
        gallery.close()
        show(i)
      }
      thumbs.append(button)
    })
  }
  thumbs.querySelector('[aria-current]')?.removeAttribute('aria-current')
  const active = thumbs.children[index]
  active.setAttribute('aria-current', 'page')
  gallery.showModal()
  active.focus()
  active.scrollIntoView({block:'nearest'})
}
gallery.onclick = e => {
  if (e.target === gallery) gallery.close()
}
gallery.onkeydown = e => {
  if (e.key.toLowerCase() === 'g') gallery.close()
}
full.hidden = !document.fullscreenEnabled
full.onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  } catch { full.hidden = true }
}
document.onfullscreenchange = () => {
  const title = document.fullscreenElement ? 'Exit full screen' : 'Full screen'
  full.title = title + ' (F)'
  full.setAttribute('aria-label', title)
}
document.addEventListener('keydown', e => {
  if (document.querySelector('dialog[open]') || e.target === picker || e.altKey || e.metaKey || e.ctrlKey) return
  switch (e.key) {
    case 'g': case 'G': grid.click(); break
    case 'ArrowLeft': case 'PageUp': show(index-1); break
    case 'ArrowRight': case 'PageDown': show(index+1); break
    case ' ':
      if (e.target.closest('button, a')) return
      show(index+1); break
    case 'Home': show(0); break
    case 'End': show(slides.length-1); break
    case 'f': case 'F': if (!full.hidden) full.click(); break
    case 'Escape': if (!document.fullscreenElement) location.href = 'index.html'; break
    default: return
  }
  e.preventDefault()
})
let start
main.addEventListener('touchstart', e => {
  start = e.touches.length === 1 ? e.touches[0] : null
})
main.addEventListener('touchend', e => {
  if (!start) return
  const dx = e.changedTouches[0].clientX - start.clientX
  const dy = e.changedTouches[0].clientY - start.clientY
  if (Math.abs(dx) > Math.max(45, Math.abs(dy))) show(index - Math.sign(dx))
  start = null
})
function fromHash() { show(parseInt(location.hash.slice(1),10)-1 || 0) }
window.addEventListener('hashchange', fromHash)
fromHash()

// Each cell represents one pixel. Two filter passes each consume a one-pixel border.
const tile = document.querySelector('.tile')
for (let y=0; y<12; y++) {
  for (let x=0; x<36; x++) {
    const cell = document.createElement('span')
    const border = Math.min(x,35-x,y,11-y)
    cell.className = border===0 ? 'edge' : border===1 ? 'middle' : ''
    tile.append(cell)
  }
}
