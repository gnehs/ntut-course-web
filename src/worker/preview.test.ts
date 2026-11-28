import { describe, expect, it } from 'vitest';
import {
	createClassPreview,
	createCoursePreview,
	createTeacherPreview,
	parsePreviewRoute,
	previewTags,
	resolvePreviewMeta,
} from './preview';
import type { Course, DepartmentClass, TeacherDetail } from '../types/course';

const config = {
	origin: 'https://ntut-course.gnehs.net',
};

describe('preview metadata', () => {
	it('parses dynamic preview routes', () => {
		expect(parsePreviewRoute(new URL('https://example.com/course/115/1/123456?d=進修部'))).toEqual({
			type: 'course',
			year: '115',
			sem: '1',
			id: '123456',
			department: '進修部',
		});
		expect(parsePreviewRoute(new URL('https://example.com/class/115/1/四技資工一'))).toEqual({
			type: 'class',
			year: '115',
			sem: '1',
			id: '四技資工一',
			department: 'main',
		});
		expect(parsePreviewRoute(new URL('https://example.com/teacher/王小明'))).toEqual({
			type: 'teacher',
			id: '王小明',
		});
	});

	it('creates course metadata compatible with the previous generated preview', () => {
		const course = {
			id: '123456',
			name: { zh: '資料結構', en: 'Data Structures' },
			description: { zh: '課程說明', en: '' },
		} as Course;
		const meta = createCoursePreview(
			course,
			{ type: 'course', year: '115', sem: '1', id: '123456', department: 'main' },
			config,
		);

		expect(meta).toEqual({
			title: '𝟭𝟮𝟯𝟰𝟱𝟲 資料結構',
			description: '課程說明',
			image: 'https://ntut-course.gnehs.net/course/115/1/123456/og.png',
			url: 'https://ntut-course.gnehs.net/course/115/1/123456',
		});
	});

	it('uses the preview origin for generated image URLs by default', () => {
		const course = {
			id: '123456',
			name: { zh: '資料結構' },
			description: { zh: '課程說明', en: '' },
		} as Course;
		const meta = createCoursePreview(
			course,
			{ type: 'course', year: '115', sem: '1', id: '123456', department: 'main' },
			{ origin: 'https://ntut-course.gnehs.net' },
		);

		expect(meta.image).toBe('https://ntut-course.gnehs.net/course/115/1/123456/og.png');
	});

	it('creates class metadata with course summary and class og image id', () => {
		const classData: DepartmentClass = {
			id: 'ABCD',
			name: '四技資工一',
		};
		const courses = [
			{ name: { zh: '資料結構' }, class: [{ name: '四技資工一' }] },
			{ name: { zh: '離散數學' }, class: [{ name: '四技資工一' }] },
		] as Course[];
		const meta = createClassPreview(
			classData,
			courses,
			{ type: 'class', year: '115', sem: '1', id: '四技資工一', department: 'main' },
			config,
		);

		expect(meta.title).toBe('四技資工一');
		expect(meta.description).toContain('資料結構、離散數學');
		expect(meta.image).toBe(
			'https://ntut-course.gnehs.net/class/115/1/%E5%9B%9B%E6%8A%80%E8%B3%87%E5%B7%A5%E4%B8%80/og.png',
		);
		expect(meta.url).toBe(
			'https://ntut-course.gnehs.net/class/115/1/%E5%9B%9B%E6%8A%80%E8%B3%87%E5%B7%A5%E4%B8%80',
		);
	});

	it('creates teacher metadata and full preview tags', () => {
		const teacher: TeacherDetail = {
			name: '王小明',
			withdraw: 1,
			people: 10,
			rates: { all: '10.00', recent5Years: null, recent3Years: null },
			course: [{ id: '1', year: '115', sem: '1', department: 'main', name: { zh: '資料結構' } }],
		};
		const meta = createTeacherPreview(teacher, { type: 'teacher', id: '王小明' }, config);
		const tags = previewTags(meta);

		expect(meta.description).toContain('資料結構');
		expect(meta.image).toBe(
			'https://ntut-course.gnehs.net/teacher/%E7%8E%8B%E5%B0%8F%E6%98%8E/og.png',
		);
		expect(tags.map((tag) => tag.key)).toEqual([
			'description',
			'og:type',
			'og:locale',
			'og:site_name',
			'og:title',
			'og:description',
			'og:url',
			'og:image',
			'twitter:card',
			'twitter:title',
			'twitter:description',
			'twitter:image',
		]);
	});

	it('creates micro program and program metadata from their own datasets', async () => {
		const datasets: Record<string, unknown> = {
			'/115/1/mprogram.json': [{ id: 'AV2', name: '面板微學程', courses: ['1', '2', '3'] }],
			'/115/1/programs.json': [
				{ id: '620', name: '教育學程', link: '', courses: ['1', '2'], description: '師資培育' },
			],
		};
		const fetchJson = async <T>(path: string) => datasets[path] as T;

		const mprogramRoute = parsePreviewRoute(new URL('https://example.com/mprogram/115/1/AV2'));
		expect(await resolvePreviewMeta(mprogramRoute!, config, fetchJson)).toEqual({
			title: '面板微學程',
			description: '在北科好朋友上查看微學程「面板微學程」的資訊，包含 3 門課程',
			image: 'https://ntut-course.gnehs.net/mprogram/115/1/AV2/og.png',
			url: 'https://ntut-course.gnehs.net/mprogram/115/1/AV2',
		});

		const programRoute = parsePreviewRoute(new URL('https://example.com/program/115/1/620'));
		expect(await resolvePreviewMeta(programRoute!, config, fetchJson)).toMatchObject({
			title: '教育學程',
			description: '師資培育',
			image: 'https://ntut-course.gnehs.net/program/115/1/620/og.png',
		});

		const missingRoute = parsePreviewRoute(new URL('https://example.com/program/115/1/999'));
		expect(await resolvePreviewMeta(missingRoute!, config, fetchJson)).toBeNull();
	});

	it('uses the intro from the documents datasets when APS has no description', async () => {
		const datasets: Record<string, unknown> = {
			'/115/1/mprogram.json': [{ id: 'AZ9', name: '先進電動自駕車輛微學程', courses: ['1'] }],
			'/mprogram-docs.json': { programs: [{ id: 'AZ9', intro: '培養電動車與自駕車產業人才。' }] },
			'/115/1/programs.json': [{ id: 'AI0', name: '工業 4.0 電資學程', link: '', courses: [] }],
			'/program-docs.json': {
				programs: [
					{ name: '工業4.0_電資學程', code: null, intro: '整合電資領域的工業 4.0 課程。' },
				],
			},
		};
		const fetchJson = async <T>(path: string) => datasets[path] as T;

		const mprogramRoute = parsePreviewRoute(new URL('https://example.com/mprogram/115/1/AZ9'));
		expect(await resolvePreviewMeta(mprogramRoute!, config, fetchJson)).toMatchObject({
			description: '培養電動車與自駕車產業人才。',
		});
		const programRoute = parsePreviewRoute(new URL('https://example.com/program/115/1/AI0'));
		expect(await resolvePreviewMeta(programRoute!, config, fetchJson)).toMatchObject({
			description: '整合電資領域的工業 4.0 課程。',
		});
	});

	it('keeps the fallback description when the documents dataset fails', async () => {
		const fetchJson = async <T>(path: string) => {
			if (path === '/mprogram-docs.json') throw new Error('503 Service Unavailable');
			return [{ id: 'AV2', name: '面板微學程', courses: ['1'] }] as T;
		};
		const route = parsePreviewRoute(new URL('https://example.com/mprogram/115/1/AV2'));
		expect(await resolvePreviewMeta(route!, config, fetchJson)).toMatchObject({
			description: '在北科好朋友上查看微學程「面板微學程」的資訊，包含 1 門課程',
		});
	});
});
