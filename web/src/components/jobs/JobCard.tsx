import { Phone, MessageSquare, MapPin, UserRoundCog, Settings2, CheckCircle2, AlertTriangle, Clock } from 'lucide-react';
import { Job, TechnicianResponse } from '@/types';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

const statusConfig: Record<Job['status'], { label: string; color: string }> = {
  New: { label: 'New', color: 'bg-amber-100 text-amber-700' },
  Scheduled: { label: 'Scheduled', color: 'bg-sky-100 text-sky-700' },
  In_Progress: { label: 'In Progress', color: 'bg-blue-100 text-blue-700' },
  Review: { label: 'Review', color: 'bg-purple-100 text-purple-800' },
  Awaiting_Payment: { label: 'Awaiting Payment', color: 'bg-rose-100 text-rose-700' },
  Completed: { label: 'Completed', color: 'bg-emerald-100 text-emerald-700' },
  Cancelled: { label: 'Cancelled', color: 'bg-gray-200 text-gray-600' }
};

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

interface JobCardProps {
  job: Job;
  hoursOutstanding?: number;
  acceptanceMinutes?: number | null;
  onAssignTechnician: (job: Job) => void;
  onManageJob?: (job: Job) => void;
}

export const JobCard = ({ job, hoursOutstanding = 0, acceptanceMinutes = null, onAssignTechnician, onManageJob }: JobCardProps) => {
  const responseHistory = job.response_history ?? [];
  let latestDecline: TechnicianResponse | null = null;
  let latestAcceptance: TechnicianResponse | null = null;
  let declineCount = 0;
  for (const entry of responseHistory) {
    if (entry.response_type === 'declined') {
      declineCount += 1;
      if (!latestDecline) {
        latestDecline = entry;
      }
    }
    if (entry.response_type === 'accepted' && !latestAcceptance) {
      latestAcceptance = entry;
    }
    if (latestDecline && latestAcceptance) {
      break;
    }
  }
  const customerWhatsApp = `https://wa.me/${job.customer_phone.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(
    `Hi ${job.customer_name}, confirming your Cool & Fix visit for ${job.scheduled_date ?? 'today'}.`
  )}`;
  const technicianWhatsApp = job.technician_phone
    ? `https://wa.me/${job.technician_phone.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(
        `New job: ${job.customer_address}. Issue: ${job.description}. Landmarks: ${job.directions_landmarks}.`
      )}`
    : null;
  const waitingOnAcceptance = Boolean(job.technician_id && !job.technician_accepted);
  const acceptanceLabel = waitingOnAcceptance
    ? acceptanceMinutes != null
      ? `Waiting ${acceptanceMinutes}m`
      : 'Waiting for response'
    : 'Accepted';
  const showCashReminder = !job.payment_received && hoursOutstanding >= 24;
  const reminderMessage = `Hi ${job.customer_name}, cash for your Cool & Fix visit (${job.description}) is still outstanding. It's been ${hoursOutstanding}h since service. Please settle $${job.quoted_price.toFixed(
    2
  )} today so we can pay the technician.`;
  const reminderLink = `https://wa.me/${job.customer_phone.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(reminderMessage)}`;
  const serviceLabel = job.service_rate_name ? `${job.service_rate_name}${job.service_area ? ` · ${job.service_area}` : ''}` : null;

  return (
    <Card className="rounded-3xl border-bahama-aqua/25 bg-white/90">
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle className="text-xl">${job.customer_name}</CardTitle>
          <p className="text-sm text-bahama-navy/70">{job.customer_address}</p>
        </div>
        <Badge className={cn('text-xs', statusConfig[job.status].color)}>{statusConfig[job.status].label}</Badge>
      </CardHeader>
      <CardContent>
        {serviceLabel && (
          <div className="mb-2 flex items-center gap-2 text-sm text-bahama-navy/70">
            <Badge className="bg-bahama-aqua/10 text-bahama-aqua">{job.service_rate_name}</Badge>
            {job.service_area && <span>{job.service_area}</span>}
            {job.service_base_price != null && job.service_base_price !== job.quoted_price && (
              <span className="text-xs text-bahama-navy/60">Base ${job.service_base_price.toFixed(2)}</span>
            )}
          </div>
        )}
        <p className="text-base text-bahama-navy">{job.description}</p>
        <div className="rounded-2xl bg-bahama-navy/5 p-3 text-sm text-bahama-navy">
          <p className="font-semibold">Landmarks</p>
          <p className="text-bahama-navy/80">{job.directions_landmarks}</p>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <Button asChild variant="ghost" className="h-12 min-w-[4rem] flex-col text-xs">
            <a href={`tel:${job.customer_phone}`}>
              <Phone className="h-5 w-5" />
              Call
            </a>
          </Button>
          <Button asChild variant="ghost" className="h-12 min-w-[4rem] flex-col text-xs">
            <a href={customerWhatsApp} target="_blank" rel="noreferrer">
              <MessageSquare className="h-5 w-5" />
              Customer
            </a>
          </Button>
          <Button asChild variant="ghost" className="h-12 min-w-[4rem] flex-col text-xs">
            <a
              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(job.customer_address)}`}
              target="_blank"
              rel="noreferrer"
            >
              <MapPin className="h-5 w-5" />
              Maps
            </a>
          </Button>
        </div>
        <div className="flex flex-wrap gap-3 text-sm">
          <div className="flex-1 rounded-2xl bg-white p-3 shadow-inner">
            <p className="text-bahama-navy/60">Quoted</p>
            <p className="text-lg font-bold">${job.quoted_price.toFixed(2)}</p>
          </div>
          <div className="flex-1 rounded-2xl bg-white p-3 shadow-inner">
            <p className="text-bahama-navy/60">Tech Payout</p>
            <p className="text-lg font-bold">${job.tech_payout.toFixed(2)}</p>
          </div>
          <div className="basis-full rounded-2xl bg-white p-3 shadow-inner">
            <div className="flex items-center justify-between text-xs uppercase tracking-wide text-bahama-navy/60">
              <span>Payment</span>
              <span>{job.payment_received ? 'Received' : 'Pending'}</span>
            </div>
            <div className="mt-2 flex items-center gap-2 text-sm font-semibold">
              {job.payment_received ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
              ) : (
                <AlertTriangle className="h-4 w-4 text-amber-500" />
              )}
              <span className={job.payment_received ? 'text-emerald-600' : 'text-amber-700'}>
                {job.payment_received ? 'Cash collected' : 'Awaiting cash drop'}
              </span>
            </div>
            {showCashReminder && (
              <Button
                asChild
                variant="ghost"
                size="sm"
                className="mt-3 w-full justify-center rounded-2xl bg-rose-50 text-rose-700 hover:bg-rose-100"
              >
                <a href={reminderLink} target="_blank" rel="noreferrer">
                  <Clock className="mr-2 h-4 w-4" /> WhatsApp cash reminder
                </a>
              </Button>
            )}
          </div>
        </div>
        <div className="flex flex-col gap-3">
          {job.technician_name ? (
            <div className="flex items-center justify-between rounded-2xl bg-bahama-aqua/10 p-3">
              <div>
                <p className="text-sm text-bahama-navy/70">Assigned Technician</p>
                <p className="text-base font-semibold text-bahama-navy">{job.technician_name}</p>
                {job.technician_id && (
                  <Badge
                    className={cn(
                      'mt-1 flex items-center gap-1 text-xs',
                      waitingOnAcceptance ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'
                    )}
                  >
                    {waitingOnAcceptance ? <Clock className="h-3 w-3" /> : <CheckCircle2 className="h-3 w-3" />}
                    {acceptanceLabel}
                  </Badge>
                )}
                {!!responseHistory.length && (
                  <div className="mt-3 space-y-1 text-xs">
                    <p className="font-semibold text-bahama-navy">Tech responses</p>
                    <div className="flex flex-wrap gap-2">
                      {declineCount > 0 && (
                        <Badge className="bg-rose-100 text-rose-700">
                          <AlertTriangle className="mr-1 h-3 w-3" />
                          {declineCount} decline{declineCount > 1 ? 's' : ''}
                        </Badge>
                      )}
                      {latestAcceptance && (
                        <Badge className="bg-emerald-100 text-emerald-700">
                          <CheckCircle2 className="mr-1 h-3 w-3" /> Accepted {formatTimestamp(latestAcceptance.response_at)}
                        </Badge>
                      )}
                    </div>
                    {latestDecline && (
                      <div className="rounded-2xl bg-white/80 p-2 text-rose-700">
                        <p className="font-semibold">Declined {formatTimestamp(latestDecline.response_at)}</p>
                        {latestDecline.reason && <p className="text-rose-600">“{latestDecline.reason}”</p>}
                      </div>
                    )}
                  </div>
                )}
              </div>
              {technicianWhatsApp && (
                <Button asChild variant="outline" size="sm">
                  <a href={technicianWhatsApp} target="_blank" rel="noreferrer">
                    <MessageSquare className="mr-2 h-4 w-4" /> Dispatch
                  </a>
                </Button>
              )}
            </div>
          ) : (
            <Button variant="outline" size="lg" onClick={() => onAssignTechnician(job)}>
              <UserRoundCog className="mr-2 h-5 w-5" /> Assign Technician
            </Button>
          )}
          <div className="flex items-center justify-between rounded-2xl bg-white/80 p-3 text-sm">
            <div>
              <p className="text-bahama-navy/60">Proof Photo</p>
              <p className={`font-semibold ${job.photo_proof_url ? 'text-emerald-700' : 'text-rose-600'}`}>
                {job.photo_proof_url ? 'Received' : 'Missing'}
              </p>
            </div>
            {!job.photo_proof_url && job.status === 'Review' && (
              <Badge className="bg-rose-100 text-rose-700">Needs photo</Badge>
            )}
          </div>
          <Button
            variant="ghost"
            size="sm"
            className="justify-start gap-2 text-bahama-navy/70"
            onClick={() => onManageJob?.(job)}
          >
            <Settings2 className="h-4 w-4" /> Manage Job
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};
