'use client'

// full-screen wall of random characters that reshuffles every 150ms.
// it writes straight into its own element instead of using react state, so the page
// around it doesn't re-render, and only makes as many characters as fit on the screen

import { useEffect, useRef } from 'react'

const CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*()_+-=[]{}|;:,.<>?ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉﾊﾋﾌﾍﾎﾏﾐﾑﾒﾓﾔﾕﾖﾗﾘﾙﾚﾛﾜｦﾝ'
const TICK = 150

export default function MatrixBackground() {
  const ref = useRef(null)

  useEffect(() => {
    let count = 0
    // a bit more than fills the screen at 16px text (characters are about 9px wide, lines 20px)
    const measure = () => { count = Math.ceil(window.innerWidth / 8) * Math.ceil(window.innerHeight / 18) }
    const shuffle = () => {
      // skip while the tab is in the background
      if (document.hidden || !ref.current) return
      let out = ''
      for (let i = 0; i < count; i++) out += CHARS[Math.floor(Math.random() * CHARS.length)]
      ref.current.textContent = out
    }
    measure()
    shuffle()
    const timer = setInterval(shuffle, TICK)
    window.addEventListener('resize', measure)
    return () => {
      clearInterval(timer)
      window.removeEventListener('resize', measure)
    }
  }, [])

  return (
    <div className="fixed inset-0 w-full h-full overflow-hidden pointer-events-none z-[-1]">
      <div ref={ref} className="w-full h-full text-teal-700 opacity-38 text-m leading-tight break-all whitespace-pre-wrap p-2" />
    </div>
  )
}
