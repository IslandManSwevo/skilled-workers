import { useEffect, useMemo, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { RefreshCcw, AlertTriangle, ToggleLeft, ToggleRight } from 'lucide-react';
import { adminClient } from '@/lib/api';
import { Job, Technician, FinancialSummary, JobStatus, ServiceRate, TechnicianResponse } from '@/types';
import { JobCard } from '@/components/jobs/JobCard';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { JobIntakeForm, JobIntakeValues } from '@/components/forms/JobIntakeForm';
import { AssignTechnicianSheet } from '@/components/dispatch/AssignTechnicianSheet';
import { JobActionSheet } from '@/components/jobs/JobActionSheet';

type FilterOption = 'all' | 'dispatch' | 'unpaid' | 'needsProof';
type JobWithMeta = Job & {
  hoursOutstanding: number;
  acceptanceMinutes: number | null;
  declineCount: number;
  latestResponse: TechnicianResponse | null;
  latestDecline: TechnicianResponse | null;
};
const FILTER_STORAGE_KEY = 'coolfix-job-filter';

export const AdminDashboard = () => {
  const queryClient = useQueryClient();
  const [assignJob, setAssignJob] = useState<Job | null>(null);
  const [selectedJob, setSelectedJob] = useState<Job | null>(null);
  const [filter, setFilter] = useState<FilterOption>('all');
  const previousDispatchCount = useRef<number>(0);
  const jobsQuery = useQuery({
    queryKey: ['jobs'],
    queryFn: async () => (await adminClient.get<Job[]>('/jobs')).data
  });

  const techniciansQuery = useQuery({
    queryKey: ['technicians'],
    queryFn: async () => (await adminClient.get<Technician[]>('/technicians')).data
  });

  const financialsQuery = useQuery({
    queryKey: ['financials'],
    queryFn: async () => (await adminClient.get<FinancialSummary>('/financials')).data
  });

  const serviceRatesQuery = useQuery({
    queryKey: ['service-rates'],
    queryFn: async () => (await adminClient.get<ServiceRate[]>('/service-rates', { params: { includeInactive: true } })).data,
    staleTime: 1000 * 60 * 10
  });

  const toggleRateMutation = useMutation({
    mutationFn: async ({ id, is_active }: { id: string; is_active: boolean }) => {
      const response = await adminClient.patch<ServiceRate>(`/service-rates/${id}/status`, { is_active });
      return response.data;
    },
    onSuccess: () => {
      toast.success('Service menu updated');
      queryClient.invalidateQueries({ queryKey: ['service-rates'] });
    },
    onError: (error: unknown) => {
      const message = error instanceof Error ? error.message : 'Could not update service menu';
      toast.error(message);
    }
  });

  const createJobMutation = useMutation({
    mutationFn: async (values: JobIntakeValues) => {
      const quoted = Number(values.quoted_price);
      if (Number.isNaN(quoted)) {
        throw new Error('Quoted price must be a number');
      }
      const payload = {
        customer: {
          name: values.customer_name,
          phone_number: values.customer_phone,
          physical_address: values.customer_address,
          directions_landmarks: values.directions_landmarks,
          gate_code: values.gate_code?.trim() || null
        },
        description: values.description,
        quoted_price: quoted,
        scheduled_date: values.scheduled_date ? new Date(values.scheduled_date).toISOString() : null,
        service_rate_id: values.service_rate_id || null
      };
      await adminClient.post('/jobs', payload);
    },
    onSuccess: () => {
      toast.success('Job logged and ready to dispatch');
      queryClient.invalidateQueries({ queryKey: ['jobs'] });
      queryClient.invalidateQueries({ queryKey: ['financials'] });
    },
    onError: (error: unknown) => {
      const message = error instanceof Error ? error.message : 'Could not log job';
      toast.error(message);
    }
  });

  const assignTechMutation = useMutation({
    mutationFn: async ({ jobId, technicianId }: { jobId: string; technicianId: string }) => {
      await adminClient.post(`/jobs/${jobId}/assign`, { technician_id: technicianId });
    },
    onSuccess: () => {
      toast.success('Technician dispatched via WhatsApp');
      queryClient.invalidateQueries({ queryKey: ['jobs'] });
      setAssignJob(null);
    },
    onError: (error: unknown) => {
      const message = error instanceof Error ? error.message : 'Could not assign technician';
      toast.error(message);
    }
  });

  const updateJobMutation = useMutation({
    mutationFn: async ({ jobId, payload }: { jobId: string; payload: Partial<Pick<Job, 'status' | 'payment_received'>> }) => {
      const response = await adminClient.patch<Job>(`/jobs/${jobId}`, payload);
      return response.data;
    },
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ['jobs'] });
      queryClient.invalidateQueries({ queryKey: ['financials'] });
      setSelectedJob((prev) => (prev?.id === updated.id ? updated : prev));
    },
    onError: (error: unknown) => {
      const message = error instanceof Error ? error.message : 'Could not update job';
      toast.error(message);
    }
  });

  const approveProofMutation = useMutation({
    mutationFn: async (jobId: string) => {
      const response = await adminClient.post<Job>(`/jobs/${jobId}/approve-proof`);
      return response.data;
    },
    onSuccess: (updated) => {
      toast.success('Photo approved');
      queryClient.invalidateQueries({ queryKey: ['jobs'] });
      queryClient.invalidateQueries({ queryKey: ['financials'] });
      setSelectedJob(updated);
    },
    onError: (error: unknown) => {
      const message = error instanceof Error ? error.message : 'Could not approve photo';
      toast.error(message);
    }
  });

  const rejectProofMutation = useMutation({
    mutationFn: async (jobId: string) => {
      const response = await adminClient.post<Job>(`/jobs/${jobId}/request-proof`);
      return response.data;
    },
    onSuccess: (updated) => {
      toast.info('Technician asked for new photo');
      queryClient.invalidateQueries({ queryKey: ['jobs'] });
      setSelectedJob(updated);
    },
    onError: (error: unknown) => {
      const message = error instanceof Error ? error.message : 'Could not request new photo';
      toast.error(message);
    }
  });

  const activeJobs = jobsQuery.data ?? [];
  const jobsWithMeta: JobWithMeta[] = useMemo(() => {
    const now = Date.now();
    return activeJobs.map((job) => {
      const createdAt = job.created_at ? new Date(job.created_at).getTime() : now;
      const hoursOutstanding = Math.max(0, Math.round((now - createdAt) / (1000 * 60 * 60)));
      let acceptanceMinutes: number | null = null;
      if (job.technician_assigned_at) {
        const assignedAt = new Date(job.technician_assigned_at).getTime();
        acceptanceMinutes = Math.max(0, Math.floor((now - assignedAt) / (1000 * 60)));
      }
      const responseHistory = job.response_history ?? [];
      let declineCount = 0;
      let latestDecline: TechnicianResponse | null = null;
      const latestResponse: TechnicianResponse | null = responseHistory.length ? responseHistory[0] : null;
      for (const entry of responseHistory) {
        if (entry.response_type === 'declined') {
          declineCount += 1;
          if (!latestDecline) {
            latestDecline = entry;
          }
        }
      }
      return { ...job, hoursOutstanding, acceptanceMinutes, declineCount, latestDecline, latestResponse };
    });
  }, [activeJobs]);

  const needsDispatch = useMemo(
    () => jobsWithMeta.filter((job) => job.status === 'New'),
    [jobsWithMeta]
  );
  const reviewingJobs = useMemo(
    () => jobsWithMeta.filter((job) => job.status === 'Review'),
    [jobsWithMeta]
  );
  const unpaidJobs = useMemo(
    () => jobsWithMeta.filter((job) => !job.payment_received),
    [jobsWithMeta]
  );
  const needsProof = useMemo(
    () => jobsWithMeta.filter((job) => !job.photo_proof_url || job.status === 'Review'),
    [jobsWithMeta]
  );
  const filteredJobs = useMemo(() => {
    const jobPool = filter === 'unpaid' ? unpaidJobs : jobsWithMeta;
    switch (filter) {
      case 'dispatch':
        return needsDispatch;
      case 'unpaid':
        return jobPool;
      case 'needsProof':
        return needsProof;
      default:
        return jobPool;
    }
  }, [filter, jobsWithMeta, needsDispatch, unpaidJobs, needsProof]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const stored = window.localStorage.getItem(FILTER_STORAGE_KEY) as FilterOption | null;
    if (stored && ['all', 'dispatch', 'unpaid', 'needsProof'].includes(stored)) {
      setFilter(stored);
    }
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    window.localStorage.setItem(FILTER_STORAGE_KEY, filter);
  }, [filter]);

  useEffect(() => {
    if (previousDispatchCount.current && needsDispatch.length > previousDispatchCount.current) {
      toast.warning('New job waiting for dispatch', {
        description: 'Assign it now to keep technicians busy.'
      });
    }
    previousDispatchCount.current = needsDispatch.length;
  }, [needsDispatch.length]);

  const overdueAlertCount = useRef<number>(0);
  const acceptanceAlerted = useRef<Set<string>>(new Set());
  const declineAlerted = useRef<Map<string, string>>(new Map());
  const declinePrimed = useRef(false);
  useEffect(() => {
    const overdue = unpaidJobs.filter((job) => job.hoursOutstanding >= 24);
    if (overdue.length > 0 && overdue.length !== overdueAlertCount.current) {
      toast.error(`${overdue.length} job(s) unpaid 24h+`, {
        description: 'Collect cash or follow up via WhatsApp now.'
      });
    }
    overdueAlertCount.current = overdue.length;
  }, [unpaidJobs]);

  useEffect(() => {
    const thresholdMinutes = 10;
    const pending = jobsWithMeta.filter(
      (job) => job.technician_id && !job.technician_accepted && job.technician_assigned_at
    );
    const now = Date.now();
    pending.forEach((job) => {
      const assignedAt = job.technician_assigned_at ? new Date(job.technician_assigned_at).getTime() : now;
      const diffMinutes = Math.floor((now - assignedAt) / (1000 * 60));
      if (diffMinutes >= thresholdMinutes && !acceptanceAlerted.current.has(job.id)) {
        const whatsAppLink = job.technician_phone
          ? `https://wa.me/${job.technician_phone.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(
              `Need you to confirm the ${job.service_rate_name ?? job.description} visit for ${job.customer_address}. Reply yes or no.`
            )}`
          : null;
        toast.warning(`Technician hasn't accepted ${job.customer_name}'s job`, {
          description: `Waiting ${diffMinutes} minute(s) for ${job.technician_name ?? 'technician'}.` ,
          action: whatsAppLink
            ? {
                label: 'WhatsApp tech',
                onClick: () => window.open(whatsAppLink, '_blank')
              }
            : undefined
        });
        acceptanceAlerted.current.add(job.id);
      }
    });

    acceptanceAlerted.current.forEach((jobId) => {
      if (!pending.some((job) => job.id === jobId)) {
        acceptanceAlerted.current.delete(jobId);
      }
    });
  }, [jobsWithMeta, setAssignJob]);

  useEffect(() => {
    if (!declinePrimed.current) {
      if (jobsWithMeta.length === 0) return;
      jobsWithMeta.forEach((job) => {
        if (job.latestDecline) {
          declineAlerted.current.set(job.id, job.latestDecline.id);
        }
      });
      declinePrimed.current = true;
      return;
    }
    jobsWithMeta.forEach((job) => {
      const latestDecline = job.latestDecline;
      if (!latestDecline) {
        declineAlerted.current.delete(job.id);
        return;
      }
      const lastShown = declineAlerted.current.get(job.id);
      if (lastShown === latestDecline.id) {
        return;
      }
      const techLabel = latestDecline.technician_name ?? job.technician_name ?? 'Technician';
      toast.error(`${techLabel} declined ${job.customer_name}'s job`, {
        description: latestDecline.reason ?? 'No reason provided.',
        action:
          job.status === 'New'
            ? {
                label: 'Reassign',
                onClick: () => setAssignJob(job)
              }
            : undefined
      });
      declineAlerted.current.set(job.id, latestDecline.id);
    });
  }, [jobsWithMeta]);

  const handleAssignTechnician = (job: Job) => {
    setAssignJob(job);
  };

  const handleAssignSubmit = async (technicianId: string) => {
    if (!assignJob) return;
    await assignTechMutation.mutateAsync({ jobId: assignJob.id, technicianId });
  };

  const handleStatusChange = async (nextStatus: JobStatus) => {
    if (!selectedJob || selectedJob.status === nextStatus) return;
    await updateJobMutation.mutateAsync({ jobId: selectedJob.id, payload: { status: nextStatus } });
    toast.success('Status updated');
  };

  const handlePaymentChange = async (paid: boolean) => {
    if (!selectedJob) return;
    await updateJobMutation.mutateAsync({
      jobId: selectedJob.id,
      payload: {
        payment_received: paid,
        ...(paid && selectedJob.status !== 'Completed' ? { status: 'Completed' as JobStatus } : {})
      }
    });
    toast.success(paid ? 'Payment confirmed' : 'Payment reset');
  };

  const handleApproveProof = async () => {
    if (!selectedJob) return;
    await approveProofMutation.mutateAsync(selectedJob.id);
  };

  const handleRejectProof = async () => {
    if (!selectedJob) return;
    await rejectProofMutation.mutateAsync(selectedJob.id);
  };

  const handleManualRefresh = () => {
    queryClient.invalidateQueries({ queryKey: ['jobs'] });
    queryClient.invalidateQueries({ queryKey: ['technicians'] });
    queryClient.invalidateQueries({ queryKey: ['financials'] });
  };

  const adminNet = financialsQuery.data?.adminNet ?? 0;
  const agedUnpaidCount = unpaidJobs.filter((job) => job.hoursOutstanding >= 24).length;
  const filterOptions: Array<{ value: FilterOption; label: string; count: number }> = [
    { value: 'all', label: 'All', count: jobsWithMeta.length },
    { value: 'dispatch', label: 'Needs Dispatch', count: needsDispatch.length },
    { value: 'unpaid', label: agedUnpaidCount ? `Unpaid (${agedUnpaidCount} ⚠️)` : 'Unpaid', count: unpaidJobs.length },
    { value: 'needsProof', label: 'Needs Proof', count: needsProof.length }
  ];

  return (
    <div className="mx-auto flex min-h-screen max-w-6xl flex-col gap-6 bg-bahama-sand px-4 py-6 sm:px-6">
      <header className="space-y-2 rounded-3xl bg-white/80 p-5 shadow-glass">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm uppercase tracking-wide text-bahama-navy/60">Cool & Fix</p>
            <h1 className="text-3xl font-black text-bahama-navy">Dispatch Board</h1>
          </div>
          <Button variant="outline" className="rounded-2xl" onClick={handleManualRefresh}>
            <RefreshCcw className="mr-2 h-4 w-4" /> Sync
          </Button>
        </div>
        <p className="text-bahama-navy/70">Log requests, assign technicians, and keep commissions protected.</p>
        {needsDispatch.length > 0 && (
          <div className="flex items-center gap-2 rounded-2xl bg-amber-50 p-3 text-sm text-amber-700">
            <AlertTriangle className="h-4 w-4" /> {needsDispatch.length} job(s) need dispatch now.
          </div>
        )}
      </header>

      <section className="grid gap-4 sm:grid-cols-3">
        <MetricCard label="Month Revenue" value={`$${(financialsQuery.data?.totalRevenue ?? 0).toFixed(2)}`} />
        <MetricCard label="Tech Payout" value={`$${(financialsQuery.data?.totalTechPayout ?? 0).toFixed(2)}`} />
        <MetricCard label="Admin Net" value={`$${adminNet.toFixed(2)}`} highlight />
      </section>

      <section className="rounded-3xl bg-white p-5 shadow-glass">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-semibold text-bahama-navy">Quick Intake</h2>
            <p className="text-sm text-bahama-navy/70">Everything starts on WhatsApp, we finish it here.</p>
          </div>
        </div>
        <JobIntakeForm
          onSubmit={(values) => createJobMutation.mutateAsync(values)}
          isSubmitting={createJobMutation.isPending}
          serviceRates={(serviceRatesQuery.data ?? []).filter((rate) => rate.is_active)}
          isLoadingRates={serviceRatesQuery.isLoading}
        />
      </section>

      <section className="space-y-3 rounded-3xl bg-white p-5 shadow-glass">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl font-semibold text-bahama-navy">Service Menu</h2>
            <p className="text-sm text-bahama-navy/70">Toggle rates when fuel prices change. Active ones feed the intake form.</p>
          </div>
          <Badge className="bg-bahama-aqua/10 text-bahama-aqua">
            {serviceRatesQuery.data?.filter((rate) => rate.is_active).length ?? 0} Active
          </Badge>
        </div>
        {serviceRatesQuery.isLoading && <p className="text-sm text-bahama-navy/70">Loading rate card…</p>}
        {!serviceRatesQuery.isLoading && (serviceRatesQuery.data?.length ?? 0) === 0 && (
          <p className="text-sm text-bahama-navy/70">No menu items yet. Seed them in Supabase or via SQL.</p>
        )}
        <div className="grid gap-3">
          {(serviceRatesQuery.data ?? []).map((rate) => (
            <div key={rate.id} className="flex flex-col gap-2 rounded-2xl border border-bahama-navy/10 p-4 text-sm text-bahama-navy sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-base font-semibold text-bahama-navy">{rate.name}</p>
                <p className="text-bahama-navy/70">{rate.trade_type} · {rate.service_area}</p>
                <p className="text-sm font-semibold text-bahama-aqua">${rate.base_price.toFixed(2)}</p>
                {rate.description && <p className="text-xs text-bahama-navy/60">{rate.description}</p>}
              </div>
              <div className="flex items-center gap-3">
                <Badge className={rate.is_active ? 'bg-emerald-100 text-emerald-700' : 'bg-gray-200 text-gray-600'}>
                  {rate.is_active ? 'Active' : 'Hidden'}
                </Badge>
                <Button
                  variant="outline"
                  className="rounded-2xl"
                  disabled={toggleRateMutation.isPending}
                  onClick={() => toggleRateMutation.mutate({ id: rate.id, is_active: !rate.is_active })}
                >
                  {rate.is_active ? (
                    <span className="flex items-center gap-2 text-sm">
                      <ToggleLeft className="h-4 w-4" /> Pause
                    </span>
                  ) : (
                    <span className="flex items-center gap-2 text-sm">
                      <ToggleRight className="h-4 w-4" /> Resume
                    </span>
                  )}
                </Button>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <div className="rounded-3xl bg-white p-4 shadow-glass">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-2xl font-semibold text-bahama-navy">Technician Bench</h2>
              <p className="text-sm text-bahama-navy/70">Tap a tech to dispatch in seconds.</p>
            </div>
            <Badge className="bg-bahama-aqua/20 text-bahama-aqua">{techniciansQuery.data?.length ?? 0} Active</Badge>
          </div>
          <div className="mt-4 flex gap-3 overflow-x-auto pb-2">
            {(techniciansQuery.data ?? []).map((tech) => (
              <div key={tech.id} className="min-w-[180px] rounded-2xl bg-bahama-navy/90 p-4 text-white">
                <p className="text-lg font-semibold">{tech.name}</p>
                <p className="text-sm text-white/80">{tech.specialty}</p>
                <p className="text-xs text-white/70">Commission {Math.round(tech.commission_rate * 100)}%</p>
                <p className={tech.active_status ? 'text-emerald-200' : 'text-rose-200'}>
                  {tech.active_status ? 'On Call' : 'Unavailable'}
                </p>
              </div>
            ))}
            {(techniciansQuery.data ?? []).length === 0 && (
              <p className="text-sm text-bahama-navy/70">Add technicians from the API to see them here.</p>
            )}
          </div>
        </div>
      </section>

      <section className="space-y-4 pb-8">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-semibold text-bahama-navy">Active Jobs</h2>
            <p className="text-sm text-bahama-navy/70">
              {jobsWithMeta.length} jobs in play · {reviewingJobs.length} waiting on proof
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {filterOptions.map((option) => (
            <Button
              key={option.value}
              variant={filter === option.value ? 'default' : 'outline'}
              size="sm"
              className="rounded-2xl"
              onClick={() => setFilter(option.value)}
            >
              {option.label} <Badge className="ml-2 bg-bahama-aqua/10 text-bahama-aqua">{option.count}</Badge>
            </Button>
          ))}
        </div>
        <div className="flex flex-col gap-4">
          {jobsQuery.isLoading && <p className="text-bahama-navy/60">Loading jobs…</p>}
          {!jobsQuery.isLoading && filteredJobs.length === 0 && (
            <p className="text-bahama-navy/60">No jobs yet. Log one above.</p>
          )}
          {filteredJobs.map((job) => (
            <JobCard
              key={job.id}
              job={job}
              hoursOutstanding={job.hoursOutstanding}
              acceptanceMinutes={job.acceptanceMinutes}
              onAssignTechnician={handleAssignTechnician}
              onManageJob={(selected) => setSelectedJob(selected)}
            />
          ))}
        </div>
      </section>

      <AssignTechnicianSheet
        open={Boolean(assignJob)}
        job={assignJob}
        technicians={techniciansQuery.data ?? []}
        onOpenChange={(open) => !open && setAssignJob(null)}
        onAssign={handleAssignSubmit}
        isAssigning={assignTechMutation.isPending}
      />

      <JobActionSheet
        open={Boolean(selectedJob)}
        job={selectedJob}
        onOpenChange={(open) => !open && setSelectedJob(null)}
        onStatusChange={handleStatusChange}
        onPaymentChange={handlePaymentChange}
        isUpdating={updateJobMutation.isPending}
        onApproveProof={handleApproveProof}
        onRejectProof={handleRejectProof}
        isProofUpdating={approveProofMutation.isPending || rejectProofMutation.isPending}
      />
    </div>
  );
};

const MetricCard = ({ label, value, highlight = false }: { label: string; value: string; highlight?: boolean }) => (
  <Card className={`rounded-3xl border-none ${highlight ? 'bg-bahama-aqua text-white' : 'bg-white/90 text-bahama-navy'}`}>
    <CardHeader>
      <CardTitle className="text-sm uppercase tracking-wide opacity-70">{label}</CardTitle>
    </CardHeader>
    <CardContent>
      <p className="text-3xl font-bold">{value}</p>
    </CardContent>
  </Card>
);
