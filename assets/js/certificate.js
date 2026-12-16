const viewer = document.createElement('dialog')
viewer.className = 'viewer'
viewer.setAttribute('aria-label', 'ICCAD Contest 2023 certificate')
viewer.innerHTML = `
  <form method="dialog">
    <button type="button">Zoom in</button>
    <button autofocus>Close</button>
  </form>
  <div class="scan" tabindex="0">
    <img alt="Taiwan Ministry of Education certificate for Yu-Hsuan Chi, Second Place for High Excellence in the memory hard repair division, ICCAD Contest 2023">
  </div>`
document.body.append(viewer)
const scan = viewer.querySelector('.scan')
const zoom = viewer.querySelector('button')
zoom.onclick = () => {
  const enlarged = scan.classList.toggle('zoomed')
  zoom.textContent = enlarged ? 'Fit to screen' : 'Zoom in'
  scan.scrollLeft = (scan.scrollWidth - scan.clientWidth) / 2
  scan.scrollTop = 0
}
viewer.onclick = event => {
  if (event.target === viewer) viewer.close()
}
for (const link of document.querySelectorAll('.certificate, .certificate-link')) {
  link.setAttribute('aria-haspopup', 'dialog')
  link.onclick = event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    scan.classList.remove('zoomed')
    zoom.textContent = 'Zoom in'
    scan.querySelector('img').src = link.href
    viewer.showModal()
  }
}
