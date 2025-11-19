Library

Use Shadcn/UI (built on Radix Primitives) + Tailwind CSS.
Icons: Lucide React.

Key Components Needed

1. The "Job Card" (Mobile Optimized)

Visuals: High contrast border. Status Badge (Color-coded: Yellow=Pending, Green=Completed, Blue=In Progress).

Actions: - Phone Icon -> Opens tel: link.

MessageSquare Icon -> Opens wa.me link.

MapPin Icon -> Opens Google Maps.

2. The "Intake Form"

Input Fields: Large touch targets (h-12).

Text Area: Auto-growing for "Issue Description".

Save Button: Full width, fixed at the bottom of the screen on mobile.

3. The "Dispatch Modal"

A simple modal that pops up when assigning a tech.

Shows: Tech Name | Specialty | Active Jobs Count.

Logic: Selecting a tech auto-calculates the tech_payout.

4. The "Photo Uploader" (Technician View)

Input: type="file" accept="image/*" capture="environment" (Forces camera on mobile).

Feedback: Progress bar (essential for slow 3G uploads).

Preview: Show the image immediately before submitting.
