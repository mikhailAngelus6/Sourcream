// Monochrome Matrix rain follows the document so scrolling never resets it.
(function setupMatrixRain() {
	if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
	const canvas = document.createElement('canvas');
	canvas.id = 'matrix-rain';
	canvas.setAttribute('aria-hidden', 'true');
	const context = canvas.getContext('2d');
	if (!context) return;
	document.body.prepend(canvas);

	const glyphs = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789@#$%&?';
	const cellWidth = 19;
	const cellHeight = 24;
	const fontSize = 11;
	let width = 0;
	let height = 0;
	let documentHeight = 0;
	let columns = [];
	let lastFrame = 0;

	function makeStream() {
		return {
			head: Math.random() * (documentHeight / cellHeight),
			speed: 0.24 + Math.random() * 0.42,
			length: 5 + Math.floor(Math.random() * 9)
		};
	}

	function syncLayout() {
		const pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);
		const nextWidth = window.innerWidth;
		const nextHeight = window.innerHeight;
		const nextDocumentHeight = Math.max(document.documentElement.scrollHeight, document.body.scrollHeight, nextHeight);
		if (nextWidth !== width || nextHeight !== height || canvas.width !== Math.round(nextWidth * pixelRatio) || canvas.height !== Math.round(nextHeight * pixelRatio)) {
			width = nextWidth;
			height = nextHeight;
			canvas.width = Math.round(width * pixelRatio);
			canvas.height = Math.round(height * pixelRatio);
			context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
		}
		documentHeight = nextDocumentHeight;
		const columnCount = Math.ceil(width / cellWidth);
		const streamCount = Math.max(1, Math.ceil((documentHeight / Math.max(height, 1)) * 1.25));
		columns.length = columnCount;
		for (let column = 0; column < columnCount; column += 1) {
			if (!columns[column]) columns[column] = [];
			const streams = columns[column];
			streams.length = streamCount;
			for (let index = 0; index < streamCount; index += 1) {
				if (!streams[index]) streams[index] = makeStream();
			}
		}
	}

	function draw(time) {
		requestAnimationFrame(draw);
		if (document.hidden || time - lastFrame < 75) return;
		lastFrame = time;
		syncLayout();
		context.clearRect(0, 0, width, height);
		context.font = `${fontSize}px ui-monospace, SFMono-Regular, Menlo, monospace`;
		context.textBaseline = 'top';
		const scrollTop = window.scrollY || document.documentElement.scrollTop || 0;
		const firstVisibleRow = Math.floor(scrollTop / cellHeight);
		const lastVisibleRow = firstVisibleRow + Math.ceil(height / cellHeight) + 1;

		columns.forEach((streams, column) => {
			streams.forEach(stream => {
				stream.head += stream.speed;
				for (let trail = 0; trail < stream.length; trail += 1) {
					const row = Math.floor(stream.head) - trail;
					if (row < firstVisibleRow || row > lastVisibleRow) continue;
					const opacity = trail === 0 ? 0.9 : 0.15 + (1 - trail / stream.length) * 0.38;
					context.fillStyle = `rgba(239,242,245,${opacity})`;
					context.fillText(glyphs[Math.floor(Math.random() * glyphs.length)], column * cellWidth, row * cellHeight - scrollTop);
				}
				if (stream.head - stream.length > documentHeight / cellHeight) {
					stream.head = -Math.random() * 12;
					stream.speed = 0.24 + Math.random() * 0.42;
				}
			});
		});
	}

	syncLayout();
	window.addEventListener('resize', syncLayout, { passive: true });
	requestAnimationFrame(draw);
})();

function showToast(message) {
	let toast = document.getElementById('appToast');
	if (!toast) {
		toast = document.createElement('div');
		toast.id = 'appToast';
		toast.className = 'app-toast';
		document.body.appendChild(toast);
	}
	toast.textContent = message;
	toast.classList.remove('is-visible');
	requestAnimationFrame(() => toast.classList.add('is-visible'));
	clearTimeout(toast.hideTimer);
	toast.hideTimer = setTimeout(() => toast.classList.remove('is-visible'), 2400);
}

const coverCensorToggle = document.getElementById('cover-censor-toggle');
const sensitiveCoverPattern = /(?:\becchi\b|\bhentai\b|\berotica\b|\berotic\b|\buncensored\b|\badult\b|\bnsfw\b|\bporn\b|\b18\s*\+)/i;
function markCensorableCover(root) {
	if (!(root instanceof Element)) return;
	const cards = [];
	if (root.matches('.neo-card[href^="/anime/"]')) cards.push(root);
	cards.push(...root.querySelectorAll('.neo-card[href^="/anime/"]'));
	cards.forEach(card => {
		const image = card.querySelector('img');
		if (!image || image.dataset.censorChecked === 'true') return;
		const content = [card.querySelector('h3')?.textContent, image.alt, image.dataset.contentWarning, card.dataset.genres,
			...Array.from(card.querySelectorAll('[data-genre]'), tag => tag.dataset.genre),
			...Array.from(card.querySelectorAll('.genre-tag'), tag => tag.textContent)].filter(Boolean).join(' ');
		if (sensitiveCoverPattern.test(content)) image.classList.add('censorable-cover');
		image.dataset.censorChecked = 'true';
	});
	const detailImage = root.matches('.anime-detail-hero img') ? root : root.querySelector('.anime-detail-hero img');
	if (detailImage && detailImage.dataset.censorChecked !== 'true') {
		const content = `${detailImage.alt} ${detailImage.dataset.contentWarning || ''}`;
		if (sensitiveCoverPattern.test(content)) detailImage.classList.add('censorable-cover');
		detailImage.dataset.censorChecked = 'true';
	}
}

