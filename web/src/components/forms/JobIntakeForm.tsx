import { useEffect, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { ServiceRate, Specialty } from '@/types';

const jobIntakeSchema = z.object({
  customer_name: z.string().min(2, 'Name is required'),
  customer_phone: z.string().min(7, 'Phone number is required'),
  customer_address: z.string().min(5, 'Address is required'),
  directions_landmarks: z.string().min(5, 'Add at least one landmark'),
  description: z.string().min(5, 'Describe the issue'),
  quoted_price: z.string().min(1, 'Estimate is required'),
  scheduled_date: z.string().optional(),
  gate_code: z.string().optional(),
  service_rate_id: z.string().uuid().optional().nullable()
});

export type JobIntakeValues = z.infer<typeof jobIntakeSchema>;

interface JobIntakeFormProps {
  onSubmit: (values: JobIntakeValues) => Promise<void> | void;
  isSubmitting: boolean;
  serviceRates: ServiceRate[];
  isLoadingRates: boolean;
}

const tradeLabels: Record<Specialty, string> = {
  AC: 'AC',
  Plumbing: 'Plumbing',
  Electrical: 'Electrical',
  General: 'General'
};

export const JobIntakeForm = ({ onSubmit, isSubmitting, serviceRates, isLoadingRates }: JobIntakeFormProps) => {
  const form = useForm<JobIntakeValues>({
    resolver: zodResolver(jobIntakeSchema),
    defaultValues: {
      customer_name: '',
      customer_phone: '',
      customer_address: '',
      directions_landmarks: '',
      description: '',
      quoted_price: '',
      scheduled_date: '',
      gate_code: '',
      service_rate_id: null
    }
  });

  const handleSubmit = form.handleSubmit(async (values) => {
    try {
      await onSubmit(values);
      form.reset();
    } catch (error) {
      // Surface errors via parent-level toasts without clearing the form
      console.error(error);
    }
  });

  const { errors } = form.formState;
  const selectedRateId = form.watch('service_rate_id') || '';
  const selectedRate = serviceRates.find((rate) => rate.id === selectedRateId) ?? null;

  useEffect(() => {
    if (selectedRate) {
      form.setValue('quoted_price', Number(selectedRate.base_price).toFixed(2));
    }
  }, [form, selectedRate?.id]);

  useEffect(() => {
    if (selectedRateId && !selectedRate) {
      form.setValue('service_rate_id', null);
    }
  }, [form, selectedRate, selectedRateId]);

  const rateGroups = useMemo(() => {
    return serviceRates.reduce<Record<Specialty, ServiceRate[]>>((acc, rate) => {
      acc[rate.trade_type] = acc[rate.trade_type] ? [...acc[rate.trade_type], rate] : [rate];
      return acc;
    }, {} as Record<Specialty, ServiceRate[]>);
  }, [serviceRates]);

  const serviceSelectDisabled = isLoadingRates;
  const menuSubtitle = isLoadingRates
    ? 'Loading menu…'
    : serviceRates.length === 0
      ? 'Menu unavailable — enter a manual price.'
      : 'Locked prices pulled from Service Menu.';

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="rounded-3xl bg-white/90 p-4 shadow-inner">
        <div className="flex items-center justify-between">
          <div>
            <Label className="text-base font-semibold text-bahama-navy">Service Menu</Label>
            <p className="text-sm text-bahama-navy/70">{menuSubtitle}</p>
          </div>
          {selectedRate && (
            <Badge className="bg-bahama-aqua/15 text-bahama-aqua">
              {selectedRate.service_area}
            </Badge>
          )}
        </div>
        <div className="mt-3">
          <Select
            value={selectedRate ? selectedRate.id : 'manual'}
            onValueChange={(value) => {
              if (value === 'manual') {
                form.setValue('service_rate_id', null);
                return;
              }
              form.setValue('service_rate_id', value);
            }}
            disabled={serviceSelectDisabled}
          >
            <SelectTrigger className="h-14 rounded-2xl">
              <SelectValue
                placeholder={serviceRates.length === 0 ? 'Menu unavailable' : 'Choose a menu price'}
              />
            </SelectTrigger>
            <SelectContent className="max-h-72 w-[22rem]">
              <SelectItem value="manual">Manual price</SelectItem>
              {Object.entries(rateGroups).map(([trade, rates]) => (
                <SelectGroup key={trade}>
                  <div className="px-3 pb-1 text-xs uppercase tracking-wide text-bahama-navy/50">{tradeLabels[trade as Specialty]}</div>
                  {rates.map((rate) => (
                    <SelectItem key={rate.id} value={rate.id}>
                      <span className="flex flex-col text-left">
                        <span className="text-sm font-semibold">{rate.name}</span>
                        <span className="text-xs text-bahama-navy/70">
                          {rate.service_area} · ${rate.base_price.toFixed(2)}
                        </span>
                      </span>
                    </SelectItem>
                  ))}
                </SelectGroup>
              ))}
            </SelectContent>
          </Select>
        </div>
        {selectedRate ? (
          <div className="mt-3 rounded-2xl bg-bahama-aqua/5 p-3 text-sm text-bahama-navy">
            <p className="font-semibold">{selectedRate.name}</p>
            <p className="text-bahama-navy/70">{selectedRate.description || 'Standard flat-rate visit.'}</p>
            <p className="mt-1 text-xs uppercase tracking-wide text-bahama-navy/60">${selectedRate.base_price.toFixed(2)} locked in</p>
          </div>
        ) : (
          <p className="mt-3 text-sm text-bahama-navy/70">
            Not seeing the right fit? Choose <span className="font-semibold">On-Site Assessment</span> from the menu for a $0 quote visit,
            then update the price later.
          </p>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="customer_name">Customer Name</Label>
          <Input id="customer_name" className="h-14 rounded-2xl" {...form.register('customer_name')} />
          {errors.customer_name && <p className="pt-1 text-sm text-rose-600">{errors.customer_name.message}</p>}
        </div>
        <div>
          <Label htmlFor="customer_phone">WhatsApp Number</Label>
          <Input id="customer_phone" inputMode="tel" className="h-14 rounded-2xl" {...form.register('customer_phone')} />
          {errors.customer_phone && <p className="pt-1 text-sm text-rose-600">{errors.customer_phone.message}</p>}
        </div>
      </div>
      <div>
        <Label htmlFor="customer_address">Bahamian Address</Label>
        <Input id="customer_address" className="h-14 rounded-2xl" {...form.register('customer_address')} />
        {errors.customer_address && <p className="pt-1 text-sm text-rose-600">{errors.customer_address.message}</p>}
      </div>
      <div>
        <Label htmlFor="directions_landmarks">Landmarks / Directions</Label>
        <Textarea
          id="directions_landmarks"
          rows={3}
          className="rounded-2xl"
          placeholder="Turn left at Uncle Bob's yellow wall..."
          {...form.register('directions_landmarks')}
        />
        {errors.directions_landmarks && <p className="pt-1 text-sm text-rose-600">{errors.directions_landmarks.message}</p>}
      </div>
      <div>
        <Label htmlFor="description">Issue Summary</Label>
        <Textarea id="description" rows={3} className="rounded-2xl" {...form.register('description')} />
        {errors.description && <p className="pt-1 text-sm text-rose-600">{errors.description.message}</p>}
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <Label htmlFor="quoted_price">Quoted Price (BSD)</Label>
          <Input
            id="quoted_price"
            inputMode="decimal"
            className="h-14 rounded-2xl"
            placeholder="150"
            {...form.register('quoted_price')}
          />
          {errors.quoted_price && <p className="pt-1 text-sm text-rose-600">{errors.quoted_price.message}</p>}
        </div>
        <div>
          <Label htmlFor="scheduled_date">Visit Time</Label>
          <Input id="scheduled_date" type="datetime-local" className="h-14 rounded-2xl" {...form.register('scheduled_date')} />
        </div>
        <div>
          <Label htmlFor="gate_code">Gate Code (optional)</Label>
          <Input id="gate_code" className="h-14 rounded-2xl" {...form.register('gate_code')} />
        </div>
      </div>
      <Button type="submit" className="h-14 w-full rounded-2xl bg-bahama-aqua text-lg font-semibold" disabled={isSubmitting}>
        {isSubmitting ? 'Saving...' : 'Log Job & Send Quote'}
      </Button>
    </form>
  );
};
