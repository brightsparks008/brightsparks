"use client"

import { useCallback, useRef, useState } from "react"
import { AnimatePresence, motion } from "framer-motion"
import Image from "next/image"
import { ArrowLeft, Star, Check, ShoppingCart } from "lucide-react"
import type { LearnerStoreState, ShopItem } from "@/lib/hybrid/types"

interface FlyingItem {
  image: string
  name: string
  fromX: number
  fromY: number
  toX: number
  toY: number
}

interface BrightStoreModalProps {
  isOpen: boolean
  isShopOpen: boolean
  storeState: LearnerStoreState | null
  isLoading: boolean
  storeError: string | null
  isPurchasing: boolean
  bagButtonRef?: React.RefObject<HTMLButtonElement | null>
  onClose: () => void
  onOpenShop: () => void
  onCloseShop: () => void
  onPurchase: (shopItemId: string) => Promise<void>
}

function PointsBadge({ balance }: { balance: number }) {
  return (
    <div className="flex items-center gap-1.5 rounded-full border-2 border-amber-300 bg-amber-100 px-3.5 py-1.5">
      <Star className="h-4 w-4 fill-amber-500 text-amber-500" />
      <span className="text-base font-black text-amber-700">{balance.toLocaleString()}</span>
    </div>
  )
}

function EmptyBag({ onOpenShop }: { onOpenShop: () => void }) {
  return (
    <div className="flex flex-col items-center gap-4 py-12 text-center">
      <div className="relative h-20 w-20 opacity-40">
        <Image src="/images/bag.png" alt="empty bag" fill className="object-contain" sizes="80px" />
      </div>
      <div>
        <p className="text-base font-black text-slate-500">Your bag is empty!</p>
        <p className="mt-1 text-sm font-semibold text-slate-400">Visit the shop to collect toys</p>
      </div>
      <button
        type="button"
        onClick={onOpenShop}
        className="flex items-center gap-1.5 rounded-lg bg-amber-500 px-4 py-2 text-sm font-black text-white active:scale-95"
      >
        <ShoppingCart className="h-4 w-4" />
        Go to Shop
      </button>
    </div>
  )
}

function BagView({
  storeState,
  onOpenShop,
}: {
  storeState: LearnerStoreState
  onOpenShop: () => void
}) {
  const ownedItems = storeState.shopItems.filter((item) =>
    storeState.ownedItemIds.includes(item.id)
  )

  if (ownedItems.length === 0) {
    return <EmptyBag onOpenShop={onOpenShop} />
  }

  return (
    <div className="grid grid-cols-2 gap-3">
      {ownedItems.map((item) => (
        <div
          key={item.id}
          className="flex flex-col items-center gap-2 rounded-xl border-2 border-green-200 bg-green-50 p-3"
        >
          <div className="relative h-24 w-24">
            <Image
              src={item.image}
              alt={item.name}
              fill
              className="object-contain drop-shadow-sm"
              sizes="96px"
            />
          </div>
          <p className="text-center text-sm font-black leading-tight text-slate-800">{item.name}</p>
          <div className="flex items-center gap-1 rounded-md bg-green-200 px-2 py-0.5">
            <Check className="h-3 w-3 text-green-700" strokeWidth={3} />
            <span className="text-[11px] font-black text-green-700">Owned!</span>
          </div>
        </div>
      ))}
    </div>
  )
}

