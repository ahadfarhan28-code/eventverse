import { TrendingUp, Calendar, BarChart3 } from 'lucide-react';
import { ChartConfig, defaultLegendShape, defaultValueLabelPosition } from 'ui/chart';
import { Card } from '../ui/card';

interface AnalyticsData {
  totalInquiries: number;
  conversionRate: string;
  monthlyStats: { month: string; totalBookings: number; confirmedBookings: number; }[];
  avgRating: string;
  testimonialCount: number;
  totalEarnings: string;
  loading: boolean;
}

interface AnalyticsTabProps {
  analyticsData: AnalyticsData;
  vendorProfile: any;
}

export function AnalyticsTab({ analyticsData, vendorProfile }: AnalyticsTabProps) {
  const chartConfig: ChartConfig = {
    totalBookings: {
      label: 'Total Bookings',
      color: 'hsl(var(--chart-1))',
    },
    confirmedBookings: {
      label: 'Confirmed',
      color: 'hsl(var(--chart-2))',
    },
  } satisfies ChartConfig;

  const chartData = analyticsData.monthlyStats.map(stat => ({
    month: stat.month,
    totalBookings: stat.totalBookings,
    confirmedBookings: stat.confirmedBookings,
  }));

  if (analyticsData.loading) {
    return (
      <div className="space-y-6">
        <div className="grid md:grid-cols-2 gap-6">
          <Card className="bg-slate-900/60 border-purple-500/20 p-6 animate-pulse">
            <div className="h-4 bg-slate-800 rounded w-3/4 mb-4"></div>
            <div className="h-8 bg-slate-800 rounded w-1/4"></div>
          </Card>
          <Card className="bg-slate-900/60 border-purple-500/20 p-6 animate-pulse">
            <div className="h-4 bg-slate-800 rounded w-3/4 mb-4"></div>
            <div className="h-8 bg-slate-800 rounded w-1/4"></div>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-4xl mb-2 text-white">Analytics Dashboard</h1>
        <p className="text-xl text-white mb-6">Track your performance metrics</p>
      </div>

      {/* Enhanced Full-width Monthly Overview with Chart */}
      <Card className="bg-slate-900/60 border border-purple-500/20 rounded-xl p-8 mb-8 w-full">
        <div className="flex items-center gap-3 mb-6">
          <BarChart3 className="w-6 h-6 text-purple-400" />
          <h3 className="text-2xl text-white">Monthly Overview (Last 6 Months)</h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
          <div>
            <div className="space-y-6">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-purple-300">Total Bookings</span>
                </div>
                <div className="text-4xl font-bold text-white">{analyticsData.totalInquiries}</div>
              </div>
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-purple-300">Confirmed Bookings</span>
                </div>
                <div className="text-4xl font-bold text-white">
                  {analyticsData.monthlyStats.reduce((sum, m) => sum + m.confirmedBookings, 0)}
                </div>
              </div>
            </div>
          </div>
          <div className="flex flex-col justify-center">
            {/* Chart from shadcn/ui */}
            <div className="h-[300px]">
              {/* Import and use BarChart or LineChart from ui/chart */}
              {/* Placeholder for chart - will implement in edit */}
              <div className="h-full bg-gradient-to-r from-purple-500/10 to-violet-500/10 rounded-lg flex items-center justify-center border border-purple-500/20">
                <BarChart3 className="w-16 h-16 text-purple-400/50" />
                <span className="ml-4 text-purple-300">Monthly Bookings Chart</span>
              </div>
            </div>
          </div>
        </div>
      </Card>

      {/* Key Metrics Grid */}
      <div className="grid md:grid-cols-3 gap-6">
        <Card className="bg-slate-900/60 border-purple-500/20 p-6">
          <div className="flex items-center gap-3 mb-2">
            <TrendingUp className="w-5 h-5 text-green-400" />
            <span className="text-sm text-purple-300">Conversion Rate</span>
          </div>
          <div className="text-3xl font-bold text-white">{analyticsData.conversionRate}</div>
        </Card>
        <Card className="bg-slate-900/60 border-purple-500/20 p-6">
          <div className="flex items-center gap-3 mb-2">
            <Star className="w-5 h-5 text-yellow-400" />
            <span className="text-sm text-purple-300">Avg Rating</span>
          </div>
          <div className="text-3xl font-bold text-white">{analyticsData.avgRating}</div>
          {analyticsData.testimonialCount > 0 && (
            <span className="text-xs text-purple-400">({analyticsData.testimonialCount} testimonials)</span>
          )}
        </Card>
        <Card className="bg-slate-900/60 border-purple-500/20 p-6">
          <div className="flex items-center gap-3 mb-2">
            <DollarSign className="w-5 h-5 text-green-400" />
            <span className="text-sm text-purple-300">Total Earnings</span>
          </div>
          <div className="text-3xl font-bold text-white">{analyticsData.totalEarnings}</div>
        </Card>
      </div>
    </div>
  );
}

