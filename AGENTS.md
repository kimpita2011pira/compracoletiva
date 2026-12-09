# Architecture rules

- Expose public platform settings through an explicit-field RPC, not direct table reads, so future administrative fields stay private.
- Resolve city commission through a rate-only RPC, not franchise records, limited to administrators, franchise owners and sellers in their own city, so other accounts cannot probe private rates.
- Assign privileged roles only through protected administrative actions, never signup metadata or an email match; this prevents self-promotion.
- Create buyer financial orders only through the atomic reservation RPC; direct owner writes can fabricate revenue or refunds.
- Serialize manual payouts on their offer and deduplicate against its wallet ledger, including automated commission types, to prevent repeat credits.
- Validate deposit values as finite whole cents and return checkout only to exact known app origins; custom deposit amounts remain supported.
- Log notification outcomes without payloads, recipient details or provider response bodies, so operational logs do not retain personal data.
- Keep live security verification separate from frontend unit tests, using explicit temporary fixture IDs and sandbox sessions; never mutate existing user records in checks.
