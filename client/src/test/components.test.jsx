import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ResumeDocument, TEMPLATE_META } from '../features/resume-builder/templates';
import { ScoreRing, TagInput, Progress } from '../components/ui';
import { relDays, splitList, scoreColor } from '../utils/format';

const resume = { personal: { fullName: 'Ayesha Khan', email: 'ayesha@x.com', title: 'Data Analyst' }, summary: 'Analyst who builds dashboards.', experience: [{ title: 'Intern', company: 'RetailCo', bullets: ['Built a Power BI dashboard'] }], technicalSkills: [{ category: 'Tools', items: ['SQL', 'Excel'] }], education: [{ degree: 'BS', field: 'Statistics', institution: 'KU' }] };

describe('CV templates', () => {
  it.each(TEMPLATE_META.map((t) => t.key))('template %s renders the real user data', (key) => {
    const { container } = render(<ResumeDocument resume={{ ...resume, template: key }} />);
    expect(container.textContent).toContain('Ayesha Khan'); expect(container.textContent).toContain('Built a Power BI dashboard'); expect(container.textContent).toContain('SQL');
    expect(container.textContent).not.toMatch(/lorem ipsum/i);
  });
  it('hides empty and hidden sections and respects order', () => {
    const { container } = render(<ResumeDocument resume={{ ...resume, sectionOrder: ['education', 'summary', 'experience', 'projects'], hiddenSections: ['experience'] }} />);
    const headings = [...container.querySelectorAll('h2')].map((h) => h.textContent);
    expect(headings).toEqual(['Education', 'Professional Summary']);
  });
});

describe('UI components', () => {
  it('TagInput adds and removes tags', () => {
    const onChange = vi.fn(); render(<TagInput value={['React']} onChange={onChange} />);
    const input = screen.getByPlaceholderText(/Type and press Enter/); fireEvent.change(input, { target: { value: 'Node.js' } }); fireEvent.keyDown(input, { key: 'Enter' });
    expect(onChange).toHaveBeenCalledWith(['React', 'Node.js']);
    fireEvent.click(screen.getByLabelText('Remove React')); expect(onChange).toHaveBeenCalledWith([]);
  });
  it('ScoreRing and Progress clamp and display values', () => {
    render(<><ScoreRing score={140} label="ATS" /><Progress value={-5} label="Profile" /></>);
    expect(screen.getByText('100')).toBeInTheDocument(); expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '0');
  });
  it('format helpers', () => { expect(splitList('a, b\nc')).toEqual(['a', 'b', 'c']); expect(scoreColor(80)).toMatch(/emerald/); expect(relDays(new Date())).toBe('today'); });
});

vi.mock('../services/api', () => ({ default: { post: vi.fn(() => Promise.reject({ response: { data: { error: { message: 'Invalid email or password.' } } } })), get: vi.fn() }, errMsg: (e) => e.response.data.error.message, tokenStore: { get: () => null, set: () => {} } }));
describe('Login page', () => {
  it('validates fields and shows server errors', async () => {
    const { AuthProvider } = await import('../context/AuthContext'); const Login = (await import('../features/auth/Login')).default;
    render(<MemoryRouter><AuthProvider><Login /></AuthProvider></MemoryRouter>);
    fireEvent.click(screen.getByRole('button', { name: 'Log in' }));
    expect(await screen.findByText('Email is required')).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/^Email/), { target: { value: 'a@b.com' } }); fireEvent.change(screen.getByLabelText(/^Password/), { target: { value: 'wrongpass1' } });
    fireEvent.click(screen.getByRole('button', { name: 'Log in' }));
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('Invalid email or password.'));
  });
});
