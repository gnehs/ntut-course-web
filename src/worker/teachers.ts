import { teacherFilePath } from '../lib/teacherFile';
import type { TeacherDetail, WithdrawalSummary } from '../types/course';

type FetchJson = <T>(path: string) => Promise<T>;

export async function fetchTeacherSummaries(fetchJson: FetchJson) {
	return (await fetchJson<WithdrawalSummary>('/analytics/withdrawal-summary.json')).data;
}

export function fetchTeacher(name: string, fetchJson: FetchJson) {
	return fetchJson<TeacherDetail>(teacherFilePath(name));
}
