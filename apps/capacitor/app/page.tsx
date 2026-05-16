'use client'

import dynamic from 'next/dynamic'

const MathGame = dynamic(() => import('@/components/math-game'), {
  ssr: false,
  loading: () => (
    <div className="relative w-screen h-[100dvh] flex items-center justify-center" style={{ background: 'linear-gradient(180deg, #1dd3d3 0%, #14b8b8 100%)' }}>
      <p className="text-white text-xl font-bold">Loading...</p>
    </div>
  ),
})

export default function Home() {
  return (
    <main className="relative h-[100dvh] w-screen overflow-hidden">
      <MathGame />
    </main>
  )
}
