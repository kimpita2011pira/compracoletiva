# Architecture rules

- Expose public platform settings through an explicit-field RPC, not direct table reads, so future administrative fields stay private.
- Resolve city commission through a rate-only RPC, not franchise records, so sellers can see applicable rates without access to franchise identities.