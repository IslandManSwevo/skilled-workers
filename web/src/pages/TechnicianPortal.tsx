import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useMutation, useQuery } from '@tanstack/react-query';
import imageCompression from 'browser-image-compression';
import { toast } from 'sonner';
import { techClient } from '@/lib/api';
import { JobStatus, TechJobPayload } from '@/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress, ProgressBar } from '@/components/ui/progress';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { UploadCloud, Loader2, WifiOff, Lock, AlertTriangle } from 'lucide-react';

const statusFlow: JobStatus[] = ['Scheduled', 'In_Progress', 'Review', 'Awaiting_Payment', 'Completed'];

const getStatusLabel = (status: JobStatus) =>
  ({
    Scheduled: 'Scheduled',
    In_Progress: 'On Site',
    Review: 'Waiting on Admin',
    Awaiting_Payment: 'Customer Paying',
    Completed: 'Done',
    New: 'New',
    Cancelled: 'Cancelled'
  }[status]);

export const TechnicianPortal = () => {
  const { jobId, token } = useParams<{ jobId: string; token: string }>();
  const [isOnline, setIsOnline] = useState<boolean>(typeof navigator !== 'undefined' ? navigator.onLine : true);
  const [declineOpen, setDeclineOpen] = useState(false);
  const [declineReason, setDeclineReason] = useState('');

  useEffect(() => {
    const updateStatus = () => setIsOnline(navigator.onLine);
    window.addEventListener('online', updateStatus);
    window.addEventListener('offline', updateStatus);
    return () => {
      window.removeEventListener('online', updateStatus);
      window.removeEventListener('offline', updateStatus);
    };
  }, []);

  const jobQuery = useQuery({
    enabled: Boolean(jobId && token),
    queryKey: ['tech-job', jobId, token],
    queryFn: async () => (await techClient.get<TechJobPayload>(`/${jobId}`, { params: { token } })).data,
    retry: false
  });

  const uploadMutation = useMutation({
    mutationFn: async (file: File) => {
      if (!jobId || !token) throw new Error('Missing job context');
      const compressed = await imageCompression(file, { maxSizeMB: 1.2, maxWidthOrHeight: 1400, useWebWorker: true });
      const formData = new FormData();
      formData.append('photo', compressed, compressed.name);
      formData.append('token', token);
      await techClient.post(`/${jobId}/photo`, formData, {
        params: { token },
        headers: { 'Content-Type': 'multipart/form-data' }
      });
    },
    onSuccess: () => {
      toast.success('Photo uploaded');
      jobQuery.refetch();
    },
    onError: () => toast.error('Upload failed, try again')
  });

  const statusMutation = useMutation({
    mutationFn: async (status: JobStatus) => {
      if (!jobId || !token) throw new Error('Missing job context');
      await techClient.post(`/${jobId}/status`, { status, token });
    },
    onSuccess: () => {
      toast.success('Status updated');
      jobQuery.refetch();
    },
    onError: (error: unknown) => {
      const message = error instanceof Error ? error.message : 'Could not update status';
      toast.error(message);
    }
  });

  const acceptanceMutation = useMutation({
    mutationFn: async () => {
      if (!jobId || !token) throw new Error('Missing job context');
      await techClient.post(`/${jobId}/accept`, { token });
    },
    onSuccess: () => {
      toast.success('Price locked. Dispatch sees you accepted.');
      jobQuery.refetch();
    },
    onError: (error: unknown) => {
      const message = error instanceof Error ? error.message : 'Could not record acceptance';
      toast.error(message);
    }
  });

  const declineMutation = useMutation({
    mutationFn: async (reason: string) => {
      if (!jobId || !token) throw new Error('Missing job context');
      await techClient.post(`/${jobId}/decline`, { reason, token });
    },
    onSuccess: () => {
      toast.info('Dispatcher notified. This job will be reassigned.');
      setDeclineReason('');
      setDeclineOpen(false);
      jobQuery.refetch();
    },
    onError: (error: unknown) => {
      const message = error instanceof Error ? error.message : 'Could not send decline';
      toast.error(message);
    }
  });

  const progressValue = useMemo(() => {
    if (!jobQuery.data) return 0;
    const idx = statusFlow.indexOf(jobQuery.data.job_status);
    if (idx === -1) return 0;
    return (idx / (statusFlow.length - 1)) * 100;
  }, [jobQuery.data]);

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    await uploadMutation.mutateAsync(file);
    event.target.value = '';
  };

  const canComplete = Boolean(jobQuery.data?.photo_proof_url);

  const actionButtons: Array<{ status: JobStatus; label: string }> = [
    { status: 'In_Progress', label: 'Start Job' },
    { status: 'Review', label: 'Send for Review' },
    { status: 'Awaiting_Payment', label: 'Waiting on Payment' },
    { status: 'Completed', label: 'Mark Complete' }
  ];

  const job = jobQuery.data;

  const handleDeclineSubmit = async () => {
    const trimmed = declineReason.trim();
    if (trimmed.length < 3) {
      toast.error('Give dispatch a quick reason (3+ characters).');
      return;
    }
    await declineMutation.mutateAsync(trimmed);
  };

  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col gap-4 bg-bahama-navy px-4 py-6 text-white">
      {!isOnline && (
        <div className="flex items-center gap-2 rounded-2xl bg-rose-500/40 p-3 text-sm">
          <WifiOff className="h-4 w-4" /> No internet. Updates will retry when back online.
        </div>
      )}
      {jobQuery.isLoading && <p className="text-center text-white/80">Loading job…</p>}
      {jobQuery.isError && (
        <Card className="rounded-3xl border-0 bg-white/95 text-bahama-navy">
          <CardContent className="p-6 text-center">
            <p className="text-lg font-semibold">Job link expired</p>
            <p className="text-sm text-bahama-navy/70">Call the dispatcher for a new WhatsApp link.</p>
          </CardContent>
        </Card>
      )}
      {job && (
        <>
          <Card className="rounded-3xl border-none bg-white/95 text-bahama-navy">
            <CardHeader>
              <CardTitle className="text-2xl">{getStatusLabel(job.job_status)}</CardTitle>
              <p className="text-sm text-bahama-navy/70">Stay on this page until the job is marked complete.</p>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <p className="text-xs uppercase tracking-wide text-bahama-navy/60">Location</p>
                <p className="text-lg font-semibold">{job.customer_address}</p>
                <p className="text-sm text-bahama-navy/70">{job.directions_landmarks}</p>
              </div>
              {job.service_rate_name && (
                <div className="rounded-2xl bg-bahama-aqua/5 p-3">
                  <p className="text-xs uppercase tracking-wide text-bahama-navy/60">Service menu</p>
                  <p className="text-base font-semibold text-bahama-navy">
                    {job.service_rate_name}
                    {job.service_area ? ` · ${job.service_area}` : ''}
                  </p>
                  <p className="text-xs text-bahama-navy/60">
                    Locked payout from dispatch — call before doing extra work.
                  </p>
                  {job.service_base_price != null && job.service_base_price !== job.quoted_price && (
                    <p className="text-xs text-bahama-navy/50">
                      Base ${job.service_base_price.toFixed(2)} · Adjusted quote ${job.quoted_price.toFixed(2)}
                    </p>
                  )}
                </div>
              )}
              {!job.technician_accepted && (
                <div className="space-y-3 rounded-2xl border border-bahama-aqua/40 bg-bahama-aqua/10 p-4 text-sm text-bahama-navy">
                  <p className="font-semibold text-bahama-navy">Tap to accept this visit at ${job.quoted_price.toFixed(2)}.</p>
                  <p className="text-bahama-navy/70">
                    Once accepted, dispatch shares full customer contact details. If the scope changes on site, call before doing extra work.
                  </p>
                  <Button
                    className="h-12 w-full rounded-2xl text-base"
                    variant="default"
                    disabled={acceptanceMutation.isPending}
                    onClick={() => acceptanceMutation.mutate()}
                  >
                    {acceptanceMutation.isPending ? 'Locking in…' : 'Accept and view contact'}
                  </Button>
                  <div className="rounded-2xl bg-white/60 p-3 text-xs text-bahama-navy">
                    {!declineOpen ? (
                      <button
                        type="button"
                        className="flex w-full items-center justify-center gap-2 font-semibold text-rose-600"
                        onClick={() => setDeclineOpen(true)}
                      >
                        <AlertTriangle className="h-3.5 w-3.5" /> Can't take it? Decline job
                      </button>
                    ) : (
                      <div className="space-y-2">
                        <div className="flex items-center gap-2 text-rose-700">
                          <AlertTriangle className="h-4 w-4" /> Tell dispatch why you can't make it.
                        </div>
                        <Textarea
                          placeholder="e.g. Truck down, across island, double-booked"
                          value={declineReason}
                          onChange={(event) => setDeclineReason(event.target.value)}
                          disabled={declineMutation.isPending}
                        />
                        <div className="flex gap-2">
                          <Button
                            type="button"
                            className="flex-1 rounded-2xl border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100"
                            variant="outline"
                            disabled={declineMutation.isPending}
                            onClick={handleDeclineSubmit}
                          >
                            {declineMutation.isPending ? 'Sending…' : 'Send decline'}
                          </Button>
                          <Button
                            type="button"
                            className="flex-1 rounded-2xl"
                            variant="outline"
                            disabled={declineMutation.isPending}
                            onClick={() => {
                              setDeclineOpen(false);
                              setDeclineReason('');
                            }}
                          >
                            Keep job
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
              <div>
                <p className="text-xs uppercase tracking-wide text-bahama-navy/60">Quoted</p>
                <p className="text-3xl font-bold text-bahama-aqua">${job.quoted_price.toFixed(2)}</p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-wide text-bahama-navy/60">Progress</p>
                <Progress className="bg-bahama-navy/10">
                  <ProgressBar value={progressValue} />
                </Progress>
              </div>
            </CardContent>
          </Card>

          <Card className="rounded-3xl border-none bg-white/95 text-bahama-navy">
            <CardHeader>
              <CardTitle className="text-xl">Proof Photo</CardTitle>
              <p className="text-sm text-bahama-navy/70">Upload once the work is done. Keep it under 1.5MB.</p>
            </CardHeader>
            <CardContent className="space-y-4">
              {job.photo_proof_url && (
                <img src={job.photo_proof_url} alt="Proof" className="w-full rounded-2xl border border-bahama-navy/10" />
              )}
              <label className="flex h-20 w-full cursor-pointer items-center justify-center rounded-2xl border-2 border-dashed border-bahama-aqua/60 bg-bahama-aqua/5 text-bahama-aqua">
                <div className="flex items-center gap-2 text-base font-semibold">
                  <UploadCloud className="h-5 w-5" /> Upload Photo
                </div>
                <Input type="file" accept="image/*" capture="environment" className="sr-only" onChange={handleFileChange} disabled={uploadMutation.isPending} />
              </label>
              {uploadMutation.isPending && (
                <p className="flex items-center gap-2 text-sm text-bahama-navy/70">
                  <Loader2 className="h-4 w-4 animate-spin" /> Compressing and uploading…
                </p>
              )}
            </CardContent>
          </Card>

          <Card className="rounded-3xl border-none bg-white/95 text-bahama-navy">
            <CardHeader>
              <CardTitle className="text-xl">Update Status</CardTitle>
              <p className="text-sm text-bahama-navy/70">Only move forward, never back.</p>
            </CardHeader>
            <CardContent className="grid gap-3">
              {actionButtons.map((action) => {
                const allowed = canTriggerStatus(job.job_status, action.status);
                const disabled =
                  !allowed ||
                  statusMutation.isPending ||
                  (action.status === 'Completed' && !canComplete);
                return (
                  <Button
                    key={action.status}
                    className="h-14 rounded-2xl text-lg"
                    disabled={disabled}
                    onClick={() => statusMutation.mutate(action.status)}
                  >
                    {disabled && action.status === 'Completed' && !canComplete ? 'Upload proof to finish' : action.label}
                  </Button>
                );
              })}
            </CardContent>
          </Card>
          {!job.technician_accepted && (
            <Card className="rounded-3xl border-none bg-white/95 text-bahama-navy">
              <CardHeader>
                <CardTitle className="text-xl">Contact Info Locked</CardTitle>
                <p className="text-sm text-bahama-navy/70">Accept the price above to reveal phone numbers or WhatsApp links.</p>
              </CardHeader>
              <CardContent className="flex items-center gap-3 rounded-2xl border border-dashed border-bahama-navy/30 p-4 text-sm">
                <Lock className="h-5 w-5 text-bahama-navy/60" />
                <p className="text-bahama-navy/70">Dispatch protects commissions until you confirm.</p>
              </CardContent>
            </Card>
          )}
        </>
      )}
    </div>
  );
};

const canTriggerStatus = (current: JobStatus, target: JobStatus) => {
  const order: Record<JobStatus, number> = {
    New: 0,
    Scheduled: 1,
    In_Progress: 2,
    Review: 3,
    Awaiting_Payment: 4,
    Completed: 5,
    Cancelled: 6
  };
  if (target === 'Completed' && current !== 'Awaiting_Payment') return false;
  if (target === 'Awaiting_Payment' && current !== 'Review') return false;
  if (target === 'Review' && current !== 'In_Progress') return false;
  if (target === 'In_Progress' && current !== 'Scheduled') return false;
  return order[target] > order[current];
};
