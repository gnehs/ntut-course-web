import type { TeacherSummary } from '../types/course';

type FetchJson = <T>(path: string) => Promise<T>;

export function fetchTeacherSummaries(fetchJson: FetchJson) {
	return fetchJson<TeacherSummary[]>('/analytics/withdrawal-summary.json');
}

export async function findTeacher(name: string, fetchJson: FetchJson) {
	return (await fetchTeacherSummaries(fetchJson)).find((item) => item.name === name) ?? null;
}
