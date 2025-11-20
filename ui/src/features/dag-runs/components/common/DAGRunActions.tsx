/**
 * DAGRunActions component provides action buttons for DAGRun operations (stop, retry).
 *
 * @module features/dagRuns/components/common
 */
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import dayjs from '@/lib/dayjs';
import { RefreshCw, Square, X } from 'lucide-react';
import React from 'react';
import { components, Status } from '../../../../api/v2/schema';
import { AppBarContext } from '../../../../contexts/AppBarContext';
import { useConfig } from '../../../../contexts/ConfigContext';
import { useClient } from '../../../../hooks/api';
import ConfirmModal from '../../../../ui/ConfirmModal';
import LabeledItem from '../../../../ui/LabeledItem';
import StatusChip from '../../../../ui/StatusChip';

/**
 * Props for the DAGRunActions component
 */
type Props = {
  /** Current status of the DAGRun */
  dagRun?:
    | components['schemas']['DAGRunSummary']
    | components['schemas']['DAGRunDetails'];
  /** Name of the DAGRun */
  name: string;
  /** Whether to show text labels on buttons */
  label?: boolean;
  /** Function to refresh data after actions */
  refresh?: () => void;
  /** Display mode: 'compact' for icon-only, 'full' for text+icon buttons */
  displayMode?: 'compact' | 'full';
  /** Whether this is a root level dagRun (controls availability of retry/stop actions) */
  isRootLevel?: boolean;
};

/**
 * DAGRunActions component provides buttons to stop and retry DAGRun executions
 */
