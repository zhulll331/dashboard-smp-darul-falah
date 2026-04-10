import { format, formatDistanceToNow, isToday, isYesterday } from 'date-fns'
import { id } from 'date-fns/locale'

export function formatDate(date, pattern = 'dd MMM yyyy') {
  if (!date) return '-'
  const d = date?.toDate ? date.toDate() : new Date(date)
  return format(d, pattern, { locale: id })
}

export function formatDateTime(date) {
  if (!date) return '-'
  const d = date?.toDate ? date.toDate() : new Date(date)
  return format(d, 'dd MMM yyyy, HH:mm', { locale: id })
}

export function formatTimeAgo(date) {
  if (!date) return ''
  const d = date?.toDate ? date.toDate() : new Date(date)
  return formatDistanceToNow(d, { addSuffix: true, locale: id })
}

export function formatRelativeDay(date) {
  if (!date) return '-'
  const d = date?.toDate ? date.toDate() : new Date(date)
  if (isToday(d)) return 'Hari ini'
  if (isYesterday(d)) return 'Kemarin'
  return format(d, 'dd MMM yyyy', { locale: id })
}

export function formatNumber(num) {
  if (num == null) return '0'
  return new Intl.NumberFormat('id-ID').format(num)
}

export function formatPercentage(value, total) {
  if (!total) return '0%'
  return `${Math.round((value / total) * 100)}%`
}

export function getInitials(name) {
  if (!name) return '?'
  return name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2)
}

export function truncateText(text, maxLength = 50) {
  if (!text) return ''
  return text.length > maxLength ? text.slice(0, maxLength) + '...' : text
}
