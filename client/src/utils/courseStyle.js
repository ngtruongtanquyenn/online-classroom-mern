export const SERVER_URL = 'http://localhost:5000';

const COVER_PALETTES = [
  { bg: 'bg-[#0f2942]', accent: 'bg-blue-400/20', badge: 'bg-white/15 text-white' },
  { bg: 'bg-[#1e3a5f]', accent: 'bg-sky-300/20', badge: 'bg-white/15 text-white' },
  { bg: 'bg-[#153e3b]', accent: 'bg-teal-300/20', badge: 'bg-white/15 text-white' },
  { bg: 'bg-[#2b2d42]', accent: 'bg-slate-300/20', badge: 'bg-white/15 text-white' },
  { bg: 'bg-[#3b2f2f]', accent: 'bg-amber-300/20', badge: 'bg-white/15 text-white' },
  { bg: 'bg-[#1f305e]', accent: 'bg-blue-300/20', badge: 'bg-white/15 text-white' },
];

export function getCourseCoverStyle(category = '') {
  let hash = 0;
  for (let i = 0; i < category.length; i += 1) {
    hash = category.charCodeAt(i) + ((hash << 5) - hash);
  }
  const index = Math.abs(hash) % COVER_PALETTES.length;
  return COVER_PALETTES[index];
}

export function getYouTubeEmbedUrl(url = '') {
  if (!url) return null;
  const match = url.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/
  );
  return match ? `https://www.youtube.com/embed/${match[1]}` : null;
}

export function getRoleLabel(role) {
  if (role === 'admin') return 'Quản trị viên';
  if (role === 'teacher') return 'Giảng viên';
  return 'Sinh viên';
}
