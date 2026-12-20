// Seeded scenery keeps the silhouette stable across resizes and reloads.
export function drawSky() {
  let seed = 126
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647
  const sky = document.getElementById('sky')!
  let art = ''
  for (let i = 0; i < 175; i++) {
    const x = random()*1600, y = random()*730, s = random()
    art += i % 13 === 0
      ? `<path transform="translate(${x} ${y})" fill="#ffdfac" d="M0-5L1  -1L4 0L1 1L0 5L-1 1L-4 0L-1-1Z"/>`
      : `<circle cx="${x}" cy="${y}" r="${s*1.5+.4}" fill="white" opacity="${s*.65+.12}"/>`
  }
  for (const [layer, color] of ['#414875','#2d365e','#202a4d','#121d39'].entries()) {
    let line = ''
    for (let x = -30; x <= 1640; x += 6) {
      const y = 684 + layer*78 + 48*Math.sin(x/130+layer*2) - 120*Math.abs(x-800)/800 + random()*6
      line += `L${x} ${y}`
      if (layer > 0) {
        const h = (random()**3+.18) * (layer**2*12+9)
        art += `<path fill="${color}" transform="translate(${x} ${y+12}) scale(${h/100})" d="M0-100L-13-61L-7-64L-20-35L-12-39L-25 0H25L12-39L20-35L7-64L13-61Z"/>`
      }
    }
    art += `<path d="M-40 920${line}V920Z" fill="${color}"/>`
  }
  sky.innerHTML = `<svg width="100%" height="100%" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice">${art}</svg>`
}
