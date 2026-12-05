# Diagram issues and fixes

Problems found in the original use case and ER diagrams, and how the software resolves each one.
Corrected diagrams (editable in https://app.diagrams.net):

- ER diagram: [erd.drawio](diagrams/erd.drawio), [image](diagrams/erd.png)
- Use case diagram: [use-case.drawio](diagrams/use-case.drawio), [image](diagrams/use-case.png)
- Class diagram (data): [class-diagram.drawio](diagrams/class-diagram.drawio), [image](diagrams/class-diagram.png)
- Class diagram (services): [class-diagram-services.drawio](diagrams/class-diagram-services.drawio), [image](diagrams/class-diagram-services.png)

## ER diagram
| # | Problem | Fix |
|---|---|---|
| E1 | "books for patient" cardinality is reversed: Receptionist shows M, Appointment 0..1 | Receptionist 0..1 to Appointment M |
| E2 | Typo `faildLoginAttempts`; camelCase (`lockedUntil`, `isActive`) mixed with snake_case | snake_case columns: `failed_login_attempts`, `locked_until`, `is_active` |
| E3 | "Manage Availability" has no entity or attribute | Add `schedule.status` (OPEN, BLOCKED, CANCELLED) |
| E4 | Schedule to Appointment is 1 to 0..*, nothing prevents double booking | Unique index allowing one non-cancelled appointment per slot, plus `version` locking |
| E5 | Schedule can use a clinic the doctor does not work at; service may not be offered by that clinic or provided by that doctor | Validate in the booking and schedule services |
| E6 | SUPPORT_TICKET has no subject, reply or resolved date, so it cannot be "resolved" with an answer | Add `subject`, `resolution`, `resolved_date` |
| E7 | NOTIFICATION has no link to an appointment and no delivery state | Add `appointment_id` (optional), `status` (PENDING, SENT, FAILED) |
| E8 | APPOINTMENT has no reason, cancel reason or last-change time | Add `reason`, `cancel_reason`, `updated_at` |
| E9 | AUDIT_LOG does not say which record was affected | Add `entity_type`, `entity_id` |
| E10 | `role` duplicates IS-A; disjointness is not stated | Keep `role` as discriminator; one user has exactly one role |
| E11 | PATIENT stores only preferences | Add `date_of_birth`, `gender`, `address` |
| E12 | Allowed values for status, type, channel, role, consultation_type are undefined | Define enums |
| E13 | Appointment's service is optional (0..1), but the use case makes "Search Services" mandatory | Service stays optional |
| E14 | Nothing supports password setup or reset | Add a `password_token` table |

## Use case diagram
| # | Problem | Fix |
|---|---|---|
| U1 | "Log In" has no actor, and only 4 use cases include it; admin functions, history and dashboard appear to need no login | Login and role check on everything except Register and Log In |
| U2 | Book, Reschedule and Cancel never reach "Send Notifications" | All three send email |
| U3 | Book Appointment «include»s both Search Doctors and Search Services, forcing both | Either search can start a booking |
| U4 | No way to create receptionist or admin accounts | Add admin "Manage Users" |
| U5 | Receptionist cannot search patients, register a walk-in, search slots or see a dashboard | Add them; walk-in gets a set-password email |
| U6 | Administrator has no View Dashboard | Add it |
| U7 | Only Patient has Manage Profile | All roles |
| U8 | Missing: log out, forgot password (the UI already shows the link), unlock account | Add them |
| U9 | Nobody marks an appointment completed or no-show | Doctor and receptionist can |
| U10 | "Manage Availability" and "Manage Schedule" overlap and are not defined | Schedule = create/edit/delete slots; Availability = block/unblock them |
| U11 | Patients and staff cannot view notifications or ticket replies | Add list views |
