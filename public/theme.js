const systemTheme = matchMedia('(prefers-color-scheme: dark)')
let preference
try {
  preference = localStorage.getItem('gulovar-theme')
} catch {}
function setTheme() {
  const dark = preference ? preference === 'dark' : systemTheme.matches
  document.documentElement.dataset.theme = dark ? 'dark' : 'light'
  document
    .getElementById('theme')
    ?.setAttribute('aria-label', dark ? 'Use light theme' : 'Use dark theme')
}
setTheme()
systemTheme.addEventListener('change', setTheme)
document.addEventListener('DOMContentLoaded', () => {
  setTheme()
  document.getElementById('theme').onclick = () => {
    preference = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'
    setTheme()
    try {
      localStorage.setItem('gulovar-theme', preference)
    } catch {}
  }
})
