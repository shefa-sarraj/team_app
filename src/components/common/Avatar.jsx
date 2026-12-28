/**
 * Avatar — a person's initials in a colored circle.
 *
 * Props:
 *   - name : string    "Lena Ortiz" -> "LO"
 *   - size : 'sm' | 'md'   (default 'sm')
 *
 * The name picks one of a small, fixed set of soft colors deterministically,
 * so the same person gets the same chip on every card and in the sidebar.
 */

const AVATAR_COLORS = [
  'bg-saffron-200 text-saffron-700 dark:bg-saffron-400/20 dark:text-saffron-300',
  'bg-leaf-300/50 text-leaf-700 dark:bg-leaf-500/20 dark:text-leaf-300',
  'bg-sky-100 text-sky-700 dark:bg-sky-400/15 dark:text-sky-300',
  'bg-rose-100 text-rose-700 dark:bg-rose-400/15 dark:text-rose-300',
  'bg-violet-100 text-violet-700 dark:bg-violet-400/15 dark:text-violet-300',
  'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200',
]

const SIZES = {
  sm: 'h-6 w-6 text-[10px]',
  md: 'h-7 w-7 text-[11px]',
}

function getInitials(name = '') {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0] ?? '')
    .join('')
}

function avatarColor(name = '') {
  let hash = 0
  for (let i = 0; i < name.length; i += 1) {
    hash = (hash * 31 + name.charCodeAt(i)) >>> 0
  }
  return AVATAR_COLORS[hash % AVATAR_COLORS.length]
}

function Avatar({ name, size = 'sm' }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-semibold uppercase ${SIZES[size]} ${avatarColor(name)}`}
    >
      {getInitials(name)}
    </span>
  )
}

export default Avatar
