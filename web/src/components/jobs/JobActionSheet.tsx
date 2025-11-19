import { Fragment } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Job, JobStatus, TechnicianResponse } from '@/types';
import { MessageSquare, CheckCircle2, Wallet, ExternalLink } from 'lucide-react';
import { cn } from '@/lib/utils';

const formatTimestamp = (iso?: string | null) => {
  if (!iso) return '';
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return '';
  return parsed.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit'
  });
};

const statusOptions: Array<{ value: JobStatus; label: string }> = [
  { value: 'New', label: 'New' },
  { value: 'Scheduled', label: 'Scheduled' },
  { value: 'In_Progress', label: 'In Progress' },
  { value: 'Review', label: 'Review' },
  { value: 'Awaiting_Payment', label: 'Awaiting Payment' },
  { value: 'Completed', label: 'Completed' },
  { value: 'Cancelled', label: 'Cancelled' }
];

interface JobActionSheetProps {
  open: boolean;
  job: Job | null;
  onOpenChange: (next: boolean) => void;
  onStatusChange: (next: JobStatus) => void;
  onPaymentChange: (paid: boolean) => void;
  isUpdating: boolean;
  onApproveProof: () => void;
  onRejectProof: () => void;
  isProofUpdating: boolean;
}

export const JobActionSheet = ({
  open,
  job,
  onOpenChange,
  onStatusChange,
  onPaymentChange,
  isUpdating,
  onApproveProof,
  onRejectProof,
  isProofUpdating
}: JobActionSheetProps) => {
  const responseHistory = job?.response_history ?? [];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg rounded-3xl border border-white/30 bg-white/95">
        <DialogHeader className="space-y-1">
          <DialogTitle className="text-2xl font-bold text-bahama-navy">
            {job ? job.customer_name : 'Job details'}
          </DialogTitle>
          {job && (
            <p className="text-sm text-bahama-navy/70">
              {job.customer_address}
              {job.gate_code ? ` · Gate: ${job.gate_code}` : ''}
            </p>
          )}
        </DialogHeader>

        {!job && <p className="text-sm text-bahama-navy/70">Select a job to manage.</p>}

        {job && (
          <div className="space-y-5 text-bahama-navy">
          <div className="rounded-2xl bg-bahama-aqua/10 p-4 text-sm">
            <p className="font-semibold uppercase tracking-wide text-bahama-navy/70">Landmarks</p>
            <p className="text-bahama-navy">{job.directions_landmarks}</p>
          </div>

          {job.service_rate_name && (
            <div className="rounded-2xl bg-white/80 p-4 text-sm shadow-inner">
              <p className="text-xs uppercase tracking-wide text-bahama-navy/60">Service menu</p>
              <div className="mt-1 flex flex-wrap items-center gap-2">
                <Badge className="bg-bahama-aqua/15 text-bahama-aqua">{job.service_rate_name}</Badge>
                {job.service_area && <span className="text-sm text-bahama-navy/70">{job.service_area}</span>}
              </div>
              <p className="mt-2 text-base font-semibold text-bahama-navy">
                ${job.quoted_price.toFixed(2)}{' '}
                {job.service_base_price != null && job.service_base_price !== job.quoted_price && (
                  <span className="text-sm font-normal text-bahama-navy/70">(Base ${job.service_base_price.toFixed(2)})</span>
                )}
              </p>
            </div>
          )}

          <div className="grid gap-3 text-sm">
            <div>
              <p className="text-xs uppercase tracking-wide text-bahama-navy/60">Job status</p>
              <Select value={job.status} onValueChange={(value) => onStatusChange(value as JobStatus)} disabled={isUpdating}>
                <SelectTrigger>
                  <SelectValue placeholder="Update status" />
                </SelectTrigger>
                <SelectContent>
                  {statusOptions.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <p className="text-xs uppercase tracking-wide text-bahama-navy/60">Payment</p>
              <Button
                className={cn('h-14 w-full rounded-2xl text-base font-semibold', job.payment_received ? 'bg-emerald-100 text-emerald-700 hover:bg-emerald-100' : '')}
                variant={job.payment_received ? 'outline' : 'default'}
                disabled={isUpdating}
                onClick={() => onPaymentChange(!job.payment_received)}
              >
                {job.payment_received ? (
                  <span className="flex items-center gap-2">
                    <CheckCircle2 className="h-5 w-5" /> Payment confirmed
                  </span>
                ) : (
                  <span className="flex items-center gap-2">
                    <Wallet className="h-5 w-5" /> Mark payment received
                  </span>
                )}
              </Button>
            </div>
          </div>

          <div className="rounded-2xl bg-bahama-navy/90 p-4 text-white">
            <p className="text-xs uppercase tracking-wide text-white/70">Technician</p>
            {job.technician_name ? (
              <div className="mt-1 flex items-center justify-between">
                <div>
                  <p className="text-lg font-semibold">{job.technician_name}</p>
                  <p className="text-sm text-white/70">{job.technician_phone}</p>
                </div>
                <Badge className="bg-white/15 text-white">{job.technician_specialty ?? 'General'}</Badge>
              </div>
            ) : (
              <p className="text-sm text-white/80">No technician assigned.</p>
            )}
            {job.technician_phone && (
              <Button asChild variant="ghost" className="mt-3 h-12 rounded-2xl bg-white/10 text-white">
                <a
                  href={`https://wa.me/${job.technician_phone.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(
                    `Need update on ${job.customer_address}. Status: ${job.status}.`
                  )}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  <MessageSquare className="mr-2 h-4 w-4" /> Ping on WhatsApp
                </a>
              </Button>
            )}
          </div>

          {responseHistory.length > 0 && (
            <div className="rounded-2xl bg-white/80 p-4 text-sm shadow-inner">
              <p className="text-xs uppercase tracking-wide text-bahama-navy/60">Technician responses</p>
              <div className="mt-2 max-h-48 space-y-2 overflow-y-auto pr-1">
                {responseHistory.slice(0, 5).map((response: TechnicianResponse) => (
                  <div key={response.id} className="rounded-2xl border border-bahama-navy/10 p-3">
                    <div className="flex items-center justify-between gap-3">
                      <Badge className={response.response_type === 'declined' ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-700'}>
                        {response.response_type === 'declined' ? 'Declined' : 'Accepted'}
                      </Badge>
                      <span className="text-xs text-bahama-navy/60">{formatTimestamp(response.response_at)}</span>
                    </div>
                    {response.reason && <p className="mt-2 text-sm text-bahama-navy/80">“{response.reason}”</p>}
                    {response.technician_name && (
                      <p className="text-xs text-bahama-navy/50">by {response.technician_name}</p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="space-y-2">
            <p className="text-xs uppercase tracking-wide text-bahama-navy/60">Proof of work</p>
            {job.photo_proof_url ? (
              <Fragment>
                <img src={job.photo_proof_url} alt="Proof" className="h-48 w-full rounded-2xl object-cover" />
                <Button asChild variant="outline" className="w-full rounded-2xl">
                  <a href={job.photo_proof_url} target="_blank" rel="noreferrer" className="flex items-center justify-center gap-2">
                    <ExternalLink className="h-4 w-4" /> Open full photo
                  </a>
                </Button>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Button className="h-12 rounded-2xl" variant="default" disabled={isProofUpdating} onClick={onApproveProof}>
                    Approve photo
                  </Button>
                  <Button className="h-12 rounded-2xl" variant="outline" disabled={isProofUpdating} onClick={onRejectProof}>
                    Request new photo
                  </Button>
                </div>
              </Fragment>
            ) : (
              <div className="flex h-32 items-center justify-center rounded-2xl border border-dashed border-bahama-navy/20 text-sm text-bahama-navy/60">
                Waiting on technician upload.
              </div>
            )}
          </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};
