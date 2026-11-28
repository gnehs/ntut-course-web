import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { WithdrawalPage } from './WithdrawalPage';

const mocks = vi.hoisted(() => ({ fetchWithdrawalSummary: vi.fn() }));

vi.mock('../lib/courseApi', () => ({
	fetchWithdrawalSummary: mocks.fetchWithdrawalSummary,
}));
vi.mock('../components/AdsByGoogle', () => ({ AdsByGoogle: () => null }));
vi.mock('@tanstack/react-router', () => ({
	Link: ({ to, children }: { to: string; children: React.ReactNode }) => (
		<a href={to}>{children}</a>
	),
}));

function teacher(name: string, courseNames: string[], courseIds: string[]) {
	return {
		name,
		withdraw: 1,
		people: 10,
		rate_percent: '10.00',
		courseCount: courseIds.length,
		courseNames,
		courseIds,
	};
}

beforeEach(() => {
	vi.clearAllMocks();
});

describe('WithdrawalPage', () => {
	it('reports a failed load instead of an empty result and reloads on request', async () => {
		mocks.fetchWithdrawalSummary.mockRejectedValueOnce(new Error('503 Service Unavailable'));
		mocks.fetchWithdrawalSummary.mockResolvedValue({
			data: [teacher('王老師', [], [])],
			stat: [],
		});
		render(<WithdrawalPage />);

		expect(await screen.findByText('退選率資料載入失敗')).toBeInTheDocument();
		expect(screen.getByText('503 Service Unavailable')).toBeInTheDocument();
		expect(screen.queryByText('查無資料')).not.toBeInTheDocument();

		await userEvent.click(screen.getByRole('button', { name: '重新載入' }));
		expect(await screen.findByText('王老師')).toBeInTheDocument();
		expect(screen.queryByText('退選率資料載入失敗')).not.toBeInTheDocument();
	});

	it('finds a teacher by a course name or course id', async () => {
		mocks.fetchWithdrawalSummary.mockResolvedValue({
			data: [
				teacher('王老師', ['資料結構'], ['360744']),
				teacher('李老師', ['微積分'], ['100001']),
			],
			stat: [],
		});
		render(<WithdrawalPage />);
		const search = await screen.findByPlaceholderText('輸入教師、課程名稱或課號');

		await userEvent.type(search, '360744');
		expect(screen.getByText('王老師')).toBeInTheDocument();
		expect(screen.queryByText('李老師')).not.toBeInTheDocument();

		await userEvent.clear(search);
		await userEvent.type(search, '微積分');
		expect(screen.getByText('李老師')).toBeInTheDocument();
		expect(screen.queryByText('王老師')).not.toBeInTheDocument();
	});
});