function ShopView({
  storeState,
  isPurchasing,
  storeError,
  cardRefs,
  onPurchase,
}: {
  storeState: LearnerStoreState
  isPurchasing: boolean
  storeError: string | null
  cardRefs: React.RefObject<Map<string, HTMLDivElement>>
  onPurchase: (item: ShopItem) => void
}) {
  if (storeState.shopItems.length === 0) {
    return (
      <p className="py-10 text-center text-sm font-semibold text-slate-400">
        No toys available yet.
      </p>
    )
  }

  return (
    <div className="flex flex-col gap-3">
      {storeError && (
        <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-600">
          {storeError}
        </p>
      )}
      <div className="grid grid-cols-2 gap-3">
        {storeState.shopItems.map((item) => {
          const isOwned = storeState.ownedItemIds.includes(item.id)
          const canAfford = storeState.pointsBalance >= item.points
          const isDisabled = isOwned || !canAfford || isPurchasing

          return (
            <div
              key={item.id}
              ref={(el) => {
                if (el) cardRefs.current.set(item.id, el)
                else cardRefs.current.delete(item.id)
              }}
              className={[
                "relative flex flex-col items-center gap-2 rounded-xl border-2 p-3 transition-colors",
                isOwned
                  ? "border-green-200 bg-green-50"
                  : "border-slate-200 bg-white",
              ].join(" ")}
            >
              {/* Owned ribbon */}
              {isOwned && (
                <div className="absolute -top-2.5 left-1/2 z-10 -translate-x-1/2 rounded-full border border-green-300 bg-green-500 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wide text-white shadow-sm">
                  Got it!
                </div>
              )}

              {/* Image */}
              <div className="relative h-24 w-24">
                <Image
                  src={item.image}
                  alt={item.name}
                  fill
                  className="object-contain drop-shadow-sm"
                  sizes="96px"
                />
              </div>

              {/* Name */}
              <p className="text-center text-sm font-black leading-tight text-slate-800">
                {item.name}
              </p>

              {/* Price */}
              <div className="flex items-center gap-1 rounded-md bg-amber-100 px-2 py-0.5">
                <Star className="h-3 w-3 fill-amber-500 text-amber-500" />
                <span className="text-xs font-black text-amber-700">
                  {item.points.toLocaleString()}
                </span>
              </div>

              {/* Buy button */}
              {!isOwned && (
                <button
                  type="button"
                  disabled={isDisabled}
                  onClick={() => onPurchase(item)}
                  className={[
                    "w-full rounded-lg py-2 text-sm font-black transition-all active:scale-95",
                    canAfford && !isPurchasing
                      ? "bg-green-600 text-white shadow-sm"
                      : "bg-slate-100 text-slate-400",
                    isDisabled && !isPurchasing ? "opacity-60" : "",
                  ].join(" ")}
                >
                  {isPurchasing ? "..." : canAfford ? "Get!" : "Need more ⭐"}
                </button>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

export function BrightStoreModal({
  isOpen,
  isShopOpen,
  storeState,
  isLoading,
  storeError,
  isPurchasing,
  bagButtonRef,
  onClose,
  onOpenShop,
  onCloseShop,
  onPurchase,
}: BrightStoreModalProps) {
  const view = isShopOpen ? "shop" : "bag"
  const cardRefs = useRef<Map<string, HTMLDivElement>>(new Map())
  const [flyingItem, setFlyingItem] = useState<FlyingItem | null>(null)

  const handlePurchase = useCallback(
    async (item: ShopItem) => {
      const cardEl = cardRefs.current.get(item.id)
      const bagEl = bagButtonRef?.current
      if (cardEl && bagEl) {
        const cardRect = cardEl.getBoundingClientRect()
        const bagRect = bagEl.getBoundingClientRect()
        setFlyingItem({
          image: item.image,
          name: item.name,
          fromX: cardRect.left + cardRect.width / 2,
          fromY: cardRect.top + cardRect.height / 2,
          toX: bagRect.left + bagRect.width / 2,
          toY: bagRect.top + bagRect.height / 2,
        })
      }
      await onPurchase(item.id)
    },
    [bagButtonRef, onPurchase]
  )

  return (
    <>
      {/* Flying item overlay — fixed, full-screen, pointer-events-none */}
      <AnimatePresence>
        {flyingItem && (
          <motion.div
            key="fly-item"
            style={{
              position: "fixed",
              left: flyingItem.fromX - 30,
              top: flyingItem.fromY - 30,
              width: 60,
              height: 60,
              zIndex: 9999,
              pointerEvents: "none",
            }}
            initial={{ x: 0, y: 0, scale: 1, opacity: 1, rotate: 0 }}
            animate={{
              x: flyingItem.toX - flyingItem.fromX,
              y: [0, -40, flyingItem.toY - flyingItem.fromY],
              scale: [1, 0.9, 0.25],
              opacity: [1, 1, 0],
              rotate: [0, -15, 10],
            }}
            transition={{
              duration: 0.65,
              times: [0, 0.35, 1],
              ease: "easeInOut",
            }}
            onAnimationComplete={() => setFlyingItem(null)}
          >
            <Image
              src={flyingItem.image}
              alt={flyingItem.name}
              fill
              className="object-contain drop-shadow-lg"
              sizes="60px"
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modal sheet */}
      <AnimatePresence>
        {isOpen && (
          <>
            {/* Backdrop */}
            <motion.div
              key="store-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              className="absolute inset-0 z-50 bg-black/40"
              onClick={onClose}
            />

            {/* Bottom sheet */}
            <motion.div
              key="store-sheet"
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", stiffness: 320, damping: 30 }}
              className="absolute bottom-0 left-0 right-0 z-50 flex max-h-[88dvh] flex-col overflow-hidden rounded-t-2xl bg-white/85 backdrop-blur-xl"
            >
              {/* Drag handle */}
              <div className="flex justify-center pt-3 pb-1">
                <div className="h-1 w-10 rounded-full bg-slate-200" />
              </div>

              {/* Header — changes colour by view */}
              <div
                className={[
                  "flex items-center gap-2 border-b px-4 py-3 transition-colors",
                  view === "shop"
                    ? "border-amber-200 bg-amber-50"
                    : "border-slate-100 bg-white",
                ].join(" ")}
              >
                {view === "shop" && (
                  <button
                    type="button"
                    onClick={onCloseShop}
                    className="rounded-md p-1 text-amber-700 active:scale-95"
                    aria-label="Back to bag"
                  >
                    <ArrowLeft className="h-4 w-4" />
                  </button>
                )}

                {/* Icon + title */}
                {view === "bag" ? (
                  <div className="relative h-6 w-6 shrink-0">
                    <Image
                      src="/images/bag.png"
                      alt="bag"
                      fill
                      className="object-contain"
                      sizes="24px"
                    />
                  </div>
                ) : (
                  <ShoppingCart className="h-5 w-5 shrink-0 text-amber-600" />
                )}

                <h2
                  className={[
                    "flex-1 text-xl font-black",
                    view === "shop" ? "text-amber-900" : "text-slate-800",
                  ].join(" ")}
                >
                  {view === "shop" ? "Toy Store" : "My Bag"}
                </h2>

                {/* Points balance */}
                {storeState && <PointsBadge balance={storeState.pointsBalance} />}

                {/* Shop shortcut from bag */}
                {view === "bag" && (
                  <button
                    type="button"
                    onClick={onOpenShop}
                    className="ml-1 flex items-center gap-1.5 rounded-full bg-amber-500 px-4 py-2 text-sm font-black text-white active:scale-95"
                  >
                    <ShoppingCart className="h-4 w-4" />
                    Shop
                  </button>
                )}

                <button
                  type="button"
                  onClick={onClose}
                  className="ml-1 rounded-md px-2 py-1 text-xs font-semibold text-slate-400 active:scale-95"
                >
                  Done
                </button>
              </div>

              {/* Body */}
              <div
                className={[
                  "flex-1 overflow-y-auto px-4 py-4",
                  view === "shop" ? "bg-amber-50/30" : "bg-white",
                ].join(" ")}
              >
                {isLoading && !storeState ? (
                  <div className="flex items-center justify-center py-16">
                    <motion.div
                      className="h-7 w-7 rounded-full border-2 border-amber-200 border-t-amber-500"
                      animate={{ rotate: 360 }}
                      transition={{ duration: 0.9, repeat: Infinity, ease: "linear" }}
                    />
                  </div>
                ) : storeState ? (
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={view}
                      initial={{ opacity: 0, x: view === "shop" ? 24 : -24 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: view === "shop" ? -24 : 24 }}
                      transition={{ duration: 0.18 }}
                    >
                      {view === "bag" ? (
                        <BagView storeState={storeState} onOpenShop={onOpenShop} />
                      ) : (
                        <ShopView
                          storeState={storeState}
                          isPurchasing={isPurchasing}
                          storeError={storeError}
                          cardRefs={cardRefs}
                          onPurchase={handlePurchase}
                        />
                      )}
                    </motion.div>
                  </AnimatePresence>
                ) : (
                  <p className="py-10 text-center text-sm font-semibold text-slate-400">
                    {storeError ?? "Could not load store."}
                  </p>
                )}
              </div>

              {/* Bottom safe area */}
              <div className="h-[env(safe-area-inset-bottom,0px)]" />
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  )
}
