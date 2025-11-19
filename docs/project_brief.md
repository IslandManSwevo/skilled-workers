# Project Brief: "Cool & Fix" Service Dispatch

## The Problem
Bahamian trade services (AC, Plumbing) suffer from a lack of reliability. Customers rely on WhatsApp. Technicians struggle with scheduling and billing.
We are building a "Managed Service Dashboard" that acts as the middleman.

## The Workflow (The "Happy Path")
 
1. **Intake:** Admin receives a WhatsApp message. Admin logs "Job Request" manually into the Dashboard (Phone/Desktop).
2. **Triaging:** Admin views the "Dispatch Board." Admin selects an available Technician.
3. **Dispatch:** Admin clicks "Dispatch via WhatsApp." The system generates a pre-filled WhatsApp message to the Technician with location/issue.
4. **Execution:** Technician opens a simple web link (No login required if possible, or magic link) to view the job.
5. **Verification:** Technician uploads a "Proof of Work" photo.
6. **Completion:** Admin verifies photo, collects payment via external means, and marks Job as "Paid."

## Key Unique Features

- **"Bahamian Address" Field:** Standard Google Maps is insufficient. We need a specific text field for "Landmarks/Directions" (e.g., "Turn left at the yellow wall").
- **Commission Calculator:** Automated calculation of Admin Fee vs. Technician Payout per job.
- **Service Menu Rate Card:** Admins quote from a locked Service Menu (AC Diagnostic Nassau, Out-of-town surcharges, Plumbing Leak Assessment, etc.). Each job stores the selected service_rate_id and auto-fills the quoted price so the technician sees a fixed payout. For hairy scopes, choose the $0 On-Site Assessment item and let the tech quote in person.
