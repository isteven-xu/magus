import React from 'react';
import { Layers, Play, Clock, BarChart3, Activity } from 'lucide-react';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '../../../components/ui/tooltip';

interface QueueMetricsProps {
  metrics: {
    globalQueues: number;
    dagBasedQueues: number;
    activeQueues: number;
    totalRunning: number;
    totalQueued: number;
    totalActive: number;
    utilization: number;
  };
  isLoading?: boolean;
}

function QueueMetrics({ metrics, isLoading }: QueueMetricsProps) {
  // Define metric cards data
  const metricCards = [
    {
      title: '全局队列',
      value: metrics.globalQueues,
      icon: <Layers className="h-5 w-5 text-blue-500" />,
      tooltip: '全局共享队列（受最大并发限制，可处理多个流程运行）',
    },
    {
      title: '按流程队列',
      value: metrics.dagBasedQueues,
      icon: <Layers className="h-5 w-5 text-gray-500" />,
      tooltip: '按流程独立队列（每个流程拥有独立队列，受最大活动运行数限制，默认 1）',
    },
    {
      title: '活跃队列',
      value: metrics.activeQueues,
      icon: <Activity className="h-5 w-5 text-green-500" />,
      tooltip: '当前存在运行或排队中的流程运行的队列数量',
    },
    {
      title: '运行中',
      value: metrics.totalRunning,
      icon: <Play className="h-5 w-5 text-green-500" />,
      tooltip: '所有队列中当前正在执行的流程运行总数',
    },
    {
      title: '排队中',
      value: metrics.totalQueued,
      icon: <Clock className="h-5 w-5 text-purple-500" />,
      tooltip: '所有队列中等待执行的流程运行总数',
    },
    {
      title: '利用率',
      value: `${metrics.utilization}%`,
      icon: <BarChart3 className="h-5 w-5 text-orange-500" />,
      tooltip: '已使用的全局队列容量百分比（运行总数 ÷ 全局队列最大并发）',
    },
  ];

  return (
    <div className="border rounded bg-card flex-shrink-0">
      {/* Dense metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 divide-x divide-y lg:divide-y-0">
        {metricCards.map((card) => (
          <Tooltip key={card.title}>
            <TooltipTrigger asChild>
              <div className="p-2 sm:p-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 sm:gap-2 cursor-help">
                <div className="flex items-center gap-1 sm:gap-2">
                  {React.cloneElement(card.icon, {
                    className: card.icon.props.className.replace(
                      'h-5 w-5',
                      'h-3 w-3'
                    ),
                  })}
                  <span className="text-xs font-medium text-muted-foreground">
                    {card.title}
                  </span>
                </div>
                <span className="text-lg font-bold">
                  {isLoading ? '-' : card.value}
                </span>
              </div>
            </TooltipTrigger>
            <TooltipContent>
              <p className="max-w-xs">{card.tooltip}</p>
            </TooltipContent>
          </Tooltip>
        ))}
      </div>
    </div>
  );
}

export default QueueMetrics;
