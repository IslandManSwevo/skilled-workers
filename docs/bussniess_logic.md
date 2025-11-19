Project Brief: "Cool & Fix" Service Dispatch

The Problem

Bahamian trade services (AC, Plumbing) suffer from a lack of reliability. Customers rely on WhatsApp. Technicians struggle with scheduling and billing.
We are building a "Managed Service Dashboard" that acts as the middleman.

The Workflow (The "Happy Path")

Intake: Admin receives a WhatsApp message. Admin logs "Job Request" manually into the Dashboard (Phone/Desktop).

Triaging: Admin views the "Dispatch Board." Admin selects an available Technician.

Dispatch: Admin clicks "Dispatch via WhatsApp." The system generates a pre-filled WhatsApp message to the Technician with location/issue.

Execution: Technician opens a simple web link (No login required if possible, or magic link) to view the job.

Verification: Technician uploads a "Proof of Work" photo.

Completion: Admin verifies photo, collects payment via external means (Cash/Bank Transfer), and marks Job as "Paid."

Key Unique Features

"Bahamian Address" Field: Standard Google Maps is insufficient. We need a specific text field for "Landmarks/Directions" (e.g., "Turn left at the yellow wall").

Commission Calculator: Automated calculation of Admin Fee vs. Technician Payout per job.

Technician "View Only" Mode: A specific route /tech/:jobId that is extremely simple (Big buttons, big text) for the technician to see details and upload photos.