'use client'

import MouseFollower from '@/lib/components/MouseFollower'
import CountryButton from '@/lib/components/CountryButton'
import HudMenu from '@/lib/components/HudMenu'
import Image from 'next/image'

export default function ClientWrapper({ children }) {

  const handleCountry = (countryCode) => {
    console.log("country = ", countryCode)
    localStorage.setItem("shipping_country", countryCode)
  }

  return (
    <div className='overscroll-none'>
      <div className="fixed top-0 right-0 h-screen w-[50%] z-[-10] pointer-events-none">
        <Image
          src="/images/gimpedit-3.webp"
          alt="sigil"
          fill
          className="object-fill opacity-40"
          priority
          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
        />
      </div>
      <div className="fixed top-0 left-0 h-screen w-[50%] z-[-10] pointer-events-none">
        <Image
          src="/images/gimpedit-4.webp"
          alt="sigil2"
          fill
          className="object-fill opacity-40"
          priority
          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
        />
      </div>
      <MouseFollower />
      <CountryButton onCountrySelect={handleCountry} className='absolute top-4 right-4 z-1' />
      <HudMenu />
      <Image 
        src="/images/Components/corner.png"
        alt="corner sigil"
        className="absolute z-[0] top-1 right-[-5] h-auto"
        priority
        width = {120}
        height = {100}
      />
      {children}
    </div>
  )
}
