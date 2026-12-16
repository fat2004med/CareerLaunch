import { useParams, Link } from 'react-router-dom';
import { useApi } from '../../hooks/useApi';
import { PageLoader } from '../../components/ui';
import PortfolioView from './PortfolioView';
export default function PublicPortfolio() {
  const { slug } = useParams(); const { data, loading, error } = useApi(`/portfolio/public/${slug}`);
  if (loading) return <PageLoader />;
  if (error) return <div className="flex min-h-screen flex-col items-center justify-center gap-3 p-6 text-center"><h1 className="h1">Portfolio not found</h1><p className="text-slate-500">This portfolio does not exist or is private.</p><Link to="/" className="btn-primary">Go to CareerLaunch</Link></div>;
  return <PortfolioView p={data.portfolio} projects={data.projects} />;
}