function DAGRunActions({
  dagRun,
  name,
  refresh,
  displayMode = 'compact',
  isRootLevel = true,
}: Props) {
  const appBarContext = React.useContext(AppBarContext);
  const config = useConfig();
  const [isStopModal, setIsStopModal] = React.useState(false);
  const [isRetryModal, setIsRetryModal] = React.useState(false);
  const [isDequeueModal, setIsDequeueModal] = React.useState(false);

  // Retry-as-new modal state
  const [retryAsNew, setRetryAsNew] = React.useState(false);
  const [newRunId, setNewRunId] = React.useState('');
  const [dagNameOverride, setDagNameOverride] = React.useState('');

  const client = useClient();

  /**
   * Reload DAGRun data after an action is performed
   */
  const reloadData = () => {
    if (refresh) {
      refresh();
    }
  };

  // Determine which buttons should be enabled based on current status and root level
  const buttonState = {
    stop: isRootLevel && dagRun?.status === Status.Running, // Running and at root level
    retry: isRootLevel && dagRun?.status !== Status.Running && dagRun?.status !== Status.Queued && dagRun?.dagRunId !== '', // Not running, not queued, has dagRunId, and at root level
    dequeue: isRootLevel && dagRun?.status === Status.Queued, // Queued and at root level
  };

  if (!dagRun || !config.permissions.runDags) {
    return <></>;
  }

  return (
    <TooltipProvider delayDuration={300}>
      <div
        className={`flex items-center ${displayMode === 'compact' ? 'space-x-1' : 'space-x-2'}`}
      >
        {/* Stop Button */}
        <Tooltip>
          <TooltipTrigger asChild>
            <span>
              {displayMode === 'compact' ? (
                <Button
                  variant="ghost"
                  size="icon"
                  disabled={!buttonState['stop']}
                  onClick={() => setIsStopModal(true)}
                  className="h-8 w-8 disabled:text-gray-400 dark:disabled:text-gray-600 cursor-pointer"
                >
                  <Square className="h-4 w-4" />
                  <span className="sr-only">停止</span>
                </Button>
              ) : (
                <Button
                  variant="outline"
                  size="sm"
                  disabled={!buttonState['stop']}
                  onClick={() => setIsStopModal(true)}
                  className="h-8 disabled:text-gray-400 dark:disabled:text-gray-600 cursor-pointer"
                >
                  <Square className="mr-2 h-4 w-4" />
                  Stop
                </Button>
              )}
            </span>
          </TooltipTrigger>
          <TooltipContent>
            <p>{isRootLevel ? 'Stop DAGRun execution' : 'Stop action only available at root dagRun level'}</p>
          </TooltipContent>
        </Tooltip>

        {/* Retry Button */}
        <Tooltip>
          <TooltipTrigger asChild>
            <span>
              {displayMode === 'compact' ? (
                <Button
                  variant="ghost"
                  size="icon"
                  disabled={!buttonState['retry']}
                  onClick={() => setIsRetryModal(true)}
                  className="h-8 w-8 disabled:text-gray-400 dark:disabled:text-gray-600 cursor-pointer"
                >
                  <RefreshCw className="h-4 w-4" />
                  <span className="sr-only">重试</span>
                </Button>
              ) : (
                <Button
                  variant="outline"
                  size="sm"
                  disabled={!buttonState['retry']}
                  onClick={() => setIsRetryModal(true)}
                  className="h-8 disabled:text-gray-400 dark:disabled:text-gray-600 cursor-pointer"
                >
                  <RefreshCw className="mr-2 h-4 w-4" />
                  Retry
                </Button>
              )}
            </span>
          </TooltipTrigger>
          <TooltipContent>
            <p>{isRootLevel ? 'Retry DAGRun execution' : 'Retry action only available at root dagRun level'}</p>
          </TooltipContent>
        </Tooltip>

        {/* Dequeue Button */}
        <Tooltip>
          <TooltipTrigger asChild>
            <span>
              {displayMode === 'compact' ? (
                <Button
                  variant="ghost"
                  size="icon"
                  disabled={!buttonState['dequeue']}
                  onClick={() => setIsDequeueModal(true)}
                  className="h-8 w-8 disabled:text-gray-400 dark:disabled:text-gray-600 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                  <span className="sr-only">出队</span>
                </Button>
              ) : (
                <Button
                  variant="outline"
                  size="sm"
                  disabled={!buttonState['dequeue']}
                  onClick={() => setIsDequeueModal(true)}
                  className="h-8 disabled:text-gray-400 dark:disabled:text-gray-600 cursor-pointer"
                >
                  <X className="mr-2 h-4 w-4" />
                  Dequeue
                </Button>
              )}
            </span>
          </TooltipTrigger>
          <TooltipContent>
            <p>{isRootLevel ? '从队列移除流程运行' : '出队操作仅在顶层流程运行处可用'}</p>
          </TooltipContent>
        </Tooltip>

        {/* Stop Confirmation Modal */}
        <ConfirmModal
          title="确认"
          buttonText="停止"
          visible={isStopModal}
          dismissModal={() => setIsStopModal(false)}
          onSubmit={async () => {
            setIsStopModal(false);
            const { error } = await client.POST('/dag-runs/{name}/{dagRunId}/stop', {
              params: {
                query: {
                  remoteNode: appBarContext.selectedRemoteNode || 'local',
                },
                path: {
                  name: name,
                  dagRunId: dagRun.dagRunId,
                },
              },
            });
            if (error) {
              console.error('Stop API error:', error);
              alert(error.message || 'An error occurred');
              return;
            }
            reloadData();
          }}
        >
          <div>确定要停止该流程运行吗？</div>
        </ConfirmModal>

        {/* Retry Confirmation Modal */}
        <ConfirmModal
          title={retryAsNew ? "重新调度流程运行" : "确认"}
          buttonText={retryAsNew ? "重新调度" : "重试"}
          visible={isRetryModal}
          dismissModal={() => {
            setIsRetryModal(false);
            setRetryAsNew(false);
            setNewRunId('');
            setDagNameOverride('');
          }}
          onSubmit={async () => {
            setIsRetryModal(false);

            if (retryAsNew) {
              // Use reschedule endpoint for retry-as-new
              const { error, data } = await client.POST('/dag-runs/{name}/{dagRunId}/reschedule', {
                params: {
                  path: {
                    name: name,
                    dagRunId: dagRun.dagRunId,
                  },
                  query: {
                    remoteNode: appBarContext.selectedRemoteNode || 'local',
                  },
                },
                body: {
                  dagRunId: newRunId || undefined, // Auto-generate if empty
                  ...(dagNameOverride ? { dagName: dagNameOverride } : {}), // Use original if empty
                  singleton: false,
                },
              });
              if (error) {
                alert(error.message || 'An error occurred');
                // Reset state on error
                setRetryAsNew(false);
                setNewRunId('');
                setDagNameOverride('');
                return;
              }
              // Show success message with new run ID
              if (data?.dagRunId) {
                alert(`New DAG run created with ID: ${data.dagRunId}${data.queued ? ' (queued)' : ''}`);
              }
              // Reset state after success
              setRetryAsNew(false);
              setNewRunId('');
              setDagNameOverride('');
            } else {
              // Use retry endpoint for regular retry
              const { error } = await client.POST('/dag-runs/{name}/{dagRunId}/retry', {
                params: {
                  path: {
                    name: name,
                    dagRunId: dagRun.dagRunId,
                  },
                  query: {
                    remoteNode: appBarContext.selectedRemoteNode || 'local',
                  },
                },
                body: {
                  dagRunId: dagRun.dagRunId,
                },
              });
              if (error) {
                alert(error.message || 'An error occurred');
                return;
              }
            }
            reloadData();
          }}
        >
          {/* Modal content structure */}
          <div className="space-y-3">
            <p className="mb-2">
              确定要重试以下执行吗？
            </p>
            <LabeledItem label="流程运行名称">
              <span className="font-mono text-sm">
                {dagRun?.name || 'N/A'}
              </span>
            </LabeledItem>
            <LabeledItem label="流程运行ID">
              <span className="font-mono text-sm">
                {dagRun?.dagRunId || 'N/A'}
              </span>
            </LabeledItem>
            {dagRun?.startedAt && (
              <LabeledItem label="开始时间">
                <span className="text-sm">
                  {dayjs(dagRun.startedAt).format('YYYY-MM-DD HH:mm:ss')}
                </span>
              </LabeledItem>
            )}
            {dagRun?.status !== undefined && (
              <LabeledItem label="状态">
                <StatusChip status={dagRun.status} size="sm">
                  {dagRun.statusLabel || ''}
                </StatusChip>
              </LabeledItem>
            )}

            {/* Reschedule checkbox */}
            <div className="flex items-center space-x-2 pt-2 border-t">
              <Checkbox
                id="reschedule"
                checked={retryAsNew}
                onCheckedChange={(checked) => setRetryAsNew(checked as boolean)}
                className="border-gray-400 dark:border-gray-500"
              />
              <Label htmlFor="reschedule" className="cursor-pointer text-sm">
                使用新的流程运行重新调度
              </Label>
            </div>

            {/* Conditional inputs when reschedule is checked */}
            {retryAsNew && (
              <div className="space-y-3 pt-2">
                <div className="space-y-1.5">
                  <Label htmlFor="new-dagrun-id" className="text-sm">
                    新的流程运行ID（可选）
                  </Label>
                  <Input
                    id="new-dagrun-id"
                    placeholder="留空则自动生成"
                    value={newRunId}
                    onChange={(e) => setNewRunId(e.target.value)}
                    className="h-8 text-sm"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="dag-name-override" className="text-sm">
                    流程名称覆盖（可选）
                  </Label>
                  <Input
                    id="dag-name-override"
                    placeholder={`留空以使用：${dagRun?.name || '原名称'}`}
                    value={dagNameOverride}
                    onChange={(e) => setDagNameOverride(e.target.value)}
                    className="h-8 text-sm"
                  />
                </div>
              </div>
            )}
          </div>
        </ConfirmModal>

        {/* Dequeue Confirmation Modal */}
        <ConfirmModal
          title="确认"
          buttonText="出队"
          visible={isDequeueModal}
          dismissModal={() => setIsDequeueModal(false)}
          onSubmit={async () => {
            setIsDequeueModal(false);

            const { error } = await client.GET('/dag-runs/{name}/{dagRunId}/dequeue', {
              params: {
                path: {
                  name: name,
                  dagRunId: dagRun.dagRunId,
                },
                query: {
                  remoteNode: appBarContext.selectedRemoteNode || 'local',
                },
              },
            });
            if (error) {
              alert(error.message || 'An error occurred');
              return;
            }
            reloadData();
          }}
        >
          <div>
            <p className="mb-2">
              确定要将以下流程运行出队吗？
            </p>
            <LabeledItem label="流程运行名称">
              <span className="font-mono text-sm">
                {dagRun?.name || 'N/A'}
              </span>
            </LabeledItem>
            <LabeledItem label="流程运行ID">
              <span className="font-mono text-sm">
                {dagRun?.dagRunId || 'N/A'}
              </span>
            </LabeledItem>
            {dagRun?.status !== undefined && (
              <LabeledItem label="状态">
                <StatusChip status={dagRun.status} size="sm">
                  {dagRun.statusLabel || ''}
                </StatusChip>
              </LabeledItem>
            )}
          </div>
        </ConfirmModal>
      </div>
    </TooltipProvider>
  );
}

export default DAGRunActions;
