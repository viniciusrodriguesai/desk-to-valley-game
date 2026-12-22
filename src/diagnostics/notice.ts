export function webglNotice() {
  const alert = document.querySelector<HTMLElement>('[role=alert]')!
  alert.textContent = 'WebGL 2 is unavailable or the graphics connection was lost. Enable hardware acceleration or try another browser, then reload to resume.'
  alert.hidden = false
  document.querySelector('canvas')!.hidden = true
  document.querySelectorAll('dialog').forEach(d=>d.close())
  document.getElementById('creator')!.hidden=true
  document.getElementById('hud')!.hidden = true
  document.getElementById('menu')!.hidden = true
  document.getElementById('roomCamera')!.hidden = true
}
