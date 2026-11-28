export const WORKER_PREVIEW_CACHE_CONTROL = 'public, max-age=86400, s-maxage=86400';
export const WORKER_SITEMAP_CACHE_CONTROL = 'public, max-age=3600, s-maxage=3600';

export type WaitUntilContext = {
	waitUntil(promise: Promise<unknown>): void;
};

type CloudflareCacheStorage = CacheStorage & { default: Cache };

// Worker responses never reach the CDN cache on their own, so anything costly to
// produce is stored in the colo's Cache API, for as long as its Cache-Control allows.
export async function withEdgeCache(
	key: URL,
	ctx: WaitUntilContext,
	produce: () => Promise<Response | null>,
): Promise<Response | null> {
	const cache = (globalThis.caches as CloudflareCacheStorage | undefined)?.default;
	const request = new Request(key, { method: 'GET' });
	const cached = await cache?.match(request);
	if (cached) return cached;

	const response = await produce();
	if (cache && response?.ok) {
		ctx.waitUntil(cache.put(request, response.clone()).catch(() => undefined));
	}
	return response;
}

// The pages only read `d`, so other query strings must not mint new cache entries.
export function edgeCacheKey(url: URL) {
	const key = new URL(url.pathname, url.origin);
	const department = url.searchParams.get('d');
	if (department) key.searchParams.set('d', department);
	return key;
}
