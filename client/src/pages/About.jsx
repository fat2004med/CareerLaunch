import { PublicNav, PublicFooter } from './PublicShell';
export default function About() {
  return (
    <div className="bg-white"><PublicNav />
      <main className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
        <h1 className="h1">About CareerLaunch</h1>
        <div className="mt-6 space-y-4 text-slate-700">
          <p>CareerLaunch is a career development platform for university students, fresh graduates, career changers, freelancers and professionals seeking their next step. It brings the full journey — assessment, planning, learning, CV creation, ATS analysis, interview practice, job discovery and application tracking — into one organised workspace.</p>
          <h2 className="pt-4 text-xl font-semibold text-navy-900">Our principles</h2>
          <ul className="list-disc space-y-2 pl-5">
            <li><b>Transparent scoring.</b> Every score (ATS, job match, readiness, interview feedback) shows its categories, weights and calculation.</li>
            <li><b>Honesty first.</b> CareerLaunch never suggests adding skills, qualifications or achievements you do not have, and never claims a score predicts hiring decisions.</li>
            <li><b>Works without AI subscriptions.</b> Recommendations use explainable rules, curated datasets and templates that run locally.</li>
            <li><b>Your data is yours.</b> Private by default, isolated per user, and deletable from Settings at any time.</li>
          </ul>
          <h2 className="pt-4 text-xl font-semibold text-navy-900">Limitations</h2>
          <ul className="list-disc space-y-2 pl-5">
            <li>Questionnaire results are self-reflection aids, not scientific personality tests.</li>
            <li>Spelling and grammar checks use local rules and a small dictionary — they will not catch everything.</li>
            <li>Sample job listings are labelled demonstration data. Always verify real listings with the employer.</li>
            <li>Email delivery for password resets must be configured by your administrator.</li>
          </ul>
        </div>
      </main><PublicFooter /></div>
  );
}
