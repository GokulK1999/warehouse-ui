# Decisions log (draft for DESIGN.md)

- D1: Pallet rows persist after unload (`unloaded_at`). History is derived.
- D2: Daily occupancy = occupied storage locations at 23:59:59 IST, derived from timestamps. Today = now.
- D3: DRF token authentication (UI and API are on separate origins).
- D4: Custom User model with a `role` field (admin, auditor, technician).
- D5: Soft-delete users (`is_active=False`). No self-deactivation, no removing the last admin.
- D6: Pallet number and barcode are unique among in-stock pallets only.
- D7: Errors: 400 invalid input, 409 state conflict, 403 role.
- D8: UI polls every 3 s to meet the 5 s requirement.
- D9: Python 3.12 (3.10 is end-of-life).
- D10: Django 6.1.3 and DRF 3.18.3, as resolved by pip on Python 3.12. Exact versions pinned in requirements.txt.
- D11: In-stock uniqueness (location, pallet_number, barcode) via partial unique indexes. Quantity > 0 and battery <= 100 via check constraints.
- D12: Foreign keys to User and Location use PROTECT.
- D13: A1 and blank-value rules enforced in the service layer, not the database.
- D14: Load/unload rules live in warehouse/services.py; views stay thin. Service errors carry an HTTP status (400/404/409).
- D15: Pallet number and barcode comparisons are case-sensitive, after trimming whitespace.
- D16: Quantity must be an integer from 1 to 1,000,000.
- D17: SQLite has no row locking (Django reports has_select_for_update=False). Correctness relies on partial unique indexes plus IntegrityError to 409 mapping; select_for_update is active on Postgres.