function setCoverCensor(enabled) {
	document.documentElement.classList.toggle('cover-censor-enabled', enabled);
	coverCensorToggle?.setAttribute('aria-pressed', String(enabled));
	const label = enabled ? 'Show mature covers' : 'Censor mature covers';
	coverCensorToggle?.setAttribute('title', label);
	coverCensorToggle?.setAttribute('aria-label', label);
}
const hasAccountCoverPreference = Boolean(coverCensorToggle?.dataset.userId);
let coverCensorEnabled = coverCensorToggle?.dataset.censorEnabled !== 'false';
if (!hasAccountCoverPreference) {
	try {
		const savedCoverCensor = localStorage.getItem('cover-censor-enabled');
		coverCensorEnabled = savedCoverCensor === null ? true : savedCoverCensor === 'true';
	} catch (error) {}
}
setCoverCensor(coverCensorEnabled);
markCensorableCover(document.body);
coverCensorToggle?.addEventListener('click', async () => {
	const previousValue = coverCensorEnabled;
	coverCensorEnabled = !coverCensorEnabled;
	setCoverCensor(coverCensorEnabled);
	if (!hasAccountCoverPreference) {
		try { localStorage.setItem('cover-censor-enabled', String(coverCensorEnabled)); } catch (error) {}
		return;
	}
	coverCensorToggle.disabled = true;
	try {
		const response = await fetch('/api/preferences/cover-censor', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ enabled: coverCensorEnabled })
		});
		const result = await response.json();
		if (!response.ok || !result.success) throw new Error(result.message || 'Could not save this preference.');
	} catch (error) {
		coverCensorEnabled = previousValue;
		setCoverCensor(previousValue);
		showToast(error.message || 'Could not save this preference.');
	} finally {
		coverCensorToggle.disabled = false;
	}
});

// Header search toggle with modal fallback
const modal = document.getElementById('searchModal');
const modalContent = document.getElementById('searchModalContent');
const openBtn = document.getElementById('openSearchModal');
const searchBackdrop = document.getElementById('headerSearchBackdrop');
const closeBtn = document.getElementById('closeSearchModal');
const headerSearchForm = document.getElementById('headerSearchForm');
const headerSearchInput = document.getElementById('headerSearchInput');
const headerSearchSuggestions = document.getElementById('headerSearchSuggestions');
let suggestionTimer;
let suggestionController;
let suggestionHideTimer;

function hideSearchSuggestions() {
	if (headerSearchSuggestions) {
		clearTimeout(suggestionHideTimer);
		headerSearchSuggestions.classList.remove('is-visible');
		suggestionHideTimer = setTimeout(() => headerSearchSuggestions.classList.add('hidden'), 180);
		headerSearchSuggestions.innerHTML = '';
	}
}

async function loadSearchSuggestions(query) {
	if (!headerSearchSuggestions || query.trim().length < 2) return hideSearchSuggestions();
	headerSearchSuggestions.innerHTML = '<div class="px-3 py-3 text-xs font-semibold text-neutral-500">Searching...</div>';
	headerSearchSuggestions.classList.remove('hidden');
	if (suggestionController) suggestionController.abort();
	suggestionController = new AbortController();
	try {
		const response = await fetch(`/api/anime-suggestions?q=${encodeURIComponent(query.trim())}`, { signal: suggestionController.signal });
		const result = await response.json();
		const items = result.data || [];
		if (!items.length) return hideSearchSuggestions();
		headerSearchSuggestions.innerHTML = items.map(item => `
			<a href="/anime/${encodeURIComponent(item.slug)}" class="flex items-center gap-2 border-b border-black/10 px-3 py-2 text-xs font-bold text-black transition-colors last:border-b-0 hover:bg-[#FACC15] dark:border-white/10 dark:text-white dark:hover:text-black">
				<img src="${item.image || '/assets/images/no-img.jpg'}" alt="" class="h-9 w-7 rounded object-cover" onerror="this.src='/assets/images/no-img.jpg'">
				<span class="line-clamp-2">${item.title}</span>
			</a>`).join('');
		headerSearchSuggestions.classList.remove('hidden');
		clearTimeout(suggestionHideTimer);
		requestAnimationFrame(() => headerSearchSuggestions.classList.add('is-visible'));
	} catch (error) {
		if (error.name === 'AbortError') return;
		hideSearchSuggestions();
	}
}

function toggleHeaderSearch() {
	const isOpen = headerSearchForm.classList.toggle('is-open');
	headerSearchForm.setAttribute('aria-hidden', String(!isOpen));
	openBtn.setAttribute('aria-expanded', String(isOpen));

	if (isOpen) {
		searchBackdrop?.classList.add('is-open');
		searchBackdrop?.removeAttribute('tabindex');
		headerSearchInput.removeAttribute('tabindex');
		setTimeout(() => headerSearchInput.focus(), 180);
	} else {
		searchBackdrop?.classList.remove('is-open');
		searchBackdrop?.setAttribute('tabindex', '-1');
		hideSearchSuggestions();
		headerSearchInput.setAttribute('tabindex', '-1');
	}
}

