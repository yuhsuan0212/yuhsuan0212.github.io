const menu = document.querySelector('#menu')
const nav = document.querySelector('nav')
function toggleMenu(open) {
  nav.classList.toggle('open', open)
  menu.setAttribute('aria-expanded', String(open))
}
menu.onclick = () => toggleMenu(!nav.classList.contains('open'))
nav.onclick = () => toggleMenu(false)
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') toggleMenu(false)
})
