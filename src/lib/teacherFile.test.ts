import { describe, expect, it } from 'vitest';
import { teacherFilePath } from './teacherFile';

describe('teacherFilePath', () => {
	it('requests the encoded file name the crawler writes', () => {
		// The crawler writes 陳?諭 as %E9%99%B3%3F%E8%AB%AD.json.
		const path = teacherFilePath('陳?諭');
		expect(decodeURIComponent(path)).toBe('/analytics/teacher/%E9%99%B3%3F%E8%AB%AD.json');
		expect(path).not.toContain('?');
	});

	it('escapes the characters encodeURIComponent leaves alone', () => {
		expect(decodeURIComponent(teacherFilePath('A*(B)'))).toBe(
			'/analytics/teacher/A%2A%28B%29.json',
		);
	});
});
