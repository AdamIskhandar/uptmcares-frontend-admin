const LOCALE = 'en-MY';

export const formatDate = (d) =>
	d
		? new Date(d).toLocaleDateString(LOCALE, {
				day: 'numeric',
				month: 'short',
				year: 'numeric',
			})
		: '—';

export const formatDateTime = (d) =>
	d
		? new Date(d).toLocaleString(LOCALE, {
				day: 'numeric',
				month: 'short',
				year: 'numeric',
				hour: '2-digit',
				minute: '2-digit',
				hour12: false,
			})
		: '—';

export const formatToday = () =>
	new Date().toLocaleDateString(LOCALE, {
		weekday: 'long',
		day: 'numeric',
		month: 'long',
		year: 'numeric',
	});

export function timeAgo(d) {
	if (!d) return '';
	const s = Math.floor((Date.now() - new Date(d)) / 1000);
	if (s < 60) return 'Just now';
	const m = Math.floor(s / 60);
	if (m < 60) return `${m} min ago`;
	const h = Math.floor(m / 60);
	if (h < 24) return `${h} h ago`;
	const days = Math.floor(h / 24);
	if (days === 1) return 'Yesterday';
	if (days < 7) return `${days} days ago`;
	return formatDate(d);
}

export const initials = (name = '') =>
	name
		.replace(/^(Dr|En|Pn|Cik|Prof)\.?\s+/i, '')
		.split(/\s+/)
		.filter(Boolean)
		.slice(0, 2)
		.map((w) => w[0].toUpperCase())
		.join('') || '?';

export const plural = (n, word, many = `${word}s`) =>
	`${n} ${n === 1 ? word : many}`;

export const formatSize = (bytes) =>
	bytes >= 1024 * 1024
		? `${(bytes / 1024 / 1024).toFixed(1)} MB`
		: `${Math.max(1, Math.round(bytes / 1024))} KB`;

// Resolution time, e.g. "under a day", "1 day", "2.5 days"
export const formatDays = (d) =>
	d == null
		? '—'
		: d < 1
			? 'under a day'
			: plural(Math.round(d * 10) / 10, 'day');