if (openBtn && headerSearchForm && headerSearchInput) {
	openBtn.addEventListener('click', toggleHeaderSearch);
	searchBackdrop?.addEventListener('click', toggleHeaderSearch);
	headerSearchInput.addEventListener('input', () => {
		clearTimeout(suggestionTimer);
		suggestionTimer = setTimeout(() => loadSearchSuggestions(headerSearchInput.value), 140);
	});
	document.addEventListener('click', event => {
		if (!headerSearchForm.contains(event.target) && !openBtn.contains(event.target)) hideSearchSuggestions();
	});
	document.addEventListener('keydown', event => {
		if (event.key === 'Escape' && headerSearchForm.getAttribute('aria-hidden') === 'false') toggleHeaderSearch();
	});
}

const watchlistButton = document.getElementById('watchlistButton');
if (watchlistButton) {
	const watchlistMenu = document.getElementById('watchlistMenu');
	const watchlistAnchor = watchlistButton.parentElement;
	let pointerCloseTimer;
	let watchlistCloseTimer;
	const statusLabels = { planned: 'Planned', watching: 'On Watch', watched: 'Watched', on_hold: 'On Hold', dropped: 'Dropped' };
	const setWatchlistStatus = status => {
		const validStatus = statusLabels[status] ? status : '';
		const label = statusLabels[validStatus] || 'Watchlist';
		watchlistButton.querySelector('span').textContent = label;
		watchlistButton.classList.toggle('is-saved', Boolean(validStatus));
		watchlistButton.dataset.watchlistStatus = validStatus;
		watchlistButton.setAttribute('aria-label', validStatus ? `Saved to watchlist as ${label}. Change status` : 'Add to watchlist');
		watchlistButton.title = validStatus ? `Saved to watchlist · ${label}` : 'Add to watchlist';
		watchlistMenu?.querySelectorAll('[data-watchlist-status]').forEach(option => {
			const isSelected = option.dataset.watchlistStatus === validStatus;
			option.classList.toggle('is-selected', isSelected);
			option.setAttribute('aria-checked', String(isSelected));
		});
	};
	fetch(`/api/watchlist/${encodeURIComponent(watchlistButton.dataset.slug)}/status`)
		.then(response => response.ok ? response.json() : null)
		.then(result => {
			setWatchlistStatus(result?.status);
		})
		.catch(() => {});
	const closeWatchlistMenu = () => {
		if (!watchlistMenu || watchlistMenu.classList.contains('hidden')) return;
		clearTimeout(pointerCloseTimer);
		watchlistMenu.classList.remove('is-visible');
		clearTimeout(watchlistCloseTimer);
		watchlistCloseTimer = setTimeout(() => watchlistMenu.classList.add('hidden'), 180);
		watchlistButton.setAttribute('aria-expanded', 'false');
	};
	if (watchlistMenu) watchlistMenu.closeWatchlistMenu = closeWatchlistMenu;
	watchlistButton.addEventListener('click', event => {
		event.preventDefault();
		event.stopPropagation();
		if (!watchlistMenu) return;
		const isOpen = watchlistMenu.classList.contains('hidden');
		if (!isOpen) return closeWatchlistMenu();
		clearTimeout(watchlistCloseTimer);
		watchlistMenu.classList.remove('hidden');
		watchlistButton.setAttribute('aria-expanded', String(isOpen));
		requestAnimationFrame(() => watchlistMenu.classList.add('is-visible'));
	});
	const schedulePointerClose = event => {
		clearTimeout(pointerCloseTimer);
		const pointerX = event.clientX;
		const pointerY = event.clientY;
		pointerCloseTimer = setTimeout(() => {
			const underPointer = document.elementFromPoint(pointerX, pointerY);
			if (!watchlistAnchor.contains(underPointer) && !watchlistMenu?.contains(underPointer)) closeWatchlistMenu();
		}, 180);
	};
	watchlistAnchor.addEventListener('pointerleave', schedulePointerClose);
	watchlistMenu?.addEventListener('pointerenter', () => clearTimeout(pointerCloseTimer));
	watchlistMenu?.addEventListener('pointerleave', schedulePointerClose);
	document.addEventListener('click', event => {
		if (!watchlistButton.contains(event.target) && !watchlistMenu?.contains(event.target)) closeWatchlistMenu();
	});
	document.addEventListener('keydown', event => {
		if (event.key === 'Escape') closeWatchlistMenu();
	});
	window.addEventListener('scroll', closeWatchlistMenu, { passive: true });
	watchlistMenu?.querySelectorAll('[data-watchlist-status]').forEach(option => {
		option.addEventListener('click', async () => {
			if (watchlistButton.dataset.saving === 'true') return;
			const selectedStatus = option.textContent.trim();
			watchlistButton.dataset.saving = 'true';
			watchlistMenu.querySelectorAll('[data-watchlist-status]').forEach(item => { item.disabled = true; });
			closeWatchlistMenu();
			showToast(`Saving as ${selectedStatus}...`);
			try {
				const response = await fetch('/api/watchlist', {
					method: 'POST',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify({ slug: watchlistButton.dataset.slug, title: watchlistButton.dataset.title, image: watchlistButton.dataset.image, status: option.dataset.watchlistStatus })
				});
				if (response.status === 401) return window.location.href = '/login';
				const result = await response.json();
				if (!result.success) throw new Error(result.message || 'Could not save your watchlist.');
				setWatchlistStatus(option.dataset.watchlistStatus);
				showToast(`Watchlist saved as ${selectedStatus}`);
			} catch (error) {
				showToast(error.message || 'Could not save your watchlist.');
			} finally {
				delete watchlistButton.dataset.saving;
				watchlistMenu.querySelectorAll('[data-watchlist-status]').forEach(item => { item.disabled = false; });
			}
		});
	});
}

