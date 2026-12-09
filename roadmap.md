# Selected security fixes

- [x] Protect role assignment, sensitive profile/vendor fields and withdrawal approvals.
- [x] Scope financial and franchise functions; prevent fabricated orders and duplicate payouts.
- [x] Validate payment requests, trusted return destinations and payment ownership responses.
- [x] Remove personal details from notification logs.
- [x] Exercise protections, run tests and update only the 28 selected findings.

Selected findings: 26 corrected; 2 reviewed as legitimate own-wallet deposit behavior. No other findings changed.

# Migração para Supabase externo

- [x] Inventariar banco, contas, arquivos, funções, segredos e tarefas agendadas: 29 contas, 29 imagens de ofertas, 8 funções e 3 rotinas.
- [ ] Exportar o banco e baixar todos os arquivos antes de qualquer remoção.
- [ ] Restaurar e validar o projeto Supabase de destino, sem expor credenciais.
- [ ] Reconfigurar autenticação, funções, segredos, webhooks e tarefas agendadas.
- [ ] Só após validação e autorização explícita, remover o Cloud e conectar o Supabase externo.
- [ ] Testar login, compras, pagamentos, uploads e notificações no novo backend.
