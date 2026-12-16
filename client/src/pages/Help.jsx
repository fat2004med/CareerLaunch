import { useState } from 'react';
import { ChevronDown, HelpCircle } from 'lucide-react';
import { PageHeader, Card } from '../components/ui';
const FAQ = [
  ['How is the ATS score calculated?', 'Nine categories (keyword match 25, skills match 25, education 10, experience 10, projects 5, structure 10, contact 5, readability 5, formatting 5) are each scored 0–100. The overall score is the sum of score × weight ÷ 100. The checker page shows every category and its contribution. It does not predict a real ATS result.'],
  ['Does CareerLaunch use AI?', 'No paid AI is required. Recommendations, scores and feedback come from documented rules, a skills dictionary, question banks and templates. That keeps the platform free and explainable.'],
  ['Is the career readiness score my chance of getting hired?', 'No. It is a progress indicator built from profile completeness, CV checks, skill completion, interview practice and portfolio completeness. Each contribution is shown on the dashboard.'],
  ['Where does coding challenge code run?', 'JavaScript runs inside a sandboxed Web Worker in your own browser with a time limit and no network access. Your code is never executed on the server.'],
  ['Are the job listings real?', 'Listings marked "Demo" are sample data and not real vacancies. Listings you add are private unless you share them. Verified listings are added by administrators. Always confirm details with the employer.'],
  ['How do reminders work?', 'CareerLaunch creates in-app notifications for interviews, follow-ups, learning deadlines and job deadlines. You can enable browser notifications in Settings. SMS and email are not used.'],
  ['How do I make my portfolio public?', 'Open Portfolio, choose a unique address, then switch Visibility to Public. Your page will be available at /p/your-address. Switch back to Private at any time.'],
  ['How do I delete my data?', 'Go to Settings → Danger zone → Delete account. All your CVs, applications, roadmaps and other personal data are permanently removed.'],
  ['What should I do if a score seems wrong?', 'Scores are rule-based and can miss context. Read the category details, use them as practice guidance, and trust your judgement and feedback from real people.'],
];
export default function Help() {
  const [open, setOpen] = useState(0);
  return (
    <div><PageHeader title="Help & FAQ" subtitle="Answers to common questions about CareerLaunch" icon={HelpCircle} />
      <Card className="divide-y">{FAQ.map(([q, a], i) => (
        <div key={q}><button className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left" aria-expanded={open === i} onClick={() => setOpen(open === i ? -1 : i)}><span className="font-medium text-navy-900">{q}</span><ChevronDown className={`h-4 w-4 shrink-0 transition ${open === i ? 'rotate-180' : ''}`} /></button>{open === i && <p className="px-5 pb-4 text-sm text-slate-600">{a}</p>}</div>
      ))}</Card>
    </div>
  );
}