document.querySelectorAll('[data-related-toggle]').forEach(toggle => {
	const list = document.getElementById(toggle.getAttribute('aria-controls'));
	if (!list) return;
	const hiddenItems = Array.from(list.querySelectorAll('[data-related-item]')).slice(2);
	toggle.addEventListener('click', () => {
		const expanded = toggle.getAttribute('aria-expanded') !== 'true';
		hiddenItems.forEach(item => item.classList.toggle('hidden', !expanded));
		toggle.setAttribute('aria-expanded', String(expanded));
		toggle.textContent = expanded ? 'Show less' : `Show all (${list.querySelectorAll('[data-related-item]').length})`;
	});
});

// Add a watchlist menu to every anime card without nesting controls inside its link.
(function setupCardWatchlists() {
	const statusOptions = [
		['planned', 'Planned'],
		['watching', 'On Watch'],
		['watched', 'Watched'],
		['on_hold', 'On Hold'],
		['dropped', 'Dropped']
	];
	const statusLabels = Object.fromEntries(statusOptions);
	const savedStatuses = new Map();
	let savedStatusesReady = false;
	const setMenuSelection = (menu, selectedStatus) => {
		menu?.querySelectorAll('[data-watchlist-status]').forEach(option => {
			const isSelected = option.dataset.watchlistStatus === selectedStatus;
			option.classList.toggle('is-selected', isSelected);
			option.setAttribute('aria-checked', String(isSelected));
		});
	};
	const applySavedStatus = host => {
		if (host.dataset.watchlistChanged === 'true') return;
		const status = host.dataset.watchlistStatus || savedStatuses.get(host.dataset.animeSlug) || '';
		const toggle = host.querySelector('.card-watchlist-toggle');
		if (!toggle) return;
		toggle.querySelector('span').textContent = statusLabels[status] || 'Watchlist';
		toggle.classList.toggle('is-saved', Boolean(statusLabels[status]));
		toggle.setAttribute('aria-label', `${status ? 'Change' : 'Add'} ${host.dataset.animeTitle || 'Anime'} ${status ? 'watchlist status' : 'to watchlist'}`);
		setMenuSelection(host.querySelector('.card-watchlist-menu'), status);
	};
	const attachCardWatchlist = card => {
		const match = card.getAttribute('href').match(/^\/anime\/([^/?#]+)/);
		if (!match || card.parentElement?.classList.contains('card-watchlist-host')) return;

		const slug = decodeURIComponent(match[1]);
		const title = card.querySelector('h3')?.textContent.trim() || card.querySelector('img')?.alt || 'Anime';
		const image = card.querySelector('img')?.getAttribute('src') || '';
		const host = document.createElement('div');
		host.className = 'card-watchlist-host';
		host.dataset.animeSlug = slug;
		host.dataset.animeTitle = title;
		card.before(host);
		host.append(card);
		host.addEventListener('click', event => {
			const touchInput = window.matchMedia('(hover: none)').matches || window.matchMedia('(pointer: coarse)').matches;
			if (!touchInput || event.target.closest('.card-watchlist-toggle, .card-watchlist-option, .card-watchlist-menu')) return;
			if (host.classList.contains('touch-controls-visible')) return;
			event.preventDefault();
			document.querySelectorAll('.card-watchlist-host.touch-controls-visible').forEach(activeHost => activeHost.classList.remove('touch-controls-visible'));
			host.classList.add('touch-controls-visible');
		});

		const controls = document.createElement('div');
		controls.className = 'card-watchlist-controls';
		const toggle = document.createElement('button');
		toggle.type = 'button';
		toggle.className = 'card-watchlist-toggle';
		const savedItem = card.matches('[data-watchlist-item]') ? card : card.querySelector('[data-watchlist-item]');
		const initialStatus = savedItem?.dataset.watchlistStatus;
		if (initialStatus) host.dataset.watchlistStatus = initialStatus;
		toggle.setAttribute('aria-label', `${savedItem ? 'Change' : 'Add'} ${title} ${savedItem ? 'watchlist status' : 'to watchlist'}`);
		toggle.setAttribute('aria-expanded', 'false');
		toggle.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3.75h12a1 1 0 0 1 1 1v16l-7-4-7 4v-16a1 1 0 0 1 1-1Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg><span class="sr-only">${statusLabels[initialStatus] || 'Watchlist'}</span>`;

		const menu = document.createElement('div');
		menu.className = 'card-watchlist-menu';
		menu.setAttribute('role', 'menu');
		menu.setAttribute('aria-label', `Watchlist status for ${title}`);
		statusOptions.forEach(([status, label]) => {
			const option = document.createElement('button');
			option.type = 'button';
			option.className = 'card-watchlist-option';
			option.dataset.watchlistStatus = status;
			option.setAttribute('role', 'menuitemradio');
			option.setAttribute('aria-checked', 'false');
			option.textContent = label;
			menu.append(option);
		});
		controls.append(toggle, menu);
		host.append(controls);
		if (savedStatusesReady) applySavedStatus(host);
		const poster = card.querySelector('img')?.closest('div[class*="aspect-"]');
		const placeControls = () => {
			if (!poster) return;
			const hostRect = host.getBoundingClientRect();
			const posterRect = poster.getBoundingClientRect();
			controls.style.top = `${posterRect.top - hostRect.top + posterRect.height / 2 + 30}px`;
		};
		placeControls();
		let pointerCloseTimer;
		const schedulePointerClose = event => {
			clearTimeout(pointerCloseTimer);
			const pointerX = event.clientX;
			const pointerY = event.clientY;
			pointerCloseTimer = setTimeout(() => {
				const underPointer = document.elementFromPoint(pointerX, pointerY);
				if (!host.contains(underPointer) && !menu.contains(underPointer)) closeMenu();
			}, 180);
		};
		const keepPointerMenuOpen = () => clearTimeout(pointerCloseTimer);
		host.addEventListener('pointerleave', schedulePointerClose);
		menu.addEventListener('pointerenter', keepPointerMenuOpen);
		menu.addEventListener('pointerleave', schedulePointerClose);

		const closeMenu = () => {
			clearTimeout(pointerCloseTimer);
			menu.classList.remove('is-open');
			host.classList.remove('watchlist-menu-open');
			toggle.setAttribute('aria-expanded', 'false');
			controls.append(menu);
			menu.style.top = '';
			menu.style.left = '';
			menu.style.maxHeight = '';
			menu.style.overflowY = '';
		};
		menu.closeWatchlistMenu = closeMenu;
		toggle.addEventListener('click', event => {
			event.preventDefault();
			event.stopPropagation();
			const shouldOpen = !menu.classList.contains('is-open');
			document.querySelectorAll('.card-watchlist-menu.is-open').forEach(openMenu => openMenu.closeWatchlistMenu?.());
			if (shouldOpen) {
				menu.style.top = '0px';
				menu.style.left = '0px';
				menu.style.maxHeight = 'calc(100vh - 1rem)';
				menu.style.overflowY = 'auto';
				document.body.append(menu);
				host.classList.add('watchlist-menu-open');
				menu.classList.add('is-open');
				const buttonRect = toggle.getBoundingClientRect();
				const menuRect = menu.getBoundingClientRect();
				const belowSpace = window.innerHeight - buttonRect.bottom;
				const top = belowSpace >= menuRect.height + 8
					? buttonRect.bottom + 8
					: Math.max(8, buttonRect.top - menuRect.height - 8);
				const left = Math.min(Math.max(8, buttonRect.left + (buttonRect.width - menuRect.width) / 2), window.innerWidth - menuRect.width - 8);
				menu.style.top = `${top}px`;
				menu.style.left = `${left}px`;
			}
			toggle.setAttribute('aria-expanded', String(shouldOpen));
		});

		menu.addEventListener('click', async event => {
			const option = event.target.closest('[data-watchlist-status]');
			if (!option) return;
			event.preventDefault();
			event.stopPropagation();
			const label = option.textContent.trim();
			closeMenu();
			showToast(`Saving as ${label}...`);
			try {
				const response = await fetch('/api/watchlist', {
					method: 'POST',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify({ slug, title, image, status: option.dataset.watchlistStatus })
				});
				if (response.status === 401) return window.location.assign('/login');
				const result = await response.json();
				if (!result.success) throw new Error(result.message || 'Could not save your watchlist.');
				toggle.querySelector('span').textContent = label;
				toggle.classList.add('is-saved');
				if (savedItem) {
					savedItem.dataset.watchlistStatus = option.dataset.watchlistStatus;
					const statusBadge = savedItem.querySelector('.watchlist-status-badge');
					if (statusBadge) statusBadge.textContent = label;
					document.dispatchEvent(new CustomEvent('watchlist:status-updated'));
				}
				host.dataset.watchlistStatus = option.dataset.watchlistStatus;
				host.dataset.watchlistChanged = 'true';
				setMenuSelection(menu, option.dataset.watchlistStatus);
				savedStatuses.set(slug, option.dataset.watchlistStatus);
				showToast(`Watchlist saved as ${label}`);
			} catch (error) {
				showToast(error.message || 'Could not save your watchlist.');
			}
		});
	};
	const userMarker = document.getElementById('cover-censor-toggle')?.dataset.userId;
	if (userMarker) {
		fetch('/api/watchlist', { headers: { Accept: 'application/json' } })
			.then(response => response.ok ? response.json() : null)
			.then(result => {
				if (result?.success && Array.isArray(result.items)) {
					result.items.forEach(item => savedStatuses.set(item.slug, item.status));
				}
			})
			.catch(() => {})
			.finally(() => {
				savedStatusesReady = true;
				document.querySelectorAll('.card-watchlist-host').forEach(applySavedStatus);
			});
	}

	const attachCardsIn = node => {
		if (!(node instanceof Element)) return;
		markCensorableCover(node);
		if (node.matches('.neo-card[href^="/anime/"]')) attachCardWatchlist(node);
		node.querySelectorAll('.neo-card[href^="/anime/"]').forEach(attachCardWatchlist);
	};
	window.refreshCardWatchlists = () => attachCardsIn(document.body);
	attachCardsIn(document.body);
	new MutationObserver(records => {
		records.forEach(record => record.addedNodes.forEach(attachCardsIn));
	}).observe(document.body, { childList: true, subtree: true });

	let resizeFrame = 0;
	window.addEventListener('resize', () => {
		if (resizeFrame) cancelAnimationFrame(resizeFrame);
		resizeFrame = requestAnimationFrame(() => {
			document.querySelectorAll('.card-watchlist-host').forEach(host => {
				const card = host.querySelector('.neo-card');
				const controls = host.querySelector('.card-watchlist-controls');
				const poster = card?.querySelector('img')?.closest('div[class*="aspect-"]');
				if (!controls || !poster) return;
				const hostRect = host.getBoundingClientRect();
				const posterRect = poster.getBoundingClientRect();
				controls.style.top = `${posterRect.top - hostRect.top + posterRect.height / 2 + 30}px`;
			});
		});
	}, { passive: true });

	document.addEventListener('click', event => {
		const tappedHost = event.target.closest('.card-watchlist-host');
		document.querySelectorAll('.card-watchlist-host.touch-controls-visible').forEach(host => {
			if (host !== tappedHost) host.classList.remove('touch-controls-visible');
		});
		if (!event.target.closest('.card-watchlist-controls, .card-watchlist-menu')) {
			document.querySelectorAll('.card-watchlist-menu.is-open').forEach(menu => menu.closeWatchlistMenu?.());
		}
	});
	document.addEventListener('keydown', event => {
		if (event.key === 'Escape') {
			document.querySelectorAll('.card-watchlist-menu.is-open').forEach(menu => menu.closeWatchlistMenu?.());
			document.querySelectorAll('.card-watchlist-host.touch-controls-visible').forEach(host => host.classList.remove('touch-controls-visible'));
		}
	});
	window.addEventListener('scroll', () => {
		document.querySelectorAll('.card-watchlist-menu.is-open').forEach(menu => menu.closeWatchlistMenu?.());
	}, { passive: true });
	window.addEventListener('pageshow', () => {
		document.querySelectorAll('.card-watchlist-menu.is-open').forEach(menu => menu.closeWatchlistMenu?.());
		document.querySelectorAll('.card-watchlist-host.touch-controls-visible').forEach(host => host.classList.remove('touch-controls-visible'));
		document.querySelectorAll('.card-watchlist-toggle').forEach(toggle => toggle.blur());
	});
})();

const progressButton = document.getElementById('progressButton');
async function saveEpisodeProgress({ automatic = false, completed = false } = {}) {
	if (!progressButton || (completed && progressButton.dataset.saved === 'true')) return true;
	if (progressButton.dataset.saving === 'true') {
		if (completed) progressButton.dataset.pendingCompletion = 'true';
		return false;
	}
	progressButton.dataset.saving = 'true';
	progressButton.disabled = true;
	try {
		const response = await fetch('/api/progress', {
			method: 'POST', headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({
				animeSlug: progressButton.dataset.animeSlug,
				animeTitle: progressButton.dataset.animeTitle,
				episodeSlug: progressButton.dataset.episodeSlug,
				episodeNumber: progressButton.dataset.episodeNumber,
				completed
			})
		});
		if (response.status === 401) return window.location.href = '/login';
		const result = await response.json();
		if (result.success && completed) {
			progressButton.textContent = 'Watched';
			progressButton.classList.add('bg-emerald-400');
			progressButton.dataset.saved = 'true';
			if (automatic) showToast('Episode finished — progress saved automatically.');
		}
		return Boolean(result.success);
	} catch (error) {
		if (!automatic) showToast('Could not save your progress.');
		return false;
	} finally {
		progressButton.dataset.saving = 'false';
		if (progressButton.dataset.pendingCompletion === 'true' && progressButton.dataset.saved !== 'true') {
			progressButton.dataset.pendingCompletion = 'false';
			queueMicrotask(() => saveEpisodeProgress({ automatic: true, completed: true }));
		} else if (progressButton.dataset.saved !== 'true') {
			progressButton.disabled = false;
		}
	}
}

if (progressButton) {
	progressButton.addEventListener('click', () => saveEpisodeProgress({ completed: true }));
	saveEpisodeProgress({ automatic: true });
}

function openModal() {
	modal.classList.remove('hidden');
	setTimeout(() => {
		modal.classList.add('opacity-100');
		modalContent.classList.remove('scale-75', 'opacity-0');
		modalContent.classList.add('scale-100', 'opacity-100');
	}, 10);
}

function closeModal() {
	modalContent.classList.remove('scale-100', 'opacity-100');
	modalContent.classList.add('scale-75', 'opacity-0');
	setTimeout(() => {
		modal.classList.remove('opacity-100');
		modal.classList.add('hidden');
	}, 300);
}

if (!headerSearchForm && openBtn && modal && modalContent && closeBtn) {
	openBtn.addEventListener('click', openModal);
	closeBtn.addEventListener('click', closeModal);

	modal.addEventListener('click', function(event) {
		if (event.target === modal) {
			closeModal();
		}
	});
}

// Menu sidebar
const menuBtnMenu = document.getElementById('menuBtnMenu');
const closeBtnMenu = document.getElementById('closeBtnMenu');
const sidebarMenu = document.getElementById('sidebarMenu');

if (sidebarMenu) {
	// Create or get backdrop
	let sidebarBackdrop = document.getElementById('sidebarBackdrop');
	if (!sidebarBackdrop) {
		sidebarBackdrop = document.createElement('div');
		sidebarBackdrop.id = 'sidebarBackdrop';
		sidebarBackdrop.className = 'fixed inset-0 bg-black/60 z-40 hidden backdrop-blur-xs transition-opacity duration-300 lg:hidden';
		document.body.appendChild(sidebarBackdrop);
	}

	function openSidebar() {
		sidebarMenu.classList.remove('translate-x-full');
		if (sidebarBackdrop) sidebarBackdrop.classList.remove('hidden');
	}

	function closeSidebar() {
		sidebarMenu.classList.add('translate-x-full');
		if (sidebarBackdrop) sidebarBackdrop.classList.add('hidden');
	}

	// Always ensure closed on init
	closeSidebar();

	if (menuBtnMenu) menuBtnMenu.addEventListener('click', openSidebar);
	if (closeBtnMenu) closeBtnMenu.addEventListener('click', closeSidebar);
	if (sidebarBackdrop) sidebarBackdrop.addEventListener('click', closeSidebar);

	// Close on ESC
	document.addEventListener('keydown', (e) => {
		if (e.key === 'Escape') closeSidebar();
	});

	// Close on resize to desktop
	window.addEventListener('resize', () => {
		if (window.innerWidth >= 1024) {
			closeSidebar();
		}
	});

	// Close on bfcache page restore
	window.addEventListener('pageshow', closeSidebar);

	// Close when clicking any nav link inside sidebar
	sidebarMenu.querySelectorAll('a').forEach(link => {
		link.addEventListener('click', closeSidebar);
	});
}

// Watchlist status filters
const watchlistFilters = document.querySelectorAll('[data-watchlist-filter]');
const watchlistItems = document.querySelectorAll('[data-watchlist-item]');
if (watchlistFilters.length && watchlistItems.length) {
	let activeFilter = 'all';
	const labels = { planned: 'Planned', watching: 'On Watch', watched: 'Watched', on_hold: 'On Hold', dropped: 'Dropped' };
	const summary = document.getElementById('watchlistFilterSummary');
	const visibleCount = document.getElementById('watchlistVisibleCount');
	const filteredEmpty = document.getElementById('watchlistFilteredEmpty');

	function updateWatchlistFilters() {
		const showAll = activeFilter === 'all';
		let totalVisible = 0;
		watchlistItems.forEach(item => {
			const isVisible = showAll || activeFilter === item.dataset.watchlistStatus;
			const cardWrapper = item.closest('.card-watchlist-host') || item;
			cardWrapper.classList.toggle('hidden', !isVisible);
			if (isVisible) totalVisible += 1;
		});

		watchlistFilters.forEach(button => {
			const isActive = activeFilter === button.dataset.watchlistFilter;
			button.setAttribute('aria-pressed', String(isActive));
			button.classList.toggle('is-active', isActive);
			button.querySelector('[data-filter-check]')?.classList.toggle('hidden', !isActive);
		});

		if (summary) summary.textContent = showAll ? 'Showing all anime' : `Showing: ${labels[activeFilter]}`;
		if (visibleCount) visibleCount.textContent = `${totalVisible} anime`;
		filteredEmpty?.classList.toggle('hidden', totalVisible !== 0);
	}

	watchlistFilters.forEach(button => button.addEventListener('click', () => {
		activeFilter = button.dataset.watchlistFilter;
		updateWatchlistFilters();
	}));
	document.addEventListener('watchlist:status-updated', updateWatchlistFilters);
}

/* ------------------------------------------------------------------
   Kryo premium motion: ambient aura, scroll reveal, hero parallax
   ------------------------------------------------------------------ */
(function initKryoMotion() {
	const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

	// Give each card a kryo-style collectible index number + stagger var.
	document.querySelectorAll('.neo-card').forEach((card, i) => {
		if (!card.hasAttribute('data-index')) {
			card.setAttribute('data-index', String(i + 1).padStart(2, '0'));
		}
		if (card.parentElement?.classList.contains('grid')) {
			card.style.setProperty('--i', String(Array.from(card.parentElement.children).indexOf(card)));
		}
	});

	// Pointer-position ripple for buttons & pill links.
	document.querySelectorAll('button, a.rounded-full').forEach((el) => {
		el.addEventListener('pointermove', (e) => {
			const r = el.getBoundingClientRect();
			el.style.setProperty('--x', `${e.clientX - r.left}px`);
			el.style.setProperty('--y', `${e.clientY - r.top}px`);
		}, { passive: true });
	});

	// Mark the current nav link as active.
	document.querySelectorAll('header nav a').forEach((a) => {
		if (a.pathname === window.location.pathname ||
			(a.pathname !== '/' && window.location.pathname.startsWith(a.pathname))) {
			a.setAttribute('aria-current', 'page');
		}
	});

	// Ambient aura behind the header/hero.
	if (!document.querySelector('.kryo-aura')) {
		const aura = document.createElement('div');
		aura.className = 'kryo-aura';
		document.body.prepend(aura);
	}

	if (reduce) return;

	// Reveal elements on scroll. Target cards and major sections.
	const targets = document.querySelectorAll('.neo-card, main section');
	if (targets.length) {
		targets.forEach((el, i) => {
			el.classList.add('reveal-on-scroll');
			el.style.transitionDelay = `${Math.min(i, 8) * 35}ms`;
		});
		const io = new IntersectionObserver((entries) => {
			entries.forEach((entry) => {
				if (entry.isIntersecting) {
					entry.target.classList.add('is-visible');
					io.unobserve(entry.target);
				}
			});
		}, { threshold: 0.08, rootMargin: '0px 0px -40px 0px' });
		targets.forEach((el) => io.observe(el));
	}

	// Gentle pointer parallax on the aura.
	const aura = document.querySelector('.kryo-aura');
	if (aura) {
		window.addEventListener('pointermove', (e) => {
			const x = (e.clientX / window.innerWidth - 0.5) * 24;
			aura.style.translate = `${x}px 0`;
		}, { passive: true });
	}
})();

// Replace numbered pagination with an in-place Show More control on list pages.
(function setupShowMore() {
	const nextLabel = /^(show more|next page)$/i;
	const findNextLink = root => Array.from(root.querySelectorAll('a[href]')).find(link => {
		const label = link.textContent.replace(/[←→➜]/g, '').trim();
		return nextLabel.test(label) && /[?&]page=/.test(link.getAttribute('href') || '');
	});
	const findResultsGrid = (root, beforeNode) => Array.from(root.querySelectorAll('main .grid')).filter(grid =>
		!beforeNode || (grid.compareDocumentPosition(beforeNode) & Node.DOCUMENT_POSITION_FOLLOWING)
	).pop();
	const wrappers = new Set();
	Array.from(document.querySelectorAll('a[href]')).forEach(link => {
		if (!nextLabel.test(link.textContent.replace(/[←→➜]/g, '').trim()) || !/[?&]page=/.test(link.getAttribute('href') || '')) return;
		let wrapper = link.closest('nav[aria-label="Page Navigation"]');
		if (!wrapper) {
			let parent = link.parentElement;
			while (parent && parent !== document.querySelector('main')) {
				if (/\bPage\s+\d+\b/i.test(parent.textContent)) { wrapper = parent; break; }
				parent = parent.parentElement;
			}
		}
		wrapper ||= link.parentElement;
		if (wrappers.has(wrapper)) return;
		wrappers.add(wrapper);
		link.className = 'show-more-button';
		link.dataset.showMore = 'true';
		link.setAttribute('aria-label', 'Show more anime');
		link.innerHTML = '<span>Show More</span><span aria-hidden="true">↓</span>';
		wrapper.replaceChildren(link);
		wrapper.className = 'show-more-wrapper';
	});

	// Hide leftover disabled/page-number controls on the final page.
	Array.from(document.querySelectorAll('main nav[aria-label="Page Navigation"]')).forEach(nav => {
		if (!nav.querySelector('[data-show-more]')) nav.parentElement?.remove();
	});
	Array.from(document.querySelectorAll('main div')).filter(element => /^Page\s+\d+$/i.test(element.textContent.trim())).forEach(pageLabel => {
		let control = pageLabel.parentElement;
		if (control && !control.querySelector('[data-show-more]')) control.remove();
	});

	document.addEventListener('click', async event => {
		const clicked = event.target.closest('a[data-show-more]');
		if (!clicked) return;
		event.preventDefault();
		if (clicked.getAttribute('aria-disabled') === 'true') return;
		const nextUrl = clicked.href;
		const buttons = Array.from(document.querySelectorAll('a[data-show-more]'));
		buttons.forEach(button => { button.dataset.originalLabel = button.innerHTML; button.innerHTML = '<span>Loading...</span>'; button.setAttribute('aria-disabled', 'true'); });
		try {
			const response = await fetch(nextUrl, { headers: { 'X-Requested-With': 'XMLHttpRequest' } });
			if (!response.ok) throw new Error('Could not load more results');
			const html = await response.text();
			const nextDocument = new DOMParser().parseFromString(html, 'text/html');
			const currentGrid = findResultsGrid(document, clicked.closest('.show-more-wrapper'));
			const nextLink = findNextLink(nextDocument);
			const nextGrid = findResultsGrid(nextDocument, nextLink?.closest('nav') || nextLink);
			if (!currentGrid || !nextGrid || !nextGrid.children.length) {
				buttons.forEach(button => button.closest('.show-more-wrapper')?.remove());
				return;
			}
			currentGrid.append(...Array.from(nextGrid.children));
			window.refreshCardWatchlists?.();
			if (!nextLink) {
				buttons.forEach(button => button.closest('.show-more-wrapper')?.remove());
			} else {
				buttons.forEach(button => {
					button.href = new URL(nextLink.getAttribute('href'), nextUrl).href;
					button.innerHTML = '<span>Show More</span><span aria-hidden="true">↓</span>';
					button.removeAttribute('aria-disabled');
				});
			}
		} catch (error) {
			window.location.href = nextUrl;
		}
	});
})();
