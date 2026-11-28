import { afterEach, describe, expect, it, vi } from 'vitest';
import { edgeCacheKey, withEdgeCache } from './cache';

function stubEdgeCache() {
	const store = new Map<string, Response>();
	vi.stubGlobal('caches', {
		default: {
			match: async (request: Request) => store.get(request.url)?.clone(),
			put: async (request: Request, response: Response) => {
				store.set(request.url, response);
			},
		},
	});
	return store;
}

function waitUntilCollector() {
	const pending: Promise<unknown>[] = [];
	return { ctx: { waitUntil: (promise: Promise<unknown>) => pending.push(promise) }, pending };
}

describe('edge cache', () => {
	afterEach(() => vi.unstubAllGlobals());

	it('produces once and serves repeats from the cache', async () => {
		stubEdgeCache();
		const { ctx, pending } = waitUntilCollector();
		const produce = vi.fn(async () => new Response('image'));
		const key = new URL('https://example.com/course/115/1/1/og.png');

		await withEdgeCache(key, ctx, produce);
		await Promise.all(pending);
		const repeat = await withEdgeCache(key, ctx, produce);

		expect(produce).toHaveBeenCalledTimes(1);
		expect(await repeat?.text()).toBe('image');
	});

	it('does not store failures or misses', async () => {
		const store = stubEdgeCache();
		const { ctx, pending } = waitUntilCollector();

		await withEdgeCache(new URL('https://example.com/a'), ctx, async () => null);
		await withEdgeCache(
			new URL('https://example.com/b'),
			ctx,
			async () => new Response('', { status: 503 }),
		);
		await Promise.all(pending);

		expect(store.size).toBe(0);
	});

	it('still produces when the Cache API is unavailable', async () => {
		vi.stubGlobal('caches', undefined);
		const response = await withEdgeCache(
			new URL('https://example.com/a'),
			waitUntilCollector().ctx,
			async () => new Response('ok'),
		);
		expect(await response?.text()).toBe('ok');
	});

	it('keys on the path and department only', () => {
		const key = edgeCacheKey(
			new URL('https://example.com/course/115/1/1?utm=x&d=%E9%80%B2%E4%BF%AE%E9%83%A8#top'),
		);
		expect(key.toString()).toBe('https://example.com/course/115/1/1?d=%E9%80%B2%E4%BF%AE%E9%83%A8');
		expect(edgeCacheKey(new URL('https://example.com/teacher/x?utm=1')).toString()).toBe(
			'https://example.com/teacher/x',
		);
	});
});
