import { useEffect, useState } from 'react'
import { useAppSelector } from '../../app/hooks'
import { selectAccessToken, useCurrentUserQuery } from '../auth'
import { HomeIcon } from './HomeGraphics'

function loadFavorites(favoriteKey: string): string[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(favoriteKey) ?? '[]')
    return Array.isArray(saved) ? saved.filter((value): value is string => typeof value === 'string') : []
  } catch {
    return []
  }
}

export function useFavorites() {
  const token = useAppSelector(selectAccessToken)
  const { data: user } = useCurrentUserQuery(undefined, { skip: !token })
  const key = user ? `gowhere.home.favorites.${user.subject}` : 'gowhere.home.favorites'
  const [saved, setSaved] = useState(() => ({ key, items: loadFavorites(key) }))
  if (saved.key !== key) setSaved({ key, items: loadFavorites(key) })

  useEffect(() => {
    try { localStorage.setItem(saved.key, JSON.stringify(saved.items)) } catch { /* Use memory only. */ }
  }, [saved])

  function toggleFavorite(id: string) {
    setSaved(({ key, items }) => ({
      key, items: items.includes(id) ? items.filter((item) => item !== id) : [...items, id],
    }))
  }

  return { favorites: saved.items, toggleFavorite }
}

export function FavoriteButton({ label, saved, onClick }: { label: string; saved: boolean; onClick: () => void }) {
  return <button type="button" className="home-heart" aria-label={`Yêu thích ${label}`} aria-pressed={saved} onClick={onClick}>
    <HomeIcon name="heart" />
  </button>
}
