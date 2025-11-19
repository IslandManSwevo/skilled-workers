import { useMemo, useState } from 'react';
import { Job, Technician, TechnicianResponse } from '@/types';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { AlertTriangle, Repeat, ClipboardCopy } from 'lucide-react';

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

interface AssignTechnicianSheetProps {
  open: boolean;
  job: Job | null;
  technicians: Technician[];
  onOpenChange: (open: boolean) => void;
  onAssign: (technicianId: string) => void;
  isAssigning: boolean;
}

export const AssignTechnicianSheet = ({
  open,
  job,
  technicians,
  onOpenChange,
  onAssign,
  isAssigning
}: AssignTechnicianSheetProps) => {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const { declineHistory, lastAccepted } = useMemo(() => {
    const history = job?.response_history ?? [];
    const declines = history.filter((entry) => entry.response_type === 'declined');
    const accepted = history
      .filter((entry) => entry.response_type === 'accepted' && entry.technician_id)
      .sort((a, b) => new Date(b.response_at).getTime() - new Date(a.response_at).getTime());
    return {
      declineHistory: declines,
      lastAccepted: accepted.length > 0 ? accepted[0] : null
    };
  }, [job?.response_history]);

  const handleAssignQuick = (technicianId?: string | null) => {
    if (!technicianId || isAssigning) return;
    onAssign(technicianId);
  };

  const handleCopyReason = async (entry: TechnicianResponse) => {
    if (!entry.reason || typeof navigator === 'undefined' || !navigator.clipboard) return;
    try {
      await navigator.clipboard.writeText(entry.reason);
      setCopiedId(entry.id);
      window.setTimeout(() => setCopiedId(null), 2000);
    } catch (error) {
      console.error('Failed to copy decline reason', error);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{job ? `Assign ${job.customer_name}` : 'Assign Technician'}</DialogTitle>
        </DialogHeader>

        {job && (
          <div className="mb-4 rounded-2xl bg-bahama-aqua/10 p-3 text-sm">
            <p className="font-semibold text-bahama-navy">{job.customer_address}</p>
            <p className="text-bahama-navy/80">{job.description}</p>
          </div>
        )}

        {declineHistory.length > 0 && (
          <div className="mb-4 rounded-2xl border border-rose-200 bg-rose-50/80 p-3 text-sm text-rose-900">
            <div className="flex items-center justify-between gap-2">
              <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-rose-700">
                <AlertTriangle className="h-4 w-4" /> Recent declines
              </p>
              {lastAccepted && (
                <Button
                  size="sm"
                  variant="ghost"
                  className="rounded-xl bg-white/80 text-rose-900 shadow"
                  disabled={isAssigning || !lastAccepted.technician_id}
                  onClick={() => handleAssignQuick(lastAccepted.technician_id)}
                >
                  <Repeat className="mr-1 h-4 w-4" /> Re-dispatch {lastAccepted.technician_name ?? 'tech'}
                </Button>
              )}
            </div>
            <div className="mt-2 space-y-2">
              {declineHistory.slice(0, 3).map((entry) => (
                <div key={entry.id} className="rounded-xl bg-white/70 p-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-rose-900">
                        {entry.reason ? `“${entry.reason}”` : 'No reason provided'}
                      </p>
                      <p className="text-xs text-rose-700">
                        {entry.technician_name ? `${entry.technician_name} · ` : ''}
                        {formatTimestamp(entry.response_at)}
                      </p>
                    </div>
                    <div className="flex flex-col gap-2">
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-8 justify-start rounded-xl px-2 text-rose-900 hover:bg-rose-100"
                        disabled={!entry.technician_id || isAssigning}
                        onClick={() => handleAssignQuick(entry.technician_id)}
                      >
                        <Repeat className="mr-1 h-3.5 w-3.5" /> Dispatch again
                      </Button>
                      {entry.reason && (
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-8 justify-start rounded-xl px-2 text-rose-900 hover:bg-rose-100"
                          onClick={() => handleCopyReason(entry)}
                        >
                          <ClipboardCopy className="mr-1 h-3.5 w-3.5" />
                          {copiedId === entry.id ? 'Copied!' : 'Copy reason'}
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="flex flex-col gap-3">
          {technicians.map((tech) => (
            <Button
              key={tech.id}
              variant="outline"
              className="h-16 justify-between rounded-2xl border-bahama-aqua/30 bg-white text-left text-bahama-navy"
              onClick={() => onAssign(tech.id)}
              disabled={isAssigning}
            >
              <div>
                <p className="text-base font-semibold">{tech.name}</p>
                <p className="text-sm text-bahama-navy/70">{tech.phone_number}</p>
              </div>
              <Badge className="bg-bahama-aqua/20 text-bahama-aqua">{tech.specialty}</Badge>
            </Button>
          ))}
          {technicians.length === 0 && <p className="text-center text-sm text-bahama-navy/70">No technicians yet.</p>}
        </div>
      </DialogContent>
    </Dialog>
  );
};
