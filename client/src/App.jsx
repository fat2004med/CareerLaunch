import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import AppLayout from './layouts/AppLayout';
import { PageLoader } from './components/ui';

const L = (f) => lazy(f);
const Landing = L(() => import('./pages/Landing'));
const About = L(() => import('./pages/About'));
const { Login, Register, ForgotPassword, ResetPassword } = {
  Login: L(() => import('./features/auth/Login')), Register: L(() => import('./features/auth/Register')),
  ForgotPassword: L(() => import('./features/auth/ForgotPassword')), ResetPassword: L(() => import('./features/auth/ResetPassword')),
};
const Onboarding = L(() => import('./features/auth/Onboarding'));
const Dashboard = L(() => import('./features/dashboard/Dashboard'));
const Profile = L(() => import('./features/profile/Profile'));
const Settings = L(() => import('./features/profile/Settings'));
const Help = L(() => import('./pages/Help'));
const Notifications = L(() => import('./features/notifications/Notifications'));
const Assessment = L(() => import('./features/career-assessment/Assessment'));
const Resumes = L(() => import('./features/resume-builder/ResumeList'));
const ResumeEditor = L(() => import('./features/resume-builder/ResumeEditor'));
const Ats = L(() => import('./features/ats-checker/AtsChecker'));
const Roadmaps = L(() => import('./features/roadmaps/Roadmaps'));
const RoadmapDetail = L(() => import('./features/roadmaps/RoadmapDetail'));
const Learning = L(() => import('./features/learning/Learning'));
const LearningPath = L(() => import('./features/learning/LearningPath'));
const Interviews = L(() => import('./features/interviews/QuestionBank'));
const MockInterview = L(() => import('./features/interviews/MockInterview'));
const Coding = L(() => import('./features/coding-practice/CodingList'));
const Challenge = L(() => import('./features/coding-practice/Challenge'));
const Jobs = L(() => import('./features/jobs/Jobs'));
const JobDetail = L(() => import('./features/jobs/JobDetail'));
const Applications = L(() => import('./features/applications/Applications'));
const Portfolio = L(() => import('./features/portfolio/PortfolioBuilder'));
const PublicPortfolio = L(() => import('./features/portfolio/PublicPortfolio'));
const Communication = L(() => import('./features/communication/Communication'));
const Assistant = L(() => import('./features/assistant/Assistant'));
const Admin = L(() => import('./features/admin/Admin'));

function Protected({ children, admin }) {
  const { user, loading } = useAuth(); const loc = useLocation();
  if (loading) return <PageLoader />;
  if (!user) return <Navigate to={`/login?next=${encodeURIComponent(loc.pathname)}`} replace />;
  if (admin && user.role !== 'admin') return <Navigate to="/dashboard" replace />;
  if (!user.onboardingCompleted && loc.pathname !== '/onboarding') return <Navigate to="/onboarding" replace />;
  return children;
}
function GuestOnly({ children }) { const { user, loading } = useAuth(); if (loading) return <PageLoader />; return user ? <Navigate to="/dashboard" replace /> : children; }

export default function App() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/about" element={<About />} />
        <Route path="/login" element={<GuestOnly><Login /></GuestOnly>} />
        <Route path="/register" element={<GuestOnly><Register /></GuestOnly>} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/p/:slug" element={<PublicPortfolio />} />
        <Route path="/onboarding" element={<Protected><Onboarding /></Protected>} />
        <Route element={<Protected><AppLayout /></Protected>}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/help" element={<Help />} />
          <Route path="/notifications" element={<Notifications />} />
          <Route path="/assessment" element={<Assessment />} />
          <Route path="/resumes" element={<Resumes />} />
          <Route path="/resumes/:id" element={<ResumeEditor />} />
          <Route path="/ats" element={<Ats />} />
          <Route path="/roadmaps" element={<Roadmaps />} />
          <Route path="/roadmaps/:id" element={<RoadmapDetail />} />
          <Route path="/learning" element={<Learning />} />
          <Route path="/learning/:key" element={<LearningPath />} />
          <Route path="/interviews" element={<Interviews />} />
          <Route path="/interviews/mock" element={<MockInterview />} />
          <Route path="/coding" element={<Coding />} />
          <Route path="/coding/:slug" element={<Challenge />} />
          <Route path="/jobs" element={<Jobs />} />
          <Route path="/jobs/:id" element={<JobDetail />} />
          <Route path="/applications" element={<Applications />} />
          <Route path="/portfolio" element={<Portfolio />} />
          <Route path="/communication" element={<Communication />} />
          <Route path="/assistant" element={<Assistant />} />
          <Route path="/admin" element={<Protected admin><Admin /></Protected>} />
        </Route>
        <Route path="*" element={<div className="flex min-h-screen flex-col items-center justify-center gap-3 p-6 text-center"><h1 className="h1">Page not found</h1><a className="btn-primary" href="/">Go home</a></div>} />
      </Routes>
    </Suspense>
  );
}
